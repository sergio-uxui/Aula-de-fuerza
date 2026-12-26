/* Registro de series por ejercicio y de peso corporal.
   Base de datos del artefacto (solo el dueño lee y escribe):
     peso/<fecha>            {d, kg}
     series/<fecha>_<ej>     {d, ex, sets:[{kg,r}], nota}
     series/p<plan>-<micro>-<sesión>_<ej>  {d, ex, sets, nota, run, m, s}  (lo apuntado dentro del plan)
     ajustes/peso            {meta}
     ajustes/comida-<fecha>  {v: 2 sí, 1 a medias, 0 no}  (comidas del fin de semana hasta diciembre de 2026; ya no se escribe, solo se conserva)
     ajustes/dieta-<fecha>   {p, t, m:[{v, o, t}]}  (comidas del día; se explica en dieta.js)
     ajustes/alimento-<n>    {n, q:[prot, hidr, grasa por 100 g], u, c: código de barras}  (creados por el usuario)     ajustes/plato-<n> {n, l}  (Mis platos)
     ajustes/rutina-<n>      {n, dias:[{k, n, ex:[{id, s, r}]}], del}  (rutinas propias; sus entrenos llevan run = 1000 + n)
     ajustes/activa          {r}  (rutina en uso; 0 es el plan PPLB)
     ajustes/plan            {run, desde}      ajustes/fin-<plan>-<micro>-<sesión> {fin}
   Lo que aún no se ha podido enviar queda en localStorage y se reintenta. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s);},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var KEY='aula-fuerza-pend-v1',COLS=['peso','series','ajustes'];
var base={peso:{},series:{},ajustes:{}},pend={},db=null,mode='wait',busy=false,api={},ready={};
var ui={view:'home',c:null,ex:'',m:0,sd:'',date:today(),metric:'max',range:'90',scope:'ses',evo:false,flash:''};
try{pend=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){pend={};}
var last=null;
try{var u0=JSON.parse(localStorage.getItem(KEY+'-ui')||'null');if(u0){ui.range=u0.range||ui.range;ui.metric=u0.metric||ui.metric;ui.evo=!!u0.evo;last=u0.last||null;}}catch(e){}
function keep(){try{localStorage.setItem(KEY,JSON.stringify(pend));localStorage.setItem(KEY+'-ui',JSON.stringify({range:ui.range,metric:ui.metric,evo:ui.evo,last:ui.view==='home'?null:{view:ui.view,c:ui.c,ex:ui.ex,date:ui.date}}));}catch(e){}}

/* ---- fechas y números ---- */
function iso(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function today(){return iso(new Date());}
function dt(s){var p=s.split('-');return new Date(+p[0],p[1]-1,+p[2],12);}
function plus(s,n){var d=dt(s);d.setDate(d.getDate()+n);return iso(d);}
function days(a,b){return Math.round((dt(b)-dt(a))/864e5);}
var MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],DIA=['dom','lun','mar','mié','jue','vie','sáb'];
function sh(s){var d=dt(s);return d.getDate()+' '+MES[d.getMonth()];}
function lg(s){var d=dt(s);return DIA[d.getDay()]+' '+sh(s)+(d.getFullYear()!==new Date().getFullYear()?' '+d.getFullYear():'');}
function ago(s){var n=days(s,today());return n===0?'hoy':n===1?'ayer':n>0&&n<14?'hace '+n+' días':sh(s);}
function nf(n,k){return Number(n).toLocaleString('es-ES',{maximumFractionDigits:k===undefined?2:k});}
function num(v){v=String(v).replace(',','.').replace(/[^0-9.]/g,'');return v===''?NaN:parseFloat(v);}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
var OKD=/^\d{4}-\d{2}-\d{2}$/;

