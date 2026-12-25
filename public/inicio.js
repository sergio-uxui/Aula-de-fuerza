/* Inicio: resumen del entrenamiento. Todo sale de lo ya registrado (REG.kit); aquí solo se calcula y se pinta.
   Fuerza: máximo estimado a una repetición (Epley) de la mejor serie, comparando cada ejercicio con el mismo entreno
   del microciclo anterior. La descarga no cuenta. */
(function(){
'use strict';
var K=null,W=[1,2,4,5],BW={dominada:1,fondos:1},TOPE=25;
var MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],DN=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
function wd(d){return K.dt(d).getDay();}
function monday(d){return K.plus(d,-((wd(d)+6)%7));}
function e1(x,bw){ /* mejor serie; en dominadas y fondos el peso es el cuerpo más el lastre */
  var b=null;x.sets.forEach(function(s){var kg=s.kg+(BW[x.ex]?bw:0);if(!(kg>0))return;var v=kg*(1+Math.min(s.r,20)/30);if(!b||v>b.v)b={v:v,s:s};});return b;
}
function avg(a){return a.reduce(function(p,c){return p+c;},0)/a.length;}
/* ---- cálculos ---- */
function calc(today){
  var S=K.all('series'),P=K.all('peso').filter(function(p){return p.d<=today;}),A=K.all('ajustes'),g=K.plan(),o={},bw=P.length?avg(P.slice(-3).map(function(p){return p.kg;})):80;
  /* semana natural: cuenta los días con algo apuntado */
  var dias={};S.forEach(function(x){dias[x.d]=1;});A.forEach(function(x){if(x.fin&&!S.some(function(s){return 'fin-'+s.run+'-'+s.m+'-'+s.s===x.id;}))dias[x.fin]=1;});
  var L=Object.keys(dias).sort(),mon=monday(today);
  function n(m){var c=0;for(var i=0;i<7;i++)if(dias[K.plus(m,i)])c++;return c;}
  o.dias=dias;o.mon=mon;o.sem=n(mon);o.hoy=!!dias[today];
  o.reg=null;if(L.length){var w=monday(L[0]),ok=0,tot=0,r=[];for(;w<=mon;w=K.plus(w,7)){var c=n(w)>=W.length;if(c||(w!==mon&&w!==monday(L[0])))r.push(c);}r=r.slice(-12);r.forEach(function(c){tot++;if(c)ok++;});if(tot>1)o.reg={ok:ok,tot:tot};}
  /* fuerza */
  function ord(x){return x.run*1000+x.m;}
  function desc(x){return x.run<1000&&x.m===7;}
  var F=S.filter(function(x){return x.m&&!desc(x);}),by={};
  F.forEach(function(x){var k=K.fam(x.run)+'_'+x.s+'_'+x.ex;(by[k]=by[k]||[]).push(x);});
  var mic={};
  Object.keys(by).forEach(function(k){
    var a=by[k].sort(function(p,q){return ord(p)-ord(q);});
    for(var i=1;i<a.length;i++){var u=e1(a[i],bw),v=e1(a[i-1],bw);if(!u||!v)continue;var pc=(u.v/v.v-1)*100;(mic[ord(a[i])]=mic[ord(a[i])]||[]).push({ex:a[i].ex,s:a[i].s,run:a[i].run,pc:pc});}
  });
  var ms=Object.keys(mic).map(Number).sort(function(a,b){return a-b;}).filter(function(m){return Math.floor(m/1000)===g.run;});
  function media(l){return avg(l.map(function(x){return Math.max(-TOPE,Math.min(TOPE,x.pc));}));}
  if(ms.length){
    /* con muy pocos ejercicios el dato baila: mientras tanto se enseña el microciclo anterior */
    var m=ms[ms.length-1];if(mic[m].length<4&&ms.length>1)m=ms[ms.length-2];
    var l=mic[m].slice().sort(function(a,b){return b.pc-a.pc;}),acc=1;ms.forEach(function(q){if(q<=m)acc*=1+media(mic[q])/100;});
    o.fza={m:m%1000,pc:media(l),l:l,up:l.filter(function(x){return x.pc>.5;}).length,dn:l.filter(function(x){return x.pc<-.5;}).length,acc:(acc-1)*100,n:ms.filter(function(q){return q<=m;}).length};
  }
  /* última mejor marca: supera todo lo anterior del mismo ejercicio en el mismo entreno */
  var best={},pr=null;
  S.slice().sort(function(a,b){return a.d<b.d?-1:a.d>b.d?1:0;}).forEach(function(x){
    var k=K.fam(x.run||0)+'_'+(x.s||0)+'_'+x.ex,u=e1(x,bw);if(!u)return;var b=best[k];
    if(b&&u.v>b.v*1.001){var up=(u.v/b.v-1)*100;if(up<60&&(!pr||x.d>pr.d||up>pr.up))pr={ex:x.ex,s:x.s,set:u.s,d:x.d,antes:b.s,up:up};}
    if(!b||u.v>b.v)best[k]=u;});
  if(pr&&K.days(pr.d,today)<=28)o.pr=pr;
  /* peso: recta por los pesajes de las últimas 4 semanas */
  if(P.length){
    var q=P.filter(function(p){return K.days(p.d,today)<=28;}),z=P[P.length-1];o.kg={n:P.length,d:z.d,kg:z.kg,meta:K.goal(),faltan:Math.max(0,4-q.length)};
    if(q.length>=4&&K.days(q[0].d,q[q.length-1].d)>=9){
      var X=q.map(function(p){return K.days(q[0].d,p.d);}),Y=q.map(function(p){return p.kg;}),mx=avg(X),my=avg(Y),sxy=0,sxx=0;X.forEach(function(x,i){sxy+=(x-mx)*(Y[i]-my);sxx+=(x-mx)*(x-mx);});
      var b=sxy/sxx,now=my+b*(X[X.length-1]-mx);o.kg.sem=b*7;o.kg.now=now;
      if(o.kg.meta){var df=o.kg.meta-now,wk=df/(b*7);if(Math.abs(df)<.3)o.kg.llega=true;else if(Math.abs(b*7)>=.1&&wk>0&&wk<=52)o.kg.eta=K.plus(z.d,Math.round(wk*7));}
    }
  }
  /* fuerza y peso juntos, desde que empezó el plan */
  var F1=F.filter(function(x){return x.run===g.run;}).map(function(x){return x.d;}).sort()[0];
  if(o.fza&&F1){var R=P.filter(function(p){return p.d>=K.plus(F1,-7);});if(R.length>=5&&K.days(R[0].d,R[R.length-1].d)>=14)o.duo={kg:avg(R.slice(-3).map(function(p){return p.kg;}))-avg(R.slice(0,2).map(function(p){return p.kg;})),pc:o.fza.acc};}
  /* plan */
  var done=0,tot=0;if(!g.rut)for(var i=g.desde;i<=7;i++){tot+=8;done+=K.micro(g.run,i,S);}o.plan={done:done,tot:tot,run:g.run,rut:g.rut};
  var c0=K.cur();o.next=c0;if(c0){var ss=K.ses(c0,S);if(g.rut){o.plan.m=c0.m;o.plan.done=K.micro(g.run,c0.m,S);o.plan.tot=K.dias(g.run).length;}o.next={run:c0.run,m:c0.m,s:c0.s,n:ss.n,tot:ss.tot,med:ss.n>0&&ss.d===today};if(!g.rut)o.plan.fin=K.plus(today,Math.ceil((tot-done)/W.length*7));}
  /* comidas del fin de semana: de viernes a domingo; el lunes aún se puede completar */
  var C={};A.forEach(function(x){if(/^comida-/.test(x.id))C[x.id.slice(7)]=x.v;});
  var dw=wd(today),fri=dw===1?K.plus(today,-3):K.plus(mon,4);o.com={ver:dw===0||dw===1||dw===5||dw===6,d:[0,1,2].map(function(i){var d=K.plus(fri,i);return {d:d,v:C[d],on:d<=today};}),dw:dw};
  var past=Object.keys(C).filter(function(d){return d<fri&&K.days(d,today)<=31;});if(past.length>=3)o.com.antes={si:past.filter(function(d){return C[d]===2;}).length,tot:past.length};
  return o;
}
/* ---- pantalla ---- */
var sel='',abierto=false;
function sg(x,k){var r=Math.round(x*10)/10;return (r>0?'+':r<0?'−':'')+K.nf(Math.abs(r),k===undefined?1:k);}
function cuando(d){var n=K.dt(d);return (n.getDate()<=10?'principios':n.getDate()<=20?'mediados':'finales')+' de '+MES[n.getMonth()]+(n.getFullYear()!==new Date().getFullYear()&&K.days(K.today(),d)>330?' de '+n.getFullYear():'');}
function setTxt(ex,s){return (s.kg?(BW[ex]?'+':'')+K.nf(s.kg)+' kg':'Sin lastre')+' × '+s.r;}
function sigDia(t){for(var i=1;i<8;i++){var d=K.plus(t,i);if(W.indexOf(wd(d))>-1)return i===1?'mañana':'el '+DN[wd(d)];}}
function draw(){
  var box=document.querySelector('#in-home');if(!box)return;K=window.REG.kit;var t=K.today(),o=calc(t),h='';
  /* 1. hoy */
  var x=o.next;
  if(!x)h+='<div class="ficha in-hoy"><p class="in-k">Plan terminado</p><h3>'+o.plan.tot+' entrenos hechos</h3><button class="btn block" data-goto="entreno">Ver el plan</button></div>';
  else{
    var nm=K.esc(K.day(x).n),mi=K.mName(x.run,x.m),des=W.indexOf(wd(t))<0,hecho=o.hoy&&!x.med,go='<button class="btn '+(hecho||(des&&!x.n)?'':'pri ')+'block" data-inses="1">'+(x.n?'Seguir con ':hecho||des?'Adelantar ':'Empezar ')+nm+'</button>';
    h+='<div class="ficha in-hoy"><p class="in-k">'+(x.med?'A medias':hecho?'Hoy ya has entrenado. Siguiente:':x.n?'Tienes uno a medias':des?'Hoy toca descanso. Siguiente:':'Hoy toca')+'</p><h3>'+nm+'</h3><p class="in-s">'+mi+' · '+(x.n?x.n+' de '+x.tot+' ejercicios':x.tot+' ejercicios')+((hecho||des)&&!x.n?' · '+sigDia(t):'')+'</p>'+go+'</div>';
  }
  /* 2. semana */
  h+='<div class="ficha"><div class="in-top"><h4>Tu semana</h4><b>'+o.sem+' de '+W.length+'</b></div><ol class="in-week">'+['L','M','X','J','V','S','D'].map(function(l,i){
    var d=K.plus(o.mon,i),ok=o.dias[d],pl=W.indexOf(wd(d))>-1;return '<li class="'+(ok?'ok':pl?'pl':'')+(d===t?' hoy':'')+'"'+(d===t?' aria-current="date"':'')+'><span>'+l+'</span><i aria-label="'+(ok?'Entrenado':pl?(d<t?'Sin entrenar':'Previsto'):'Descanso')+'">'+(ok?'✓':'')+'</i></li>';}).join('')+'</ol>'+
    '<p class="in-s">'+(o.sem>=W.length?'Semana cumplida.':o.reg?'':'Tu objetivo son '+W.length+' entrenos por semana.')+(o.reg?' Has cumplido '+o.reg.ok+' de las últimas '+o.reg.tot+' semanas.':'')+'</p></div>';
  /* 3. comidas */
  if(o.com.ver){
    var D=o.com.d,act=D.filter(function(d){return d.on&&d.d===sel;})[0]||D.filter(function(d){return d.on&&d.v===undefined;}).pop(),nn=D.filter(function(d){return d.v!==undefined;}).length,si=D.filter(function(d){return d.v===2;}).length,VT=['No','A medias','Sí'];
    h+='<div class="ficha"><div class="in-top"><h4>Comidas del finde</h4>'+(nn?'<b>'+si+' de '+(nn<3?nn:3)+'</b>':'')+'</div><div class="in-com" role="group" aria-label="Día">'+D.map(function(d){var n=DN[wd(d.d)];return '<button data-comd="'+d.d+'"'+(d.on?'':' disabled')+' aria-pressed="'+!!(act&&act.d===d.d)+'"><span>'+n.charAt(0).toUpperCase()+n.slice(1)+'</span><b class="v'+(d.v===undefined?'':d.v)+'">'+(d.v===undefined?(d.on?'Sin apuntar':'—'):VT[d.v])+'</b></button>';}).join('')+'</div>'+
      (act?'<p class="in-q">'+(act.d===t?'¿Has seguido hoy el plan de comidas?':'¿Seguiste el plan de comidas el '+DN[wd(act.d)]+'?')+'</p>'+'<div class="in-resp">'+[2,1,0].map(function(v){return '<button class="chip" data-com="'+v+'" data-comf="'+act.d+'" aria-pressed="'+(act.v===v)+'">'+VT[v]+'</button>';}).join('')+'</div>':'')+
      (o.com.antes?'<p class="in-s">En los findes anteriores del último mes: '+o.com.antes.si+' de '+o.com.antes.tot+' días.</p>':'')+'</div>';
  }
  /* 4. fuerza y peso juntos */
  if(o.duo){
    var dk=Math.round(o.duo.kg*10)/10,df=o.duo.pc,msg=dk<=-.5&&df>=-1?'Buena señal: bajas de peso sin perder fuerza.':dk<=-.5&&df<-3?'La fuerza baja con el peso. Revisa el descanso, la proteína y si estás bajando demasiado rápido.':'';
    h+='<div class="ficha in-duo"><h4>Desde que empezaste '+(o.plan.rut?'la rutina':'el plan')+'</h4><div><p><b>'+sg(dk)+' kg</b><span>Peso</span></p><p><b>'+sg(df)+' %</b><span>Fuerza</span></p></div>'+(msg?'<p class="in-s">'+msg+'</p>':'')+'</div>';
  }
  /* 5. fuerza */
  if(o.fza){var f=o.fza,eq=f.l.length-f.up-f.dn;
    h+='<div class="ficha"><h4>Fuerza</h4><p class="in-big">'+sg(f.pc)+' %</p><p class="in-s">'+K.mShort(o.plan.run,f.m)+' respecto '+(o.plan.rut?'a la anterior':'al anterior')+'. '+[f.up?(f.up===1?'Sube 1':'Suben '+f.up):'',eq?(eq===1?'se mantiene 1':'se mantienen '+eq):'',f.dn?(f.dn===1?'baja 1':'bajan '+f.dn):''].filter(Boolean).join(', ').replace(/^s/,'S').replace(/^b/,'B')+' de '+f.l.length+' ejercicios.'+(f.n>1&&!o.duo?' Desde el principio: '+sg(f.acc)+' %.':'')+'</p>'+
      '<details class="in-det"'+(abierto?' open':'')+'><summary>Ver por ejercicio</summary><ul>'+f.l.map(function(e){return '<li><span>'+K.ex(e.ex).n+'<small>'+K.esc(K.day(e).n)+'</small></span><b class="'+(e.pc>.5?'up':e.pc<-.5?'dn':'')+'">'+sg(e.pc)+' %</b></li>';}).join('')+'</ul><p class="in-s">Calculado con tu mejor serie, juntando peso y repeticiones.</p></details></div>';}
  else h+='<div class="ficha"><h4>Fuerza</h4><p class="in-s">Verás cuánto mejoras cuando repitas un mismo entreno.</p></div>';
  /* 6. mejor marca */
  if(o.pr){var p=o.pr;h+='<div class="ficha"><h4>Última mejor marca</h4><p class="in-big">'+setTxt(p.ex,p.set)+'</p><p class="in-s"><b>'+K.ex(p.ex).n+'</b>, '+K.ago(p.d)+'. Tu mejor serie era '+setTxt(p.ex,p.antes).replace('Sin','sin')+'.</p></div>';}
  /* 7. peso */
  var k=o.kg;h+='<button class="ficha in-link" data-goto="peso"><h4>Peso</h4>';
  if(!k)h+='<p class="in-s">Apunta tu primer pesaje en ayunas.</p>';
  else if(k.sem===undefined)h+='<p class="in-big">'+K.nf(k.kg,1)+' kg</p><p class="in-s">'+(k.faltan?'Con '+k.faltan+(k.faltan===1?' pesaje más':' pesajes más')+' verás la tendencia.':'La tendencia aparecerá cuando tus pesajes cubran 10 días.')+'</p>';
  else{var r=Math.abs(k.sem);h+='<p class="in-big">'+(r<.05?'Estable':sg(k.sem)+' kg por semana')+'</p><p class="in-s">'+(k.llega?'Estás en tu objetivo de '+K.nf(k.meta,1)+' kg.':k.eta?'A este ritmo, '+K.nf(k.meta,1)+' kg a '+cuando(k.eta)+'.':k.meta?'Tu tendencia está en '+K.nf(k.now,1)+' kg y tu objetivo es '+K.nf(k.meta,1)+' kg.':'Tu tendencia está en '+K.nf(k.now,1)+' kg. Pon un objetivo para ver cuándo llegarías.')+(k.sem<0&&r>k.now*.01?' Bajas más de un 1 % por semana: es rápido y puede costarte fuerza.':'')+'</p>';}
  if(k&&K.days(k.d,t)>=4)h+='<p class="in-s">Último pesaje: '+K.ago(k.d)+'.</p>';
  h+='</button>';
  /* 8. plan */
  h+='<button class="ficha in-link" data-goto="entreno"><div class="in-top"><h4>'+(o.plan.rut?K.esc(K.rutName(o.plan.run)):'Plan')+'</h4><b>'+o.plan.done+' de '+o.plan.tot+'</b></div><div class="bar"><i style="width:'+o.plan.done/o.plan.tot*100+'%"></i></div><p class="in-s">'+(o.plan.rut?'Vuelta '+o.plan.m+' de tu rutina.':o.plan.fin?'Con '+W.length+' entrenos por semana, lo terminas a '+cuando(o.plan.fin)+'.':'Terminado.')+'</p></button>';
  if(box._h===h)return;box._h=h;var fo=document.activeElement,key=fo&&box.contains(fo)&&['data-com','data-comd'].map(function(a){return fo.hasAttribute(a)?'['+a+'="'+fo.getAttribute(a)+'"]':'';}).join('');
  box.innerHTML=h;box._o=o;if(key){var q=box.querySelector(key);if(q)q.focus({preventScroll:true});}
}
document.addEventListener('click',function(e){
  var b=e.target.closest('#in-home button,#in-home summary');if(!b)return;
  if(b.tagName==='SUMMARY'){abierto=!b.parentNode.open;var bx=document.querySelector('#in-home');bx._h=null;return;}
  if(b.hasAttribute('data-inses')){var x=document.querySelector('#in-home')._o.next;window.REG.start({run:x.run,m:x.m,s:x.s});}
  else if(b.hasAttribute('data-comd')){sel=b.getAttribute('data-comd');draw();}
  else if(b.hasAttribute('data-com')){sel='';window.REG.kit.put('ajustes/comida-'+b.getAttribute('data-comf'),{v:+b.getAttribute('data-com')});draw();}
});
window.INICIO={draw:draw,calc:function(t){K=window.REG.kit;return calc(t);}};
})();
