/* Cómo se mueve la app. Cuatro ideas, y cada una significa siempre lo mismo:
   entrar en algo empuja la pantalla desde la derecha; abrir una tarjeta la convierte en la pantalla; lo temporal sube desde abajo o sale de su botón;
   y cambiar de sección no mueve la pantalla, solo la cápsula de la barra.
   Todo cambia al instante por dentro: aquí solo se pinta el recorrido con las dos pantallas reales, así que se puede interrumpir en cualquier momento. */
(function(){
'use strict';
/* muelles como los del iPhone: suave no se pasa; rebote se pasa un poco y vuelve */
function muelle(z,w){var p=[];for(var i=0;i<=40;i++){var t=i/40,y;
  if(z>=1)y=1-Math.exp(-w*t)*(1+w*t);else{var d=w*Math.sqrt(1-z*z);y=1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t));}p.push(i===40?1:+y.toFixed(4));}return 'linear('+p.join(',')+')';}
var lin=window.CSS&&CSS.supports&&CSS.supports('transition-timing-function','linear(0,1)'),
  SUAVE=lin?muelle(1,9.5):'cubic-bezier(.2,.8,.2,1)',REBOTE=lin?muelle(.74,10.5):'cubic-bezier(.3,1.35,.5,1)',PAR=.28,RAD=30,R=document.documentElement;
R.style.setProperty('--suave',SUAVE);R.style.setProperty('--rebote',REBOTE);
var red=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)');
function quieto(){return !!(red&&red.matches)||!R.animate;}
function estrecho(){return innerWidth<=820;}
function vista(){return document.querySelector('[data-view]:not([hidden])');}
var FIJOS=['.dhead','.screen','#point','.ctl'],act=null;

function px(n){return n.toFixed(2)+'px';}
/* coloca una pantalla fuera del flujo, justo donde se veía */
function fija(el,r,z){
  el.classList.add('mv-fija');el.style.cssText+=';top:'+px(r.top)+';left:'+px(r.left)+';width:'+px(r.width)+';z-index:'+z;fondo(el,r);el.setAttribute('aria-hidden','true');
}
/* fondo opaco que ocupa toda la ventana aunque la pantalla tenga márgenes o esté desplazada */
function fondo(el,r){el.classList.add('mv-hoja');el.style.setProperty('--mt',px(-r.top));el.style.setProperty('--ml',px(-r.left));}
function limpia(el){
  if(!el)return;el.classList.remove('mv-log','mv-fija','mv-hoja','mv-alto');el.removeAttribute('aria-hidden');['top','left','width','zIndex','transform','clipPath'].forEach(function(k){el.style[k]='';});el.style.removeProperty('--mt');el.style.removeProperty('--ml');
  FIJOS.forEach(function(s){var x=el.querySelector(s);if(x)x.style.transform='';});
}
/* se llama antes de cambiar de pantalla: recuerda dónde está cada cosa */
function antes(){
  fin();var v=vista();if(!v||quieto()||!estrecho())return null;
  var b=document.body.classList,nv=document.getElementById('nav');
  return {v:v,nav:nv.offsetHeight>0&&!b.contains('nonav'),log:b.contains('logging'),r:v.getBoundingClientRect(),f:FIJOS.map(function(s){var x=v.querySelector(s);return x&&x.offsetHeight?x.getBoundingClientRect().top:null;})};
}
function fin(){var a=act;act=null;if(a){a.an.forEach(function(x){try{x.cancel();}catch(e){}});a.fin();}}
function corre(lista,ms,ease,alFin){
  var an=lista.map(function(l){return l[0].animate(l[1],Object.assign({duration:ms,easing:ease,fill:'both'},l[2]));}),yo={an:an,fin:alFin};act=yo;
  an[0].onfinish=function(){if(act===yo)fin();};
}
/* la pantalla que sale puede llevar partes pegadas arriba: fuera del flujo se despegan, y aquí se devuelven a su sitio */
function pega(m){FIJOS.forEach(function(s,i){var x=m.f[i]===null?null:m.v.querySelector(s);if(!x)return;var d=m.f[i]-x.getBoundingClientRect().top;if(Math.abs(d)>.5)x.style.transform='translateY('+px(d)+')';});}

