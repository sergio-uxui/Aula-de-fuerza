/* Motor: calcula palancas y demanda muscular de un ejercicio. cuerpo.js da volumen a la postura y camara.js la pinta. */
(function(){
'use strict';
var H=190; /* alto del encuadre; el ancho sale de la proporción real del lienzo */
var OSC={skin:'#39455b',edge:'#6f7f9c',far:'#222a38',farE:'#3a465a',mus:'#4b5a75',hot:[255,90,56],cold:[75,90,117],eq:'#8d97a8',eqD:'#4a5364',load:'#ff5a38',
  hip:'#7fb2ff',knee:'#f0c24b',ankle:'#5fd3a4',shoulder:'#7fb2ff',elbow:'#f0c24b',spine:'#5fd3a4',floor:'#2b303b',hole:'#0e1014',sel:'#ebe7de',txt:'#9ba1ae'};
var CLA={skin:'#c9d0dc',edge:'#7b879c',far:'#e3e7ed',farE:'#b7bfcc',mus:'#b1bbcb',hot:[240,70,34],cold:[177,187,203],eq:'#6f7989',eqD:'#a3acba',load:'#e2401b',
  hip:'#2360c4',knee:'#966700',ankle:'#0c7650',shoulder:'#2360c4',elbow:'#966700',spine:'#0c7650',floor:'#c6ccd6',hole:'#ffffff',sel:'#15181e',txt:'#555c6a'};
var C=Object.assign({},OSC);
function modo(claro){Object.assign(C,claro?CLA:OSC);colores();}
var JN={hip:'cadera',knee:'rodilla',ankle:'tobillo',shoulder:'hombro',elbow:'codo',spine:'columna'}, JP={spine:'co',hip:'hi',knee:'kn',ankle:'an',shoulder:'sh',elbow:'el'};
var ALL=['hip','knee','ankle','shoulder','elbow','spine'];
function foot(j,l){var dx=j[0]-l.p[0],dy=j[1]-l.p[1],k=dx*l.d[0]+dy*l.d[1];return [l.p[0]+l.d[0]*k,l.p[1]+l.d[1]*k];}
function dist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
function arms(p){
  if(p.arms)return p.arms;var o={};
  ALL.forEach(function(j){var q=p[JP[j]];o[j]=q?dist(q,foot(q,p.load)):0;});return o;
}
var maxC={};
function maxes(ex){
  if(maxC[ex.id])return maxC[ex.id];var m={};ALL.forEach(function(j){m[j]=.001;});
  (ex.vars||[['']]).forEach(function(v){for(var i=0;i<=24;i++){var a=arms(ex.pose(i/24,v[0]));for(var j in a)m[j]=Math.max(m[j],a[j]);}});
  return maxC[ex.id]=m;
}
/* mu: [músculo, articulación, peso, base, crece] */
function demand(ex,t,v){
  var p=ex.pose(t,v),a=arms(p),mx=maxes(ex),o={};
  ex.mu.forEach(function(m){
    var k=ex.bell?Math.sin(Math.PI*(.12+.76*t)):(a[m[1]]||0)/mx[m[1]];
    if(m[4])k=0;
    o[m[0]]=Math.max(0,Math.min(1,m[3]*(m[4]?(.45+.55*t):1)+m[2]*k));
  });
  return {pose:p,arms:a,mus:o};
}

var boxC={};
function frame(ex,asp){
  var id=ex.id+asp.toFixed(2),W=H*asp;if(boxC[id])return boxC[id];var x0=1e9,x1=-1e9,y0=0,y1=-1e9;
  if(ex.pose(0).tumba){x0=-86;x1=86;y1=96;}
  else if(ex.view==='F'){var L=!!ex.pose(0).legs;x0=L?-62:-84;x1=-x0;y1=L?142:180;}
  else if(ex.view==='T'){x0=-80;x1=80;y0=-22;y1=136;}
  else (ex.vars||[['']]).forEach(function(v){for(var i=0;i<=12;i++){var p=ex.pose(i/12,v[0]),u=[(p.sh[0]-p.hi[0])/50,(p.sh[1]-p.hi[1])/50],P=[p.hi,p.sh,p.kn,p.an,p.el,p.ha,[p.sh[0]+u[0]*32,p.sh[1]+u[1]*32],[p.an[0]+16,p.an[1]]];
    if(p.far)P.push(p.far.an,[p.far.an[0]-12,p.far.an[1]]);if(p.farArm)P.push([48,50]);if(p.lift)P.push([0,196]);if(p.lado)P.push([-52,150],[52,0]);if(p.co)P.push([p.an[0]-(p.an[0]<p.kn[0]?17:0),p.an[1]+(p.toe>0&&p.toe<170?17:0)]);
    P.forEach(function(q){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);});
    (p.eq||[]).forEach(function(z){if(z[0]==='plate'||z[0]==='db')y1=Math.max(y1,z[2]+(z[3]||6));});}});
  x0-=17;x1+=17;y0-=8;y1+=9;var k=Math.max((x1-x0)/W,(y1-y0)/H,.62);
  return boxC[id]={k:k,cx:(x0+x1)/2,y0:y0+((y1-y0)-H*k)/2*((y1-y0)<H*k?.35:1)};
}
/* colores en números para el 3D; se rehacen al cambiar de modo */
function rgb(h){return [1,3,5].map(function(i){return parseInt(h.substr(i,2),16)/255;});}
function entre(a,b,k){return a.map(function(x,i){return x+(b[i]-x)*k;});}
function colores(){
  var f=C.cold.map(function(x){return x/255;}),c=C.hot.map(function(x){return x/255;});
  C.rgb={skin:rgb(C.skin),edge:rgb(C.edge),eq:rgb(C.eq),eqD:rgb(C.eqD),sel:rgb(C.sel),lejos:rgb(C.far),quieto:entre(rgb(C.skin),rgb(C.mus),.6)};
  C.calor=function(v){return entre(f,c,Math.max(0,Math.min(1,v)));};
}
colores();
/* opt: lev palancas, sel músculo elegido, giro en grados desde la vista de partida del ejercicio, plana para no usar WebGL */
function draw(cv,ex,t,v,opt){
  var r=cv.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,SIM.fino),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr),D=demand(ex,t,v);if(!w||!h)return D;
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  var B=frame(ex,w/h),V=CUERPO.vista(ex),E=CUERPO.escena(ex,D.pose,v,D.mus,C,opt);
  CAMARA.pinta(cv.getContext('2d'),w,h,E,h/H/B.k,[B.cx,B.y0+H*B.k/2,0],(V.giro+(opt.giro||0))*Math.PI/180,V.alto*Math.PI/180,C,E.plano||ex.view||'L',opt.plana||SIM.plana);
  return D;
}
/* fino: píxeles por punto como mucho; la app lo baja si el móvil no llega a pintar con soltura */
window.SIM={fino:2.5,draw:draw,demand:demand,JN:JN,C:C,modo:modo};
})();