/* ---- datos ---- */
function clean(col,id,o){
  if(!o||typeof o!=='object')return null;
  if(col==='peso')return OKD.test(o.d)&&+o.kg>0?{d:o.d,kg:+o.kg}:null;
  if(col==='ajustes')return id==='peso'?{meta:+o.meta>0?+o.meta:0}:id==='plan'?{run:int(o.run,1,999,1),desde:int(o.desde,1,NM,1)}:/^comida-\d{4}-\d{2}-\d{2}$/.test(id)?(o.v===0||o.v===1||o.v===2?{v:o.v}:null):/^dieta-\d{4}-\d{2}-\d{2}$/.test(id)?cleanDieta(o):/^alimento-\d+$/.test(id)?cleanAlim(o):/^plato-\d+$/.test(id)?cleanPlato(o):id==='activa'?{r:int(o.r,1,899,0)}:/^rutina-\d+$/.test(id)?cleanRut(o):OKD.test(o.fin)?{fin:o.fin}:null;
  if(!OKD.test(o.d)||!Array.isArray(o.sets))return null;
  var s=o.sets.map(function(x){return {kg:+(x&&x.kg)||0,r:+(x&&x.r)||0};}).filter(function(x){return x.r>0;});
  if(!s.length)return null;
  var r={d:o.d,ex:String(o.ex),sets:s,nota:typeof o.nota==='string'?o.nota:''},u=int(o.run,1,1899,0),m=int(o.m,1,u>1000?199:NM,0),q=int(o.s,1,u>1000?99:NS,0);
  if(m&&q&&u){r.run=u;r.m=m;r.s=q;}return r;
}
function cleanDieta(o){
  if((o.t!=='e'&&o.t!=='d')||!Array.isArray(o.m))return null;
  var d={p:int(o.p,1,99,1),t:o.t,m:o.m.slice(0,5).map(function(x){x=x||{};var r={v:x.v===1||x.v===2?x.v:0,o:(Array.isArray(x.o)?x.o:[]).slice(0,8).map(function(k){return int(k,0,9,0);})};if(x.t==='e'||x.t==='d')r.t=x.t;if(int(x.p,1,99,0))r.p=+x.p;var l=window.PLATO.limpia(x.l,12);if(l.length)r.l=l;return r;})};
  var x=window.PLATO.limpia(o.x,20);if(x.length)d.x=x;return d;
}
function cleanAlim(o){var q=window.PLATO.limpiaQ(o.q),r;if(!q||!o.n)return null;r={n:String(o.n).slice(0,40),q:q};if(+o.u>0)r.u=+o.u;if(/^\d{8,14}$/.test(o.c))r.c=String(o.c);return r;}
function cleanPlato(o){var l=window.PLATO.limpia(o.l,20);return l.length&&o.n?{n:String(o.n).slice(0,40),l:l}:null;}
function cleanRut(o){
  if(!Array.isArray(o.dias))return null;var vis={};
  var d=o.dias.slice(0,10).map(function(x){
    var k=int(x&&x.k,1,99,0),ya={};if(!k||vis[k]||!Array.isArray(x.ex))return null;vis[k]=1;
    return {k:k,n:String(x.n||'').slice(0,30),ex:x.ex.slice(0,15).filter(function(e){if(!e||ya[e.id]||!exName(e.id)||!/^\d{1,3}(-\d{1,3})?$/.test(e.r))return false;ya[e.id]=1;return true;}).map(function(e){return {id:e.id,s:int(e.s,1,10,3),r:e.r};})};}).filter(Boolean);
  var r={n:String(o.n||'').slice(0,40),dias:d};if(o.del)r.del=true;return r;
}
function all(col){
  var o={},k;for(k in base[col])o[k]=base[col][k];
  for(k in pend){var p=k.split('/');if(p[0]===col){if(pend[k])o[p[1]]=pend[k];else delete o[p[1]];}}
  return Object.keys(o).map(function(id){var c=clean(col,id,o[id]);if(c)c.id=id;return c;}).filter(Boolean).sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:a.id<b.id?-1:1;});
}
function hist(ex){return all('series').filter(function(s){return s.ex===ex;});}
function goal(){var o='ajustes/peso' in pend?pend['ajustes/peso']:base.ajustes.peso;return o&&+o.meta>0?+o.meta:0;}
function put(path,data){pend[path]=data;keep();status();flush();}
function flush(){
  if(!db||busy||mode==='ro')return;var k=Object.keys(pend)[0];if(!k)return;
  busy=true;var v=pend[k],sent=JSON.stringify(v),ref=db.doc(k);
  (v?ref.set(JSON.parse(sent)):ref.delete()).then(function(){
    busy=false;var p=k.split('/');if(JSON.stringify(pend[k])===sent){delete pend[k];if(v)base[p[0]][p[1]]=v;else delete base[p[0]][p[1]];keep();}
    if(mode==='retry')mode='ok';status();flush();
  }).catch(function(e){
    busy=false;var c=e&&e.code;if(c==='auth'){expired();return;}
    if(c==='invalid_argument')mode='ro';else if(c==='quota_exceeded')mode='full';else{mode='retry';setTimeout(flush,15000+Math.random()*4000);}
    status();
  });
}
function status(){
  var n=Object.keys(pend).length;
  var t={wait:'Cargando tus registros…',ok:n?'Guardando…':'Todo guardado',retry:'Sin conexión con la nube. Queda guardado en este dispositivo y se enviará solo.',
    auth:'La sesión ha caducado. Entra otra vez en el menú, en Tu cuenta.',
    local:'Guardado solo en este dispositivo. Descarga una copia de vez en cuando.',ro:'Solo el dueño de la app puede guardar registros en ella.',
    full:'No queda espacio para guardar más registros.',late:'Está tardando en cargar. Puedes anotar: se enviará cuando responda.'}[mode];
  var quiet=mode==='ok'||mode==='wait';
  $$('.rg-status').forEach(function(el){el.textContent=t;el.className='rg-status'+(quiet?' sr':mode==='local'?'':' warn');});
  $$('.rg-ico').forEach(function(el){el.hidden=!quiet;el.title=t;el.classList.toggle('sube',mode==='wait'||n>0);});
}
function expired(){mode='auth';status();if(window.AULA_NUBE)window.AULA_NUBE.expired();}
/* primera vez en este dispositivo: se sube lo que tuviera apuntado; si la nube ya tiene otro valor, manda la nube (y queda copia de lo local) */
function link(){
  var n=0,clash=0;try{if(Object.keys(pend).length)localStorage.setItem(KEY+'-antes-nube',JSON.stringify(pend));}catch(e){}
  Object.keys(pend).forEach(function(k){
    var p=k.split('/'),r=base[p[0]]&&base[p[0]][p[1]],a=clean(p[0],p[1],pend[k]),b=clean(p[0],p[1],r);
    if(!a){delete pend[k];return;}if(!b){n++;return;}
    if(JSON.stringify(a)!==JSON.stringify(b))clash++;delete pend[k];});
  keep();db.linked(n,clash);
}
function connect(){
  status();var timer=setTimeout(function(){if(mode==='wait'){mode='late';status();draw();}},10000);
  var use=window.AULA_NUBE?window.AULA_NUBE.use():window.claude&&window.claude.use?window.claude.use('db'):Promise.resolve(null);
  Promise.resolve(use).catch(function(){return null;}).then(function(x){
    db=x;if(!db){clearTimeout(timer);mode='local';status();draw();return;}
    COLS.forEach(function(c){
      db.collection(c).onSnapshot(function(s){
        var o={};s.docs.forEach(function(d){o[d.id]=d.data();});base[c]=o;
        if(!s.metadata.fromCache){ready[c]=1;if(COLS.every(function(k){return ready[k];})){clearTimeout(timer);if(mode==='wait'||mode==='late'||mode==='retry')mode='ok';if(db.linking&&db.linking())link();flush();}}
        status();draw(true);
      },function(e){clearTimeout(timer);if(e&&e.code==='auth'){expired();return;}mode='retry';status();draw(true);});
    });
  });
  window.addEventListener('online',flush);
}

/* ---- gráfica de línea: un eje, fechas a escala ---- */
function chart(box,pts,o){
  box.textContent='';
  if(!pts.length){box.innerHTML='<p class="empty">'+o.empty+'</p>';return;}
  var W=Math.max(280,box.clientWidth||320),H=o.h||220,L=44,R=16,T=18,B=28;
  var vs=pts.map(function(p){return p.v;}).concat((o.trend||[]).map(function(p){return p.v;}),o.goal?[o.goal]:[]);
  var lo=Math.min.apply(0,vs),hi=Math.max.apply(0,vs),pad=Math.max((hi-lo)*.12,o.min||1);lo=Math.max(0,lo-pad);hi+=pad;
  var raw=(hi-lo)/4,m=Math.pow(10,Math.floor(Math.log10(raw))),st=[1,2,2.5,5,10].map(function(x){return x*m;}).filter(function(x){return x>=raw;})[0];
  lo=Math.floor(lo/st)*st;hi=Math.ceil(hi/st)*st;
  var x0=+dt(pts[0].d),x1=+dt(pts[pts.length-1].d),one=x0===x1;
  function X(d){return one?(L+W-R)/2:L+(dt(d)-x0)/(x1-x0)*(W-L-R);}
  function Y(v){return T+(hi-v)/(hi-lo)*(H-T-B);}
  var s='<svg viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" role="img" tabindex="0" aria-label="'+esc(o.label)+'">',v;
  for(v=lo;v<=hi+st/2;v+=st)s+='<line class="g" x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'"/><text class="ax" x="'+(L-8)+'" y="'+(Y(v)+4)+'" text-anchor="end">'+nf(v,1)+'</text>';
  var nt=one?1:Math.min(pts.length,Math.floor((W-L)/90)),used=-1e9;
  for(var i=0;i<nt;i++){var q=pts[nt===1?0:Math.round(i*(pts.length-1)/(nt-1))],x=X(q.d);if(x-used<56)continue;used=x;s+='<text class="ax" x="'+x+'" y="'+(H-8)+'" text-anchor="'+(one?'middle':i===0?'start':x>W-R-20?'end':'middle')+'">'+sh(q.d)+'</text>';}
  if(o.goal)s+='<line class="goal" x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(o.goal)+'" y2="'+Y(o.goal)+'"/><text class="ax" x="'+(W-R)+'" y="'+(Y(o.goal)-6)+'" text-anchor="end">Objetivo '+nf(o.goal,1)+'</text>';
  function path(a){return a.map(function(p,i){return (i?'L':'M')+X(p.d).toFixed(1)+','+Y(p.v).toFixed(1);}).join('');}
  if(o.trend){s+=pts.length>1?'<path class="ln" d="'+path(o.trend)+'"/>':'';s+=pts.map(function(p){return '<circle class="raw" cx="'+X(p.d)+'" cy="'+Y(p.v)+'" r="4"/>';}).join('');}
  else{s+='<path class="ln" d="'+path(pts)+'"/>'+pts.map(function(p){return '<circle class="pt" cx="'+X(p.d)+'" cy="'+Y(p.v)+'" r="4.5"/>';}).join('');}
  s+='<line class="cross" y1="'+T+'" y2="'+(H-B)+'" visibility="hidden"/></svg><div class="tip" hidden></div>';
  box.innerHTML=s;
  var svg=$('svg',box),tip=$('.tip',box),cr=$('.cross',box),cur=pts.length-1;
  function show(i){cur=i;var p=pts[i],x=X(p.d);cr.setAttribute('x1',x);cr.setAttribute('x2',x);cr.setAttribute('visibility','visible');
    tip.hidden=false;tip.innerHTML='<b>'+nf(p.v,1)+' '+o.unit+'</b>'+(o.trend?'<span>Tendencia '+nf(o.trend[i].v,1)+' '+o.unit+'</span>':'')+(p.t?'<span>'+esc(p.t)+'</span>':'')+'<span>'+lg(p.d)+'</span>';
    var k=box.clientWidth/W,w=tip.offsetWidth;tip.style.left=Math.max(0,Math.min(box.clientWidth-w,x*k-w/2))+'px';}
  function hide(){tip.hidden=true;cr.setAttribute('visibility','hidden');}
  function near(e){var r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,b=0,bd=1e9;pts.forEach(function(p,i){var d=Math.abs(X(p.d)-x);if(d<bd){bd=d;b=i;}});show(b);}
  svg.addEventListener('pointermove',near);svg.addEventListener('pointerdown',near);svg.addEventListener('pointerleave',hide);
  svg.addEventListener('focus',function(){show(cur);});svg.addEventListener('blur',hide);
  svg.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){show(Math.max(0,cur-1));e.preventDefault();}if(e.key==='ArrowRight'){show(Math.min(pts.length-1,cur+1));e.preventDefault();}});
}

