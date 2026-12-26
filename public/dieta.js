/* Dieta: las cinco comidas del plan según el día, qué se ha comido y sus macros.
   Se guarda en ajustes/dieta-<fecha> {p: versión del plan, t: 'e' entreno | 'd' no entreno, m:[{v: 0 no, 1 hecha, 2 libre, o:[opción elegida de cada grupo], t, p}]}.
   Cada comida marcada recuerda su tipo de día (t) y, si no es la del día, su versión del plan (p): cambiar el día o el plan después no altera lo ya comido.
   Lo que se sale del plan se edita en plato.js: m[].l es la lista de lo comido en lugar del plan, y x lo de fuera de las cinco comidas (algo más).
   Si cambia el plan, se añade otra versión en PLANES y su primer día en DESDE: los días anteriores siguen calculándose con la suya. */
(function(){
'use strict';
var K=null,sel='',ab=null,N=['Desayuno','Almuerzo','Comida','Merienda','Cena'],MN=['Proteína','Hidratos','Grasa'],MC=['prot.','hidr.','grasa'],CV=['--m-p','--m-h','--m-g'];
var DN=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
/* gramos de proteína, hidratos y grasa por 100 g: están en alimentos.js */
function F(id){var a=window.ALIMENTOS[id];return [a[1],a[2],a[3]];}
/* cada alimento: [texto, id, gramos, id, gramos…]. Un grupo a elegir: [título, alimento, alimento…]; la primera opción es la de referencia */
function carne(g){return ['Proteína',[g+' g de pollo','pollo',g],[g+' g de pavo','pavo',g],[g+' g de pescado blanco','blanco',g]];}
function emb(g){return ['Embutido',[g+' g de jamón serrano','jamon',g],[g+' g de lomo','lomo',g]];}
var pan=['2 rebanadas de pan integral','pan',55],aceite=['5 ml de aceite','aceite',4.6],arroz=['40 g de arroz (en seco)','arroz',40],patata=['200 g de patata','patata',200],creatina=['8 g de creatina','creatina',8];
var PLANES={1:{
  e:[
    [['Base',['300 ml de leche proteica','leche',300],['300 ml de bebida de almendras y 15 g de proteína','almendra',300,'polvo',15]],['Cereales',['40 g de copos de maíz','maiz',40],['40 g de avena crunchy','crunchy',40]],['Fruta',['1 manzana','manzana',180],['2 rodajas de piña','pina',160]]],
    [pan,emb(50),['150 g de fruta (no plátano)','fruta',150]],
    [['200 g de verdura salteada','verdura',200],carne(140),['Hidratos',arroz,['40 g de pasta sin gluten (en seco)','pasta',40],patata,['40 g de noodles de arroz','noodles',40],['80 g de ñoquis','noquis',80]],aceite],
    [['20 g de proteína en polvo','polvo',20],['30 g de crema de arroz','crema',30],['1 plátano pequeño','platano',100],creatina],
    [['150 g de verdura','verdura',150],carne(140),['Hidratos',arroz,patata],aceite]],
  d:[
    [['Base',['6–8 claras','clara',230],['2 yogures de proteínas','yogur',240]],['10 g de frutos rojos','rojos',10],['1 onza de chocolate negro (más de 85 %)','choco',10]],
    [pan,emb(50),['1 kiwi','kiwi',80]],
    [['200 g de verdura','verdura',200],['100 g de legumbres cocidas','legumbre',100],['1 huevo','huevo',55],['1 yogur de proteínas','yogur',120],aceite],
    [['300 ml de leche proteica','leche',300],['25 g de avena','avena',25],['150 g de fruta (no plátano)','fruta',150],creatina],
    [['150 g de verdura','verdura',150],['150 g de pescado azul','azul',150],['150 g de boniato','boniato',150]]]
},
/* más calorías y las mismas todos los días; el porqué está en DECISIONES.md */
2:{
  e:[
    [['Base',['300 ml de leche proteica','leche',300],['300 ml de bebida de almendras y 15 g de proteína','almendra',300,'polvo',15]],['Cereales',['60 g de copos de maíz','maiz',60],['60 g de avena crunchy','crunchy',60]],['Fruta',['1 manzana','manzana',180],['2 rodajas de piña','pina',160]]],
    [pan,emb(60),['150 g de fruta (no plátano)','fruta',150],['15 g de frutos secos','secos',15]],
    [['200 g de verdura salteada','verdura',200],carne(180),['Hidratos',['70 g de arroz (en seco)','arroz',70],['70 g de pasta sin gluten (en seco)','pasta',70],['350 g de patata','patata',350],['70 g de noodles de arroz','noodles',70],['140 g de ñoquis','noquis',140]],['10 ml de aceite','aceite',9.2]],
    [['25 g de proteína en polvo','polvo',25],['40 g de crema de arroz','crema',40],['1 plátano pequeño','platano',100],creatina],
    [['150 g de verdura','verdura',150],carne(160),['Hidratos',['60 g de arroz (en seco)','arroz',60],['300 g de patata','patata',300]],['10 ml de aceite','aceite',9.2]]],
  d:[
    [['Base',['6–8 claras','clara',230],['2 yogures de proteínas','yogur',240]],['2 rebanadas de pan integral con 5 ml de aceite','pan',55,'aceite',4.6],['10 g de frutos rojos','rojos',10],['1 onza de chocolate negro (más de 85 %)','choco',10]],
    [pan,emb(60),['1 kiwi','kiwi',80],['20 g de frutos secos','secos',20]],
    [['200 g de verdura','verdura',200],['200 g de legumbres cocidas','legumbre',200],['2 huevos','huevo',110],['1 yogur de proteínas','yogur',120],aceite],
    [['300 ml de leche proteica','leche',300],['40 g de avena','avena',40],['150 g de fruta (no plátano)','fruta',150],creatina],
    [['150 g de verdura','verdura',150],['170 g de pescado azul','azul',170],['250 g de boniato','boniato',250],aceite]]
}},ACT=2,DESDE={2:'2026-12-25'};

/* ---- cálculos ---- */
function grupo(a){return Array.isArray(a[1]);}
function sum(l){return l.reduce(function(s,x){return [s[0]+x[0],s[1]+x[1],s[2]+x[2],s[3]+(x[3]||0)];},[0,0,0,0]);}
function uno(a){var t=[0,0,0];for(var i=1;i<a.length;i+=2)for(var j=0;j<3;j++)t[j]+=F(a[i])[j]*a[i+1]/100;return t;}
function kcal(t){return window.PLATO.kcal(t);}
function plan(p){return PLANES[p]||PLANES[ACT];}
function vigente(d){for(var p=ACT;p>1;p--)if(d>=DESDE[p])return p;return 1;}
function macros(p,t,i,o){return sum(plan(p)[t][i].map(function(a,g){return uno(grupo(a)?a[1+((o||[])[g]||0)]||a[1]:a);}));}
function total(t){return sum(N.map(function(_,i){return macros(ACT,t,i);}));}
function wd(d){return K.dt(d).getDay();}
function monday(d){return K.plus(d,-((wd(d)+6)%7));}
function tipo(d){return window.INICIO.W.indexOf(wd(d))>-1?'e':'d';}
function docs(){var o={};K.all('ajustes').forEach(function(x){if(/^dieta-/.test(x.id))o[x.id.slice(6)]=x;});return o;}
/* un día listo para usar, esté guardado o no */
function dia(d,D){var x=(D||docs())[d],r={p:vigente(d),t:x?x.t:tipo(d),hay:!!x,x:x&&x.x||[]};r.m=N.map(function(_,i){var y=x&&x.m[i]||{},p=y.v?y.p||x.p:r.p;return {v:y.v||0,o:x&&(y.v||x.p===r.p)?(y.o||[]).slice():[],t:y.v&&y.t||r.t,p:p,l:y.l||null};});return r;}
/* macros de lo que se ha comido o se va a comer en esa comida */
function suyos(y,i){return y.l?window.PLATO.macros(y.l):macros(y.p,y.t,i,y.o);}
/* la comida del plan, con las opciones elegidas, como lista editable */
function lis(q){var l=[];for(var k=1;k<q.length;k+=2)l.push({a:q[k],g:q[k+1]});return l;}
/* grupos a elegir de esa comida: [[lista de la opción 1, lista de la opción 2…], …] */
function grupos(y,i){return plan(y.p)[y.t][i].map(function(a){return grupo(a)?a.slice(1).map(lis):null;});}
/* qué opción de cada grupo hay en una lista; así, cambiar pollo por pavo sigue siendo seguir el plan */
function elegidas(y,i,l){return grupos(y,i).map(function(G){var k=G?G.findIndex(function(o){return o.every(function(z){return l.some(function(x){return x.a===z.a;});});}):0;return Math.max(0,k);});}
function deplan(y,i){var l=[];plan(y.p)[y.t][i].forEach(function(a,g){var q=grupo(a)?a[1+(y.o[g]||0)]||a[1]:a;l=l.concat(lis(q));});return l;}
function cuenta(x){
  var h=[0,0,0],T=[0,0,0],n=0,l=false;x.m.forEach(function(y,i){if(y.v)n++;if(y.v===2&&!y.l){l=true;return;}T=sum([T,macros(y.p,y.t,i)]);if(y.v)h=sum([h,suyos(y,i)]);});
  if(x.x.length)h=sum([h,window.PLATO.macros(x.x)]);
  return {h:h,T:T,n:n,libre:l};
}
function guarda(d,x){
  var id='ajustes/dieta-'+d,vacio=x.t===tipo(d)&&x.m.every(function(y){return !y.v&&!y.l&&!y.o.some(Boolean);})&&!x.x.length;
  if(vacio){if(x.hay)K.put(id,null);return;}
  var r0={p:x.p,t:x.t,m:x.m.map(function(y){var r={v:y.v,o:y.o.map(function(k){return k||0;})};if(y.v){r.t=y.t;if(y.p!==x.p)r.p=y.p;}if(y.l)r.l=y.l;return r;})};if(x.x.length)r0.x=x.x;K.put(id,r0);
}
/* desde el plan 2, la comida libre va en sábado o domingo */
function finde(d){return wd(d)%6===0;}
/* día de la semana que ya tiene la comida libre, sin contar la comida que se mira */
function otraLibre(d,i,D){var m=monday(d);for(var a=0;a<7;a++){var e=K.plus(m,a),x=D[e];if(x&&x.m.some(function(y,b){return y.v===2&&!(e===d&&b===i);}))return e;}return '';}

/* ---- pantalla ---- */
function f(n){return K.nf(Math.round(n),0).replace(/^(\d)(\d{3})$/,'$1.$2');}
function punto(j,t){return '<span class="di-lg" style="--c:var('+CV[j]+')">'+t+'</span>';}
function chips(t){return '<span class="di-mac">'+t.slice(0,3).map(function(x,j){return punto(j,Math.round(x)+' g '+MC[j]);}).join('')+'</span>';}
function tick(){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg>';}
function resumen(c){
  return '<p class="di-big"><b>'+f(kcal(c.h))+'</b> de '+f(kcal(c.T))+' kcal</p><div class="di-tot">'+c.h.slice(0,3).map(function(x,j){return '<div><span>'+MN[j]+'</span><b>'+Math.round(x)+'<i> / '+Math.round(c.T[j])+' g</i></b><div class="di-bar"><i style="width:'+Math.min(100,c.T[j]?x/c.T[j]*100:0)+'%;background:var('+CV[j]+')"></i></div></div>';}).join('')+'</div>'+(c.libre?'<p class="in-s">Sin contar la comida libre.</p>':'');
}
function detalle(x,i,d,fut,D){
  var y=x.m[i],o=otraLibre(d,i,D);
  return '<div class="di-det" id="di-det">'+(y.t!==x.t?'<p class="in-s">Apuntada como día '+(y.t==='e'?'de entreno':'sin entreno')+'.</p>':'')+(y.v===2&&!y.l?'':'<ul>'+(y.l||deplan(y,i)).map(linea).join('')+'</ul>')+'<div class="di-ac">'+
    (y.v===2&&!y.l?'<button class="link" data-die="'+i+'">Calcular lo que he comido (opcional)</button>':y.l?'<button class="link" data-die="'+i+'">Editar</button><button class="link" data-dir="'+i+'">'+(y.v===2?'No calcular':'Volver al plan')+'</button>':'<button class="link" data-die="'+i+'">Editar</button>')+
    (fut?'':y.v===2?'<button class="link" data-dil="'+i+'">Quitar comida libre</button>':!finde(d)&&x.p>1?'':o?'<p class="in-s">La comida libre de esta semana ya está usada '+(o===d?'en otra comida de este día':'el '+DN[wd(o)])+'.</p>':'<button class="link" data-dil="'+i+'">Usar aquí la comida libre de la semana</button>')+'</div></div>';
}
function linea(x){return '<li class="di-li"><span>'+K.esc(window.PLATO.info(x).n)+'</span><span>'+K.nf(x.g,x.g<1?1:0)+' g</span></li>';}
function algomas(x,fut){
  if(fut&&!x.x.length)return '';
  return '<div class="ficha di-res di-mas"><div class="di-n"><h3 class="di-t">Algo más</h3>'+(x.x.length?'<span>'+f(kcal(window.PLATO.macros(x.x)))+' kcal</span>':'')+'</div>'+(x.x.length?chips(window.PLATO.macros(x.x))+'<ul>'+x.x.map(linea).join('')+'</ul>':'<p class="in-s">Picoteo, bebidas o cualquier cosa fuera de las cinco comidas.</p>')+(fut?'':'<button class="btn ghost block" data-die="x">'+(x.x.length?'Editar o añadir':'Añadir algo más')+'</button>')+'</div>';
}
function tabla(){
  var A=[total('e'),total('d')];A.push([0,1,2].map(function(j){return (window.INICIO.W.length*A[0][j]+(7-window.INICIO.W.length)*A[1][j])/7;}));
  function r(n,g){return '<tr><th scope="row">'+n+'</th>'+A.map(function(t){return '<td>'+g(t)+'</td>';}).join('')+'</tr>';}
  return '<table class="di-tab"><thead><tr><td></td><th scope="col">Entreno</th><th scope="col">No entreno</th><th scope="col">Media</th></tr></thead><tbody>'+r('Kcal',function(t){return '<b>'+f(kcal(t))+'</b>';})+MN.map(function(n,j){return r(punto(j,n),function(t){return Math.round(t[j])+' g';});}).join('')+'</tbody></table>'+
    '<p class="in-s">Media de '+window.INICIO.W.length+' días de entreno y '+(7-window.INICIO.W.length)+' sin entreno, sin la comida libre, que va en sábado o domingo. Valores estimados, con un margen del 10 %.</p>';
}
function draw(){
  var box=document.querySelector('#di-home');if(!box)return;K=window.REG.kit;
  var hoy=K.today(),D=docs(),d=sel||hoy,x=dia(d,D),c=cuenta(x),mon=monday(d),fin=K.plus(mon,6),fut=d>hoy,dd=K.dt(d),a0=K.dt(mon),a1=K.dt(fin);
  if(ab===null){ab=x.m.map(function(y){return y.v;}).indexOf(0);}
  var viejo=K.all('ajustes').filter(function(y){return y.id==='comida-'+d;})[0];
  var h='<div class="di-sem"><button class="di-fl" data-diw="-7" aria-label="Semana anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><p>'+a0.getDate()+(a0.getMonth()!==a1.getMonth()?' de '+MES[a0.getMonth()]:'')+' al '+a1.getDate()+' de '+MES[a1.getMonth()]+'</p><button class="di-fl" data-diw="7" aria-label="Semana siguiente"'+(fin>=hoy?' disabled':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>'+
    '<div class="di-dias" role="group" aria-label="Día">'+['L','M','X','J','V','S','D'].map(function(l,i){var e=K.plus(mon,i),n=cuenta(dia(e,D)).n;return '<button data-did="'+e+'" aria-pressed="'+(e===d)+'"'+(e===hoy?' class="hoy" aria-current="date"':'')+' aria-label="'+DN[wd(e)]+' '+K.dt(e).getDate()+', '+n+' de 5 comidas"><span>'+l+'</span><b>'+K.dt(e).getDate()+'</b><u><i style="width:'+n*20+'%"></i></u></button>';}).join('')+'</div>'+
    '<h3 class="di-h">'+(d===hoy?'Hoy, ':d===K.plus(hoy,-1)?'Ayer, ':'')+DN[wd(d)]+' '+dd.getDate()+'</h3>'+
    '<div class="di-seg" role="group" aria-label="Tipo de día"><button data-dit="e" aria-pressed="'+(x.t==='e')+'">Entreno</button><button data-dit="d" aria-pressed="'+(x.t==='d')+'">No entreno</button></div>'+
    '<div class="ficha di-res">'+resumen(c)+(viejo&&!c.n?'<p class="in-s">Ese día apuntaste que '+['no seguiste el plan','seguiste el plan a medias','seguiste el plan'][viejo.v]+'.</p>':'')+(x.m.some(function(y){return y.p!==ACT;})?'<p class="in-s">'+(x.p===ACT?'Lo que marcaste antes del cambio cuenta':'Calculado')+' con el plan anterior.</p>':'')+(fut?'<p class="in-s">Podrás marcar las comidas cuando llegue el día.</p>':'')+'</div>'+
    '<ul class="ficha di-list">'+N.map(function(n,i){var y=x.m[i],q=suyos(y,i),a=ab===i,sin=y.v===2&&!y.l;return '<li><div class="di-row"><button class="di-ck" data-dik="'+i+'" aria-pressed="'+!!y.v+'" aria-label="'+n+', hecha"'+(fut?' disabled':'')+'>'+tick()+'</button><button class="di-ab" data-dia="'+i+'" aria-expanded="'+a+'"'+(a?' aria-controls="di-det"':'')+'><span class="di-n"><b>'+n+'</b><span>'+(sin?'Libre':f(kcal(q))+' kcal')+'</span></span>'+(sin?'<span class="di-mac">Comida libre, sin calcular</span>':chips(q))+(y.l?'<span class="di-otra">'+(y.v===2?'Comida libre, calculada':'Distinta del plan')+'</span>':'')+'</button><svg class="di-ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></div>'+(a?detalle(x,i,d,fut,D):'')+'</li>';}).join('')+'</ul>'+
    algomas(x,fut)+'<div class="ficha di-res"><h3 class="di-t">Tu dieta entera</h3>'+tabla()+'</div>';
  if(box._h===h)return;box._h=h;
  var fo=document.activeElement,key='';if(fo&&box.contains(fo))['data-diw','data-did','data-dit','data-dik','data-dia','data-dil','data-die','data-dir'].forEach(function(a){if(fo.hasAttribute(a))key='['+a+'="'+fo.getAttribute(a)+'"]';});
  box.innerHTML=h;if(key){var q=box.querySelector(key);if(q)q.focus({preventScroll:true});}
}
function edita(d,q){
  var x=dia(d),i=+q,y=q==='x'?null:x.m[i],fut=d>K.today(),pl=y&&deplan(y,i),libre=y&&y.v===2;
  window.PLATO.abre({
    t:y?N[i]:'Algo más',l:y?y.l||(libre?[]:pl):x.x,grupos:y?grupos(y,i).filter(Boolean):[],plan:y&&!libre?macros(y.p,y.t,i):null,vacio:!y,max:y?12:20,
    nota:y&&!y.l&&!libre?'Esto es lo que pone el plan. Cambia solo lo que haya sido distinto.':'',
    ok:function(l){
      x=dia(d); /* pudo llegar algo de otro dispositivo mientras se editaba */
      if(q==='x')x.x=l;else{y=x.m[i];var o=elegidas(y,i,l),ig=y.v!==2&&JSON.stringify(l)===JSON.stringify(deplan({p:y.p,t:y.t,o:o},i));y.l=ig?null:l;if(ig)y.o=o;if(!y.v&&!fut)y.v=1;}
      guarda(d,x);draw();var b=document.querySelector('#di-home [data-die="'+q+'"]');if(b)b.focus({preventScroll:true});
    }
  });
}
document.addEventListener('click',function(e){
  var b=e.target.closest('#di-home button');if(!b||b.disabled)return;K=window.REG.kit;
  var d=sel||K.today(),x=dia(d),v=function(n){return b.getAttribute(n);},y,q,
    foto=v('data-dia')||v('data-dik')||v('data-dil')?MOV.plano('.di-list','.di-det'):null; /* para que las comidas se abran y cierren sin saltos */
  if(v('data-diw')){d=K.plus(d,+v('data-diw'));sel=d>=K.today()?'':d;ab=null;}
  else if(v('data-did')){sel=v('data-did');if(sel===K.today())sel='';ab=null;}
  else if(v('data-dia')){ab=ab===+v('data-dia')?-1:+v('data-dia');}
  else if(v('data-dit')){
    if(v('data-dit')===x.t)return;x.t=v('data-dit');
    x.m.forEach(function(m){if(!m.v&&m.t!==x.t){m.t=x.t;m.o=[];}});guarda(d,x);
  }
  else if(v('data-dir')){y=x.m[+v('data-dir')];y.l=null;guarda(d,x);}
  else if(v('data-die')){edita(d,v('data-die'));return;}
  else{
    var i=+(v('data-dik')||v('data-dil')),lib=v('data-dil')!==null;y=x.m[i];
    y.v=lib?(y.v===2?(y.l?1:0):2):(y.v?0:1);if(!y.v&&(y.t!==x.t||y.p!==x.p)){y.t=x.t;y.p=x.p;y.o=[];}
    /* al marcar la comida abierta, se abre la siguiente sin marcar */
    if(y.v&&ab===i){ab=-1;for(var k=i+1;k<5;k++)if(!x.m[k].v){ab=k;break;}}
    guarda(d,x);
  }
  draw();if(foto)foto();
});
window.DIETA={
  draw:draw,macros:macros,kcal:kcal,total:total,
  open:function(){sel='';ab=null;},
  /* para la tarjeta de Inicio */
  hoy:function(){
    K=window.REG.kit;var t=K.today(),D=docs(),x=dia(t,D),c=cuenta(x),r={kcal:kcal(c.h),tot:kcal(c.T),n:c.n,libre:c.libre,t:x.t,sig:N[x.m.map(function(y){return y.v;}).indexOf(0)]||''};
    r.f=f;r.antes={n:0,tot:0};for(var e=monday(t);e<t;e=K.plus(e,1)){r.antes.n+=cuenta(dia(e,D)).n;r.antes.tot+=5;}return r;
  }
};
})();
