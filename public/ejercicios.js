/* Ejercicios de la rutina PPLB x2 + sentadilla pendular.
   Coordenadas en cm aproximados, x hacia delante (derecha), y hacia arriba. t va de 0 (inicio) a 1 (fin del primer tramo).
   Cada pose devuelve articulaciones y la línea de la carga; las palancas se calculan en sim.js. */
(function(){
'use strict';
var R=Math.PI/180, SH=43, TH=43, TO=50, UA=30, FA=27;
function L(a,b,t){return a+(b-a)*t;}
function go(p,ang,l){return [p[0]+l*Math.cos(ang*R),p[1]+l*Math.sin(ang*R)];}
function off(p,x,y){return [p[0]+x,p[1]+y];}
function mix(a,b,t){return [L(a[0],b[0],t),L(a[1],b[1],t)];}
/* articulación intermedia; s=+1 a la izquierda de A->B, -1 a la derecha */
function ik(A,B,l1,l2,s){
  var dx=B[0]-A[0],dy=B[1]-A[1],d=Math.sqrt(dx*dx+dy*dy)||.001,dd=Math.min(d,l1+l2-.01);
  var a=(l1*l1-l2*l2+dd*dd)/(2*dd),h=Math.sqrt(Math.max(0,l1*l1-a*a)),ux=dx/d,uy=dy/d;
  return [A[0]+ux*a-uy*h*s,A[1]+uy*a+ux*h*s];
}
var DOWN=[0,-1],UP=[0,1];
function to(a,b){var x=b[0]-a[0],y=b[1]-a[1],d=Math.sqrt(x*x+y*y)||1;return [x/d,y/d];}
/* posturas base */
function stand(lean,o){o=o||{};var an=[o.x||0,8],kn=off(an,3,42.8),hi=off(kn,-4,42.7),sh=go(hi,90-lean,TO);return {an:an,kn:kn,hi:hi,sh:sh};}
function seat(dir,o){o=o||{};var hi=o.hi||[-10,48],kn=off(hi,42.5,2),an=off(kn,1,-42);return {hi:hi,kn:kn,an:an,sh:go(hi,dir,TO)};}
function arm(p,ua,fa){p.el=go(p.sh,ua,UA);p.ha=go(p.el,fa,FA);return p;}
function reach(p,ha,s){p.ha=ha;p.el=ik(p.sh,ha,UA,FA,s);return p;}
function hang(p){p.kn=go(p.hi,-66,TH);p.an=go(p.kn,-168,SH);p.toe=-168;return p;}

/* ---- piernas ---- */
function squat(t,v){
  var g=v==='g',an=[g?14:0,8],al=g?L(4,12,t):L(4,33,t),be=L(86,-3,t),bx=2;
  var kn=[an[0]+SH*Math.sin(al*R),an[1]+SH*Math.cos(al*R)],hi=[kn[0]-TH*Math.cos(be*R),kn[1]+TH*Math.sin(be*R)];
  var th=Math.asin(Math.max(-1,Math.min(1,(bx-hi[0])/TO))),sh=[hi[0]+TO*Math.sin(th),hi[1]+TO*Math.cos(th)];
  var p={an:an,kn:kn,hi:hi,sh:sh},bar=off(sh,-3,5);p.el=go(sh,-68,25);p.ha=off(sh,2,5);
  p.load={p:bar,d:to(bar,[an[0]+6,2])};p.eq=[['rail',bar[0]],['plate',bar[0],bar[1],15]];return p;
}
function bulg(t,v){
  var an=[8,8],al=v==='q'?L(4,30,t):L(1,4,t),be=L(72,6,t),bx=4;
  var kn=[an[0]+SH*Math.sin(al*R),an[1]+SH*Math.cos(al*R)],hi=[kn[0]-TH*Math.cos(be*R),kn[1]+TH*Math.sin(be*R)];
  var th=Math.asin(Math.max(-1,Math.min(1,(bx-hi[0])/TO))),sh=[hi[0]+TO*Math.sin(th),hi[1]+TO*Math.cos(th)];
  var p={an:an,kn:kn,hi:hi,sh:sh},bar=off(sh,-3,5),ra=[-66,44];p.el=go(sh,-68,25);p.ha=off(sh,2,5);
  p.far={an:ra,kn:ik(hi,ra,TH,SH,1),toe:200};
  p.load={p:bar,d:to(bar,[an[0]+6,2])};p.eq=[['rail',bar[0]],['box',-86,0,30,36],['plate',bar[0],bar[1],15]];return p;
}
var pendCache={};
function pend(t,v){
  var ax=v==='g'?8:(v==='q'?-5:1),Q=[-128,58],hb=[-17,35],sb=[-10,84.5],an=[ax,10];
  function rot(p,d){var c=Math.cos(d*R),s=Math.sin(d*R),x=p[0]-Q[0],y=p[1]-Q[1];return [Q[0]+x*c-y*s,Q[1]+x*s+y*c];}
  if(pendCache[v]===undefined){var d=0;while(d<40){var h=rot(hb,d);if(Math.hypot(h[0]-an[0],h[1]-an[1])>83)break;d+=.25;}pendCache[v]=d;}
  var dl=pendCache[v]*(1-t),hi=rot(hb,dl),sh=rot(sb,dl),foot=[an[0]+5,2];
  var p={hi:hi,sh:sh,an:an,kn:ik(hi,an,TH,SH,1)};reach(p,off(sh,16,4),-1);
  var sp=off(sh,8,9);p.load={p:sp,d:to(sp,foot)};p.back=1;p.eq=[['box',an[0]-16,-6,42,9],['lever',Q[0],Q[1],mix(hi,sh,.5)[0]-14,mix(hi,sh,.5)[1]],['pad',sh[0]+2,sh[1]+9,sh[0]+15,sh[1]+6,6]];return p;
}
function rdl(t){
  var an=[0,8],kn=[L(3,2,t),50.8],g=L(3,31,t),hi=[kn[0]-TH*Math.sin(g*R),kn[1]+TH*Math.cos(g*R)],le=L(4,79,t);
  var sh=go(hi,90-le,TO),bx=7,dx=bx-sh[0],ha=[bx,sh[1]-Math.sqrt(Math.max(0,56*56-dx*dx))];
  var p={an:an,kn:kn,hi:hi,sh:sh};reach(p,ha,-1);p.headUp=L(0,18,t);p.load={p:ha,d:DOWN};p.eq=[['plate',ha[0],ha[1],15]];return p;
}
function legext(t,v){
  var hi=[-22,52],kn=off(hi,43,0),an=go(kn,L(-100,-6,t),SH-3),p={hi:hi,kn:kn,an:an,sh:go(hi,v==='r'?132:98,TO)};
  reach(p,off(hi,4,2),v==='r'?1:-1);var d=to(kn,an);p.load={p:an,d:[d[1],-d[0]]};
  p.toe=L(-10,75,t);p.back=1;p.seat=1;p.eq=[['roller',an[0]-6*d[1],an[1]+6*d[0]]];return p;
}
function legcurl(t,v){
  var hi,kn,an,p,d;
  if(v==='t'){hi=[12,52];kn=off(hi,-43,0);an=go(kn,L(178,68,t),SH-3);p={hi:hi,kn:kn,an:an,sh:go(hi,0,TO)};reach(p,off(p.sh,14,-24),1);p.toe=L(178,68,t)-80;p.prone=1;}
  else{hi=[-22,52];kn=off(hi,43,0);an=go(kn,L(-4,-108,t),SH-3);p={hi:hi,kn:kn,an:an,sh:go(hi,102,TO)};reach(p,off(hi,18,8),-1);p.toe=L(80,-20,t);p.back=1;p.seat=1;}
  d=to(kn,an);p.load={p:an,d:[-d[1],d[0]]};p.eq=[['roller',an[0]+6*d[1],an[1]-6*d[0]]];return p;
}
function legpress(t,v){
  var hi=[-42,42],y=v==='g'?62:(v==='q'?40:50),an=[L(38,2,t),y],p={hi:hi,an:an,sh:go(hi,122,TO)};
  p.kn=ik(hi,an,TH,SH,1);p.toe=88;reach(p,off(hi,10,-2),1);p.far={an:[6,8],kn:ik(hi,[6,8],TH,SH,1),toe:0};
  p.load={p:off(an,8,8),d:[-1,0]};p.back=1;p.seat=1;p.eq=[['plateV',an[0]+9,y-18,y+30]];return p;
}
function calf(t){
  var b=[10,16],f=L(-22,34,t),an=go(b,180-f,17),kn=[an[0]+1+L(1,0,t),an[1]+SH],hi=off(kn,0,TH),p={an:an,kn:kn,hi:hi,sh:off(hi,2,TO)};
  p.toePt=b;reach(p,off(p.sh,14,4),-1);p.load={p:b,d:UP};p.eq=[['box',4,0,34,13],['pad',p.sh[0]-9,p.sh[1]+9,p.sh[0]+9,p.sh[1]+9,7]];return p;
}
/* ---- empuje ---- */
function press(dir,hi,bot,top,smith){return function(t){
  var p={hi:hi,sh:go(hi,dir,TO)};p.an=[hi[0]+46,8];p.kn=ik(hi,p.an,TH,SH,1);
  var ha=mix(off(p.sh,bot[0],bot[1]),off(p.sh,top[0],top[1]),t);reach(p,ha,-1);p.load={p:ha,d:DOWN};p.back=1;p.seat=1;
  p.eq=(smith?[['rail',p.sh[0]+(bot[0]+top[0])/2]]:[]).concat([smith?['plate',ha[0],ha[1],13]:['db',ha[0],ha[1]]]);return p;};}
function dips(t){
  var h=[8,92],sh=[L(5,20,t),L(147,113,t)],p={sh:sh,hi:go(sh,L(262,242,t),TO)};hang(p);reach(p,h,-1);p.load={p:h,d:UP};
  p.eq=[['post',8,92],['bar',-8,92,26,92]];return p;
}
/* ---- tirón ---- */
function pulldown(t){
  var p=seat(L(91,103,t),{hi:[-12,45]});reach(p,off(p.sh,L(14,20,t),L(54,3,t)),-1);p.load={p:p.ha,d:to(p.ha,[12,205])};
  p.seat=1;p.eq=[['cable',p.ha[0],p.ha[1],12,192],['pad',p.kn[0]-22,p.kn[1]+13,p.kn[0]-8,p.kn[1]+13,9],['grip',p.ha[0],p.ha[1]]];return p;
}
function chin(t){
  var h=[12,186],sh=[h[0]-L(5,17,t),h[1]-L(55,13,t)],p={sh:sh,hi:go(sh,L(268,284,t),TO)};hang(p);reach(p,h,-1);p.load={p:h,d:UP};
  p.eq=[['grip',h[0],h[1]]];p.lift=1;return p;
}
function row(t){
  var hi=[-38,26],p={hi:hi,an:[34,30],sh:go(hi,L(84,94,t),TO)};p.kn=ik(hi,p.an,TH,SH,1);p.toe=75;reach(p,off(p.sh,L(52,10,t),L(-16,-25,t)),-1);
  p.load={p:p.ha,d:to(p.ha,[112,52])};p.seat=1;p.eq=[['cable',p.ha[0],p.ha[1],112,52],['plateV',44,16,48],['grip',p.ha[0],p.ha[1]]];return p;
}
function barrow(t){
  var an=[0,8],kn=[9,50],hi=[-19,82.5],sh=go(hi,33,TO),p={an:an,kn:kn,hi:hi,sh:sh};reach(p,mix([14,sh[1]-55.5],[3,sh[1]-24],t),-1);
  p.load={p:p.ha,d:DOWN};p.headUp=12;p.eq=[['plate',p.ha[0],p.ha[1],15]];return p;
}
function kneelpull(t){
  var hi=[-14,50],p={hi:hi,kn:[28,49],an:[30,8],sh:go(hi,L(80,92,t),TO),far:{kn:[-16,8],an:[-56,7],toe:200}};
  reach(p,off(p.sh,L(37,6,t),L(41,-23,t)),-1);p.load={p:p.ha,d:to(p.ha,[88,196])};p.eq=[['cable',p.ha[0],p.ha[1],88,196],['grip',p.ha[0],p.ha[1]]];return p;
}
function pullover(t,v){
  var p;if(v==='k'){p={hi:[-22,48],kn:[-12,8],an:[-52,7],toe:200};}else{p={an:[-20,8],kn:[-14,50],hi:[-34,87]};}
  p.sh=go(p.hi,v==='k'?68:52,TO);var a=L(48,-100,t);p.el=go(p.sh,a-4,UA);p.ha=go(p.el,a+8,FA);
  p.load={p:p.ha,d:to(p.ha,[96,190])};p.eq=[['cable',p.ha[0],p.ha[1],96,190],['grip',p.ha[0],p.ha[1]]];return p;
}
function unirow(t){
  var an=[-20,8],kn=[-12,50],hi=[-40,82.5],sh=go(hi,24,TO),p={an:an,kn:kn,hi:hi,sh:sh};reach(p,mix(off(sh,43,-34),off(sh,-14,-24),t),-1);
  p.farArm=[28,60];p.headUp=10;p.load={p:p.ha,d:to(p.ha,[112,50])};p.eq=[['box',14,0,34,56],['cable',p.ha[0],p.ha[1],112,50],['grip',p.ha[0],p.ha[1]]];return p;
}
/* ---- brazo ---- */
function hammer(t){var p=arm(seat(94),-90,L(-84,52,t));p.load={p:p.ha,d:DOWN};p.seat=1;p.back=1;p.eq=[['db',p.ha[0],p.ha[1]]];return p;}
function bayes(t){var p=arm(stand(8,{x:10}),L(-118,-108,t),L(-112,38,t));p.far={an:[-14,8],kn:[2,49],toe:0};p.load={p:p.ha,d:to(p.ha,[-104,14])};p.eq=[['cable',p.ha[0],p.ha[1],-104,14],['grip',p.ha[0],p.ha[1]]];return p;}
function inccurl(t){var p=seat(133,{hi:[8,44]});arm(p,-94,L(-92,42,t));p.load={p:p.ha,d:DOWN};p.seat=1;p.back=1;p.eq=[['db',p.ha[0],p.ha[1]]];return p;}
function cablecurl(t){var p=arm(stand(2,{x:-10}),-86,L(-76,56,t));p.load={p:p.ha,d:to(p.ha,[44,4])};p.eq=[['cable',p.ha[0],p.ha[1],44,4],['grip',p.ha[0],p.ha[1]]];return p;}
function pushdown(t){var p=arm(stand(10,{x:-10}),-84,L(58,-80,t));p.load={p:p.ha,d:to(p.ha,[42,196])};p.eq=[['cable',p.ha[0],p.ha[1],42,196],['grip',p.ha[0],p.ha[1]]];return p;}
function katana(t){var p=seat(92);arm(p,L(98,92,t),L(236,96,t));p.load={p:p.ha,d:DOWN};p.seat=1;p.eq=[['db',p.ha[0],p.ha[1]]];return p;}
function french(t){var hi=[24,50],p={hi:hi,sh:go(hi,180,TO),an:[66,8]};p.kn=ik(hi,p.an,TH,SH,1);arm(p,L(112,104,t),L(208,104,t));p.load={p:p.ha,d:DOWN};p.back=1;p.eq=[['db',p.ha[0],p.ha[1]]];return p;}

/* ---- core: el tronco se dobla por co, a la altura de la cintura; de ahí sale la palanca de la columna ---- */
function dobla(p,abajo,arriba){p.co=go(p.hi,abajo,23);p.sh=go(p.co,arriba,27);return p;}
function peso(p){return mix(mix(p.hi,p.kn,.43),mix(p.kn,p.an,.6),.38);} /* centro de masas aproximado de las piernas */
function crunchcable(t){
  var a=L(66,-4,t),p=dobla({hi:[-20,49],kn:[-6,7],an:[-46,7],toe:200},L(80,58,t),a);reach(p,go(go(p.sh,a,19),a-90,9),-1);
  p.load={p:p.ha,d:to(p.ha,[60,192])};p.eq=[['cable',p.ha[0],p.ha[1],60,192]];return p;
}
function rollout(t){
  var kn=[-52,7],p=dobla({kn:kn,an:[-92,7],toe:200,hi:go(kn,L(82,38,t),TH)},L(20,2,t),L(-4,-14,t)),y=12,dy=p.sh[1]-y,r=L(54,55.5,t);
  reach(p,[p.sh[0]+Math.sqrt(Math.max(0,r*r-dy*dy)),y],1);p.headUp=L(0,10,t);p.load={p:p.ha,d:UP};p.eq=[['rueda',p.ha[0],p.ha[1],11]];return p;
}
function colgado(t){
  var h=[12,186],sh=[7,131.5],p={sh:sh,co:go(sh,L(268,262,t),27)};p.hi=go(p.co,L(268,304,t),23);reach(p,h,-1);
  p.kn=go(p.hi,L(-86,38,t),TH);p.an=go(p.kn,L(-96,-70,t),SH);p.toe=L(-70,-30,t);p.lift=1;p.load={p:peso(p),d:DOWN};p.eq=[['grip',h[0],h[1]]];return p;
}
function inverso(t){
  var sh=[-34,86],p={sh:sh,co:go(sh,-30,27)};p.hi=go(p.co,L(-30,22,t),23);p.kn=go(p.hi,L(34,128,t),TH);p.an=go(p.kn,L(-52,34,t),SH);p.toe=L(20,100,t);
  reach(p,go(go(sh,150,27),60,-7),-1);p.load={p:peso(p),d:DOWN};var n=[-.5*14.5,-.866*14.5],a=go(sh,150,40),b=go(sh,-30,60);
  p.eq=[['banco',a[0]+n[0],a[1]+n[1],b[0]+n[0],b[1]+n[1]]];return p;
}
/* la carga tira de lado: la palanca es lo lejos que están las manos del cuerpo */
function pallof(t){var p=stand(3,{x:-8});p.co=mix(p.hi,p.sh,.46);reach(p,off(p.sh,L(17,53,t),L(-20,-15,t)),-1);p.lado=1;p.load={p:p.ha,d:DOWN};p.arms={spine:p.ha[0]-p.co[0]};return p;}
/* de lado y apoyado en un codo; h es la altura de la cadera */
function planchalat(t){var h=L(22,38,t);return {tumba:1,h:h,arms:{spine:L(38,41,t)}};}

/* vistas especiales: frontal (F) y desde arriba (T): devuelven un ángulo y las palancas ya resueltas */
function latDb(t){var a=L(8,86,t);return {a:a,db:1,arms:{shoulder:55*Math.sin(a*R)}};}
function latMq(t){var a=L(8,86,t);return {a:a,pad:1,arms:{shoulder:29}};}
function adduct(t){return {a:L(46,4,t),legs:1,arms:{hip:30}};}
function flyT(t){return {a:L(-14,82,t),arms:{shoulder:48}};}
function rearT(t){return {a:L(80,-12,t),rear:1,arms:{shoulder:52}};}

/* ---------- FUENTES DE TÉCNICA ---------- */
window.EVID={
 agr:['Buonsenso et al. 2025: siete agarres e inclinaciones en el jalón','https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12452428/'],
 agr2:['Lusk et al. 2010: prono, supino, ancho y estrecho','https://pure.psu.edu/en/publications/grip-width-and-forearm-orientation-effects-on-muscle-activity-dur/'],
 tri:['Maeo et al. 2023: tríceps por encima de la cabeza','https://pubmed.ncbi.nlm.nih.gov/35819335/'],
 ham:['Maeo et al. 2021: curl femoral sentado y tumbado','https://pubmed.ncbi.nlm.nih.gov/33009197/'],
 rf:['Larsen et al. 2025: extensión de rodilla reclinada','https://pubmed.ncbi.nlm.nih.gov/39699974/'],
 calf:['Kinoshita et al. 2023: gemelo de pie y sentado','https://pmc.ncbi.nlm.nih.gov/articles/PMC10753835'],
 tec:['Revisión de técnica para hipertrofia (2024)','https://pmc.ncbi.nlm.nih.gov/articles/PMC10801605/'],
 core:['Escamilla et al. 2006: rueda, rodillas colgado y encogimiento inverso','https://pubmed.ncbi.nlm.nih.gov/16649890/'],
 core2:['Escamilla et al. 2006: deslizamientos frente a encogimientos','https://pubmed.ncbi.nlm.nih.gov/16494072/'],
 core3:['Escamilla et al. 2016: planchas frente a encogimientos','https://pmc.ncbi.nlm.nih.gov/articles/PMC4922527'],
 core4:['Oliva-Lozano y Muyor 2020: revisión de 67 estudios de core','https://pmc.ncbi.nlm.nih.gov/articles/PMC7345922'],
 core5:['Encogimiento con distintas cargas (2009)','https://pubmed.ncbi.nlm.nih.gov/19376473/'],
 core6:['Press Pallof: estudio piloto con cuatro personas','https://digitalcommons.wku.edu/ijesab/vol8/iss9/12'],
 core7:['Ecografía del recto abdominal por zonas (2023)','https://pmc.ncbi.nlm.nih.gov/articles/PMC10824285/'],
 lp:['Wolf et al. 2025: parciales en estiramiento','https://peerj.com/articles/18904']
};

/* ---------- EJERCICIOS ----------
   d día · st extremo donde el músculo principal está más estirado (0/1) · up=1 si 0->1 es la subida (concéntrica)
   mu: [músculo, articulación, peso, base] ; j articulaciones cuya palanca se enseña */
var GQ=[['n','Neutro'],['q','Más cuádriceps'],['g','Más glúteo']];
window.EX=[
/* PULL */
{id:'jalon',d:'pull',n:'Jalón al pecho prono',pose:pulldown,st:0,up:1,j:['shoulder','elbow'],bell:1,
 plan:[['Pull 1 y 2','2×10–12 + parciales al fallo bajando escápulas']],
 mu:[['Dorsal ancho','shoulder',.35,.65],['Redondo mayor','shoulder',.35,.5],['Bíceps braquial','elbow',.3,.25],['Trapecio','shoulder',.2,.3],['Romboides','shoulder',.2,.3]],
 pts:['Brazos arriba y hombros subidos: el dorsal está estirado. No sueltes la tensión.','Empieza bajando las escápulas y luego lleva los codos hacia el suelo.','Barra a la altura de la clavícula, pecho alto. Bajar más solo adelanta los hombros.'],
 cues:['Agarre algo más ancho que los hombros, el que te deje estirar bien arriba. Más ancho o más estrecho cambia poco el trabajo del dorsal.','Piensa en bajar los codos, no en tirar con las manos.','Inclina el tronco 10–15° y mantenlo quieto.','En los parciales, usa la mitad de arriba: es donde el dorsal está estirado.'],bad:'Balancear el tronco para arrancar la barra.',ev:['agr','agr2','lp']},
{id:'gironda',d:'pull',n:'Remo gironda',pose:row,st:0,up:1,j:['shoulder','elbow'],
 plan:[['Pull 1','1×10–12 + retracciones al fallo'],['Pull 2','3×10–12 + retracciones al fallo']],
 mu:[['Romboides','shoulder',.4,.55],['Trapecio','shoulder',.4,.55],['Deltoides posterior','shoulder',.4,.35],['Dorsal ancho','shoulder',.3,.35],['Bíceps braquial','elbow',.3,.15],['Erectores espinales','hip',0,.35]],
 pts:['Deja que las escápulas se separen: ahí se estira la espalda alta.','Junta las escápulas mientras los codos van hacia atrás.','Codos detrás del tronco, pecho fuera. Aguanta un instante.'],
 cues:['Para espalda alta: agarre ancho y codos abiertos (unos 60–70° del tronco).','Agarre estrecho y codos pegados desplaza el trabajo al dorsal.','Mueve las escápulas en todo el recorrido; el tronco apenas se mueve.'],bad:'Convertirlo en un remo de lumbar, echándote atrás en cada repetición.',ev:['tec']},
{id:'remobarra',d:'pull',n:'Remo con barra',pose:barrow,st:0,up:1,j:['hip','shoulder'],
 plan:[['Pull 1','1×6–8 + 1×8–10']],
 mu:[['Dorsal ancho','shoulder',.4,.5],['Romboides','shoulder',.3,.5],['Trapecio','shoulder',.3,.5],['Deltoides posterior','shoulder',.3,.35],['Bíceps braquial','elbow',.3,.15],['Erectores espinales','hip',.3,.45],['Isquiotibiales','hip',.15,.25]],
 pts:['Brazos largos y espalda firme: la cadera ya está sujetando la carga.','Tira de los codos hacia el techo, con la barra cerca de los muslos.','Barra al abdomen. Si tienes que incorporarte, pesa demasiado.'],
 cues:['Bloquea el tronco a unos 30–45° del suelo antes de tirar.','Barra al ombligo para el dorsal; al esternón, con codos abiertos, para espalda alta.','Baja en 2 segundos, sin dejar caer la barra.'],bad:'Subir el tronco para robar impulso con la cadera.',ev:['tec']},
{id:'jalonuni',d:'pull',n:'Jalón unilateral caballero',pose:kneelpull,st:0,up:1,j:['shoulder','elbow'],
 plan:[['Pull 1','3×8–10 + 1 descendente en la última']],
 mu:[['Dorsal ancho','shoulder',.45,.55],['Redondo mayor','shoulder',.4,.45],['Bíceps braquial','elbow',.3,.2],['Oblicuos','hip',0,.25]],
 pts:['Deja que el cable tire del hombro hacia arriba y adelante.','Codo hacia el bolsillo de atrás, pegado al cuerpo.','Codo a la altura de la cintura. No gires el tronco para llegar más lejos.'],
 cues:['Coloca el cuerpo para que el cable siga la línea de tu brazo.','Guía con el codo hacia la cadera: es la línea de las fibras del dorsal.','Aprieta el glúteo de la pierna apoyada para no arquear la espalda.'],bad:'Rotar el tronco y terminar el tirón con el hombro adelantado.',ev:['tec']},
{id:'pullover',d:'pull',n:'Pull over en polea',pose:pullover,st:0,up:1,j:['shoulder'],vars:[['s','De pie, unilateral'],['k','De rodillas, cuerda']],
 plan:[['Pull 1 (unilateral, con tobillera)','2×12–15 + descendente'],['Pull 2 (cuerda, de rodillas)','3×12–15 + descendente']],
 mu:[['Dorsal ancho','shoulder',.7,.3],['Redondo mayor','shoulder',.6,.3],['Tríceps braquial','shoulder',.2,.15],['Abdominales','hip',0,.25]],
 pts:['Brazo por encima de la cabeza: máximo estiramiento del dorsal.','Aquí la palanca es mayor: es la parte más dura.','Mano junto al muslo. La palanca ya baja: no hace falta aguantar aquí.'],
 cues:['Codo casi fijo, un poco flexionado: solo se mueve el hombro.','Con la tobillera quitas el agarre de la ecuación.','Inclina el tronco para ganar recorrido arriba.'],bad:'Doblar el codo y convertirlo en una extensión de tríceps.',ev:['tec']},
{id:'posterior',d:'pull',n:'Posterior en peck-deck',view:'T',pose:rearT,st:0,up:1,j:['shoulder'],
 plan:[['Pull 1 y 2','3×12–15']],
 mu:[['Deltoides posterior','shoulder',0,.95],['Romboides','shoulder',0,.5,1],['Trapecio','shoulder',0,.5,1],['Redondo mayor','shoulder',0,.3]],
 pts:['Brazos al frente: el deltoides posterior está estirado.','Abre en arco, con las manos lejos del cuerpo.','Brazos en línea con los hombros. Más atrás ya trabajan las escápulas.'],
 cues:['Ajusta el asiento para que las manos queden a la altura del hombro.','Para aislar el hombro, abre sin juntar escápulas.','Peso ligero y sin tirones: es un músculo pequeño.'],bad:'Subir los hombros hacia las orejas.',ev:['tec']},
{id:'dominada',d:'pull',n:'Dominada supina',pose:chin,st:0,up:1,j:['shoulder','elbow'],bell:1,
 plan:[['Pull 1 y 2','1×6–8 + 1×8–10 (con banda si hace falta)']],
 mu:[['Dorsal ancho','shoulder',.35,.6],['Bíceps braquial','elbow',.4,.45],['Redondo mayor','shoulder',.3,.45],['Braquial','elbow',.3,.4],['Trapecio','shoulder',.2,.3],['Abdominales','hip',0,.25]],
 pts:['Cuelga con los brazos largos, pero con el hombro activo.','Pecho hacia la barra y codos hacia las costillas.','Barbilla por encima de la barra. Baja controlando.'],
 cues:['Agarre a la anchura de los hombros, palmas hacia ti.','Baja hasta estirar los brazos en cada repetición.','La banda ayuda más abajo: elige la que te deje en 6–10.'],bad:'Quedarte en medias repeticiones por la parte de arriba.',ev:['tec']},
{id:'remouni',d:'pull',n:'Remo unilateral en polea',pose:unirow,st:0,up:1,j:['shoulder','elbow'],
 plan:[['Pull 2','3×8–10 + 1 descendente en la última']],
 mu:[['Dorsal ancho','shoulder',.35,.6],['Romboides','shoulder',.2,.4],['Trapecio','shoulder',.2,.4],['Deltoides posterior','shoulder',.2,.3],['Bíceps braquial','elbow',.3,.2]],
 pts:['Deja que el brazo se vaya lejos y la escápula se abra.','Codo pegado al costado, hacia la cadera.','Codo a la altura del tronco. Pausa breve.'],
 cues:['Apoya bien la otra mano: el banco quita trabajo a la lumbar.','Codo bajo y cerca del cuerpo si buscas dorsal.','Los hombros miran al suelo en todo momento.'],bad:'Girar el tronco para acabar la repetición.',ev:['tec']},
/* PUSH */
{id:'latmaq',d:'push',n:'Elevación lateral en máquina',view:'F',pose:latMq,st:0,up:1,j:['shoulder'],
 plan:[['Push 1 y 2','3×12–15 + descendente en cada serie']],
 mu:[['Deltoides lateral','shoulder',0,.95],['Deltoides anterior','shoulder',0,.35],['Trapecio','shoulder',0,.3,1]],
 pts:['La máquina ya carga aquí abajo, algo que la mancuerna no hace.','Empuja con los codos hacia fuera, no hacia arriba.','Brazos a la altura del hombro. Más arriba entra el trapecio.'],
 cues:['Alinea el eje de la máquina con tu hombro.','Empuja contra la almohadilla con el codo.','Aprovecha el tramo de abajo: baja lento y del todo.'],bad:'Encoger los hombros para mover más peso.',ev:['tec']},
{id:'latdb',d:'push',n:'Elevación lateral de pie',view:'F',pose:latDb,st:0,up:1,j:['shoulder'],
 plan:[['Push 1, Push 2 y Brazo 2','7×10 con 10 s de descanso']],
 mu:[['Deltoides lateral','shoulder',.9,.08],['Deltoides anterior','shoulder',.35,.05],['Trapecio','shoulder',.4,.05]],
 pts:['Abajo apenas hay palanca: no descansa el peso, pero casi.','La palanca crece según el brazo se separa.','Punto más duro: brazo horizontal. Con 7×10 no hace falta pausa.'],
 cues:['Sube un poco por delante del cuerpo (unos 20–30°), no en cruz pura.','Lanza las manos lejos, hacia las paredes.','Con solo 10 s de descanso, elige un peso que te deje terminar la 7.ª serie limpia.'],bad:'Impulsarte con las piernas en las últimas series.',ev:['tec']},
{id:'lat65',d:'brazo',n:'Elevación lateral en banco 65°',view:'F',pose:latDb,bench:1,st:0,up:1,j:['shoulder'],
 plan:[['Brazo 1','2×12–15 + parciales al fallo']],
 mu:[['Deltoides lateral','shoulder',.9,.08],['Deltoides posterior','shoulder',.45,.05],['Trapecio','shoulder',.35,.05]],
 pts:['Brazos colgando, pecho apoyado en el banco.','El apoyo impide balancearte: todo el esfuerzo es del hombro.','Brazo horizontal: máxima palanca.'],
 cues:['Con el pecho apoyado en el banco entra también algo de deltoides posterior.','Haz los parciales en la mitad de abajo cuando ya no llegues arriba.','Cuello relajado, sin encoger los hombros.'],bad:'Despegar el pecho del banco para subir más.',ev:['lp']},
{id:'pressplano',d:'push',n:'Press plano',pose:press(180,[30,50],[17,17],[4,56],1),st:0,up:1,j:['shoulder','elbow'],
 plan:[['Push 1 (multipower)','1×6–8, 1×8–10, 1×10–12'],['Push 2 (mancuernas)','1×6–8 + 1×8–10']],
 mu:[['Pectoral mayor','shoulder',.55,.42],['Deltoides anterior','shoulder',.45,.3],['Tríceps braquial','elbow',.45,.35],['Serrato anterior','shoulder',0,.2]],
 pts:['Pecho estirado: la parte más dura y la más valiosa.','Empuja la barra hacia arriba manteniendo las escápulas juntas.','Brazos casi rectos. Aquí el pectoral descansa: no te pares.'],
 cues:['Escápulas atrás y abajo, pies firmes.','Codos a unos 45–70° del tronco, no en cruz.','En multipower, coloca el banco para que la barra caiga a la altura del pezón. Con mancuernas, baja un poco más.'],bad:'Rebotar la barra en el pecho.',ev:['tec']},
{id:'pressinc',d:'push',n:'Press inclinado',pose:press(148,[14,46],[17,14],[7,56],0),st:0,up:1,j:['shoulder','elbow'],
 plan:[['Push 1 (mancuernas)','1×6–8 + 1×8–10'],['Push 2 (multipower)','1×6–8, 1×8–10, 1×10–12']],
 mu:[['Pectoral mayor','shoulder',.5,.4],['Deltoides anterior','shoulder',.5,.42],['Tríceps braquial','elbow',.45,.3],['Serrato anterior','shoulder',0,.2]],
 pts:['Mancuernas a los lados del pecho alto, codos bajo las manos.','Sube en un arco suave hacia dentro.','Manos sobre los hombros. No las choques.'],
 cues:['Banco a 30°: más inclinación pasa el trabajo al hombro.','Antebrazo vertical en todo el recorrido.','Baja 2–3 s hasta notar el pecho estirado.'],bad:'Arquear tanto la espalda que el press se vuelva plano.',ev:['tec']},
{id:'aperturas',d:'push',n:'Aperturas en peck-deck',view:'T',pose:flyT,st:0,up:1,j:['shoulder'],
 plan:[['Push 1','2×12–15 + parciales al fallo'],['Push 2','3×12–15 + parciales al fallo']],
 mu:[['Pectoral mayor','shoulder',0,.95],['Deltoides anterior','shoulder',0,.5],['Bíceps braquial','shoulder',0,.15]],
 pts:['Pecho estirado, codos un poco por detrás del cuerpo.','Abraza un barril: el codo no cambia de ángulo.','Manos juntas al frente. Aprieta un instante.'],
 cues:['Asiento a la altura que deje las manos frente al pecho.','Escápulas pegadas al respaldo.','Tus parciales al fallo: en la mitad abierta, con el pecho estirado.'],bad:'Adelantar los hombros para juntar las manos.',ev:['lp']},
{id:'militar',d:'push',n:'Press militar multipower',pose:press(98,[-8,48],[15,4],[5,56],1),st:0,up:1,j:['shoulder','elbow'],
 plan:[['Push 1 y Brazo 1','1×6–8, 1×8–10, 1×10–12'],['Push 2 (banco a 75°)','1×6–8, 1×8–10, 1×10–12'],['Brazo 2','7×10 con 10 s de descanso']],
 mu:[['Deltoides anterior','shoulder',.5,.45],['Deltoides lateral','shoulder',.35,.35],['Tríceps braquial','elbow',.45,.35],['Trapecio','shoulder',0,.35,1],['Serrato anterior','shoulder',0,.3,1]],
 pts:['Barra a la altura de la barbilla o la clavícula, codos por delante.','Empuja recto; la cara deja paso a la barra.','Brazos arriba, hombros activos.'],
 cues:['Codos un poco adelantados, no abiertos en cruz.','Costillas abajo: aprieta el abdomen contra el respaldo.','A 75° entra algo más de pecho alto y suele ser más cómodo para el hombro.'],bad:'Arquear la zona lumbar para empujar con el pecho.',ev:['tec']},
/* PIERNA */
{id:'aductor',d:'pierna',n:'Aducción de cadera',view:'F',pose:adduct,st:0,up:1,j:['hip'],
 plan:[['Pierna 1 y 2','3×12–15 + 1 descendente en la última']],
 mu:[['Aductor mayor','hip',0,.95],['Glúteo mayor','hip',0,.15]],
 pts:['Piernas abiertas: aductores estirados. Entra sin tirones.','Cierra empujando con los muslos, no con los pies.','Rodillas juntas. Aprieta un segundo.'],
 cues:['Abre hasta donde controles y gana recorrido semana a semana.','Pelvis pegada al respaldo.','Vuelve en 2–3 s: que no te abra la máquina.'],bad:'Dejar que las placas choquen y te abran de golpe.',ev:['tec']},
{id:'femoral',d:'pierna',n:'Curl femoral',pose:legcurl,st:0,up:1,j:['knee'],vars:[['s','Sentado'],['t','Tumbado']],
 plan:[['Pierna 1 y 2','2×12–15 + descendente']],
 mu:[['Isquiotibiales','knee',0,.95],['Gastrocnemio','knee',0,.4]],
 pts:['Rodilla casi estirada: isquios largos, sobre todo sentado.','Lleva el talón hacia el glúteo sin levantar la cadera.','Máxima flexión. Pausa corta y vuelve lento.'],
 cues:['Si puedes elegir, sentado: con la cadera flexionada el isquio trabaja más estirado y en el estudio de Maeo creció más.','Alinea la rodilla con el eje de la máquina.','Sentado, inclina el tronco un poco adelante para estirar más.'],bad:'Despegar la cadera para terminar la repetición.',ev:['ham']},
{id:'sentadilla',d:'pierna',n:'Sentadilla multipower',pose:squat,st:1,up:0,j:['knee','hip'],vars:[['q','Pies bajo la barra'],['g','Pies adelantados']],
 plan:[['Pierna 1','1×6–8 + 1×8–10'],['Pierna 2 (pausa de 1 s abajo)','1×6–8 + 1×8–10']],
 mu:[['Cuádriceps','knee',.8,.15],['Glúteo mayor','hip',.75,.12],['Aductor mayor','hip',.6,.08],['Erectores espinales','hip',.25,.25],['Isquiotibiales','hip',.25,.08]],
 pts:['De pie casi no hay palanca: bloquear arriba es descansar.','Rodillas y cadera se doblan a la vez.','Punto más duro. Mantén el pie entero apoyado; aquí va tu pausa de 1 s.'],
 cues:['Pies bajo la barra: la rodilla avanza y manda el cuádriceps.','Pies adelantados: la palanca pasa a la cadera y manda el glúteo.','Baja tan hondo como puedas sin redondear la zona lumbar.'],bad:'Acortar el recorrido para cargar más discos.',ev:['tec']},
{id:'rumano',d:'pierna',n:'Peso muerto rumano',pose:rdl,st:1,up:0,j:['hip','knee'],
 plan:[['Pierna 1 y 2','1×6–8 + 1×8–10']],
 mu:[['Isquiotibiales','hip',.8,.15],['Glúteo mayor','hip',.75,.12],['Erectores espinales','hip',.5,.3],['Aductor mayor','hip',.4,.05],['Antebrazos','elbow',0,.4],['Dorsal ancho','hip',.15,.15]],
 pts:['De pie, rodillas desbloqueadas.','Cadera hacia atrás, como si cerraras una puerta con el glúteo.','Isquios al límite. Para cuando la cadera deje de ir atrás, no cuando toque el suelo.'],
 cues:['La barra roza los muslos: cada centímetro que se aleja carga la espalda.','La tibia queda vertical; la rodilla no avanza.','Sube empujando la cadera al frente, sin hiperextender.'],bad:'Bajar más redondeando la espalda.',ev:['tec']},
{id:'bulgara',d:'pierna',n:'Sentadilla búlgara',pose:bulg,st:1,up:0,j:['hip','knee'],vars:[['g','Tibia vertical (glúteo)'],['q','Rodilla adelantada']],
 plan:[['Pierna 1','1×6–8 + 1×8–10']],
 mu:[['Glúteo mayor','hip',.8,.15],['Cuádriceps','knee',.8,.12],['Aductor mayor','hip',.55,.08],['Isquiotibiales','hip',.35,.08]],
 pts:['Casi todo el peso en la pierna de delante.','Baja en vertical, con el tronco inclinado desde la cadera.','Glúteo estirado bajo carga: el punto que buscas.'],
 cues:['Tibia vertical y tronco inclinado, como pide tu rutina: alarga la palanca de la cadera.','Empuja con el talón y el medio pie de delante.','La pierna de atrás solo equilibra.'],bad:'Empujar con la pierna de atrás.',ev:['tec']},
{id:'extension',d:'pierna',n:'Extensión de rodilla',pose:legext,st:0,up:1,j:['knee'],vars:[['e','Respaldo recto'],['r','Respaldo reclinado']],
 plan:[['Pierna 1','10×10 con 10 s de descanso'],['Pierna 2','3×12–15 + descendente']],
 mu:[['Cuádriceps','knee',0,.95]],
 pts:['Rodilla muy flexionada: cuádriceps estirado y bajo carga.','Sube sin despegar el muslo del asiento.','Pierna recta. Aprieta y baja despacio.'],
 cues:['Reclina el respaldo si la máquina lo permite: el recto femoral creció más a 40° de cadera que a 90° (en personas no entrenadas).','Ajusta el rodillo justo encima del tobillo.','En el 10×10, empieza con un peso que parezca fácil.'],bad:'Lanzar la pierna y dejarla caer.',ev:['rf']},
{id:'prensa',d:'pierna',n:'Prensa horizontal a una pierna',pose:legpress,st:1,up:0,j:['knee','hip'],vars:GQ,
 plan:[['Pierna 2','1×6–8 + 1×8–10']],
 mu:[['Cuádriceps','knee',.8,.15],['Glúteo mayor','hip',.75,.15],['Aductor mayor','hip',.5,.1],['Isquiotibiales','hip',.25,.08]],
 pts:['Pierna casi estirada, sin bloquear la rodilla.','La rodilla va hacia el pecho, en línea con el pie.','Rodilla muy flexionada, pelvis pegada al asiento.'],
 cues:['Pie bajo en la plataforma: más cuádriceps.','Pie alto: más glúteo.','Baja hasta donde la pelvis no se despegue.'],bad:'Dejar que la rodilla se meta hacia dentro.',ev:['tec']},
{id:'talones',d:'pierna',n:'Elevación de talones',pose:calf,st:0,up:1,j:['ankle'],
 plan:[['Pierna 1 y 2','4×12–15 + 1 descendente en la última']],
 mu:[['Gastrocnemio','ankle',.3,.65],['Sóleo','ankle',.3,.55]],
 pts:['Talón por debajo del escalón: gemelo estirado. Pausa de 1–2 s.','Sube empujando con la base del dedo gordo.','Arriba del todo, sin rebotar.'],
 cues:['Hazlo con la rodilla estirada: de pie, el gemelo creció mucho más que sentado.','Baja lento y para abajo: el rebote roba trabajo.','Cuando falles, sigue con parciales en la parte baja.'],bad:'Repeticiones cortas y rápidas en la parte de arriba.',ev:['calf']},
/* BRAZO */
{id:'martillo',d:'brazo',n:'Curl martillo sentado',pose:hammer,st:0,up:1,j:['elbow'],
 plan:[['Brazo 1 y 2','3×12–15 + descendente (2 series en el microciclo 2)']],
 mu:[['Braquiorradial','elbow',.8,.12],['Braquial','elbow',.8,.12],['Bíceps braquial','elbow',.6,.1],['Antebrazos','elbow',.2,.2]],
 pts:['Brazo largo, palma mirando al cuerpo.','Antebrazo horizontal: máxima palanca.','Arriba la carga cae. No descanses ahí.'],
 cues:['Pulgar hacia arriba todo el recorrido.','Codo quieto junto al costado.','Baja en 2–3 s hasta estirar.'],bad:'Adelantar el codo para acabar la subida.',ev:['tec']},
{id:'bayesian',d:'brazo',n:'Curl bayesian en polea',pose:bayes,st:0,up:1,j:['elbow'],
 plan:[['Brazo 1','2×12–15 + rest-pause']],
 mu:[['Bíceps braquial','elbow',.7,.25],['Braquial','elbow',.5,.15],['Braquiorradial','elbow',.35,.1]],
 pts:['Codo por detrás del cuerpo: bíceps estirado en hombro y codo.','El cable mantiene la tensión donde la mancuerna no la tendría.','Palma hacia el hombro, codo todavía atrás.'],
 cues:['Da un paso adelante para que el cable tire del brazo hacia atrás.','Mantén el codo detrás del tronco en todas las repeticiones.','Polea baja, a la altura de la mano o menos.'],bad:'Dejar que el codo se adelante y pierda el estiramiento.',ev:['lp']},
{id:'curlz',d:'brazo',n:'Curl barra Z en polea',pose:cablecurl,st:0,up:1,j:['elbow'],
 plan:[['Brazo 2','1×6–8 + 1×8–10']],
 mu:[['Bíceps braquial','elbow',.75,.2],['Braquial','elbow',.6,.15],['Braquiorradial','elbow',.45,.1]],
 pts:['Brazos largos, a un paso de la polea.','Antebrazo perpendicular al cable: aquí pesa más.','Sube sin mover el codo.'],
 cues:['Codos fijos junto a las costillas.','Aprieta el glúteo para no balancearte.','Es tu curl pesado: 6–8 limpias valen más que 10 con impulso.'],bad:'Echar el tronco atrás.',ev:['tec']},
{id:'curl45',d:'brazo',n:'Curl en banco 45°',pose:inccurl,st:0,up:1,j:['elbow'],
 plan:[['Brazo 2','2×12–15 + rest-pause']],
 mu:[['Bíceps braquial','elbow',.8,.15],['Braquial','elbow',.55,.12],['Braquiorradial','elbow',.35,.1]],
 pts:['Brazo colgando por detrás del tronco: la cabeza larga está estirada.','Máxima palanca con el antebrazo horizontal.','Para antes de que el antebrazo quede vertical.'],
 cues:['Hombros pegados al banco, brazos colgando en vertical.','Gira la palma hacia arriba desde el principio.','Usa menos peso que de pie: es normal.'],bad:'Llevar los codos adelante.',ev:['tec']},
{id:'fondos',d:'brazo',n:'Fondos de tríceps',pose:dips,st:1,up:0,j:['elbow','shoulder'],
 plan:[['Brazo 1 y 2','1×6–8 + 1×8–10']],
 mu:[['Tríceps braquial','elbow',.7,.25],['Pectoral mayor','shoulder',.55,.15],['Deltoides anterior','shoulder',.55,.15]],
 pts:['Brazos rectos, hombros lejos de las orejas.','Codos hacia atrás, pegados al cuerpo.','Brazo paralelo al suelo. Bajar más carga el hombro sin necesidad.'],
 cues:['Tronco vertical: más tríceps. Inclinado: más pecho.','Baja en 2–3 s.','En máquina, misma idea: codos atrás, no abiertos.'],bad:'Hundir los hombros abajo del todo.',ev:['tec']},
{id:'trialta',d:'brazo',n:'Extensión en polea alta',pose:pushdown,st:0,up:1,j:['elbow'],
 plan:[['Brazo 1','3×8–10 + descendente']],
 mu:[['Tríceps braquial','elbow',.75,.2]],
 pts:['Deja subir la mano sin que el codo se mueva.','Antebrazo perpendicular al cable: máxima palanca.','Brazo recto. Aprieta un segundo.'],
 cues:['Codo pegado al costado, como una bisagra.','Muñeca recta.','Con el brazo abajo, la cabeza larga trabaja corta: por eso la rutina la completa con la katana.'],bad:'Empujar con el hombro y el peso del cuerpo.',ev:['tri']},
{id:'katana',d:'brazo',n:'Extensión katana',pose:katana,st:0,up:1,j:['elbow'],
 plan:[['Brazo 1','2×8–10'],['Brazo 2 (1 s parado en estiramiento)','2×8–10']],
 mu:[['Tríceps braquial','elbow',.6,.35],['Deltoides anterior','shoulder',0,.2],['Abdominales','hip',0,.2]],
 pts:['Mano detrás de la cabeza: cabeza larga estirada. Aquí va tu segundo de pausa.','Codo apuntando al techo.','Brazo recto. No te quedes: aquí casi no hay palanca.'],
 cues:['Brazo por encima de la cabeza: en el estudio de Maeo el tríceps creció más así que con el brazo abajo.','El codo puede abrirse un poco; lo importante es que no baje.','Costillas abajo para no arquear la espalda.'],bad:'Recortar la parte de abajo para usar más peso.',ev:['tri']},
{id:'frances',d:'brazo',n:'Press francés mancuernas',pose:french,st:0,up:1,j:['elbow'],
 plan:[['Brazo 2','3×12–15 + descendente']],
 mu:[['Tríceps braquial','elbow',.7,.25],['Antebrazos','elbow',0,.25]],
 pts:['Mancuernas a los lados de la cabeza, o un poco por detrás.','Extiende sin mover los codos.','Brazo recto, algo inclinado hacia atrás para no perder tensión.'],
 cues:['Inclina los brazos hacia la cabeza: más estiramiento y tensión arriba.','Codos a la anchura de los hombros.','Baja en 2–3 s; el codo lo agradece.'],bad:'Convertirlo en un press cerrado moviendo los codos.',ev:['tri']},
/* CORE */
{id:'crunchpolea',d:'core',n:'Encogimiento en polea',pose:crunchcable,st:0,up:1,j:['spine'],plan:[],
 mu:[['Abdominales','spine',.45,.5],['Oblicuos','spine',.25,.25]],
 pts:['Tronco largo y cadera quieta: el abdomen está estirado.','Acerca las costillas a la pelvis, enrollando la espalda desde arriba.','Codos hacia los muslos. Suelta el aire y aprieta un instante.'],
 cues:['Es el más fácil de progresar: subes un disco y ya está.','La cadera no se mueve. Si te sientas hacia atrás, el trabajo pasa a otros músculos.','La cuerda, quieta a los lados de la cabeza: no tires con los brazos.'],bad:'Bajar doblando la cadera con la espalda recta.',ev:['core5','core7']},
{id:'rueda',d:'core',n:'Rueda abdominal',pose:rollout,st:1,up:0,j:['spine','shoulder'],plan:[],
 mu:[['Abdominales','spine',.7,.25],['Oblicuos','spine',.5,.2],['Dorsal ancho','shoulder',.35,.15]],
 pts:['Rodillas apoyadas, glúteo apretado y espalda algo redondeada.','La rueda se aleja y tu abdomen impide que la cintura se hunda.','Llega solo hasta donde la zona lumbar no se arquee. Vuelve tirando del abdomen.'],
 cues:['Cadera y hombros avanzan a la vez.','Empieza con poco recorrido y gana unos centímetros cada semana.','Si notas la zona lumbar, acorta el recorrido.'],bad:'Dejar caer la cadera y arquear la espalda.',ev:['core','core2']},
{id:'rodillascol',d:'core',n:'Elevación de rodillas colgado',pose:colgado,st:0,up:1,j:['spine'],plan:[],
 mu:[['Abdominales','spine',.55,.35],['Oblicuos','spine',.4,.25],['Antebrazos','elbow',0,.3]],
 pts:['Cuelga sin balancearte, con el hombro activo.','Sube las rodillas. Hasta aquí trabajan sobre todo los flexores de la cadera.','Enrolla la pelvis hacia las costillas: es lo que más pide al abdomen.'],
 cues:['No pares cuando el muslo esté horizontal: sube también la pelvis.','Baja en 2–3 s para no coger balanceo.','Si te falla el agarre, usa correas para los brazos: así se hizo en el estudio.'],bad:'Lanzar las piernas con impulso.',ev:['core','core7']},
{id:'crunchinv',d:'core',n:'Encogimiento inverso inclinado',pose:inverso,st:0,up:1,j:[],plan:[],
 /* al empezar el banco sostiene la espalda; el abdomen carga con todo cuando la pelvis se despega: por eso crece y no se enseña palanca */
 mu:[['Abdominales','spine',0,.95,1],['Oblicuos','spine',0,.6,1]],
 pts:['Agárrate al banco por encima de la cabeza, con la zona lumbar apoyada.','Lleva las rodillas hacia el pecho.','Despega la pelvis del banco, sin impulso. Baja vértebra a vértebra.'],
 cues:['Banco a unos 30°, como en el estudio.','El movimiento que cuenta es el de la pelvis, no el de las piernas.','Si te molesta la espalda baja, pruébalo primero en plano: aquí los flexores de la cadera también tiran.'],bad:'Balancear las piernas para levantar la cadera.',ev:['core']},
{id:'planchalat',d:'core',n:'Plancha lateral',view:'F',pose:planchalat,st:0,up:1,j:['spine'],plan:[],
 fin:['Cadera abajo','Cuerpo recto'],fase:['Sube la cadera','Baja con control'],
 mu:[['Oblicuos','spine',0,.95,1],['Abdominales','spine',0,.4,1],['Erectores espinales','spine',0,.45,1]],
 pts:['Codo justo debajo del hombro y pies uno sobre otro.','Sube la cadera empujando el suelo con el antebrazo.','Cuerpo en línea recta. Aguanta aquí respirando.'],
 cues:['En el estudio activó el oblicuo externo más del doble que un encogimiento: 62 % del máximo frente a 28 %.','Trabaja sobre todo el costado que mira al suelo.','Más fácil: apoya las rodillas. Más difícil: sube y baja la cadera, o levanta la pierna de arriba.'],bad:'Dejar que la cadera caiga o gire hacia atrás.',ev:['core3']},
{id:'pallof',d:'core',n:'Press Pallof',pose:pallof,st:0,up:1,j:['spine'],plan:[],
 fin:['Al pecho','Brazos lejos'],fase:['Aleja las manos','Recógelas despacio'],
 mu:[['Oblicuos','spine',.55,.3],['Abdominales','spine',.25,.15]],
 pts:['De lado a la polea, manos en el pecho. El cable ya quiere girarte.','Al alejar las manos crece la palanca, y con ella el esfuerzo.','Brazos estirados y tronco quieto. Aguanta 2–3 s.'],
 cues:['El ejercicio es no moverse: hombros y cadera miran al frente.','Un paso más lejos de la polea o más peso lo hacen más duro.','Haz los dos lados.','Hay poca investigación sobre él. Está aquí porque entrena algo que los demás de este grupo apenas tocan: resistir el giro.'],bad:'Dejar que el cable te gire o encoger los hombros.',ev:['core6','core4']},
/* EXTRA */
{id:'pendular',d:'extra',n:'Sentadilla pendular',pose:pend,st:1,up:0,j:['knee','hip'],vars:GQ,
 plan:[],
 mu:[['Cuádriceps','knee',.8,.15],['Glúteo mayor','hip',.75,.12],['Aductor mayor','hip',.55,.1],['Isquiotibiales','hip',.2,.05]],
 pts:['Arriba, sin bloquear la rodilla.','La máquina te guía en arco: déjate llevar y no despegues la espalda.','Abajo del todo: cuádriceps y glúteo estirados.'],
 cues:['Pies bajos y rodilla adelantada: más cuádriceps.','Pies altos en la plataforma: más glúteo.','El respaldo quita trabajo a la zona lumbar: puedes acercarte más al fallo.'],bad:'Levantar los talones para bajar más.',ev:['tec']}
];
window.DAYS={pull:'Pull',push:'Push',pierna:'Pierna',brazo:'Brazo',core:'Core',extra:'Extra'};
})();