/* se llama después: m es lo que devolvió antes(). tipo: 'entra', 'vuelve', 'abre' o 'recoge'; c, la tarjeta de la que sale o a la que vuelve */
function va(tipo,m,c){
  var n=vista();if(!m||!n||n===m.v)return;
  var W=innerWidth,H=innerHeight,b=document.body,sube=tipo==='entra'||tipo==='abre';
  m.v.classList.toggle('mv-log',m.log);fija(m.v,m.r,sube?0:20);pega(m);
  var cr=c&&c.getBoundingClientRect();
  if((tipo==='abre'||tipo==='recoge')&&!(cr&&cr.width&&cr.bottom>40&&cr.top<H-40))tipo=tipo==='abre'?'entra':'vuelve';
  var arr=sube?n:m.v,ab=sube?m.v:n,fant=null;
  var nr=n.getBoundingClientRect();if(sube){fondo(n,nr);n.classList.add('mv-alto');}
  b.classList.add('mv');b.classList.toggle('mv-nav',sube&&m.nav);
  function acaba(){limpia(m.v);limpia(n);b.classList.remove('mv','mv-nav');if(fant)fant.remove();nacen('[data-view]:not([hidden]) .fabs .fab');}
  if(tipo==='entra'||tipo==='vuelve'){
    var fuera='translateX('+W+'px)',lado='translateX('+(-W*PAR)+'px)',a=[{transform:fuera},{transform:'none'}],z=[{transform:'none'},{transform:lado}];
    if(!sube){a.reverse();z.reverse();}
    corre([[arr,a],[ab,z]],sube?480:440,SUAVE,acaba);return;
  }
  /* la tarjeta crece hasta ser la pantalla: misma anchura al empezar, y se recorta a su altura */
  var ar=sube?nr:m.r,h=arr.offsetHeight,s=cr.width/W,
    chico={transform:'translate('+px(cr.left+s*ar.left-ar.left)+','+px(cr.top+s*ar.top-ar.top)+') scale('+s+')',clipPath:'inset('+px(-ar.top)+' '+px(ar.left+ar.width-W)+' '+px(h-(cr.height/s-ar.top))+' '+px(-ar.left)+' round '+px(16/s)+')'},
    grande={transform:'translate(0px,0px) scale(1)',clipPath:'inset('+px(-ar.top)+' '+px(ar.left+ar.width-W)+' '+px(h-(H-ar.top))+' '+px(-ar.left)+' round '+px(RAD)+')'};
  fant=copia(c);fant.style.cssText='position:fixed;margin:0;top:'+px(cr.top)+';left:'+px(cr.left)+';width:'+px(cr.width)+';height:'+px(cr.height)+';z-index:21;pointer-events:none;transform-origin:0 0';b.append(fant);
  var ft={transform:'none',opacity:1},fg={transform:'scale('+1/s+')',opacity:0};fg.transform='translate('+px(-cr.left)+','+px(-cr.top)+') scale('+1/s+')';
  arr.style.transformOrigin='0 0';var ac0=acaba;acaba=function(){arr.style.transformOrigin='';ac0();};
  if(sube)corre([[arr,[chico,grande]],[fant,[{transform:ft.transform},{transform:fg.transform}]],[fant,[{opacity:1},{opacity:0,offset:.32},{opacity:0}],{easing:'linear'}]],520,REBOTE2,acaba);
  else corre([[arr,[grande,chico]],[arr,[{opacity:1},{opacity:1,offset:.4},{opacity:0,offset:.52},{opacity:0}],{easing:'linear'}],[fant,[{transform:fg.transform},{transform:'none'}]],[fant,[{opacity:0},{opacity:0,offset:.06},{opacity:1,offset:.4},{opacity:1}],{easing:'linear'}]],460,SUAVE,acaba);
}
var REBOTE2=lin?muelle(.86,10):SUAVE;
/* los botones flotantes aparecen en su sitio */
function nacen(q){document.querySelectorAll(q).forEach(function(f){if(f.offsetWidth)f.animate([{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'none'}],{duration:400,easing:REBOTE});});}
/* copia sin vida: los lienzos no se copian solos */
function copia(el){
  var c=el.cloneNode(true),a=el.querySelectorAll('canvas'),z=c.querySelectorAll('canvas');
  a.forEach(function(x,i){if(!x.width)return;z[i].width=x.width;z[i].height=x.height;z[i].getContext('2d').drawImage(x,0,0);});
  c.setAttribute('aria-hidden','true');c.inert=true;c.classList.add('mv-copia');return c;
}

