/* Registro de series por ejercicio y de peso corporal.
   Base de datos del artefacto (solo el dueño lee y escribe):
     peso/<fecha>            {d, kg}
     series/<fecha>_<ej>     {d, ex, sets:[{kg,r}], nota}
     ajustes/peso            {meta}
   Lo que aún no se ha podido enviar queda en localStorage y se reintenta. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s);},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var KEY='aula-fuerza-pend-v1',COLS=['peso','series','ajustes'];
var base={peso:{},series:{},ajustes:{}},pend={},db=null,mode='wait',busy=false,api={},ready={};
var ui={sec:'entreno',date:today(),day:'pull',ex:'',metric:'max',range:'90'};
try{pend=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){pend={};}
try{var u0=JSON.parse(localStorage.getItem(KEY+'-ui')||'null');if(u0){ui.sec=u0.sec||ui.sec;ui.day=u0.day||ui.day;ui.range=u0.range||ui.range;ui.metric=u0.metric||ui.metric;}}catch(e){}
function keep(){try{localStorage.setItem(KEY,JSON.stringify(pend));localStorage.setItem(KEY+'-ui',JSON.stringify({sec:ui.sec,day:ui.day,range:ui.range,metric:ui.metric}));}catch(e){}}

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
  if(col==='ajustes')return {meta:+o.meta>0?+o.meta:0};
  if(!OKD.test(o.d)||!Array.isArray(o.sets))return null;
  var s=o.sets.map(function(x){return {kg:+(x&&x.kg)||0,r:+(x&&x.r)||0};}).filter(function(x){return x.r>0;});
  return s.length?{d:o.d,ex:String(o.ex),sets:s,nota:typeof o.nota==='string'?o.nota:''}:null;
}
function all(col){
  var o={},k;for(k in base[col])o[k]=base[col][k];
  for(k in pend){var p=k.split('/');if(p[0]===col){if(pend[k])o[p[1]]=pend[k];else delete o[p[1]];}}
  return Object.keys(o).map(function(id){return clean(col,id,o[id]);}).filter(Boolean).sort(function(a,b){return a.d<b.d?-1:1;});
}
function hist(ex){return all('series').filter(function(s){return s.ex===ex;});}
function sessionOf(ex,d){return hist(ex).filter(function(s){return s.d===d;})[0];}
function lastBefore(ex,d){var h=hist(ex).filter(function(s){return s.d<d;});return h[h.length-1];}
function goal(){var o='ajustes/peso' in pend?pend['ajustes/peso']:base.ajustes.peso;return o&&+o.meta>0?+o.meta:0;}
function put(path,data){pend[path]=data;keep();status();flush();}
function flush(){
  if(!db||busy||mode==='ro')return;var k=Object.keys(pend)[0];if(!k)return;
  busy=true;var v=pend[k],sent=JSON.stringify(v),ref=db.doc(k);
  (v?ref.set(JSON.parse(sent)):ref.delete()).then(function(){
    busy=false;var p=k.split('/');if(JSON.stringify(pend[k])===sent){delete pend[k];if(v)base[p[0]][p[1]]=v;else delete base[p[0]][p[1]];keep();}
    if(mode==='retry')mode='ok';status();flush();
  }).catch(function(e){
    busy=false;var c=e&&e.code;
    if(c==='invalid_argument')mode='ro';else if(c==='quota_exceeded')mode='full';else{mode='retry';setTimeout(flush,15000+Math.random()*4000);}
    status();
  });
}
function status(){
  var n=Object.keys(pend).length,el=$('#rg-status');if(!el)return;
  var t={wait:'Cargando tus registros…',ok:n?'Guardando…':'Todo guardado',retry:'Sin conexión. Queda guardado en este dispositivo y se enviará solo.',
    local:'Guardado solo en este dispositivo. Descarga una copia de vez en cuando.',ro:'Solo el dueño de la app puede guardar registros en ella.',
    full:'No queda espacio para guardar más registros.',late:'Está tardando en cargar. Puedes anotar: se enviará cuando responda.'}[mode];
  el.textContent=t;el.className='rg-status'+(mode==='ok'?' ok':mode==='wait'||mode==='local'?'':' warn');
}
function connect(){
  status();var timer=setTimeout(function(){if(mode==='wait'){mode='late';status();draw();}},10000);
  var use=window.claude&&window.claude.use?window.claude.use('db'):Promise.resolve(null);
  Promise.resolve(use).catch(function(){return null;}).then(function(x){
    db=x;if(!db){clearTimeout(timer);mode='local';status();draw();return;}
    COLS.forEach(function(c){
      db.collection(c).onSnapshot(function(s){
        var o={};s.docs.forEach(function(d){o[d.id]=d.data();});base[c]=o;
        if(!s.metadata.fromCache){ready[c]=1;if(COLS.every(function(k){return ready[k];})){clearTimeout(timer);if(mode==='wait'||mode==='late')mode='ok';flush();}}
        status();draw(true);
      },function(){clearTimeout(timer);mode='retry';status();draw();});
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

/* ---- entreno ---- */
function setsTxt(s){
  var g=[];s.forEach(function(x){var l=g[g.length-1];if(l&&l.kg===x.kg)l.r.push(x.r);else g.push({kg:x.kg,r:[x.r]});});
  return g.map(function(x){return (x.kg?nf(x.kg)+' kg':'Sin peso')+' × '+x.r.join(', ');}).join(' · ');
}
function planSets(ex){if(!ex.plan.length)return 3;var n=0,m=ex.plan[0][1].match(/\d+×/g)||[];m.forEach(function(x){n+=parseInt(x,10);});return Math.max(1,Math.min(10,n||3));}
var MET={max:['Peso máximo','kg'],reps:['Repeticiones totales','reps'],vol:['Volumen','kg']};
function metric(s,k){return k==='max'?Math.max.apply(0,s.sets.map(function(x){return x.kg;})):s.sets.reduce(function(a,x){return a+(k==='reps'?x.r:x.kg*x.r);},0);}
function list(){
  var exs=api.EX.filter(function(e){return e.d===ui.day;});
  $('#rg-days').innerHTML=Object.keys(api.DAYS).map(function(k){return '<button class="chip" data-rgday="'+k+'" aria-pressed="'+(k===ui.day)+'">'+api.DAYS[k]+'</button>';}).join('');
  $('#rg-date').value=ui.date;$('#rg-date').max=today();$('#rg-next').disabled=ui.date>=today();$('#rg-dlabel').textContent=ui.date===today()?'Hoy':lg(ui.date);
  $('#rg-list').innerHTML=exs.map(function(e){return '<li class="rg-item" data-id="'+e.id+'"><button class="rg-head" data-rgex="'+e.id+'" aria-expanded="false"><span><b>'+e.n+'</b><small></small></span><i></i></button><div class="rg-body" hidden></div></li>';}).join('');
  heads();if(ui.ex)expand(ui.ex);
}
function heads(){
  $$('#rg-list .rg-item').forEach(function(li){
    var id=li.getAttribute('data-id'),now=sessionOf(id,ui.date),p=lastBefore(id,ui.date);
    $('small',li).textContent=now?setsTxt(now.sets):(p?'Última vez, '+ago(p.d)+': '+setsTxt(p.sets):'Sin registros');
    li.classList.toggle('done',!!now);$('.rg-head i',li).textContent=now?'Hecho':'';
  });
}
function expand(id){
  $$('#rg-list .rg-item').forEach(function(li){
    var on=li.getAttribute('data-id')===id;$('.rg-head',li).setAttribute('aria-expanded',on);var b=$('.rg-body',li);b.hidden=!on;b.innerHTML='';if(on)editor(b,id);
  });
}
function rowHtml(i,s,p){
  return '<div class="rg-row"><span>'+(i+1)+'</span><input inputmode="decimal" autocomplete="off" data-f="kg" aria-label="Peso de la serie '+(i+1)+' en kg" value="'+(s?nf(s.kg).replace(/\./g,''):'')+'" placeholder="'+(p?nf(p.kg).replace(/\./g,''):'0')+'">'+
   '<input inputmode="numeric" autocomplete="off" data-f="r" aria-label="Repeticiones de la serie '+(i+1)+'" value="'+(s?s.r:'')+'" placeholder="'+(p?p.r:'')+'"><button class="rg-x" data-rgx="1" aria-label="Quitar la serie '+(i+1)+'">×</button></div>';
}
function editor(b,id){
  var ex=api.EX.filter(function(e){return e.id===id;})[0],now=sessionOf(id,ui.date),p=lastBefore(id,ui.date),ps=p?p.sets:[],n=now?now.sets.length:(ps.length||planSets(ex)),h='',i;
  for(i=0;i<n;i++)h+=rowHtml(i,now&&now.sets[i],ps[i]||ps[ps.length-1]);
  b.innerHTML=(ex.plan.length?'<p class="rg-plan">'+ex.plan.map(function(x){return x[0]+': '+x[1];}).join('<br>')+'</p>':'')+
   '<div class="rg-cols"><span>Serie</span><span>Peso (kg)</span><span>Reps</span><span></span></div><div class="rg-rows">'+h+'</div>'+
   '<div class="rg-acts"><button class="btn" data-rgadd="1">Añadir serie</button>'+(p?'<button class="btn" data-rgcopy="1">Copiar la última vez</button>':'')+'</div>'+
   '<p class="rg-tip">'+(p?'En gris, lo de la última vez. Si solo escribes las repeticiones, se usa ese peso.':'Se guarda solo al escribir. En dominadas y fondos, deja el peso vacío o pon el lastre.')+'</p>'+
   '<label class="rg-note">Nota<input data-f="nota" autocomplete="off" maxlength="200" placeholder="Opcional"></label>'+
   '<div class="rg-prog"><div class="chips">'+Object.keys(MET).map(function(k){return '<button class="chip" data-rgmet="'+k+'" aria-pressed="'+(k===ui.metric)+'">'+MET[k][0]+'</button>';}).join('')+'</div><div class="plot"></div><div class="rg-hist"></div></div>'+
   '<button class="link" data-rgtec="'+id+'">Ver técnica y animación</button>';
  if(now&&now.nota)$('[data-f="nota"]',b).value=now.nota;
  progress(b,id);
}
function progress(b,id){
  var h=hist(id),k=ui.metric;$$('[data-rgmet]',b).forEach(function(c){c.setAttribute('aria-pressed',c.getAttribute('data-rgmet')===k);});
  chart($('.plot',b),h.map(function(s){return {d:s.d,v:metric(s,k),t:setsTxt(s.sets)};}),{unit:MET[k][1],h:200,min:k==='max'?2:4,label:MET[k][0]+' por sesión',empty:'La gráfica aparece con tu primer registro.'});
  $('.rg-hist',b).innerHTML=h.length?'<table><thead><tr><th>Fecha</th><th>Series</th></tr></thead><tbody>'+h.slice(-12).reverse().map(function(s){return '<tr><td><button class="link" data-rggo="'+s.d+'">'+sh(s.d)+'</button></td><td>'+setsTxt(s.sets)+(s.nota?'<br><small>'+esc(s.nota)+'</small>':'')+'</td></tr>';}).join('')+'</tbody></table>':'';
}
var tm=0,job=null;
function saveNow(){clearTimeout(tm);if(job){var j=job;job=null;j();}}
function queueSave(b){
  var id=b.parentNode.getAttribute('data-id'),d=ui.date;clearTimeout(tm);
  job=function(){
    var sets=[];$$('.rg-row',b).forEach(function(r){
      var k=$('[data-f="kg"]',r),n=$('[data-f="r"]',r),rr=Math.round(num(n.value)),kg=num(k.value);
      if(!(rr>0&&rr<1000))return;if(isNaN(kg)){kg=num(k.placeholder)||0;if(kg&&document.activeElement!==k)k.value=k.placeholder;}
      sets.push({kg:Math.min(kg,2000),r:rr});
    });
    var path='series/'+d+'_'+id,nota=$('[data-f="nota"]',b).value.trim(),old=sessionOf(id,d);
    if(!sets.length){if(old)put(path,null);}
    else{var o={d:d,ex:id,sets:sets,nota:nota};if(JSON.stringify(o)!==JSON.stringify(old))put(path,o);}
    heads();if(b.isConnected&&ui.date===d)progress(b,id);
  };
  tm=setTimeout(saveNow,700);
}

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
var HEAD=['tipo','fecha','ejercicio_id','ejercicio','serie','peso_kg','repeticiones','nota'];
function cell(v){v=String(v);if(/^[=+\-@\t]/.test(v))v="'"+v;return /[";\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
function dec(n){return String(n).replace('.',',');}
function toCsv(){
  var nm={},r=[HEAD];api.EX.forEach(function(e){nm[e.id]=e.n;});
  all('peso').forEach(function(p){r.push(['peso corporal',p.d,'','','',dec(p.kg),'','']);});
  all('series').forEach(function(s){s.sets.forEach(function(x,i){r.push(['serie',s.d,s.ex,nm[s.ex]||s.ex,i+1,dec(x.kg),x.r,i?'':s.nota]);});});
  if(goal())r.push(['objetivo','','','','',dec(goal()),'','']);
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
    var d=day2iso(l[1]||''),kg=num(l[5]||'');
    if(l[0]==='peso corporal'&&OKD.test(d)&&kg>=30&&kg<=250){o['peso/'+d]={d:d,kg:kg};n.peso++;}
    else if(l[0]==='objetivo'&&kg>=30&&kg<=250)o['ajustes/peso']={meta:kg};
    else if(l[0]==='serie'&&OKD.test(d)&&ids[l[2]]&&num(l[6]||'')>0){var k='series/'+d+'_'+l[2];if(!o[k]){o[k]={d:d,ex:l[2],sets:[],nota:''};n.series++;}o[k].sets.push({kg:kg||0,r:Math.round(num(l[6]))});if(l[7])o[k].nota=l[7].replace(/^'(?=[=+\-@\t])/,'').slice(0,200);}
  });
  return {docs:o,n:n};
}
function dlMsg(t){$('#dl-msg').textContent=t;}
function plural(n,a,b){return n+' '+(n===1?a:b);}
function download(){
  saveNow();if(mode==='wait'||mode==='late'){dlMsg('Tus registros aún se están cargando. Prueba en unos segundos.');return;}
  var ns=all('series').length,np=all('peso').length;if(!ns&&!np){dlMsg('Todavía no hay nada que descargar.');return;}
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
function visible(){return !$('#v-registro').hidden;}
function draw(soft){
  if(!visible())return;
  $('#rg-ent').hidden=ui.sec!=='entreno';$('#rg-pw').hidden=ui.sec!=='peso';$$('[data-rgsec]').forEach(function(c){c.setAttribute('aria-pressed',c.getAttribute('data-rgsec')===ui.sec);});
  if(ui.sec==='peso'){weight();return;}
  var b=$('.rg-body:not([hidden])');
  if(soft&&b&&(b.contains(document.activeElement)||job)){heads();progress(b,ui.ex);}else list();
}
function setDate(d){if(!OKD.test(d))return;saveNow();ui.date=d>today()?today():d;list();}
function click(e){
  var t=e.target.closest('button');if(!t)return;var a=function(n){return t.getAttribute(n);},b=t.closest('.rg-body');
  if(t.id==='dl-btn'){download();return;}if(t.id==='up-btn'){$('#up-file').click();return;}
  if(a('data-rgsec')){saveNow();ui.sec=a('data-rgsec');keep();draw();}
  else if(a('data-rgday')){saveNow();ui.day=a('data-rgday');ui.ex='';keep();list();}
  else if(a('data-rgex')){saveNow();var id=a('data-rgex');ui.ex=ui.ex===id?'':id;expand(ui.ex);}
  else if(t.id==='rg-prev')setDate(plus(ui.date,-1));
  else if(t.id==='rg-next')setDate(plus(ui.date,1));
  else if(a('data-rgadd')){var r=$$('.rg-row',b),l=r[r.length-1],pl=l?{kg:num($('[data-f="kg"]',l).value||$('[data-f="kg"]',l).placeholder)||0,r:$('[data-f="r"]',l).placeholder}:null;$('.rg-rows',b).insertAdjacentHTML('beforeend',rowHtml(r.length,null,pl));}
  else if(a('data-rgx')){var row=t.closest('.rg-row');row.remove();$$('.rg-row',b).forEach(function(x,i){x.firstChild.textContent=i+1;});queueSave(b);}
  else if(a('data-rgcopy')){var p=lastBefore(ui.ex,ui.date);$('.rg-rows',b).innerHTML=p.sets.map(function(s,i){return rowHtml(i,s,s);}).join('');queueSave(b);}
  else if(a('data-rgmet')){ui.metric=a('data-rgmet');keep();progress(b,ui.ex);}
  else if(a('data-rggo'))setDate(a('data-rggo'));
  else if(a('data-rgtec')){saveNow();api.openEx(a('data-rgtec'));}
  else if(a('data-rgrange')){ui.range=a('data-rgrange');keep();weight();}
  else if(a('data-pwdel')){if(t.textContent==='Borrar'){t.textContent='¿Seguro? Borrar';t.style.color='var(--bad)';}else{put('peso/'+a('data-pwdel'),null);weight();}}
}
window.REG={
  init:function(o){
    api=o;var v=$('#v-registro');v.addEventListener('click',click);
    v.addEventListener('input',function(e){var b=e.target.closest('.rg-body');if(b)queueSave(b);});
    v.addEventListener('focusout',function(e){if(e.target.closest('.rg-body'))saveNow();});
    $('#rg-date').addEventListener('change',function(){setDate(this.value);});
    $('#pw-form').addEventListener('submit',saveWeight);
    $('#up-file').addEventListener('change',function(){if(this.files[0])upload(this.files[0]);this.value='';});
    $('#pw-goal').addEventListener('change',function(){var g=num(this.value);put('ajustes/peso',{meta:g>=30&&g<=250?Math.round(g*10)/10:0});weight();});
    window.addEventListener('pagehide',saveNow);
    var rz=0,w0=innerWidth;window.addEventListener('resize',function(){if(innerWidth===w0)return;w0=innerWidth;clearTimeout(rz);rz=setTimeout(function(){draw(true);},150);});
    connect();
  },
  show:function(){draw();},hide:saveNow,
  open:function(id,day){ui.sec='entreno';ui.day=day;ui.ex=id;ui.date=today();keep();}
};
})();