/* ---- plan: 7 microciclos (el 7 es la descarga) x 8 sesiones ----
   ajustes/plan {run, desde}   ajustes/fin-<run>-<m>-<s> {fin}   series/p<run>-<m>-<s>_<ej> */
var NM=7,NS=8;
function raw(p){if(p in pend)return pend[p];var k=p.split('/');return base[k[0]][k[1]];}
function int(v,lo,hi,d){v=+v;return v>=lo&&v<=hi&&v%1===0?v:d;}
function planCfg(){var o=raw('ajustes/plan')||{};return {run:int(o.run,1,999,1),desde:int(o.desde,1,NM,1)};}
/* rutinas propias: run = 1000 + número. Cada día tiene un número fijo (k), así reordenar o borrar días no mezcla el historial */
function rut(n){return clean('ajustes','rutina-'+n,raw('ajustes/rutina-'+n));}
function rutActiva(){var o=raw('ajustes/activa'),n=o?int(o.r,1,899,0):0,r=n&&rut(n);return r&&!r.del&&r.dias.some(function(d){return d.ex.length;})?n:0;}
function cfg(){var n=rutActiva();return n?{run:1000+n,desde:1,rut:n}:planCfg();}
function fam(run){return run>1000?run:0;}
var PL=PLAN.map(function(p,i){return {k:i+1,n:p.n,ex:p.ex};});
function dayName(d){return d.n||'Día '+d.k;}
function dias(run){if(run<1000)return PL;var r=rut(run-1000);return r?r.dias.filter(function(d){return d.ex.length;}).map(function(d){return {k:d.k,n:dayName(d),ex:d.ex};}):[];}
function day(c){
  if(c.run<1000)return PL[c.s-1];var r=rut(c.run-1000),d=r&&r.dias.filter(function(x){return x.k===c.s;})[0];
  return d?{k:d.k,n:dayName(d),ex:d.ex}:{k:c.s,n:'Día '+c.s,ex:[]};
}
function spec(e,m){return e.p?e.p[m-1]:[e.s+'x'+e.r,''];}
function mName(run,m){return run>1000?'Vuelta '+m:MICROS[m-1];}
function mShort(run,m){return run>1000?'Vuelta '+m:m===NM?'Descarga':'Micro '+m;}
function rutName(run){if(run<1000)return 'PPLB x2';var r=rut(run-1000);return r&&r.n||'Mi rutina';}
function finDate(c){var o=raw('ajustes/fin-'+c.run+'-'+c.m+'-'+c.s);return o&&OKD.test(o.fin)?o.fin:'';}
function planEx(c,id){return day(c).ex.filter(function(e){return e.id===id;})[0];}
function sets1(spec){var o=[];spec.split(' ').forEach(function(x){var p=x.split('x');for(var i=0;i<+p[0];i++)o.push(p[1].replace('-','–'));});return o;}
function specTxt(p){return p[0].split(' ').map(function(x){return x.replace('x','×').replace('-','–');}).join(' + ')+(p[1]?' · '+p[1]:'');}
function ses(c,L){
  var ex=day(c).ex,n=0,full=0,d='',cnt={};ex.forEach(function(e){cnt[e.id]=sets1(spec(e,c.m)[0]).length;});
  (L||all('series')).forEach(function(x){if(x.run!==c.run||x.m!==c.m||x.s!==c.s)return;if(!cnt[x.ex])return;n++;if(x.sets.length>=cnt[x.ex])full++;if(x.d>d)d=x.d;});
  var f=finDate(c);return {n:n,tot:ex.length,done:!!f||(ex.length>0&&full===ex.length),fin:f,d:d||f};
}
/* última vuelta con algo hecho: añadir días a la rutina no debe devolverte a vueltas antiguas */
function lastM(run,L){
  var m=1;L.forEach(function(x){if(x.run===run&&x.m>m)m=x.m;});
  all('ajustes').forEach(function(x){var f=/^fin-(\d+)-(\d+)-/.exec(x.id);if(f&&+f[1]===run&&+f[2]>m)m=+f[2];});return m;
}
function cur(){
  var g=cfg(),L=all('series'),D=dias(g.run),m=g.rut?lastM(g.run,L):g.desde,top=g.rut?m+1:NM;
  for(;m<=top;m++)for(var i=0;i<D.length;i++){var c={run:g.run,m:m,s:D[i].k};if(!ses(c,L).done)return c;}return null;
}
function microDone(run,m,L){return dias(run).filter(function(d){return ses({run:run,m:m,s:d.k},L).done;}).length;}
function ctx(){return ui.view==='ses'?ui.c:null;}
function docId(id){var c=ctx();return c?'p'+c.run+'-'+c.m+'-'+c.s+'_'+id:ui.date+'_'+id;}
function nowOf(id){return clean('series','',raw('series/'+docId(id)));}
function sesDate(){var x=ses(ui.c);return x.d||ui.sd||today();}
/* referencia: la misma sesión en el microciclo anterior; si no hay, la última vez que se hizo el ejercicio */
function refOf(id){
  var c=ctx(),me=docId(id),h=hist(id).filter(function(x){return x.id!==me;});
  if(!c){h=h.filter(function(x){return x.d<=ui.date;});return h[h.length-1];}
  var k=function(x){return x.run*1000+x.m;},same=h.filter(function(x){return x.m&&fam(x.run)===fam(c.run)&&x.s===c.s&&k(x)<k(c);}).sort(function(a,b){return k(a)-k(b);});
  if(same.length)return same[same.length-1];var d=sesDate();h=h.filter(function(x){return x.d<=d;});return h[h.length-1];
}
function where(x){return x.m?mShort(x.run,x.m)+' · '+day(x).n:'';}