/* ---- deslizar para volver: la pantalla anterior espera debajo y se acerca con el dedo ---- */
var dd=null;
var dedo={
  hay:function(){return !!dd;},
  pon:function(arriba,abajo,y){
    fin();if(quieto())return;var p=arriba.parentNode,cs=getComputedStyle(p),pr=p.getBoundingClientRect(),l=pr.left+parseFloat(cs.paddingLeft),w=p.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
    dd={a:arriba,b:abajo};fija(abajo,{top:parseFloat(cs.paddingTop)-y,left:l,width:w},0);abajo.classList.remove('mv-hoja');
    fondo(arriba,arriba.getBoundingClientRect());arriba.classList.add('mv-alto');document.body.classList.add('mv','mv-nav','mv-dedo');dedo.mueve(0);
  },
  mueve:function(x){if(dd)dd.b.style.transform='translateX('+px(-innerWidth*PAR*(1-Math.min(1,x/innerWidth)))+')';},
  suelta:function(x,ir,ya){
    if(!dd){ya();return;}var W=innerWidth,D=dd,op={duration:ir?Math.max(180,320*(1-x/W)):320,easing:SUAVE,fill:'both'};
    D.b.animate([{transform:'translateX('+px(-W*PAR*(1-x/W))+')'},{transform:ir?'none':'translateX('+px(-W*PAR)+')'}],op);
    D.x=D.a.animate([{transform:'translateX('+px(x)+')'},{transform:ir?'translateX('+W+'px)':'none'}],op);D.x.onfinish=ya;
  },
  quita:function(){if(!dd)return;var D=dd;dd=null;[D.a,D.b].forEach(function(e){e.getAnimations().forEach(function(x){x.cancel();});limpia(e);});document.body.classList.remove('mv','mv-nav','mv-dedo');nacen('.fabs .fab');}
};

/* ---- hojas y menú: al cerrarse, una copia hace el camino de vuelta; la de verdad ya está cerrada ---- */
function dialogo(d){
  if(d.mv)return;d.mv=1;var cierra=d.close;
  d.close=function(){if(d.open)despide(d);cierra.apply(d,arguments);};
}
function despide(d){
  if(quieto()||document.hidden)return;var r=d.getBoundingClientRect(),y=d.desde||0;d.desde=0;if(!r.width)return;
  var v=document.createElement('div');v.className='mv-velo mv-copia';var c=copia(d),lat=d.classList.contains('menu');
  c.style.cssText+=';position:fixed;inset:auto;margin:0;top:'+px(r.top)+';left:'+px(r.left)+';width:'+px(r.width)+';height:'+px(r.height)+';max-height:none;z-index:99;pointer-events:none;animation:none;transform-origin:'+ORIGEN;
  document.body.append(v,c);var de=d.querySelector('.pl-b,.sheet-list'),ha=c.querySelector('.pl-b,.sheet-list');if(de)ha.scrollTop=de.scrollTop;c.scrollTop=d.scrollTop;
  v.animate([{opacity:1},{opacity:0}],{duration:220,fill:'both'});
  c.animate(lat?[{transform:'none',opacity:1,filter:'blur(0)'},{transform:'scale(.16)',opacity:0,filter:'blur(8px)'}]:[{transform:'translateY('+y+'px)'},{transform:'translateY(100%)'}],{duration:lat?240:280,easing:lat?SUAVE:'cubic-bezier(.4,0,.8,.4)',fill:'both'}).onfinish=function(){v.remove();c.remove();};
}
var ORIGEN='calc(100% - 26px) 26px';

