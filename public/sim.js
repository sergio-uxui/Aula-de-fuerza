/* Motor: calcula palancas y demanda muscular de un ejercicio y dibuja el muñeco en un canvas. */
(function(){
'use strict';
var H=190; /* alto del encuadre; el ancho sale de la proporción real del lienzo */
var OSC={skin:'#39455b',edge:'#6f7f9c',far:'#222a38',farE:'#3a465a',mus:'#4b5a75',hot:[255,90,56],cold:[75,90,117],eq:'#8d97a8',eqD:'#4a5364',load:'#ff5a38',
  hip:'#7fb2ff',knee:'#f0c24b',ankle:'#5fd3a4',shoulder:'#7fb2ff',elbow:'#f0c24b',floor:'#2b303b',hole:'#0e1014',sel:'#ebe7de',txt:'#9ba1ae'};
var CLA={skin:'#c9d0dc',edge:'#7b879c',far:'#e3e7ed',farE:'#b7bfcc',mus:'#b1bbcb',hot:[240,70,34],cold:[177,187,203],eq:'#6f7989',eqD:'#a3acba',load:'#e2401b',
  hip:'#2360c4',knee:'#966700',ankle:'#0c7650',shoulder:'#2360c4',elbow:'#966700',floor:'#c6ccd6',hole:'#ffffff',sel:'#15181e',txt:'#555c6a'};
var C=Object.assign({},OSC);
function modo(claro){Object.assign(C,claro?CLA:OSC);}
var JN={hip:'cadera',knee:'rodilla',ankle:'tobillo',shoulder:'hombro',elbow:'codo'}, JP={hip:'hi',knee:'kn',ankle:'an',shoulder:'sh',elbow:'el'};
var ALL=['hip','knee','ankle','shoulder','elbow'];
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
function heat(v,al){v=Math.max(0,Math.min(1,v));var c=C.cold.map(function(x,i){return Math.round(x+(C.hot[i]-x)*v);});return 'rgba('+c.join(',')+','+(al||1)+')';}

var boxC={};
function frame(ex,asp){
  var id=ex.id+asp.toFixed(2),W=H*asp;if(boxC[id])return boxC[id];var x0=1e9,x1=-1e9,y0=0,y1=-1e9;
  if(ex.view==='F'){var L=!!ex.pose(0).legs;x0=L?-62:-84;x1=-x0;y1=L?142:180;}
  else if(ex.view==='T'){x0=-88;x1=88;y0=2;y1=134;}
  else (ex.vars||[['']]).forEach(function(v){for(var i=0;i<=12;i++){var p=ex.pose(i/12,v[0]),u=[(p.sh[0]-p.hi[0])/50,(p.sh[1]-p.hi[1])/50],P=[p.hi,p.sh,p.kn,p.an,p.el,p.ha,[p.sh[0]+u[0]*32,p.sh[1]+u[1]*32],[p.an[0]+16,p.an[1]]];
    if(p.far)P.push(p.far.an,[p.far.an[0]-12,p.far.an[1]]);if(p.farArm)P.push([48,50]);if(p.lift)P.push([0,196]);
    P.forEach(function(q){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y1=Math.max(y1,q[1]);});
    (p.eq||[]).forEach(function(z){if(z[0]==='plate'||z[0]==='db')y1=Math.max(y1,z[2]+(z[3]||6));});}});
  x0-=17;x1+=17;y0-=8;y1+=9;var k=Math.max((x1-x0)/W,(y1-y0)/H,.62);
  return boxC[id]={k:k,cx:(x0+x1)/2,y0:y0+((y1-y0)-H*k)/2*((y1-y0)<H*k?.35:1)};
}
function draw(cv,ex,t,v,opt){
  var r=cv.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2.5),w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(!w||!h)return demand(ex,t,v);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  var g=cv.getContext('2d'),B=frame(ex,w/h),S=h/H/B.k,D=demand(ex,t,v),p=D.pose,mu=D.mus;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.lineJoin=g.lineCap='round';
  function X(q){return w/2+(q[0]-B.cx)*S;}function Y(q){return h-(q[1]-B.y0)*S;}
  function line(a,b,lw,c,dash){g.beginPath();g.setLineDash(dash?dash.map(function(x){return x*S;}):[]);g.moveTo(X(a),Y(a));g.lineTo(X(b),Y(b));g.lineWidth=lw*S;g.strokeStyle=c;g.stroke();g.setLineDash([]);}
  function circ(a,rad,f,st,lw){g.beginPath();g.arc(X(a),Y(a),rad*S,0,7);if(f){g.fillStyle=f;g.fill();}if(st){g.strokeStyle=st;g.lineWidth=(lw||1)*S;g.stroke();}}
  /* cápsula cónica */
  function cap(a,b,r1,r2,f,st){
    var an=Math.atan2(Y(b)-Y(a),X(b)-X(a)),d=Math.hypot(X(b)-X(a),Y(b)-Y(a)),k=Math.acos(Math.max(-1,Math.min(1,(r1-r2)*S/(d||1))));
    g.beginPath();g.arc(X(a),Y(a),r1*S,an+k,an-k+2*Math.PI);g.arc(X(b),Y(b),r2*S,an-k,an+k);g.closePath();g.fillStyle=f;g.fill();if(st){g.strokeStyle=st;g.lineWidth=.9*S;g.stroke();}
  }
  /* músculo: elipse sobre el segmento a->b; side +1 delante, tramo u0..u1 */
  function seg(a,b,front,u0,u1,o,th,name){
    var dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,um=(u0+u1)/2,n=front;
    var c=[a[0]+dx*um+n[0]*o,a[1]+dy*um+n[1]*o];ell(c,l*(u1-u0)/2,th,Math.atan2(uy,ux),name);
  }
  function ell(c,rx,ry,ang,name){
    var q=mu[name]||0,on=name in mu,sq=on?1+.10*q:1;
    g.save();g.translate(X(c),Y(c));g.rotate(-ang);g.beginPath();g.ellipse(0,0,rx*S,ry*sq*S,0,0,7);
    if(on){g.shadowColor='rgba(255,90,56,'+(q*.8)+')';g.shadowBlur=10*q*S;}
    g.fillStyle=on?heat(q):C.mus;g.globalAlpha=on?1:.55;g.fill();g.shadowBlur=0;g.globalAlpha=1;
    if(opt.sel===name){g.lineWidth=1.3*S;g.strokeStyle=C.sel;g.stroke();}
    g.restore();
  }
  function fr(a,b,s){var l=dist(a,b)||1,x=(b[0]-a[0])/l,y=(b[1]-a[1])/l;return s>0?[-y,x]:[y,-x];}
  function rail(x){line([x,0],[x,196],1.4,C.eqD);}
  function eq(e,front){
    var k=e[0];
    if(!front){
      if(k==='rail')rail(e[1]);
      else if(k==='cable'){line([e[1],e[2]],[e[3],e[4]],.9,C.eq);circ([e[3],e[4]],4.5,C.eqD,C.eq,1);}
      else if(k==='box'){g.fillStyle=C.eqD;g.fillRect(X([e[1],0]),Y([0,e[2]+e[4]]),e[3]*S,e[4]*S);}
      else if(k==='lever'){line([e[1],e[2]],[e[3],e[4]],5,C.eqD);}
      else if(k==='post')line([e[1],0],[e[1],e[2]],3,C.eqD);
    }else{
      if(k==='plate'){circ([e[1],e[2]],e[3],'rgba(141,151,168,.20)',C.eq,1.2);circ([e[1],e[2]],2.6,C.eq);}
      else if(k==='db'){[[-1,0],[1,0]].forEach(function(o){circ([e[1]+o[0]*1.5,e[2]],6.5,C.eqD,C.eq,1);});circ([e[1],e[2]],2.2,C.eq);}
      else if(k==='grip')circ([e[1],e[2]],3.2,C.eq);
      else if(k==='pad')line([e[1],e[2]],[e[3],e[4]],e[5],C.eqD);
      else if(k==='plateV')line([e[1],e[2]],[e[1],e[3]],4,C.eq);
      else if(k==='roller')circ([e[1],e[2]],5,C.eqD,C.eq,1);
      else if(k==='bar')line([e[1],e[2]],[e[3],e[4]],3,C.eq);
    }
  }
  if(ex.view==='F')front();else if(ex.view==='T')top();else side();

  function side(){
    if(!p.lift)line([-200,0],[200,0],1.2,C.floor);
    else{line([-160,186],[160,186],3,C.eqD);}
    var to=[p.hi,p.sh],l=dist(p.hi,p.sh),u=[(p.sh[0]-p.hi[0])/l,(p.sh[1]-p.hi[1])/l],fT=p.prone?[0,-1]:[u[1],-u[0]];
    /* bancos */
    if(p.back){var o=14.5,a=[p.hi[0]-fT[0]*o-u[0]*4,p.hi[1]-fT[1]*o-u[1]*4],b=[p.sh[0]-fT[0]*o+u[0]*(Math.abs(u[1])<.3?26:8),p.sh[1]-fT[1]*o+u[1]*8];line(a,b,6,C.eqD);
      if(Math.abs(u[1])<.3){line([a[0]-8,a[1]],[a[0]-8,0],3,C.eqD);line([b[0]+14,b[1]],[b[0]+14,0],3,C.eqD);}}
    if(p.prone){line([p.kn[0]+6,p.kn[1]-12],[p.sh[0]+8,p.sh[1]-14],6,C.eqD);line([0,38],[0,0],3,C.eqD);}
    if(p.seat){line([p.hi[0]-10,p.hi[1]-13.5],[p.hi[0]+24,p.hi[1]-13.5],6,C.eqD);line([p.hi[0]+6,p.hi[1]-16],[p.hi[0]+6,0],3,C.eqD);}
    (p.eq||[]).forEach(function(e){eq(e,0);});
    /* pierna y brazo del otro lado */
    var f=p.far||{},fk=f.kn||[p.kn[0]+4,p.kn[1]+1],fa=f.an||[p.an[0]+4,p.an[1]+1];
    cap(p.hi,fk,9,6,C.far,C.farE);cap(fk,fa,6,3.4,C.far,C.farE);
    var ft=f.toe!==undefined?f.toe:(p.toe||0);cap(fa,[fa[0]+15*Math.cos(ft*Math.PI/180),fa[1]-4*(ft===0?1:0)+15*Math.sin(ft*Math.PI/180)],3.4,2.2,C.far,C.farE);
    if(p.farArm){var m=[(p.sh[0]+p.farArm[0])/2-2,(p.sh[1]+p.farArm[1])/2];cap(p.sh,m,5,4,C.far,C.farE);cap(m,p.farArm,4,2.8,C.far,C.farE);}
    /* cabeza y tronco */
    var ha=Math.atan2(u[1],u[0])+(p.headUp||0)*Math.PI/180*(1),hd=[p.sh[0]+21*Math.cos(ha),p.sh[1]+21*Math.sin(ha)];
    cap(p.sh,hd,4.5,4,C.skin,C.edge);circ([hd[0]+fT[0]*1.5,hd[1]+fT[1]*1.5],9.6,C.skin,C.edge,.9);
    var nose=[hd[0]+fT[0]*11,hd[1]+fT[1]*11];circ(nose,1.7,C.skin,C.edge,.7);
    var ch=[p.hi[0]+u[0]*l*.74+fT[0]*1.5,p.hi[1]+u[1]*l*.74+fT[1]*1.5];
    cap(p.hi,ch,10,12.6,C.skin,C.edge);cap(ch,p.sh,12.4,7,C.skin,null);
    var bT=[-fT[0],-fT[1]];
    seg(p.hi,p.sh,fT,.06,.52,6.6,2.7,'Abdominales');
    seg(p.hi,p.sh,fT,.12,.46,1,3.2,'Oblicuos');
    seg(p.hi,p.sh,bT,.02,.55,7.6,2.4,'Erectores espinales');
    seg(p.hi,p.sh,bT,.32,.86,5.4,5,'Dorsal ancho');
    seg(p.hi,p.sh,bT,.70,.96,10,2.6,'Romboides');
    seg(p.hi,p.sh,bT,.9,1.2,6.4,2.8,'Trapecio');
    seg(p.hi,p.sh,bT,.78,.95,2.6,2.6,'Redondo mayor');
    seg(p.hi,p.sh,fT,.62,.96,8.2,4.6,'Pectoral mayor');
    seg(p.hi,p.sh,fT,.52,.68,3.6,2.6,'Serrato anterior');
    /* pierna cercana */
    var fH=fr(p.hi,p.kn,1),bH=[-fH[0],-fH[1]],fS=fr(p.kn,p.an,1),bS=[-fS[0],-fS[1]];
    cap(p.hi,p.kn,10,6.6,C.skin,C.edge);cap(p.kn,p.an,6.4,3.6,C.skin,C.edge);
    var tp=p.toePt?[p.toePt[0]+5,p.toePt[1]-1]:[p.an[0]+17*Math.cos((p.toe||0)*Math.PI/180),p.an[1]-(p.toe?0:5)+17*Math.sin((p.toe||0)*Math.PI/180)];
    cap(p.an,tp,3.9,2.4,C.skin,C.edge);
    seg(p.hi,p.kn,bH,.2,.92,4.2,3.6,'Isquiotibiales');
    seg(p.hi,p.kn,bH,.08,.6,.4,2.6,'Aductor mayor');
    seg(p.hi,p.kn,fH,.12,.95,4.4,4.3,'Cuádriceps');
    seg(p.kn,p.an,bS,.36,.86,1.6,2.1,'Sóleo');
    seg(p.kn,p.an,bS,.02,.55,3,3.1,'Gastrocnemio');
    var gx=bT[0]+bH[0],gy=bT[1]+bH[1],gl=Math.hypot(gx,gy)||1;
    ell([p.hi[0]+gx/gl*5.5,p.hi[1]+gy/gl*5.5],9.4,7,Math.atan2(gy,gx)+Math.PI/2,'Glúteo mayor');
    /* equipo delante del cuerpo pero detrás del brazo */
    (p.eq||[]).forEach(function(e){if(e[0]!=='db'&&e[0]!=='grip')eq(e,1);});
    /* brazo */
    var fU=fr(p.sh,p.el,1),bU=[-fU[0],-fU[1]],fF=fr(p.el,p.ha,1),bF=[-fF[0],-fF[1]];
    cap(p.sh,p.el,6.4,4.6,C.skin,C.edge);cap(p.el,p.ha,4.6,2.8,C.skin,C.edge);
    seg(p.sh,p.el,bU,.2,.94,2.6,2.8,'Tríceps braquial');
    seg(p.sh,p.el,fU,.5,.98,1.6,2,'Braquial');
    seg(p.sh,p.el,fU,.22,.9,3,2.5,'Bíceps braquial');
    seg(p.el,p.ha,bF,.08,.7,1,2.1,'Antebrazos');
    seg(p.el,p.ha,fF,-.06,.52,1.8,1.9,'Braquiorradial');
    ell([p.sh[0]+bT[0]*4,p.sh[1]+bT[1]*4],5.2,3.6,Math.atan2(u[1],u[0]),'Deltoides posterior');
    ell([p.sh[0]+fT[0]*4,p.sh[1]+fT[1]*4],5.4,3.7,Math.atan2(u[1],u[0]),'Deltoides anterior');
    ell(p.sh,5.8,3.4,Math.atan2(u[1],u[0]),'Deltoides lateral');
    circ(p.ha,3.2,C.skin,C.edge,.8);
    (p.eq||[]).forEach(function(e){if(e[0]==='db'||e[0]==='grip')eq(e,1);});
    /* palancas */
    if(opt.lev){
      var ld=p.load,q=ex.j.map(function(j){return foot(p[JP[j]],ld);}).concat([ld.p]);
      var ks=q.map(function(z){return (z[0]-ld.p[0])*ld.d[0]+(z[1]-ld.p[1])*ld.d[1];}),k0=Math.min.apply(0,ks)-8,k1=Math.max.apply(0,ks)+8;
      line([ld.p[0]+ld.d[0]*k0,ld.p[1]+ld.d[1]*k0],[ld.p[0]+ld.d[0]*k1,ld.p[1]+ld.d[1]*k1],.9,'rgba(255,90,56,.75)',[3,3]);
      ex.j.forEach(function(j){var a=p[JP[j]];line(a,foot(a,ld),1.9,C[j]);circ(a,2.7,C.hole,C[j],1.5);});
      arrow(ld.p,ld.d);
    }
  }
  function arrow(a,d){var b=[a[0]+d[0]*24,a[1]+d[1]*24];line(a,b,2.4,C.load);var n=[-d[1],d[0]];g.beginPath();g.moveTo(X([b[0]+d[0]*7,b[1]+d[1]*7]),Y([b[0]+d[0]*7,b[1]+d[1]*7]));g.lineTo(X([b[0]+n[0]*5,b[1]+n[1]*5]),Y([b[0]+n[0]*5,b[1]+n[1]*5]));g.lineTo(X([b[0]-n[0]*5,b[1]-n[1]*5]),Y([b[0]-n[0]*5,b[1]-n[1]*5]));g.closePath();g.fillStyle=C.load;g.fill();}

  function front(){
    line([-200,0],[200,0],1.2,C.floor);
    var back=!!ex.bench,legs=p.legs,hy=legs?56:94,sy=hy+48,R=Math.PI/180;
    if(ex.bench){g.fillStyle=C.eqD;g.fillRect(X([-14,0]),Y([0,sy+4]),28*S,(sy-40)*S);line([0,44],[0,0],4,C.eqD);}
    if(legs){g.fillStyle=C.eqD;g.fillRect(X([-20,0]),Y([0,sy+16]),40*S,(sy-20)*S);line([0,36],[0,0],4,C.eqD);}
    [-1,1].forEach(function(s){
      var hp=[s*9,hy],kn,an;
      if(legs){kn=[s*(9+34*Math.sin(p.a*R)),hy-9-7*Math.cos(p.a*R)];an=[kn[0]+s*1,kn[1]-34];}else{kn=[s*10,51];an=[s*11,9];}
      cap(hp,kn,9.5,6.4,C.skin,C.edge);cap(kn,an,6.2,3.5,C.skin,C.edge);cap(an,[an[0]+s*4,an[1]-5],3.6,3,C.skin,C.edge);
      seg(hp,kn,[s,0],.1,.92,2,4.2,'Cuádriceps');
      seg(hp,kn,[0,legs?-1:0],.08,.85,legs?4:0,legs?3.4:.01,'Aductor mayor');
      if(legs){circ([kn[0]-s*6.5,kn[1]],4,C.eq);line([kn[0]-s*6.5,kn[1]],[kn[0]-s*16,kn[1]],0,C.eq);}
    });
    cap([0,hy],[0,hy+34],13,15.5,C.skin,C.edge);cap([-12,sy-3],[12,sy-3],7,7,C.skin,C.edge);cap([0,hy+20],[0,hy+36],13.5,15,C.skin,null);
    circ([0,sy+25],10,C.skin,C.edge,.9);cap([0,sy+2],[0,sy+13],4.5,4.5,C.skin,null);
    ell([0,hy+15],14,4.6,Math.PI/2,'Abdominales');
    [-1,1].forEach(function(s){
      ell([s*7.5,sy-9],7.4,5,s*.25,'Pectoral mayor');ell([s*8,sy+5.5],6.5,2.4,-s*.45,'Trapecio');
      if(legs)ell([s*14,hy+1],5,4,0,'Glúteo mayor');
      var sh=[s*19.5,sy-3],a=legs?18:p.a,el=[sh[0]+s*30*Math.sin(a*R),sh[1]-30*Math.cos(a*R)],b=legs?-20:Math.max(4,a-8),ha=[el[0]+s*26*Math.sin(b*R),el[1]-26*Math.cos(b*R)];
      if(p.pad){b=a+55;ha=[el[0]-s*4,el[1]+16+6*Math.cos(a*R)];ha=[el[0]+s*3,el[1]-10];}
      cap(sh,el,6.4,4.5,C.skin,C.edge);cap(el,ha,4.4,2.8,C.skin,C.edge);
      seg(sh,el,[0,0],.42,.92,0,2.8,'Bíceps braquial');
      ell([sh[0]-s*3.5,sh[1]-1],6,3.6,Math.atan2(el[1]-sh[1],el[0]-sh[0]),'Deltoides anterior');
      ell([sh[0]+s*1,sh[1]+3.2],3.4,2.4,0,'Deltoides posterior');
      ell([sh[0]+(el[0]-sh[0])*.16+s*1.5,sh[1]+(el[1]-sh[1])*.16+1],8.2,4.2,Math.atan2(el[1]-sh[1],el[0]-sh[0]),'Deltoides lateral');
      if(p.db){circ([ha[0],ha[1]],3.2,C.skin,C.edge,.8);cap([ha[0]-5,ha[1]],[ha[0]+5,ha[1]],4,4,C.eqD,C.eq);}
      if(p.pad){var n=[s*Math.cos(a*R),Math.sin(a*R)];cap([el[0]+n[0]*6-s*Math.sin(a*R)*6,el[1]+n[1]*6+6*Math.cos(a*R)],[el[0]+n[0]*6+s*Math.sin(a*R)*4,el[1]+n[1]*6-4*Math.cos(a*R)],3.4,3.4,C.eqD,C.eq);
        if(opt.lev&&s>0){line(sh,el,1.9,C.shoulder);arrow([el[0]+n[0]*11,el[1]+n[1]*11],[-n[0],-n[1]]);circ(sh,2.7,C.hole,C.shoulder,1.5);}}
      if(p.db&&opt.lev&&s>0){line([ha[0],ha[1]],[ha[0],sh[1]+6],.9,'rgba(255,90,56,.75)',[3,3]);line(sh,[ha[0],sh[1]],1.9,C.shoulder);circ(sh,2.7,C.hole,C.shoulder,1.5);arrow(ha,[0,-1]);}
      if(legs&&opt.lev&&s>0){var K=[9+34*Math.sin(p.a*R),hy-9-7*Math.cos(p.a*R)];circ([9,hy],2.7,C.hole,C.hip,1.5);line([9,hy],K,1.9,C.hip);arrow([K[0]-6,K[1]],[1,0]);}
    });
  }
  function top(){
    /* desde arriba: delante = arriba de la imagen */
    var y0=58,R=Math.PI/180;
    g.fillStyle=C.eqD;g.beginPath();g.rect(X([-13,0]),Y([0,p.rear?y0+27:y0-13]),26*S,9*S);g.fill();
    g.save();g.beginPath();g.ellipse(X([0,0]),Y([0,y0]),21*S,13*S,0,0,7);g.fillStyle=C.skin;g.fill();g.strokeStyle=C.edge;g.lineWidth=.9*S;g.stroke();g.restore();
    [-1,1].forEach(function(s){
      ell([s*8.5,y0+8],8.5,4.8,-s*.15,'Pectoral mayor');ell([s*5,y0-8],4.4,3.6,0,'Romboides');ell([s*12,y0-6.5],5.6,3.4,s*.5,'Trapecio');ell([s*16.5,y0-7],3.6,2.5,s*.6,'Redondo mayor');
      var sh=[s*20,y0],a=p.a,el=[sh[0]+s*29*Math.cos(a*R),sh[1]+29*Math.sin(a*R)],b=a+(p.rear?6:22),ha=[el[0]+s*25*Math.cos(b*R),el[1]+25*Math.sin(b*R)];
      cap(sh,el,7,4.8,C.skin,C.edge);cap(el,ha,4.6,2.9,C.skin,C.edge);
      seg(sh,el,fr(sh,el,s),.35,.92,1.4,2.8,'Bíceps braquial');
      var d=Math.atan2(el[1]-sh[1],el[0]-sh[0]),f=[-Math.sin(d)*s,Math.cos(d)*s];
      ell([sh[0]+f[0]*3.6+Math.cos(d)*3,sh[1]+f[1]*3.6+Math.sin(d)*3],7.4,3.3,d,'Deltoides anterior');
      ell([sh[0]-f[0]*3.6+Math.cos(d)*3,sh[1]-f[1]*3.6+Math.sin(d)*3],7.4,3.3,d,'Deltoides posterior');
      circ(ha,3,C.skin,C.edge,.8);
      var pd=p.rear?-1:1,pc=[ha[0]+f[0]*pd*4,ha[1]+f[1]*pd*4];cap([pc[0]-Math.cos(d)*5,pc[1]-Math.sin(d)*5],[pc[0]+Math.cos(d)*5,pc[1]+Math.sin(d)*5],3,3,C.eqD,C.eq);
      if(opt.lev&&s>0){line(sh,ha,1.6,C.shoulder);circ(sh,2.7,C.hole,C.shoulder,1.5);arrow([pc[0]+f[0]*pd*4,pc[1]+f[1]*pd*4],[-f[0]*pd,-f[1]*pd]);}
    });
    circ([0,y0+2],9.8,C.skin,C.edge,.9);circ([0,y0+12.5],1.8,C.skin,C.edge,.7);
    g.fillStyle=C.txt;g.font='600 '+7*S+'px system-ui,sans-serif';g.textAlign='center';g.fillText('Vista desde arriba',X([0,0]),Y([0,8]));
  }
  return D;
}
window.SIM={draw:draw,demand:demand,JN:JN,C:C,modo:modo};
})();