/* portada: en qué microciclo estás y sus 8 sesiones */
function home(){
  var g=cfg(),L=all('series'),c=cur(),D=dias(g.run),N=D.length,m=ui.m||(c?c.m:NM),tot=0,i,fab='',top=g.rut?c.m:NM,ks=[];
  if(g.rut&&m>c.m)m=c.m;
  var n=microDone(g.run,m,L),h='<button class="pl-sw" data-rutinas="1"><span><small>Rutina en uso</small><b>'+esc(rutName(g.run))+'</b></span><i>Cambiar</i></button>'+(ui.flash?'<p class="pl-msg ok"><b>'+esc(ui.flash)+'</b></p>':'');
  for(i=1;i<=top;i++){ks.push(i);tot+=microDone(g.run,i,L);}
  if(!g.rut||top>1)h+='<div class="scroller" role="group" aria-label="'+(g.rut?'Vuelta':'Microciclo')+'">'+ks.map(function(k){var ok=microDone(g.run,k,L)===N;return '<button class="chip" data-plm="'+k+'" aria-pressed="'+(k===m)+'" aria-label="'+mName(g.run,k)+(ok?', completado':'')+'">'+(!g.rut&&k===NM?'Descarga':k)+(ok?' ✓':'')+'</button>';}).join('')+'</div>';
  h+='<div class="pl-top"><h3>'+mName(g.run,m)+'</h3><b>'+n+'/'+N+'</b></div><div class="bar"><i style="width:'+n/N*100+'%"></i></div>';
  if(n===N){
    h+='<p class="pl-msg ok"><b>'+(g.rut?'Vuelta '+m+' completada.':m===NM?'Descarga completada.':MICROS[m-1]+' completado.')+'</b> '+(c?'Ahora toca '+(g.rut?'la vuelta '+c.m:c.m===NM?'la descarga':'el '+MICROS[c.m-1].toLowerCase())+'.':'Has terminado el plan entero.')+'</p>';
    if(c&&c.m!==m)fab='<button class="fab pri" data-plm="'+c.m+'">'+(g.rut?'Ir a la vuelta '+c.m:c.m===NM?'Ir a la descarga':'Ir al '+MICROS[c.m-1].toLowerCase())+'</button>';
  }else if(c&&c.m===m)fab='<button class="fab pri" data-pls="'+c.s+'">'+(ses(c,L).n?'Seguir con ':'Empezar ')+esc(day(c).n)+'</button>';
  else if(!g.rut&&m<g.desde)h+='<p class="pl-msg">Te has saltado este microciclo.</p><button class="btn block" data-pljump="'+m+'">Volver a este microciclo</button>';
  else if(!g.rut&&c&&c.m<m)h+='<p class="pl-msg">Aún no toca: vas por '+(c.m===NM?'la descarga':'el '+MICROS[c.m-1].toLowerCase())+'.</p><button class="btn block" data-pljump="'+m+'">Saltar a '+(m===NM?'la descarga':'este microciclo')+'</button>';
  if(!c)h+='<button class="btn '+(n===N?'pri ':'')+'block" data-plnew="1">Empezar el plan de nuevo</button>';
  h+='<ol class="pl-list">'+D.map(function(p,i){
    var k={run:g.run,m:m,s:p.k},x=ses(k,L),nx=c&&c.m===m&&c.s===p.k;
    return '<li><button class="pl-ses'+(x.done?' done':nx?' next':'')+'" data-pls="'+p.k+'"><span class="no">'+(x.done?'✓':i+1)+'</span><span><b>'+esc(p.n)+'</b><small>'+(x.done?'Hecho'+(x.d?' el '+lg(x.d):'')+(x.n<x.tot?' · '+x.n+' de '+x.tot+' ejercicios apuntados':''):x.n?x.n+' de '+x.tot+' ejercicios':plural(p.ex.length,'ejercicio','ejercicios'))+'</small></span><i>›</i></button></li>';}).join('')+'</ol>';
  h+='<p class="pl-foot">'+(g.rut?'Con esta rutina llevas '+plural(tot,'entreno','entrenos')+'.':'En total llevas '+tot+' de '+NM*NS+' entrenos.')+'</p><button class="link" data-plfree="1">Apuntar un ejercicio fuera de la rutina</button>';
  /* la acción principal flota sobre la barra de secciones */
  var fb=$('#efab');fb.hidden=!fab;if(fb._h!==fab){fb._h=fab;fb.innerHTML=fab;}
  $('#pl-home').innerHTML=h;var on=$('#pl-home [aria-pressed="true"]'),sc=$('#pl-home .scroller');if(sc)sc.scrollLeft=on.offsetLeft-sc.offsetLeft-(sc.clientWidth-on.offsetWidth)/2;
}
/* botón flotante: siguiente ejercicio, terminar o volver; bajo las series solo quedan los avisos */
function foot(){
  var c=ctx(),h='',n='';
  if(c){
    var x=ses(c),L=day(c).ex,i=L.map(function(e){return e.id;}).indexOf(ui.ex),nx=L[i+1],nm=esc(day(c).n),all1=x.done&&!x.fin;
    if(all1)h='<p class="pl-msg ok"><b>'+nm+' completado.</b></p>';
    if(x.fin)h='<button class="link" data-plopen="1">Este entreno está terminado. Volver a abrirlo</button>';
    n=nx&&!all1?'<button class="fab pri nx" data-go="'+nx.id+'" aria-label="Siguiente: '+exName(nx.id).n+'"><span>Siguiente</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>':
      x.done?'<button class="fab pri" data-plback="1">'+(c.run>1000?'Volver a la rutina':'Volver al microciclo')+'</button>':'<button class="fab pri" data-plfin="1">Terminar '+nm+'</button>';
  }
  [[$('#pl-end'),h],[$('#nextbox'),n]].forEach(function(p){if(p[0]&&p[0]._h!==p[1]){p[0]._h=p[1];p[0].innerHTML=p[1];}});
}
function finBtn(x,nm){var k=x.tot-x.n;return '<button class="btn pri block" data-plfin="1">Terminar '+nm+'</button>'+(k?'<p class="rg-tip">'+(k===1?'Falta 1 ejercicio por apuntar.':'Faltan '+k+' ejercicios por apuntar.')+' Puedes terminar igualmente.</p>':'');}