/* ---- acordeones: el hueco crece y el contenido aparece dentro; al cerrar, al revés. Si se toca a medias, sigue desde donde está ---- */
var PLIEGUE='cubic-bezier(.32,.72,0,1)';
function dura(d){return Math.round(Math.max(300,Math.min(480,260+Math.abs(d)*.45)));}
function luz(l,abre,ms){l.forEach(function(x){x.animate(abre?[{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}]:[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-8px)'}],abre?{duration:ms*.8,delay:ms*.12,easing:'ease-out',fill:'backwards'}:{duration:ms*.6,easing:'ease-out',fill:'forwards'});});}
function hijos(d){return [].filter.call(d.children,function(x){return x.tagName!=='SUMMARY';});}
function quitaLuz(d){hijos(d).forEach(function(x){x.getAnimations().forEach(function(a){a.cancel();});});}
function alto(d,a,b,alFin){
  if(d.mvA)d.mvA.cancel();d.style.overflow='clip';var ms=dura(b-a);
  var an=d.mvA=d.animate([{height:px(a)},{height:px(b)}],{duration:ms,easing:PLIEGUE,fill:'both'});
  an.onfinish=function(){if(alFin)alFin();d.mvA=null;an.cancel();d.style.overflow='';};return ms;
}
/* en window para ir detrás de quien escucha el mismo toque en document */
window.addEventListener('click',function(e){
  var s=e.target.closest&&e.target.closest('summary'),d=s&&s.parentNode;if(!d||d.tagName!=='DETAILS'||e.defaultPrevented||quieto())return;
  e.preventDefault();var de=d.getBoundingClientRect().height,cs=getComputedStyle(d),fin0=s.offsetHeight+parseFloat(cs.borderTopWidth)+parseFloat(cs.borderBottomWidth);
  function abre(){if(d.mvA){d.mvA.cancel();d.mvA=null;}quitaLuz(d);var h=d.getBoundingClientRect().height;luz(hijos(d),true,alto(d,de,h));}
  if(d.open&&!d.classList.contains('mv-cierra')){
    d.classList.add('mv-cierra');quitaLuz(d);luz(hijos(d),false,alto(d,de,fin0,function(){d.open=false;d.classList.remove('mv-cierra');quitaLuz(d);}));
  }else if(d.open){d.classList.remove('mv-cierra');abre();}
  else{ /* hay contenido que se dibuja al abrir: se mide después */
    d.style.overflow='clip';d.style.height=px(de);d.addEventListener('toggle',function(){d.style.height='';abre();},{once:true});d.open=true;
  }
});
/* lo mismo para un bloque que se muestra con hidden; por dentro cambia al instante */
function muestra(el,on){
  var ya=el.mvA?el.getBoundingClientRect().height:null;if(el.mvA){el.mvA.cancel();el.mvA=null;}el.classList.remove('mv-pliega');
  if(quieto()){el.hidden=!on;return;}
  if(on)el.hidden=false;var cs=getComputedStyle(el),k=['paddingTop','paddingBottom','marginTop','marginBottom'],lleno={height:px(el.getBoundingClientRect().height),opacity:1},cero={height:'0px',opacity:0};
  k.forEach(function(x){lleno[x]=cs[x];cero[x]='0px';});if(!on){el.hidden=true;el.classList.add('mv-pliega');}
  var a=on?cero:lleno;if(ya!==null)a.height=px(ya);el.style.overflow='clip';
  var an=el.mvA=el.animate([a,on?lleno:cero],{duration:dura(parseFloat(lleno.height)),easing:PLIEGUE,fill:'both'});
  an.onfinish=function(){el.classList.remove('mv-pliega');el.style.overflow='';el.mvA=null;an.cancel();};
}
/* y para una lista que se vuelve a dibujar entera: antes de dibujar, foto=plano(lista,det); después, foto() */
function plano(q,det){
  var l=document.querySelector(q);if(!l||quieto())return function(){};
  var h=[].map.call(l.children,function(x){return x.getBoundingClientRect().height;}),v=l.querySelector(det),i=v?[].indexOf.call(l.children,v.closest(q+'>*')):-1,c=v&&copia(v);if(c)c.removeAttribute('id');
  return function(){
    var n=document.querySelector(q);if(!n||n===l||n.children.length!==h.length)return;
    var fin1=[].map.call(n.children,function(x){return x.getBoundingClientRect().height;}),d=n.querySelector(det);
    [].forEach.call(n.children,function(x,j){
      if(Math.abs(fin1[j]-h[j])<1)return;var baja=fin1[j]<h[j],ms=dura(fin1[j]-h[j]),mio=d&&x.contains(d)?d:null,g=x.querySelector('.di-ch');
      if(c&&j===i&&!mio)x.append(c);
      alto(x,h[j],fin1[j],function(){if(c&&j===i)c.remove();});
      if(mio&&i!==j)luz([mio],true,ms);else if(c&&j===i&&!mio)luz([c],false,ms);
      if(g&&(mio?i!==j:j===i))g.animate([{transform:'rotate('+(baja?180:0)+'deg)'},{transform:'rotate('+(baja?0:180)+'deg)'}],{duration:ms,easing:PLIEGUE});
    });
  };
}

/* ---- al tocar: lo grande cede unos pocos píxeles; los botones redondos crecen, como si subieran al dedo ---- */
var to=null,REDONDO='.menubtn,.mclose,.backbtn,.play,.sheet-x,.mo-atras',PULSA='button,.fila summary,[data-menu]';
function pulsa(e){
  suelta();if(quieto()||e.button)return;var t=e.target.closest&&e.target.closest(PULSA);if(!t||t.disabled||t.matches('.mus,.giro,.ends button'))return;
  var g=t.matches('.tab')?t.querySelector('svg'):t,w=t.offsetWidth||60,k=t.matches('.tab')?.88:t.matches(REDONDO)?1.12:Math.max(.92,1-9/w);
  to={t:g,k:k,a:g.animate([{transform:'none'},{transform:'scale('+k+')'}],{duration:130,easing:'ease-out',fill:'both'})};
}
function suelta(){if(!to)return;var x=to;to=null;if(!x.t.isConnected){x.a.cancel();return;}x.t.animate([{transform:'scale('+x.k+')'},{transform:'none'}],{duration:420,easing:REBOTE});x.a.cancel();}
document.addEventListener('pointerdown',pulsa,{passive:true});['pointerup','pointercancel','dragstart'].forEach(function(n){document.addEventListener(n,suelta,{passive:true});});

/* ---- la cápsula de la barra ---- */
function capsula(){
  var c=document.querySelector('.tabs'),l=[].filter.call(c.querySelectorAll('.tab'),function(t){return t.offsetWidth;}),i=l.findIndex(function(t){return t.getAttribute('aria-selected')==='true';});
  if(!l.length)return;c.style.setProperty('--n',l.length);c.classList.toggle('con',i>-1);
  if(i>-1){if(!c.classList.contains('lista')){c.style.setProperty('--i',i);void c.offsetWidth;c.classList.add('lista');}else c.style.setProperty('--i',i);}
}
/* al cambiar de sección el contenido aparece sin desplazarse de lado: eso queda para entrar y volver */
function seccion(){var v=vista();if(v&&!quieto())v.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:240,easing:SUAVE});}
window.MOV={muestra:muestra,plano:plano,antes:antes,va:va,fin:fin,dedo:dedo,dialogo:dialogo,capsula:capsula,seccion:seccion,quieto:quieto,activo:function(){return !!act||!!dd;}};
})();
