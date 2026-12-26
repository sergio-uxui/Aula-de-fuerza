/* La cámara: gira alrededor del muñeco y pinta las piezas de cuerpo.js. Usa WebGL, el 3D del navegador, sin librerías.
   Hay un solo lienzo 3D escondido para toda la app: pinta ahí y se copia al lienzo visible, porque los móviles limitan cuántos puede haber.
   Si no hay WebGL, las mismas piezas se pintan en plano ordenadas de lejos a cerca: menos fino, pero se puede girar igual. */
(function(){
'use strict';
var LEJOS=720,gl=null,cv=null,U={},malla={},no=false;
/* giro y altura de la cámara -> matriz por filas */
function matriz(g,a){var c=Math.cos(g),s=Math.sin(g),d=Math.cos(a),e=Math.sin(a);return [c,0,s, s*e,d,-c*e, -s*d,e,c*d];}
function ver(M,o,p){var x=p[0]-o[0],y=p[1]-o[1],z=p[2]-o[2],Z=M[6]*x+M[7]*y+M[8]*z,f=LEJOS/(LEJOS-Z);return [(M[0]*x+M[1]*y+M[2]*z)*f,(M[3]*x+M[4]*y+M[5]*z)*f,Z];}

var VS='attribute vec3 d;attribute vec3 n;attribute float e;uniform mat3 V,M,N;uniform vec3 A,B,O;uniform vec2 R,S;varying vec3 vn;varying float vz,vr;'+
  'void main(){vec3 p=V*(mix(A,B,e)+M*(d*mix(R.x,R.y,e))-O);float f=720./(720.-p.z);vn=V*(N*n);vz=p.z;vr=length(d.xy);gl_Position=vec4(p.xy*f*S,-p.z/600.,1.);}';
var FS='precision mediump float;varying vec3 vn;varying float vz,vr;uniform vec3 c,b,l;uniform vec3 q;'+ /* q: opacidad, elegido, disco con el borde macizo */
  'void main(){vec3 n=normalize(vn);float luz=.92+.30*max(0.,dot(n,normalize(vec3(-.35,.75,.55))));float o=1.-abs(n.z);'+
  'vec3 k=mix(c*luz,b,smoothstep(.38,.92,o)*.85);k=mix(k,l,clamp(-vz/170.,0.,.4));'+
  'if(q.y>.5)k=mix(k,b,smoothstep(.25,.6,o));float a=q.x;if(q.z>.5&&vr>.86)a=1.;gl_FragColor=vec4(k*a,a);}';

function mallas(){
  var v=[],i,j;function pon(d,n,e){v.push(d[0],d[1],d[2],n[0],n[1],n[2],e);}
  function cara(a,b,c,d){[a,b,c,a,c,d].forEach(function(q){pon(q[0],q[1],q[2]);});}
  function tramo(k,f){var s=v.length/7;f();malla[k]=[s,v.length/7-s];}
  function esf(a,f,e){var p=[Math.cos(f)*Math.cos(a),Math.cos(f)*Math.sin(a),Math.sin(f)];return [p,p,e];}
  var N=18,F=4,PI=Math.PI;
  tramo(0,function(){for(i=0;i<N;i++){var a=i/N*2*PI,b=(i+1)/N*2*PI;
    for(j=0;j<F;j++){var f=-PI/2+j/F*PI/2,g=f+PI/F/2;cara(esf(a,f,0),esf(b,f,0),esf(b,g,0),esf(a,g,0));cara(esf(a,f+PI/2,1),esf(b,f+PI/2,1),esf(b,g+PI/2,1),esf(a,g+PI/2,1));}
    cara(esf(a,0,0),esf(b,0,0),esf(b,0,1),esf(a,0,1));}});
  tramo(1,function(){for(i=0;i<N;i++){var a=i/N*2*PI,b=(i+1)/N*2*PI;for(j=0;j<F*2;j++){var f=-PI/2+j/F*PI/2,g=f+PI/F/2;cara(esf(a,f,0),esf(b,f,0),esf(b,g,0),esf(a,g,0));}}});
  tramo(2,function(){for(i=0;i<28;i++){var a=i/28*2*PI,b=(i+1)/28*2*PI,p=[Math.cos(a),Math.sin(a),0],q=[Math.cos(b),Math.sin(b),0],o=[0,0,0];
    cara([p,p,0],[q,q,0],[q,q,1],[p,p,1]);[0,1].forEach(function(e){var n=[0,0,e?1:-1],k=.86;
      function m(x){return [x[0]*k,x[1]*k,0];}[[o,m(p),m(q)],[m(p),p,q],[m(p),q,m(q)]].forEach(function(t){t.forEach(function(x){pon(x,n,e);});});});}});
  tramo(3,function(){[0,1,2].forEach(function(x){[-1,1].forEach(function(s){var y=(x+1)%3,z=(x+2)%3,n=[0,0,0];n[x]=s;
    function e(a,b){var p=[0,0,0];p[x]=s;p[y]=a;p[z]=b;return [p,n,0];}cara(e(-1,-1),e(1,-1),e(1,1),e(-1,1));});});});
  return new Float32Array(v);
}
function inicia(){
  if(gl||no)return gl;
  try{
    cv=document.createElement('canvas');cv.width=cv.height=2;gl=cv.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
    if(!gl)throw 0;
    var pr=gl.createProgram();[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]].forEach(function(s){var o=gl.createShader(s[0]);gl.shaderSource(o,s[1]);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);gl.attachShader(pr,o);});
    gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw 0;gl.useProgram(pr);
    ['V','M','N','A','B','O','R','S','c','b','l','q'].forEach(function(k){U[k]=gl.getUniformLocation(pr,k);});
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,mallas(),gl.STATIC_DRAW);
    [['d',3,0],['n',3,12],['e',1,24]].forEach(function(a){var q=gl.getAttribLocation(pr,a[0]);gl.enableVertexAttribArray(q);gl.vertexAttribPointer(q,a[1],gl.FLOAT,false,28,a[2]);});
    gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.SCISSOR_TEST);
    /* el móvil puede quitarle el 3D a la app en segundo plano: se vuelve a crear en el siguiente dibujo */
    cv.addEventListener('webglcontextlost',function(e){e.preventDefault();gl=null;});
  }catch(x){gl=null;no=true;}
  return gl;
}
/* ejes y tamaño de una pieza -> matrices por columnas */
function forma(p){
  if(p.F)return p.F;var M=[],N=[],i;
  if(p.k===1||p.k===3){for(i=0;i<3;i++){var a=p.ax[i],r=p.r[i];M.push(a[0]*r,a[1]*r,a[2]*r);N.push(a[0]/r,a[1]/r,a[2]/r);}return p.F={A:p.p,B:p.p,M:M,N:N,R:[1,1]};}
  var w=[p.b[0]-p.a[0],p.b[1]-p.a[1],p.b[2]-p.a[2]],l=Math.hypot(w[0],w[1],w[2])||1;w=[w[0]/l,w[1]/l,w[2]/l];
  var h=p.lat||(Math.abs(w[2])>.9?[1,0,0]:[0,0,1]),d=h[0]*w[0]+h[1]*w[1]+h[2]*w[2],u=[h[0]-w[0]*d,h[1]-w[1]*d,h[2]-w[2]*d],q=Math.hypot(u[0],u[1],u[2])||1,s=p.w||1;u=[u[0]/q,u[1]/q,u[2]/q];
  var v=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]];
  return p.F={A:p.a,B:p.b,M:[u[0]*s,u[1]*s,u[2]*s,v[0],v[1],v[2],w[0],w[1],w[2]],N:[u[0]/s,u[1]/s,u[2]/s,v[0],v[1],v[2],w[0],w[1],w[2]],R:[p.r1,p.r2]};
}
function conGL(g,w,h,E,M,o,S,C){
  /* crece si hace falta y encoge si sobra mucho: copiar un lienzo grande cuesta aunque esté casi vacío */
  if(cv.width<w||cv.height<h||cv.width*cv.height>w*h*3){cv.width=w;cv.height=h;}
  gl.viewport(0,0,w,h);gl.scissor(0,0,w,h);gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix3fv(U.V,false,[M[0],M[3],M[6],M[1],M[4],M[7],M[2],M[5],M[8]]);gl.uniform3fv(U.O,o);gl.uniform2f(U.S,2*S/w,2*S/h);gl.uniform3fv(U.l,C.rgb.lejos);
  function pinta(p){
    var f=forma(p),t=malla[p.k];gl.uniform3fv(U.A,f.A);gl.uniform3fv(U.B,f.B);gl.uniformMatrix3fv(U.M,false,f.M);gl.uniformMatrix3fv(U.N,false,f.N);gl.uniform2fv(U.R,f.R);
    gl.uniform3fv(U.c,p.c);gl.uniform3fv(U.b,p.sel?C.rgb.sel:p.e);gl.uniform3f(U.q,alfa(p),p.sel?1:0,p.k===2&&p.al?1:0);gl.drawArrays(gl.TRIANGLES,t[0],t[1]);
  }
  var zc=ver(M,o,E.centro)[2];
  function alfa(p){return p.al||(p.tapa?Math.max(.16,Math.min(1,1-(ver(M,o,p.p)[2]-zc-3)/9)):1);}
  function fondo(p){return ver(M,o,p.p||p.a)[2];}
  /* lo más cercano primero: así no se calcula el color de lo que va a quedar tapado */
  gl.disable(gl.BLEND);E.piezas.filter(function(p){return alfa(p)===1;}).map(function(p){return [fondo(p)+(p.m?6:0),p];}).sort(function(a,b){return b[0]-a[0];}).forEach(function(q){pinta(q[1]);});
  /* discos, y respaldos o plataformas que quedan delante: translúcidos para no tapar al muñeco. Van al final, de lejos a cerca */
  gl.enable(gl.BLEND);gl.depthMask(false);E.piezas.filter(function(p){return alfa(p)<1;}).sort(function(a,b){return fondo(a)-fondo(b);}).forEach(pinta);
  if(gl.isContextLost()){gl=null;return false;}
  g.drawImage(cv,0,cv.height-h,w,h,0,0,w,h);return true;
}
/* sin WebGL: el contorno de cada pieza, relleno, de lejos a cerca */
var PT=null;
function sinGL(g,X,Y,E,M,o,C){
  if(!PT){PT=[];for(var i=0;i<12;i++)for(var j=-2;j<=2;j++)PT.push([Math.cos(i*.5236)*Math.cos(j*.7),Math.sin(i*.5236)*Math.cos(j*.7),Math.sin(j*.7)]);PT.push([0,0,1],[0,0,-1]);}
  var css=function(c){return 'rgb('+c.map(function(x){return Math.round(x*255);}).join(',')+')';};
  E.piezas.map(function(p){
    var f=forma(p),q=[],z=0,D=p.k===3?[-1,1].reduce(function(r,a){[-1,1].forEach(function(b){[-1,1].forEach(function(c){r.push([a,b,c]);});});return r;},[]):p.k===2?PT.map(function(d){var l=Math.hypot(d[0],d[1])||1;return [d[0]/l,d[1]/l,0];}):PT;
    [0,1].forEach(function(e){if(e&&f.A===f.B)return;var c=e?f.B:f.A,r=f.R[e];D.forEach(function(d){var m=f.M,v=ver(M,o,[c[0]+(m[0]*d[0]+m[3]*d[1]+m[6]*d[2])*r,c[1]+(m[1]*d[0]+m[4]*d[1]+m[7]*d[2])*r,c[2]+(m[2]*d[0]+m[5]*d[1]+m[8]*d[2])*r]);q.push(v);z+=v[2];});});
    return {p:p,q:q,z:z/q.length+(p.m?3:0)};
  }).sort(function(a,b){return a.z-b.z;}).forEach(function(t){
    var q=t.q.sort(function(a,b){return a[0]-b[0]||a[1]-b[1];}),H=[];
    [q,q.slice().reverse()].forEach(function(l){var h=[];l.forEach(function(p){while(h.length>1){var a=h[h.length-2],b=h[h.length-1];if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])<=0)h.pop();else break;}h.push(p);});h.pop();H=H.concat(h);});
    g.beginPath();H.forEach(function(v,i){g[i?'lineTo':'moveTo'](X(v),Y(v));});g.closePath();g.globalAlpha=t.p.al||(t.p.tapa&&t.z>ver(M,o,E.centro)[2]+8?.2:1);g.fillStyle=css(t.p.c);g.fill();g.globalAlpha=1;g.strokeStyle=css(t.p.sel?C.rgb.sel:t.p.e);g.stroke();
  });
}
/* E escena; g lienzo; S píxeles por cm; o punto alrededor del que se gira; giro y alto en radianes */
function pinta(g,w,h,E,S,o,giro,alto,C,plano,plana){
  var M=matriz(giro,alto),q=function(p){return ver(M,o,p);};
  function X(v){return w/2+v[0]*S;}function Y(v){return h/2-v[1]*S;}
  function linea(a,b,lw,c,dash){a=q(a);b=q(b);g.setLineDash(dash?[3*S,3*S]:[]);g.beginPath();g.moveTo(X(a),Y(a));g.lineTo(X(b),Y(b));g.lineWidth=lw*S;g.strokeStyle=c;g.stroke();g.setLineDash([]);}
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.lineJoin=g.lineCap='round';
  /* el suelo gira con la cámara: sus marcas ayudan a notar el giro */
  if(E.suelo){
    var r=66,i,p=[];for(i=0;i<48;i++){var a=i/48*2*Math.PI;p.push(q([o[0]+r*Math.cos(a),0,r*Math.sin(a)]));}
    g.beginPath();p.forEach(function(v,i){g[i?'lineTo':'moveTo'](X(v),Y(v));});g.closePath();g.fillStyle=C.floor;g.globalAlpha=.32;g.fill();g.globalAlpha=1;g.strokeStyle=C.floor;g.lineWidth=1.1*S;g.stroke();
    for(i=0;i<12;i++){var t=i*Math.PI/6,k=i%3?59:52;linea([o[0]+k*Math.cos(t),0,k*Math.sin(t)],[o[0]+r*Math.cos(t),0,r*Math.sin(t)],1.1,C.floor);}
  }
  g.lineWidth=.8*S;
  if(plana||!inicia()||!conGL(g,w,h,E,M,o,S,C))sinGL(g,X,Y,E,M,o,C);
  /* palancas: solo se entienden mirando de cara al plano en que se miden; al girar se apagan sin desaparecer */
  var n=plano==='T'?1:Math.abs(plano==='F'?Math.sin(giro):Math.cos(giro)),al=Math.max(.18,Math.min(1,(n-.2)/.45));g.globalAlpha=al;
  E.palancas.forEach(function(l){if(l.d)linea(l.a,l.b,.9,l.c,1);});
  E.palancas.forEach(function(l){if(l.d)return;linea(l.a,l.b,1.9,l.c);var c=q(l.a);g.beginPath();g.arc(X(c),Y(c),2.7*S,0,7);g.fillStyle=C.hole;g.fill();g.strokeStyle=l.c;g.lineWidth=1.5*S;g.stroke();});
  g.globalAlpha=1;
  if(E.flecha){
    var f=E.flecha,A=q(f.p),B=q([f.p[0]+f.d[0]*24,f.p[1]+f.d[1]*24,f.p[2]+f.d[2]*24]),dx=X(B)-X(A),dy=Y(B)-Y(A),L=Math.hypot(dx,dy),e=Math.min(1,L/(14*S));
    if(L>1){dx/=L;dy/=L;var W=5*S*e,T=7*S*e,x=X(B),y=Y(B);if(f.fin){x-=dx*T;y-=dy*T;}g.lineWidth=2.4*S;g.strokeStyle=g.fillStyle=C.load;g.beginPath();g.moveTo(X(A),Y(A));g.lineTo(x,y);g.stroke();
      g.beginPath();g.moveTo(x+dx*T,y+dy*T);g.lineTo(x-dy*W,y+dx*W);g.lineTo(x+dy*W,y-dx*W);g.closePath();g.fill();}
  }
}
window.CAMARA={pinta:pinta,matriz:matriz,ver:ver,hay3D:function(){return !!inicia();}};
})();