/* ---- entreno ---- */
function setsTxt(s){
  var g=[];s.forEach(function(x){var l=g[g.length-1];if(l&&l.kg===x.kg)l.r.push(x.r);else g.push({kg:x.kg,r:[x.r]});});
  return g.map(function(x){return (x.kg?nf(x.kg)+' kg':'Sin peso')+' × '+x.r.join(', ');}).join(' · ');
}
var MET={max:['Peso máximo','kg'],reps:['Repeticiones','reps'],vol:['Volumen','kg']};
function metric(s,k){return k==='max'?Math.max.apply(0,s.sets.map(function(x){return x.kg;})):s.sets.reduce(function(a,x){return a+(k==='reps'?x.r:x.kg*x.r);},0);}
function exName(id){return api.EX.filter(function(e){return e.id===id;})[0];}
function target(id){var c=ctx(),e=c&&planEx(c,id);return e?sets1(spec(e,c.m)[0]):[];}
function status1(id){var n=nowOf(id),t=target(id).length;return !n?0:n.sets.length>=(t||1)?2:1;}
/* pantalla del ejercicio con el registro */
function work(){
  var c=ctx(),e=c&&planEx(c,ui.ex),h='';
  if(e){
    var a=spec(e,c.m),b=e.p&&c.m>1&&c.m<NM?e.p[c.m-2]:null,up=function(t){return t.charAt(0).toUpperCase()+t.slice(1);};
    h='<b>'+specTxt([a[0]]).replace(/×/g,' × ')+(b&&(a[0]!==b[0]||a[1]!==b[1])?'<u>Cambia</u>':'')+'</b>'+(a[1]?'<p>'+up(a[1])+'</p>':'')+(e.v?'<p>'+up(e.v)+'</p>':'');
  }
  $('#specblk').hidden=!h;$('#exspec').innerHTML=h;heads();editor($('#logbox'),ui.ex);foot();
}
function heads(){
  var c=ctx(),d=c?sesDate():ui.date;
  $('#dt-t').textContent=c?day(c).n+' · '+mShort(c.run,c.m):'Fuera de la rutina';$('#dt-s').textContent=exName(ui.ex).n;
  $('#rg-date').value=d;$('#rg-date').max=today();$('#rg-dlabel').textContent=d===today()?'Hoy':sh(d);
  $('#strip').innerHTML=c?day(c).ex.map(function(e,i){var k=status1(e.id);return '<li><button data-go="'+e.id+'" class="'+['','part','ok'][k]+'"'+(e.id===ui.ex?' aria-current="step"':'')+' aria-label="'+exName(e.id).n+['','. A medias','. Hecho'][k]+'">'+(k===2?'✓':i+1)+'</button></li>';}).join(''):'';
}
function kgTxt(n){return nf(n).replace(/\./g,'');}
function rowHtml(i,s,kg,r){
  return '<div class="rg-row"><span>'+(i+1)+'</span><input inputmode="decimal" autocomplete="off" data-f="kg" aria-label="Peso de la serie '+(i+1)+' en kg" value="'+(s?kgTxt(s.kg):'')+'" placeholder="'+(kg===undefined?'0':kgTxt(kg))+'">'+
   '<input inputmode="numeric" autocomplete="off" data-f="r" aria-label="Repeticiones de la serie '+(i+1)+(r?', objetivo '+r:'')+'" value="'+(s?s.r:'')+'" placeholder="'+(r||'')+'"><button class="rg-x" data-rgx="1" aria-label="Quitar la serie '+(i+1)+'">×</button></div>';
}
function rowsHtml(id,sets,n){
  var p=refOf(id),ps=p?p.sets:[],t=target(id),h='',i;
  for(i=0;i<n;i++){var q=ps[i]||ps[ps.length-1];h+=rowHtml(i,sets[i],q&&q.kg,t[i]||t[t.length-1]||(q?q.r:''));}return h;
}
function editor(b,id){
  var now=nowOf(id),p=refOf(id),t=target(id),n=Math.max(now?now.sets.length:0,t.length||(p?p.sets.length:3));
  b._saved=JSON.stringify(now);
  /* la nota va plegada; si ya hay una escrita, se ve */
  var open=ui.nota===docId(id)||!!(now&&now.nota);
  b.innerHTML=(p?'<div class="rg-last"><div><span>'+(esc(where(p))||'Última vez')+' · '+lg(p.d)+'</span><b>'+setsTxt(p.sets)+'</b>'+(p.nota?'<span>'+esc(p.nota)+'</span>':'')+'</div><button data-rgcopy="1" aria-label="Copiar estas series">Copiar</button></div>':'')+
   '<div class="rg-cols"><span>Serie</span><span>Peso (kg)</span><span>Reps</span><span></span></div><div class="rg-rows">'+rowsHtml(id,now?now.sets:[],n)+'</div>'+
   '<div class="rg-acts"><button class="addset" data-rgadd="1">Añadir serie</button><button class="addset" data-rgnota="1" aria-expanded="'+open+'" aria-controls="rg-more">'+(now&&now.nota?'Nota':'Añadir nota')+'</button></div>'+
   '<div class="rg-more" id="rg-more"'+(open?'':' hidden')+'><label class="rg-note">Nota<input data-f="nota" autocomplete="off" maxlength="200" placeholder="Opcional"></label>'+
   '<p class="rg-tip">'+(p?'Si solo escribes las repeticiones, se usa el peso en gris.':'Se guarda solo al escribir. En dominadas y fondos, deja el peso vacío o pon el lastre.')+'</p></div>'+
   '<div id="pl-end"></div>';
  b.setAttribute('data-id',id);
  if(now&&now.nota)$('[data-f="nota"]',b).value=now.nota;
  progress(id);
}
/* el mismo ejercicio puede ir en dos sesiones con cargas distintas (multipower y mancuernas): por defecto se compara cada una consigo misma */
function progress(id){
  var b=$('#evo');if(!b.open)return;
  var c=ctx(),h=hist(id),k=ui.metric,two=c&&dias(c.run).filter(function(p){return p.ex.some(function(e){return e.id===id;});}).length>1;
  $$('[data-rgmet]',b).forEach(function(x){x.setAttribute('aria-pressed',x.getAttribute('data-rgmet')===k);});
  $('.rg-scope',b).innerHTML=two?'<label><input type="checkbox" data-rgscope="1"'+(ui.scope==='all'?' checked':'')+'> Incluir las demás sesiones, no solo '+esc(day(c).n)+'</label>':'';
  if(two&&ui.scope!=='all')h=h.filter(function(x){return x.m&&x.s===c.s&&fam(x.run)===fam(c.run);});
  chart($('.plot',b),h.map(function(s){return {d:s.d,v:metric(s,k),t:(s.m?where(s)+': ':'')+setsTxt(s.sets)};}),{unit:MET[k][1],h:200,min:k==='max'?2:4,label:MET[k][0]+' por sesión',empty:'La gráfica aparece con tu primer registro.'});
  $('.rg-hist',b).innerHTML=h.length?'<table><thead><tr><th>Entreno</th><th>Series</th></tr></thead><tbody>'+h.slice(-14).reverse().map(function(s){return '<tr><td><button class="link" data-rggo="'+esc(s.id)+'">'+(esc(where(s))||lg(s.d))+'</button>'+(s.m?'<br><small>'+lg(s.d)+'</small>':'')+'</td><td>'+setsTxt(s.sets)+(s.nota?'<br><small>'+esc(s.nota)+'</small>':'')+'</td></tr>';}).join('')+'</tbody></table>':'';
}
var tm=0,job=null;
function saveNow(){clearTimeout(tm);if(job){var j=job;job=null;j();}}
function queueSave(b){
  var id=b.getAttribute('data-id'),c=ctx(),key=docId(id),d=c?sesDate():ui.date;clearTimeout(tm);
  job=function(){
    var sets=[];$$('.rg-row',b).forEach(function(r){
      var k=$('[data-f="kg"]',r),n=$('[data-f="r"]',r),rr=Math.round(num(n.value)),kg=num(k.value);
      if(!(rr>0&&rr<1000))return;if(isNaN(kg)){kg=num(k.placeholder)||0;if(kg&&document.activeElement!==k)k.value=k.placeholder;}
      sets.push({kg:Math.min(kg,2000),r:rr});
    });
    var path='series/'+key,nota=$('[data-f="nota"]',b).value.trim(),old=clean('series','',raw(path));
    if(!sets.length){if(old)put(path,null);}
    else{var o={d:old?old.d:d,ex:id,sets:sets,nota:nota};if(c){o.run=c.run;o.m=c.m;o.s=c.s;}if(JSON.stringify(o)!==JSON.stringify(old))put(path,o);}
    b._saved=JSON.stringify(clean('series','',raw(path)));
    if(b.getAttribute('data-id')===id&&ui.view!=='home'&&docId(id)===key){heads();foot();progress(id);}
  };
  tm=setTimeout(saveNow,700);
}
/* variante del muñeco que pide el plan */
function planVar(e){var v=e&&e.v||'';return /rodillas/.test(v)?'k':/tobillera/.test(v)?'s':/tibia vertical/.test(v)?'g':'';}
function openSes(c,ex){
  saveNow();ui.view='ses';ui.c=c;ui.m=c.m;ui.sd='';ui.flash='';
  if(!ex){var L=day(c).ex;if(!L.length)return;ex=(L.filter(function(e){return status1(e.id)<2;})[0]||L[0]).id;}
  toEx(ex);
}
function toEx(id){saveNow();ui.ex=id;keep();var c=ctx();api.open(id,c?planVar(planEx(c,id)):'');work();}
function openFree(id,d){saveNow();ui.view='libre';ui.c=null;ui.date=d||today();ui.flash='';toEx(id);}

