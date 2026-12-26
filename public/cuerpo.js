/* Da volumen al muñeco. Recibe la postura de ejercicios.js, que es plana (x hacia delante, y hacia arriba), y le añade la tercera medida:
   z, hacia la derecha del muñeco. Nunca cambia x ni y: el movimiento y las palancas son los mismos desde cualquier ángulo.
   Devuelve una lista de piezas simples (cápsulas, elipsoides, cajas, cilindros) que camara.js pinta. */
(function(){
'use strict';
var R=Math.PI/180;
function add(a,b,k){k=k===undefined?1:k;return [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];}
function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function norm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];}
function mix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
function v3(p,z){return [p[0],p[1],z];}
/* la dirección f, corregida para que sea perpendicular al eje u */
function orto(f,u){var d=dot(f,u),r=[f[0]-u[0]*d,f[1]-u[1]*d,f[2]-u[2]*d];return Math.hypot(r[0],r[1],r[2])<.05?norm(cross(u,[0,0,1])):norm(r);}
/* perpendicular a la izquierda de a->b en el plano: es la parte delantera de muslo y brazo */
function izq(a,b){return norm([-(b[1]-a[1]),b[0]-a[0],0]);}

/* cómo se coloca cada ejercicio a lo ancho: h manos, c codos (cm desde el centro), t tipo de agarre, uno = solo trabaja el brazo derecho, p pies */
var ANCHO={
  jalon:{h:36,c:33,t:'barra',l:46},gironda:{h:24,c:33,t:'barra',l:30},remobarra:{h:27,c:30},jalonuni:{h:18,c:20,t:'asa',uno:1},
  pullover:{h:18,c:18,t:'asa',uno:1,k:{h:7,c:14,t:'cuerda'}},dominada:{h:17,c:18,t:'fija',l:52},remouni:{h:18,c:20,t:'asa',uno:1},
  pressplano:{h:37,c:37},pressinc:{h:25,c:35,m:'z'},militar:{h:31,c:31},femoral:{h:20,c:22},sentadilla:{h:32,c:31,p:13},rumano:{h:24,c:22},bulgara:{h:32,c:31},
  extension:{h:20,c:23},prensa:{h:19,c:22},talones:{h:17,c:22},martillo:{h:21,c:20,m:'x'},bayesian:{h:18,c:19,t:'asa',uno:1},curlz:{h:15,c:19,t:'barra',l:24},
  curl45:{h:22,c:20,m:'z'},fondos:{h:26,c:26},trialta:{h:18,c:18,t:'asa',uno:1},katana:{h:13,c:17,m:'x',uno:1},frances:{h:18,c:17,m:'x'},pendular:{h:20,c:26,p:14},
  crunchpolea:{h:9,c:19,t:'cuerda'},rueda:{h:13,c:17},rodillascol:{h:22,c:22,t:'fija',l:52},crunchinv:{h:14,c:24},pallof:{h:3,c:21}
};
/* desde dónde se mira al abrir cada ejercicio, en grados: giro 0 = su lado derecho, −90 = de frente, 90 = por detrás; alto = cuánto se eleva la cámara */
var VISTA={latmaq:-90,latdb:-90,aductor:-90,lat65:90,aperturas:-62,posterior:118,planchalat:-90,pallof:-52};
function vista(ex){return {giro:VISTA[ex.id]||0,alto:ex.view==='T'?34:ex.id==='pallof'?20:7};}