/* ---- peso corporal ---- */
function trend(p){return p.map(function(x,i){var a=p.slice(Math.max(0,i-2),i+1);return {d:x.d,v:a.reduce(function(s,y){return s+y.v;},0)/a.length};});}
function weight(){
  var a=all('peso').map(function(x){return {d:x.d,v:x.kg};}),tr=trend(a),n=a.length,g=goal(),from=ui.range==='all'?'':plus(today(),-ui.range);
  if(document.activeElement!==$('#pw-date'))if(!$('#pw-date').value)$('#pw-date').value=today();$('#pw-date').max=today();
  if(document.activeElement!==$('#pw-goal'))$('#pw-goal').value=g?nf(g):'';
  var last=a[n-1],nx=last?plus(last.d,3):'',late=last?days(nx,today()):0;
  $('#pw-next').textContent=!last?'Apunta tu primer peso y la gráfica empieza a dibujarse.':late>0?'Te tocaba pesarte el '+lg(nx)+'.':late===0?'Hoy te toca pesarte.':'Siguiente pesaje: '+lg(nx)+'.';
  $('#pw-kg').placeholder=last?nf(last.v):'80,5';
  var v=[],vt=[];a.forEach(function(p,i){if(p.d>=from){v.push(p);vt.push(tr[i]);}});
  var st='';
  if(last){st='<div><b>'+nf(last.v,1)+' kg</b><span>Último, '+ago(last.d)+'</span></div>';
    if(v.length>1){var df=vt[vt.length-1].v-vt[0].v;df=Math.round(df*10)/10;st+='<div><b>'+(df>0?'+':df<0?'−':'')+nf(Math.abs(df),1)+' kg</b><span>Tendencia desde el '+sh(v[0].d)+'</span></div>';}
    if(g){var q=Math.round((last.v-g)*10)/10;st+='<div><b>'+nf(Math.abs(q),1)+' kg</b><span>'+(q>0?'Por encima del objetivo':q<0?'Por debajo del objetivo':'Justo en el objetivo')+'</span></div>';}}
  $('#pw-stats').innerHTML=st;
  $$('[data-rgrange]').forEach(function(c){c.setAttribute('aria-pressed',c.getAttribute('data-rgrange')===ui.range);});
  $('#pw-leg').hidden=v.length<2;
  chart($('#pw-plot'),v,{unit:'kg',trend:vt,goal:g,min:.6,h:260,label:'Evolución del peso corporal',empty:n?'No hay pesajes en este periodo. Elige uno más largo.':'Aún no hay pesajes.'});
  $('#pw-table').innerHTML=n?'<table><thead><tr><th>Fecha</th><th>Peso</th><th></th></tr></thead><tbody>'+a.slice().reverse().map(function(x){return '<tr><td>'+lg(x.d)+'</td><td>'+nf(x.v,2)+' kg</td><td><button class="link" data-pwdel="'+x.d+'" aria-label="Borrar el peso del '+sh(x.d)+'">Borrar</button></td></tr>';}).join('')+'</tbody></table>':'';
}
function saveWeight(e){
  e.preventDefault();var d=$('#pw-date').value,k=num($('#pw-kg').value),m=$('#pw-msg');
  if(!OKD.test(d)||d>today()){m.textContent='Elige una fecha de hoy o anterior.';return;}
  if(!(k>=30&&k<=250)){m.textContent='Escribe el peso en kg, por ejemplo 80,5.';return;}
  k=Math.round(k*100)/100;put('peso/'+d,{d:d,kg:k});$('#pw-kg').value='';$('#pw-date').value=today();m.textContent='Apuntado: '+nf(k)+' kg, '+lg(d)+'.';weight();
}

/* ---- copia de seguridad: un CSV con ; y coma decimal, que Excel en español abre directamente ---- */
var HEAD=['tipo','fecha','ejercicio_id','ejercicio','serie','peso_kg','repeticiones','nota','plan','microciclo','sesion'];
function cell(v){v=String(v);if(/^[=+\-@\t]/.test(v))v="'"+v;return /[";\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
function dec(n){return String(n).replace('.',',');}
function sinId(x){var o=JSON.parse(JSON.stringify(x));delete o.id;return o;}
function toCsv(){
  var nm={},r=[HEAD];api.EX.forEach(function(e){nm[e.id]=e.n;});
  all('peso').forEach(function(p){r.push(['peso corporal',p.d,'','','',dec(p.kg),'','']);});
  all('series').forEach(function(s){s.sets.forEach(function(x,i){r.push(['serie',s.d,s.ex,nm[s.ex]||s.ex,i+1,dec(x.kg),x.r,i?'':s.nota,s.run||'',s.m||'',s.s||'']);});});
  if(goal())r.push(['objetivo','','','','',dec(goal()),'','']);
  all('ajustes').forEach(function(x){var f=/^fin-(\d+)-(\d+)-(\d+)$/.exec(x.id);if(f)r.push(['sesión terminada',x.fin,'','','','','','',f[1],f[2],f[3]]);else if(/^comida-/.test(x.id))r.push(['comidas',x.id.slice(7),'','','','','',['no','a medias','sí'][x.v],'','','']);else if(/^dieta-/.test(x.id))r.push(['dieta',x.id.slice(6),'',x.m.filter(function(m){return m.v;}).length+' de 5 comidas','','','',JSON.stringify(sinId(x)),'','','']);else if(/^(alimento|plato)-/.test(x.id))r.push([x.id.split('-')[0],'','',x.n,'','','',JSON.stringify(sinId(x)),x.id.split('-')[1],'','']);else if(/^rutina-/.test(x.id))r.push(['rutina','','',x.n,'','','',JSON.stringify(sinId(x)),1000+ +x.id.slice(7),'','']);else if(x.id==='activa'){if(x.r)r.push(['rutina en uso','','','','','','','',1000+x.r,'','']);}else if(x.id==='plan')r.push(['plan','','','','','','','',x.run,x.desde,'']);});
  return '\ufeff'+r.map(function(l){return l.map(cell).join(';');}).join('\r\n')+'\r\n';
}
function parse(t){
  t=t.replace(/^\ufeff/,'');var sep=t.split('\n')[0].indexOf(';')>-1?';':',',rows=[],row=[],c='',q=false,i;
  for(i=0;i<t.length;i++){var h=t[i];
    if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++;}else q=false;}else c+=h;}
    else if(h==='"')q=true;else if(h===sep){row.push(c);c='';}else if(h==='\n'){row.push(c);rows.push(row);row=[];c='';}else if(h!=='\r')c+=h;}
  if(c||row.length){row.push(c);rows.push(row);}return rows;
}
function day2iso(s){var m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);return m?m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2):s;}
function fromCsv(t){
  var r=parse(t),o={},n={peso:0,series:0},ids={};if(!r.length||r[0][0]!=='tipo'||r[0][5]!=='peso_kg')return null;
  api.EX.forEach(function(e){ids[e.id]=1;});
  r.slice(1).forEach(function(l){
    var d=day2iso(l[1]||''),kg=num(l[5]||''),pr=int(l[8],1,1899,0),pm=int(l[9],1,pr>1000?199:NM,0),ps=int(l[10],1,pr>1000?99:NS,0),ip=pr&&pm&&ps;
    if(l[0]==='peso corporal'&&OKD.test(d)&&kg>=30&&kg<=250){o['peso/'+d]={d:d,kg:kg};n.peso++;}
    else if(l[0]==='objetivo'&&kg>=30&&kg<=250)o['ajustes/peso']={meta:kg};
    else if(l[0]==='sesión terminada'&&OKD.test(d)&&pm&&ps&&pr)o['ajustes/fin-'+pr+'-'+pm+'-'+ps]={fin:d};
    else if(l[0]==='comidas'&&OKD.test(d)&&['no','a medias','sí'].indexOf(l[7])>-1)o['ajustes/comida-'+d]={v:['no','a medias','sí'].indexOf(l[7])};
    else if(l[0]==='dieta'&&OKD.test(d)){var dj=null;try{dj=cleanDieta(JSON.parse(l[7]));}catch(e){}if(dj)o['ajustes/dieta-'+d]=dj;}
    else if((l[0]==='alimento'||l[0]==='plato')&&pr>0){var aj=null;try{aj=(l[0]==='plato'?cleanPlato:cleanAlim)(JSON.parse(l[7]));}catch(e){}if(aj)o['ajustes/'+l[0]+'-'+pr]=aj;}
    else if(l[0]==='rutina'&&pr>1000){var rj=null;try{rj=cleanRut(JSON.parse(l[7]));}catch(e){}if(rj)o['ajustes/rutina-'+(pr-1000)]=rj;}
    else if(l[0]==='rutina en uso'&&pr>1000)o['ajustes/activa']={r:pr-1000};
    else if(l[0]==='plan'&&pr&&pr<1000&&pm)o['ajustes/plan']={run:pr,desde:pm};
    else if(l[0]==='serie'&&OKD.test(d)&&ids[l[2]]&&num(l[6]||'')>0){var k='series/'+(ip?'p'+pr+'-'+pm+'-'+ps:d)+'_'+l[2];if(!o[k]){o[k]={d:d,ex:l[2],sets:[],nota:''};if(ip){o[k].run=pr;o[k].m=pm;o[k].s=ps;}n.series++;}o[k].sets.push({kg:kg||0,r:Math.round(num(l[6]))});if(l[7])o[k].nota=l[7].replace(/^'(?=[=+\-@\t])/,'').slice(0,200);}
  });
  return {docs:o,n:n};
}
function dlMsg(t){$('#dl-msg').textContent=t;}
function plural(n,a,b){return n+' '+(n===1?a:b);}
function download(){
  saveNow();if(mode==='wait'||mode==='late'){dlMsg('Tus registros aún se están cargando. Prueba en unos segundos.');return;}
  var ns=all('series').length,np=all('peso').length;if(!ns&&!np&&!all('ajustes').length){dlMsg('Todavía no hay nada que descargar.');return;}
  var name='aula-de-fuerza-'+today()+'.csv',csv=toCsv(),ok='Copia lista: '+plural(ns,'ejercicio registrado','ejercicios registrados')+' y '+plural(np,'pesaje','pesajes')+'.';
  if(window.claude&&window.claude.use){
    window.claude.use('downloads').then(function(d){if(!d)throw {code:'unavailable'};return d.save({filename:name,data:csv});}).then(function(){dlMsg(ok);}).catch(function(e){
      dlMsg(e&&e.code==='declined'?'Descarga cancelada.':e&&e.code==='rate_limited'?'Ya hay una descarga pendiente. Espera un momento.':'Desde aquí no se puede descargar. Abre la app en el navegador.');});
    return;
  }
  var f=null;try{f=new File([csv],name,{type:'text/csv'});}catch(e){}
  if(f&&/iPhone|iPad/.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).then(function(){dlMsg(ok);}).catch(function(){dlMsg('Descarga cancelada.');});return;}
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href);},5000);dlMsg(ok);
}
function upload(file){
  if(mode==='wait'||mode==='late'){dlMsg('Tus registros aún se están cargando. Prueba en unos segundos.');return;}
  file.text().then(function(t){
    var r=fromCsv(t);if(!r||!Object.keys(r.docs).length){dlMsg('Ese archivo no es una copia de esta app, o está vacío.');return;}
    for(var k in r.docs){var p=k.split('/'),old=k in pend?pend[k]:base[p[0]][p[1]];if(JSON.stringify(clean(p[0],p[1],old))!==JSON.stringify(clean(p[0],p[1],r.docs[k])))pend[k]=r.docs[k];}
    keep();status();flush();draw();dlMsg('Copia cargada: '+plural(r.n.series,'ejercicio','ejercicios')+' y '+plural(r.n.peso,'pesaje','pesajes')+'. Lo que ya tenías en otras fechas sigue igual.');
  }).catch(function(){dlMsg('No se ha podido leer el archivo.');});
}

/* ---- pintar y eventos ---- */
function draw(soft){
  if(!api.tab)return;var t=api.tab();status();if(t!=='entreno')$('#efab').hidden=true;
  if(t==='inicio'){window.INICIO.draw();return;}
  if(t==='peso'){weight();return;}
  if(t==='dieta'){window.DIETA.draw();return;}
  if(t==='rutinas'||t==='rutina'){window.RUTINAS.draw(soft);return;}
  if(t==='entreno'){if(!(soft&&$('#pl-home [data-plarm]')))home();return;}
  if(t!=='ejercicio'||ui.view==='home')return;
  var b=$('#logbox');
  if(soft&&b.getAttribute('data-id')===ui.ex&&(b.contains(document.activeElement)||job||b._saved===JSON.stringify(nowOf(ui.ex)))){heads();foot();progress(ui.ex);}else work();
}
/* al cerrar el teclado vuelve el muñeco; si tapa la serie que se acaba de escribir, se recoloca */
function untype(r){
  if(document.activeElement&&document.activeElement.matches('#logbox [data-f]'))return;
  document.body.classList.remove('typing');if(!r||!r.isConnected||innerWidth>820)return;
  var y=r.getBoundingClientRect().top-$('#player').getBoundingClientRect().bottom-30;if(y<0)window.scrollBy(0,y);
}
function setDate(d){if(!OKD.test(d))return;saveNow();if(d>today())d=today();
  if(!ctx())ui.date=d;else{var c=ui.c;ui.sd=d;all('series').forEach(function(x){if(x.run===c.run&&x.m===c.m&&x.s===c.s&&x.d!==d){var o=JSON.parse(JSON.stringify(x));delete o.id;o.d=d;put('series/'+x.id,o);}});if(finDate(c))put('ajustes/fin-'+c.run+'-'+c.m+'-'+c.s,{fin:d});}
  work();}