function escena(ex,p,v,mus,C,opt){
  var P=[],lev=[],flecha=null,cg=Object.assign({h:18,c:18},ANCHO[ex.id]);if(cg[v])cg=Object.assign({},cg,{uno:0},cg[v]);
  var piel=C.rgb.skin,eq=C.rgb.eq,eqD=C.rgb.eqD,J={},f0,fT;
  /* ---- piezas ---- */
  function cap(a,b,r1,r2,c,lat,w){P.push({k:0,a:a,b:b,r1:r1,r2:r2,c:c||piel,e:c?C.rgb.eq:C.rgb.edge,lat:lat,w:w||1});}
  function cil(a,b,r,c,al){P.push({k:2,a:a,b:b,r1:r,r2:r,c:c||eq,e:C.rgb.eq,al:al});}
  function caja(o,ax,h,c,tapa){P.push({k:3,p:o,ax:ax,r:h,c:c||eqD,e:C.rgb.eq,tapa:tapa});} /* tapa: se vuelve translúcida si se pone delante del muñeco */
  function ovalo(o,ax,r,c){P.push({k:1,p:o,ax:ax,r:r,c:c||piel,e:C.rgb.edge});}
  /* músculo: elipsoide sobre el tramo u0..u1 de a->b, desplazado hacia delante (o) y hacia fuera (z); radios: grosor y ancho */
  /* el lado que no trabaja se queda frío en los ejercicios a una mano o a una pierna */
  var CENTRO={'Abdominales':1,'Oblicuos':1,'Erectores espinales':1},PIERNA={'Cuádriceps':1,'Isquiotibiales':1,'Aductor mayor':1,'Glúteo mayor':1,'Gastrocnemio':1,'Sóleo':1};
  function carga(n,s){return s<0&&!CENTRO[n]&&(PIERNA[n]?ex.id==='prensa':cg.uno)?0:(mus[n]||0)*(p.tumba&&s<0&&n==='Oblicuos'?.4:1);} /* de lado trabaja sobre todo el costado de abajo */
  function musc(n,a,b,f,l,u0,u1,o,z,g,w){
    var u=norm(sub(b,a)),L=Math.hypot.apply(0,sub(b,a)),q=carga(n,lado),on=n in mus,s=on?1+.07*q:1;
    P.push({k:1,p:add(add(mix(a,b,(u0+u1)/2),f,o),l,z),ax:[u,f,l],r:[L*(u1-u0)/2,g*s,w*s],c:on?C.calor(q):C.rgb.quieto,e:on?C.calor(Math.min(1,q+.12)):C.rgb.edge,m:n,on:on,sel:opt.sel===n});
  }

  /* ---- 1. articulaciones en 3D ---- */
  var lados=[1,-1],lado=1,giraA=null;
  if(p.tumba){
    /* de lado: se monta de pie y luego se tumba, piernas y tronco cada uno con su inclinación, unidos por la cadera */
    var Y=p.h,S0=[0,50,46],q1=Math.asin((Y-15)/85),q2=Math.asin((S0[1]-Y)/49),HP=[0,Y,S0[2]-49*Math.cos(q2)];
    giraA=function(q,k){return function(v,libre){var y=v[1]-(libre?0:94),c=Math.cos(q),s=Math.sin(q);return [v[0]+(libre?0:HP[0]),s*y-c*v[2]+(libre?0:HP[1]),c*y+s*v[2]+(libre?0:HP[2])];};};
    var GP=giraA(q1),GT=giraA(q2),sh1=GT([0,143,18]),dentro=function(w){var y=w[1]-HP[1],z=w[2]-HP[2],c=Math.cos(q2),s=Math.sin(q2);return [w[0],s*y+c*z+94,-c*y+s*z];};
    fT=[1,0,0];
    lados.forEach(function(s){
      var j=J[s]={hi:[0,94,s*8.5],sh:[0,143,s*18],kn:[2,51.5,s*8.5],an:[0,9,s*8.5],pu:0};
      if(s>0){j.el=dentro([sh1[0],5,sh1[2]]);j.ha=dentro([sh1[0]+26,4,sh1[2]+2]);j.fb=[-1,0,0];j.fa=dentro([sh1[0],15,sh1[2]]).map(function(x,i){return x-j.el[i];});}
      else{j.el=[-9,118,-33];j.ha=[2,99,-17];j.fb=[1,0,0];j.fa=[1,0,0];}
    });
  }else if(ex.view==='F'||ex.view==='T'){
    var T=ex.view==='T',leg=p.legs,hi,sh,kn,an,a=p.a*R;
    if(T){hi=[-6,48];sh=[-8,98];kn=[36,50];an=[38,9];}
    else if(leg){hi=[-14,50];sh=[-26,98];}
    else if(ex.bench){an=[-16,9];kn=[-9,51];hi=[-20,92];sh=[1,137];}
    else{an=[0,9];kn=[2,51.5];hi=[0,94];sh=[0,143];}
    fT=norm([sh[1]-hi[1],-(sh[0]-hi[0]),0]);
    lados.forEach(function(s){
      var j=J[s]={hi:v3(hi,s*8.5),sh:v3(sh,s*18)};
      if(leg){
        var dz=34*Math.sin(a);j.kn=[hi[0]+Math.sqrt(43*43-dz*dz),51,s*(8.5+dz)];j.an=add(j.kn,[2,-42,s*1]);j.fm=[0,1,0];
        j.el=[sh[0]+2,sh[1]-29,s*25];j.ha=[hi[0]+17,hi[1]+4,s*19];j.fb=[1,0,0];j.fa=[0,1,0];
      }else{
        j.kn=v3(kn,s*(ex.bench?13:9.5));j.an=v3(an,s*(ex.bench?15:10));
        if(T){
          var b=a+(p.rear?6:22)*R;j.el=add(j.sh,[Math.sin(a)*29,-2,s*Math.cos(a)*29]);j.ha=add(j.el,[Math.sin(b)*25,0,s*Math.cos(b)*25]);
          j.fb=[Math.cos(a),0,-s*Math.sin(a)];j.fa=[Math.cos(b),0,-s*Math.sin(b)];
        }else{
          var c=Math.max(4,p.a-8)*R;j.el=add(j.sh,[1,-30*Math.cos(a),s*30*Math.sin(a)]);j.ha=p.pad?add(j.el,[25,-7,0]):add(j.el,[2,-26*Math.cos(c),s*26*Math.sin(c)]);
          j.fb=[1,0,0];j.fa=p.pad?[0,1,0]:[1,0,0];
        }
      }
      j.pu=0;
    });
  }else{
    var l0=Math.hypot(p.sh[0]-p.hi[0],p.sh[1]-p.hi[1]),u0=[(p.sh[0]-p.hi[0])/l0,(p.sh[1]-p.hi[1])/l0];
    fT=p.prone?[0,-1,0]:[u0[1],-u0[0],0];
    lados.forEach(function(s){
      var lj=s<0&&p.far||null,j=J[s]={hi:v3(p.hi,s*8.5),sh:v3(p.sh,s*18)},pz=cg.p||10;
      j.kn=v3(lj&&lj.kn||p.kn,s*(pz-.5));j.an=v3(lj&&lj.an||p.an,s*pz);
      j.pu=lj&&lj.toe!==undefined?lj.toe:(p.toe||0);if(!lj&&p.toePt)j.pt=p.toePt;
      if(s<0&&p.farArm){j.ha=v3(p.farArm,-16);j.el=[(p.sh[0]+p.farArm[0])/2-2,(p.sh[1]+p.farArm[1])/2,-19];}
      else if(s<0&&cg.uno){ /* el brazo que no trabaja descansa en la cadera */
        j.ha=[p.hi[0]+fT[0]*7+u0[0]*4,p.hi[1]+fT[1]*7+u0[1]*4,-17];j.el=[(p.sh[0]+j.ha[0])/2-fT[0]*11,(p.sh[1]+j.ha[1])/2-fT[1]*11,-30];
      }else{j.el=v3(p.el,s*cg.c);j.ha=v3(p.ha,s*cg.h);}
      j.fb=izq(j.sh,j.el);j.fa=izq(j.el,j.ha);
    });
  }
  var D=J[1],I=J[-1],hi0=v3(D.hi,0),sh0=v3(D.sh,0),u=norm(sub(sh0,hi0)),l=Math.hypot.apply(0,sub(sh0,hi0)),Z=[0,0,1];f0=fT;
  /* el tronco es una curva de la cadera (0) al hombro (1) que pasa por la cintura; recta si no se dobla */
  var dob=!!p.co&&!p.lado,uP=u,fP=f0,ct=dob?[2*p.co[0]-(hi0[0]+sh0[0])/2,2*p.co[1]-(hi0[1]+sh0[1])/2,0]:null;
  function pt(k){if(!dob)return add(hi0,u,l*k);if(k<0)return add(hi0,uP,l*k);if(k>1)return add(sh0,u,l*(k-1));return add(mix(mix(hi0,ct,k),mix(ct,sh0,k),k),Z,0);}
  if(dob){uP=norm(sub(ct,hi0));u=norm(sub(sh0,ct));fP=norm([uP[1],-uP[0],0]);f0=norm([u[1],-u[0],0]);}
  function tr(n,f,L,a,b,o,z,g,w){var A=pt(a),B=pt(b);if(dob){var d=norm(sub(B,A));f=[d[1],-d[0],0];}musc(n,A,B,f,L,0,1,o,z,g,w);}

  /* ---- 2. cabeza y tronco ---- */
  var ha=Math.atan2(u[1],u[0])+(p.headUp||0)*R,hd=[sh0[0]+21*Math.cos(ha),sh0[1]+21*Math.sin(ha),0],uc=[Math.cos(ha),Math.sin(ha),0],fc=orto(f0,uc),
    pe=add(pt(.72),f0,1.2),ini=P.length;
  cap(add(sh0,u,-2),hd,5,4.6);ovalo(add(add(hd,f0,1.5),uc,1),[uc,fc,Z],[11,9.6,8]);ovalo(add(hd,fc,11.2),[uc,fc,Z],[2.2,2,1.5]);
  if(dob){var md=pt(.4);cap(hi0,md,10,11.2,null,Z,1.38);cap(md,pe,11.2,12.4,null,Z,1.4);}else cap(hi0,pe,10,12.4,null,Z,1.38);cap(pe,add(sh0,u,-4),12.2,8,null,Z,1.4);cap(add(add(sh0,u,-2.5),Z,-14),add(add(sh0,u,-2.5),Z,14),6.4,6.4);
  lados.forEach(function(s){
    var L=[0,0,s];lado=s;
    tr('Abdominales',f0,L,.08,.55,8.4,3.6,3.6,3.7);
    tr('Oblicuos',f0,L,.1,.5,2.5,11.6,7,4.6);
    tr('Erectores espinales',f0,L,-.02,.62,-8,3.6,3.4,3.4);
    tr('Dorsal ancho',f0,L,.3,.88,-4.6,9.6,8,8.6);
    tr('Serrato anterior',f0,L,.5,.76,5,13.6,5.6,4.4);
    tr('Pectoral mayor',f0,L,.62,.98,7.4,8.2,6.4,8.6);
    tr('Romboides',f0,L,.66,.96,-8.2,4.8,4.4,4.6);
    tr('Redondo mayor',f0,L,.74,.94,-6.6,14,4.6,4.8);
    tr('Trapecio',f0,L,.84,1.2,-3.6,6.4,5.4,6.6);
  });

  function tumba(l,G){l.forEach(function(q){if(q.p)q.p=G(q.p);else{q.a=G(q.a);q.b=G(q.b);}if(q.ax)q.ax=q.ax.map(function(a){return G(a,1);});if(q.lat)q.lat=G(q.lat,1);});}
  if(giraA)tumba(P.slice(ini),GT);
  /* ---- 3. piernas y brazos ---- */
  lados.forEach(function(s){
    lado=s;var np=P.length,j=J[s],L=[0,0,s],act=!(s<0&&cg.uno),um=norm(sub(j.kn,j.hi)),fm=orto(j.fm||izq(j.hi,j.kn),um),lm=cross(um,fm),us=norm(sub(j.an,j.kn)),fs=orto(izq(j.kn,j.an),us),ls=cross(us,fs);
    if(lm[2]*s<0)lm=[-lm[0],-lm[1],-lm[2]];if(ls[2]*s<0)ls=[-ls[0],-ls[1],-ls[2]];
    var ang=j.pu*R,pt=j.pt?[j.pt[0]+5,j.pt[1]-1,j.an[2]]:[j.an[0]+17*Math.cos(ang),j.an[1]-(j.pu?0:5)+17*Math.sin(ang),j.an[2]+s*1.5];
    cap(j.hi,j.kn,10,6.6);cap(j.kn,j.an,6.4,3.6);cap(j.an,pt,3.9,2.6,null,Z,1.25);
    ovalo(add(j.an,norm(sub(pt,j.an)),-2.5),[[1,0,0],[0,1,0],Z],[3.8,3.8,3.8]);
    musc('Cuádriceps',j.hi,j.kn,fm,lm,.1,.97,2.6,.8,7,8.2);
    musc('Isquiotibiales',j.hi,j.kn,fm,lm,.16,.95,-2.6,0,6.2,7.4);
    musc('Aductor mayor',j.hi,j.kn,fm,lm,.06,.66,-.6,-4.4,6.4,5.4);
    musc('Gastrocnemio',j.kn,j.an,fs,ls,-.02,.56,-2.4,0,5.1,5.9);
    musc('Sóleo',j.kn,j.an,fs,ls,.34,.88,-1.2,0,4.3,5.1);
    var bg=norm(add(norm([-fP[0],-fP[1],0]),fm,-1)),pg=orto(uP,bg);
    P.push(glu(add(add(j.hi,bg,5),L,.6),pg,bg,L));if(giraA)tumba(P.slice(np),GP);np=P.length;

    var ub=norm(sub(j.el,j.sh)),fb=orto(j.fb,ub),lb=cross(ub,fb),ua=norm(sub(j.ha,j.el)),fa=orto(j.fa,ua),la=cross(ua,fa);
    if(dot(lb,[0,0,s])<0)lb=[-lb[0],-lb[1],-lb[2]];if(dot(la,[0,0,s])<0)la=[-la[0],-la[1],-la[2]];
    cap(j.sh,j.el,6.4,4.6);cap(j.el,j.ha,4.6,2.8);ovalo(add(j.ha,ua,2),[ua,fa,la],[4.6,3.1,3.4]);
    musc('Tríceps braquial',j.sh,j.el,fb,lb,.14,.96,-1.9,.3,4.9,5.6);
    musc('Bíceps braquial',j.sh,j.el,fb,lb,.2,.92,2.1,-.3,4.2,4.4);
    musc('Braquial',j.sh,j.el,fb,lb,.46,1,.7,1.9,3.8,3.8);
    musc('Antebrazos',j.el,j.ha,fa,la,.04,.72,-.9,0,4.1,4.5);
    musc('Braquiorradial',j.el,j.ha,fa,la,-.08,.54,1.3,.9,3.7,3.9);
    /* los tres deltoides rodean el hombro; siguen a medias al brazo, como los de verdad */
    var fd=orto(f0,ub),ld=orto(ex.view?add(L,[0,1,0],.8):add(L,u,.35),ub);
    musc('Deltoides anterior',j.sh,j.el,fd,ld,-.2,.36,3.6,.8,4.2,4.8);
    musc('Deltoides posterior',j.sh,j.el,fd,ld,-.2,.36,-3.6,.8,4.2,4.8);
    musc('Deltoides lateral',j.sh,j.el,fd,ld,-.2,.42,0,3.3,4.2,4.4);
    j.ua=ua;j.act=act;if(giraA)tumba(P.slice(np),GT);
  });
  function glu(o,a,b,c){var n='Glúteo mayor',q=carga(n,lado),on=n in mus,s=1+(on?.07*q:0);return {k:1,p:o,ax:[a,b,c],r:[9.6,7.6*s,8.6*s],c:on?C.calor(q):C.rgb.quieto,e:on?C.calor(Math.min(1,q+.12)):C.rgb.edge,m:n,on:on,sel:opt.sel===n};}

  /* ---- 4. equipo ---- */
  function disco(x,y,z,r){cil([x,y,z-1.6],[x,y,z+1.6],r,eq,.2);}
  function pesa(o,d){var e=d==='x'?[1,0,0]:Z;cil(add(o,e,-8),add(o,e,8),1.5);[-1,1].forEach(function(k){cil(add(o,e,k*5.5),add(o,e,k*11),6,eqD);});}
  function tabla(a,b,g,an,tapa){ /* tablero acolchado de a hasta b (en el plano), g de grueso y an de medio ancho */
    var a3=v3(a,0),b3=v3(b,0),w=norm(sub(b3,a3));caja(mix(a3,b3,.5),[w,cross(Z,w),Z],[Math.hypot(b[0]-a[0],b[1]-a[1])/2+g/2,g/2,an],null,tapa);}
  function pata(x,y){[-1,1].forEach(function(s){cil([x,y,s*9],[x,0,s*9],1.5,eqD);});}
  function en(q,f,w,x,y){return [q[0]+f[0]*x+w[0]*y,q[1]+f[1]*x+w[1]*y];}
  if(p.tumba){
    if(opt.lev){var cw=GT([0,116,0]),su=[0,cw[1],sh1[2]];lev.push({a:[0,0,sh1[2]],b:add(su,[0,8,0]),c:C.load,d:1},{a:cw,b:su,c:C.spine,p:1});flecha={p:[0,2,sh1[2]],d:[0,1,0]};}
    lados.forEach(function(s){var j=J[s];['hi','kn','an'].forEach(function(k){j[k]=GP(j[k]);});['sh','el','ha'].forEach(function(k){j[k]=GT(j[k]);});});
  }else if(p.lado){
    var m0=[p.ha[0],p.ha[1],0],po=[p.ha[0],p.ha[1],74];cil([po[0],0,80],[po[0],165,80],2.4,eqD);cil(add(po,[0,0,-2]),add(po,[0,0,4]),4.5,eqD);cil(add(m0,[0,0,5]),po,.6);cil(add(m0,[0,-6,2]),add(m0,[0,6,2]),1.6);
    if(opt.lev){var cz=[p.co[0],p.ha[1],0];lev.push({a:add(m0,[0,0,-14]),b:add(m0,[0,0,44]),c:C.load,d:1},{a:cz,b:m0,c:C.spine,p:1});flecha={p:add(m0,[0,0,8]),d:[0,0,1]};}
  }else if(ex.view==='F'||ex.view==='T'){
    var H=[D.hi[0],D.hi[1]],S=[D.sh[0],D.sh[1]];
    if(ex.bench){tabla(en(H,f0,u,14.5,2),en(S,f0,u,14.5,-2),6,11,1);pata(en(H,f0,u,18,16)[0],en(H,f0,u,18,16)[1]);}
    if(ex.view==='T'||p.legs){
      tabla([H[0]-9,H[1]-13],[H[0]+22,H[1]-13],6,15);pata(H[0]+6,H[1]-16);
      if(p.rear)tabla(en(H,f0,u,15,22),en(S,f0,u,15,-6),6,10,1);else tabla(en(H,f0,u,-14.5,0),en(S,f0,u,-14.5,6),6,14,1);
    }
    lados.forEach(function(s){
      var j=J[s],n,o,q;
      if(p.db){pesa(j.ha,'x');if(s>0&&opt.lev){q=[j.sh[0],j.sh[1],j.ha[2]];lev.push({a:[j.sh[0],j.ha[1],j.ha[2]],b:add(q,[0,6,0]),c:C.load,d:1},{a:j.sh,b:q,c:C.shoulder,p:1});flecha={p:j.ha,d:[0,-1,0]};}}
      if(p.pad){n=[0,Math.sin(p.a*R),s*Math.cos(p.a*R)];o=norm(sub(j.el,j.sh));caja(add(add(j.el,n,7.4),o,-1),[o,n,[1,0,0]],[9,2.4,6.5]);
        if(s>0&&opt.lev){lev.push({a:j.sh,b:j.el,c:C.shoulder,p:1});flecha={p:add(j.el,n,12+14),d:[-n[0],-n[1],-n[2]],fin:1};}}
      if(p.legs){caja(add(j.kn,[-6,0,-s*8.4]),[[1,0,0],[0,1,0],Z],[8,7,2.2]);
        if(s>0&&opt.lev){lev.push({a:j.hi,b:j.kn,c:C.hip,p:1});flecha={p:add(j.kn,[0,0,-s*8]),d:[0,0,s]};}}
      if(ex.view==='T'){var pd=p.rear?-1:1,fa=norm(j.fa),pc=add(j.ha,fa,pd*4.4);cil(add(pc,[0,-9,0]),add(pc,[0,9,0]),2.4,eqD);
        if(s>0&&opt.lev){lev.push({a:j.sh,b:j.ha,c:C.shoulder,p:1});flecha={p:add(pc,fa,pd*28),d:[-fa[0]*pd,0,-fa[2]*pd],fin:1};}}
    });
  }else{
    var h2=[p.hi[0],p.hi[1]],s2=[p.sh[0],p.sh[1]],tum=Math.abs(u[1])<.3;
    if(p.back){var ba=en(h2,f0,u,-14.5,-4),bb=en(s2,f0,u,-14.5,tum?26:8);tabla(ba,bb,6,14,!tum);if(tum){pata(ba[0]+10,ba[1]-3);pata(bb[0]+14,bb[1]-3);}}
    if(p.prone){tabla([p.kn[0]+6,p.kn[1]-12],[p.sh[0]+8,p.sh[1]-14],6,15);pata(0,38);}
    if(p.seat){tabla([p.hi[0]-10,p.hi[1]-13.5],[p.hi[0]+24,p.hi[1]-13.5],6,15);pata(p.hi[0]+6,p.hi[1]-16);}
    if(p.lift)[-1,1].forEach(function(s){cil([p.load.p[0],186,s*44],[p.load.p[0],215,s*44],1.8,eqD);});
    (p.eq||[]).forEach(function(e){
      var k=e[0],zc=cg.t==='asa'?cg.h:0;
      if(k==='rail')[-1,1].forEach(function(s){cil([e[1],0,s*45],[e[1],196,s*45],1.3,eqD);});
      else if(k==='plate'){cil([e[1],e[2],-60],[e[1],e[2],60],1.4);disco(e[1],e[2],-53,e[3]);disco(e[1],e[2],53,e[3]);}
      else if(k==='cable'){var m=cg.t==='cuerda'?add([e[1],e[2],0],norm([e[3]-e[1],e[4]-e[2],0]),13):[e[1],e[2],zc];
        cil(m,[e[3],e[4],zc],.55);cil([e[3],e[4],zc-1.5],[e[3],e[4],zc+1.5],4.5,eqD);if(cg.t==='cuerda')lados.forEach(function(s){cil(m,J[s].ha,1,eq);});}
      else if(k==='box')caja([e[1]+e[3]/2,e[2]+e[4]/2,0],[[1,0,0],[0,1,0],Z],[e[3]/2,e[4]/2,ex.id==='remouni'?13:24]);
      else if(k==='lever')[-1,1].forEach(function(s){cap([e[1],e[2],s*9],[e[3],e[4],s*9],2.4,2.4,eqD);});
      else if(k==='post')[-1,1].forEach(function(s){cil([e[1],0,s*cg.h],[e[1],e[2],s*cg.h],1.7,eqD);});
      else if(k==='bar')[-1,1].forEach(function(s){cil([e[1],e[2],s*cg.h],[e[3],e[4],s*cg.h],1.7);});
      else if(k==='rueda'){cil([e[1],e[2],-17],[e[1],e[2],17],1.5);cil([e[1],e[2],-3],[e[1],e[2],3],e[3],eqD);cil([e[1],e[2],-3.4],[e[1],e[2],3.4],e[3]*.55,eq);}
      else if(k==='banco'){var b1=[e[1],e[2]],b2=[e[3],e[4]];tabla(b1,b2,6,14);[.16,.86].forEach(function(q){pata(b1[0]+(b2[0]-b1[0])*q,b1[1]+(b2[1]-b1[1])*q-3);});}
      else if(k==='plateV')caja([e[1],(e[2]+e[3])/2,0],[[1,0,0],[0,1,0],Z],[2,(e[3]-e[2])/2,24],null,1);
      else if(k==='roller')cil([e[1],e[2],-18],[e[1],e[2],18],5,eqD);
      else if(k==='pad'){if(ex.id==='jalon')tabla([e[1],e[2]],[e[3],e[4]],e[5]*.7,20);else lados.forEach(function(s){caja([(e[1]+e[3])/2,(e[2]+e[4])/2+1,s*14],[norm([e[3]-e[1],e[4]-e[2],0]),norm([-(e[4]-e[2]),e[3]-e[1],0]),Z],[Math.hypot(e[3]-e[1],e[4]-e[2])/2+3,e[5]/2-.6,5.5]);});}
      else if(k==='db')lados.forEach(function(s){if(J[s].act)pesa(J[s].ha,cg.m||'z');});
      else if(k==='grip'){if(cg.l)cil([e[1],e[2],-cg.l],[e[1],e[2],cg.l],1.5);else if(cg.t==='asa')cil([e[1],e[2],cg.h-6],[e[1],e[2],cg.h+6],1.5);}
    });
    /* palancas: cada una a la profundidad de su articulación, siempre paralelas al plano en el que se calculan */
    if(opt.lev){
      var ld=p.load,NJ={hip:'hi',knee:'kn',ankle:'an',shoulder:'sh',elbow:'el',spine:'co'},zz=0,ks=[0];
      ex.j.forEach(function(q){var o=q==='spine'?v3(p.co,0):D[NJ[q]],k=(o[0]-ld.p[0])*ld.d[0]+(o[1]-ld.p[1])*ld.d[1];ks.push(k);zz+=o[2]/ex.j.length;
        lev.push({a:o,b:[ld.p[0]+ld.d[0]*k,ld.p[1]+ld.d[1]*k,o[2]],c:C[q],p:1});});
      var k0=Math.min.apply(0,ks)-8,k1=Math.max.apply(0,ks)+8,lp=v3(ld.p,zz),dd=[ld.d[0],ld.d[1],0];
      lev.unshift({a:add(lp,dd,k0),b:add(lp,dd,k1),c:C.load,d:1});flecha={p:lp,d:dd};
    }
  }
  return {piezas:P,plano:p.lado?'T':'',centro:mix(hi0,sh0,.5),palancas:lev,flecha:flecha,suelo:!p.lift,J:J};
}
window.CUERPO={escena:escena,vista:vista};
})();