function twice(t,txt){if(t._ok)return true;var o=t.textContent;t._ok=1;t.setAttribute('data-plarm','1');t.textContent=txt;setTimeout(function(){if(t.isConnected){t._ok=0;t.removeAttribute('data-plarm');t.textContent=o;}},5000);return false;}
function click(e){
  var t=e.target.closest('button');if(!t)return;var a=function(n){return t.getAttribute(n);},b=t.closest('.rg-body');
  if(t.id==='dl-btn'){download();return;}if(t.id==='up-btn'){$('#up-file').click();return;}
  if(a('data-plm')){ui.m=+a('data-plm');ui.flash='';home();}
  else if(a('data-pls'))openSes({run:cfg().run,m:ui.m||(cur()||{m:NM}).m,s:+a('data-pls')});
  else if(a('data-go')){api.closeSheet();toEx(a('data-go'));}
  else if(a('data-plback'))api.go('entreno');
  else if(a('data-plfin')){saveNow();var c=ui.c,x=ses(c);if(x.n<x.tot&&!twice(t,'Faltan '+(x.tot-x.n)+'. ¿Terminar ya?'))return;put('ajustes/fin-'+c.run+'-'+c.m+'-'+c.s,{fin:sesDate()});ui.flash=day(c).n+' completado.';api.closeSheet();api.go('entreno');}
  else if(a('data-plopen')){put('ajustes/fin-'+ui.c.run+'-'+ui.c.m+'-'+ui.c.s,null);heads();foot();}
  else if(a('data-pljump')){if(!twice(t,'¿Seguro? Pulsa otra vez para cambiar'))return;put('ajustes/plan',{run:planCfg().run,desde:+a('data-pljump')});home();}
  else if(a('data-plnew')){if(!twice(t,'¿Seguro? Lo anterior se conserva en tu historial'))return;put('ajustes/plan',{run:planCfg().run+1,desde:1});ui.m=0;home();window.scrollTo(0,0);}
  else if(a('data-plfree'))api.sheet('libre');
  else if(a('data-rgadd')){var r=$$('.rg-row',b),l=r[r.length-1],kg=l?num($('[data-f="kg"]',l).value||$('[data-f="kg"]',l).placeholder)||0:undefined;$('.rg-rows',b).insertAdjacentHTML('beforeend',rowHtml(r.length,null,kg,l?$('[data-f="r"]',l).placeholder:''));}
  else if(a('data-rgx')){var row=t.closest('.rg-row');row.remove();$$('.rg-row',b).forEach(function(x,i){x.firstChild.textContent=i+1;});queueSave(b);}
  else if(a('data-rgnota')){var mo=$('#rg-more'),on=mo.hidden;MOV.muestra(mo,on);t.setAttribute('aria-expanded',on);ui.nota=on?docId(ui.ex):'';}
  else if(a('data-rgcopy')){var p=refOf(ui.ex);$('.rg-rows',b).innerHTML=rowsHtml(ui.ex,p.sets,Math.max(p.sets.length,target(ui.ex).length));queueSave(b);}
  else if(a('data-rgmet')){ui.metric=a('data-rgmet');keep();progress(ui.ex);}
  else if(a('data-rggo')){var g=hist(ui.ex).filter(function(x){return x.id===a('data-rggo');})[0];if(!g)return;if(g.m)openSes({run:g.run,m:g.m,s:g.s},g.ex);else openFree(g.ex,g.d);}
  else if(a('data-rgrange')){ui.range=a('data-rgrange');keep();weight();}
  else if(a('data-pwdel')){if(t.textContent==='Borrar'){t.textContent='¿Seguro? Borrar';t.style.color='var(--bad)';}else{put('peso/'+a('data-pwdel'),null);weight();}}
}
window.REG={
  init:function(o){
    api=o;var v=$('#logbox'),ty=0;document.addEventListener('click',click);
    v.addEventListener('input',function(){queueSave(v);});
    /* evolución: una fila del desplegable; solo se dibuja cuando está abierta */
    var ev=$('#evo');$('#evo-met').innerHTML=Object.keys(MET).map(function(k){return '<button class="chip" data-rgmet="'+k+'">'+MET[k][0]+'</button>';}).join('');ev.open=ui.evo;
    ev.addEventListener('toggle',function(){ui.evo=ev.open;keep();if(ev.open&&ui.ex)progress(ui.ex);});
    ev.addEventListener('input',function(e){if(e.target.hasAttribute('data-rgscope')){ui.scope=e.target.checked?'all':'ses';progress(ui.ex);}});
    /* un poco después: guardar repinta, y si la página se mueve durante el toque, el toque se pierde */
    v.addEventListener('focusout',function(e){if(job){clearTimeout(tm);tm=setTimeout(saveNow,300);}var r=e.target.closest('.rg-row');clearTimeout(ty);ty=setTimeout(function(){untype(r);},400);});
    v.addEventListener('focusin',function(e){if(e.target.matches('[data-f]')){clearTimeout(ty);document.body.classList.add('typing');}});
    $('#rg-date').addEventListener('change',function(){setDate(this.value);});
    $('#pw-form').addEventListener('submit',saveWeight);
    $('#up-file').addEventListener('change',function(){if(this.files[0])upload(this.files[0]);this.value='';});
    $('#pw-goal').addEventListener('change',function(){var g=num(this.value);put('ajustes/peso',{meta:g>=30&&g<=250?Math.round(g*10)/10:0});weight();});
    window.addEventListener('pagehide',saveNow);
    var rz=0,w0=innerWidth;window.addEventListener('resize',function(){if(innerWidth===w0)return;w0=innerWidth;clearTimeout(rz);rz=setTimeout(function(){draw(true);},150);});
    connect();
  },
  draw:draw,pending:function(){saveNow();return Object.keys(pend).length;},mode:function(){return ui.view==='home'?'':ui.view;},
  /* al salir del ejercicio se cierra el entreno abierto; todo lo apuntado ya está guardado */
  leave:function(){if(ui.view==='home')return;saveNow();document.body.classList.remove('typing');ui.view='home';ui.c=null;ui.ex='';keep();},
  resume:function(){var l=last;if(!l||!exName(l.ex))return '';var c=l.c;if(l.view==='ses'&&c&&(c.run>1000||PL[c.s-1])&&planEx(c,l.ex)){ui.view='ses';ui.c={run:+c.run,m:+c.m,s:+c.s};ui.m=ui.c.m;}else if(l.view==='libre'&&OKD.test(l.date)){ui.view='libre';ui.date=l.date;}else return '';ui.ex=l.ex;return l.ex;},
  title:function(){return day(ui.c).n;},
  sheet:function(){var c=ui.c;return day(c).ex.map(function(e,i){var k=status1(e.id);return '<li><button class="pick" data-go="'+e.id+'" aria-pressed="'+(e.id===ui.ex)+'"><span class="no'+(k===2?' ok':'')+'">'+(k===2?'✓':i+1)+'</span><span>'+exName(e.id).n+'<small>'+specTxt(spec(e,c.m))+'</small></span></button></li>';}).join('');},
  sheetEnd:function(){var x=ses(ui.c);return x.fin?'':finBtn(x,esc(day(ui.c).n));},
  /* otro ejercicio con el registro abierto; false si no es de este entreno */
  go:function(id){if(ui.view==='ses'&&!planEx(ui.c,id))return false;if(ui.view==='libre')return false;toEx(id);return true;},
  free:function(id){openFree(id);},start:function(c){openSes(c);},
  /* lo que necesita la pantalla de inicio */
  kit:{esc:esc,day:day,dias:dias,fam:fam,mName:mName,mShort:mShort,rutName:rutName,all:all,ses:ses,cur:cur,plan:cfg,micro:microDone,goal:goal,put:put,nf:nf,ago:ago,dt:dt,plus:plus,days:days,today:today,ex:exName},
  /* rutinas propias */
  rut:{
    list:function(){return all('ajustes').filter(function(x){return /^rutina-/.test(x.id)&&!x.del;}).map(function(x){x.k=+x.id.slice(7);return x;}).sort(function(a,b){return a.k-b.k;});},
    get:rut,active:rutActiva,twice:twice,esc:esc,name:rutName,
    next:function(){var m=0;all('ajustes').forEach(function(x){if(/^rutina-/.test(x.id))m=Math.max(m,+x.id.slice(7));});return m+1;},
    save:function(n,o){
      var c=clean('ajustes','rutina-'+n,o);if(!c)return;
      /* los días ya hechos de la vuelta en curso se cierran antes de cambiar la rutina, para que no vuelvan a salir pendientes */
      if(rut(n)){var L=all('series'),m=lastM(1000+n,L);dias(1000+n).forEach(function(d){var k={run:1000+n,m:m,s:d.k},x=ses(k,L);if(x.done&&!x.fin)put('ajustes/fin-'+k.run+'-'+m+'-'+d.k,{fin:x.d||today()});});}
      if(JSON.stringify(c)!==JSON.stringify(rut(n)))put('ajustes/rutina-'+n,c);
    },
    use:function(n){if(n!==rutActiva())put('ajustes/activa',{r:n});ui.m=0;ui.flash='';},
    /* se marca como borrada, no se elimina: así su historial conserva los nombres */
    remove:function(n){var r=rut(n);if(rutActiva()===n)put('ajustes/activa',{r:0});if(r){r.del=true;put('ajustes/rutina-'+n,r);}ui.m=0;}
  }
};
})();
