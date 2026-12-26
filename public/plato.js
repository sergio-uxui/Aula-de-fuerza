/* El editor del plato: se abre desde Dieta para apuntar lo que se sale del plan.
   Un plato es una lista de {a: id de alimentos.js, g: gramos} o, si el alimento lo creó el usuario, {n: nombre, q: [prot, hidr, grasa por 100 g], u: gramos de una unidad, g}.
   Los alimentos propios van copiados enteros: editarlos o borrarlos no cambia lo ya apuntado.
   Aquí también se entiende el texto libre ("2 huevos y 60 g de pan"), sin IA y sin conexión. */
(function(){
'use strict';
var A=window.ALIMENTOS,MAX=20,K=null,ed=null,mo=null,E=null;
var MC=['prot.','hidr.','grasa'],CV=['--m-p','--m-h','--m-g'];
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function nx(s){return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function r1(n){return Math.round(n*10)/10;}

/* ---- un alimento ---- */
function info(x){var a=x.a&&A[x.a];return a?{n:a[0],q:[a[1],a[2],a[3]],u:a[4]||0,al:a[6]||0}:{n:x.n,q:x.q,u:x.u?['unidad','unidades',x.u]:0,al:0};}
/* macros de una lista: [proteína, hidratos, grasa, kcal del alcohol] */
function macros(l){return l.reduce(function(t,x){var i=info(x);return [t[0]+i.q[0]*x.g/100,t[1]+i.q[1]*x.g/100,t[2]+i.q[2]*x.g/100,t[3]+i.al*7*x.g/100];},[0,0,0,0]);}
function kcal(t){return Math.round(4*t[0]+4*t[1]+9*t[2]+(t[3]||0));}
function medida(x){var u=info(x).u;if(!u)return '';var n=Math.round(x.g/u[2]*2)/2;if(!n)return '';var e=Math.floor(n);return (e?e:'')+(n%1?(e?' ':'')+'½':'')+' '+(n>1?u[1]:u[0]);}
function igual(x,y){return x.a?x.a===y.a:!y.a&&x.n===y.n;}
function copia(l){return JSON.parse(JSON.stringify(l));}
/* limpia lo guardado o lo que llega de una copia */
function limpia(l,max){
  if(!Array.isArray(l))return [];
  return l.slice(0,max||MAX).map(function(x){
    if(!x||!(+x.g>0))return null;var g=Math.min(5000,r1(+x.g));
    if(typeof x.a==='string')return Object.prototype.hasOwnProperty.call(A,x.a)?{a:x.a,g:g}:null;
    var q=limpiaQ(x.q);if(!q||!x.n)return null;var r={n:String(x.n).slice(0,40),q:q,g:g};if(+x.u>0)r.u=Math.min(2000,r1(+x.u));return r;
  }).filter(Boolean);
}
function limpiaQ(q){if(!Array.isArray(q)||q.length!==3)return null;q=q.map(function(v){return r1(+v);});return q.every(function(v){return v>=0&&v<=100;})&&q[0]+q[1]+q[2]<=101?q:null;}

/* ---- lo guardado: alimentos propios, platos y recientes ---- */
function docs(t){K=window.REG.kit;return K.all('ajustes').filter(function(x){return x.id.indexOf(t+'-')===0&&!x.del;});}
function propios(){return docs('alimento').map(function(x){var r={n:x.n,q:x.q,id:x.id};if(x.u)r.u=x.u;if(x.c)r.c=x.c;return r;});}
function nuevo(t){var m=0;K.all('ajustes').forEach(function(x){var k=new RegExp('^'+t+'-(\\d+)$').exec(x.id);if(k)m=Math.max(m,+k[1]);});return 'ajustes/'+t+'-'+(m+1);}
function item(x,g){var r=x.a?{a:x.a}:{n:x.n,q:x.q};if(!x.a&&x.u)r.u=x.u;var u=info(x).u;r.g=g||(u?u[2]:100);return r;}
function recientes(){
  var o=[];K.all('ajustes').filter(function(x){return /^dieta-/.test(x.id);}).sort(function(a,b){return a.id<b.id?1:-1;}).slice(0,60).forEach(function(d){
    (d.x||[]).concat.apply(d.x||[],d.m.map(function(m){return m.l||[];})).forEach(function(x){if(o.length<8&&!o.some(function(y){return igual(x,y);}))o.push(x);});});
  return o;
}

/* ---- buscar ---- */
var VACIAS={de:1,del:1,la:1,el:1,los:1,las:1,a:1,al:1,un:1,una:1,en:1,con:1,y:1,para:1};
function raiz(w){return w.length>3?w.replace(/s$/,'').replace(/e$/,''):w;}
function pal(s){return nx(s).replace(/[^a-z0-9%]+/g,' ').trim().split(' ').filter(function(w){return w&&!VACIAS[w];}).map(raiz);}
var IND=null;
function indice(){
  if(!IND)IND=Object.keys(A).map(function(id){return {x:{a:id},f:[pal(A[id][0])].concat(String(A[id][5]||'').split('|').filter(Boolean).map(pal))};});
  return propios().map(function(p){return {x:p,f:[pal(p.n)]};}).concat(IND);
}
/* puntúa cada nombre posible y se queda con el mejor; a igualdad manda el orden de la lista (el plan, primero) */
function busca(q,unidad){
  var p=pal(q);if(!p.length)return [];
  return indice().map(function(o,k){
    var m=99;o.f.forEach(function(w,j){
      var ex=0,ok=p.every(function(t){if(w.indexOf(t)>-1){ex++;return true;}return w.some(function(z){return z.indexOf(t)===0;});});if(!ok)return;
      m=Math.min(m,(w.length-p.length)+(p.length-ex)*3+(w[0].indexOf(p[0])===0?0:4)+(j?.5:0));
    });
    if(m<99&&unidad){var u=info(o.x).u;if(u&&(raiz(nx(u[0]))===unidad||raiz(nx(u[1]))===unidad))m-=6;}
    return {x:o.x,m:m,k:k};
  }).filter(function(o){return o.m<99;}).sort(function(a,b){return a.m-b.m||a.k-b.k;}).map(function(o){return o.x;});
}

/* ---- entender lo escrito ---- */
var NUM={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,doce:12,medio:.5,media:.5};
var PESO={g:1,gr:1,grs:1,gramo:1,gramos:1,ml:1,cl:10,kg:1000,kilo:1000,kilos:1000,l:1000,litro:1000,litros:1000};
var GEN={vaso:200,taza:200,cucharada:10,cucharadita:5,punado:25,plato:250,racion:150,trozo:50,filete:140,pieza:0,unidad:0,lata:0,loncha:0,rebanada:0,rodaja:0,onza:0,copa:0,cana:0,bote:0,porcion:0,bola:0,cazo:0,botella:0,chupito:0,tarrina:0,pincho:0,tercio:330,quinto:200};
var GR={};Object.keys(GEN).forEach(function(k){GR[raiz(k)]=GEN[k];});
/* la misma palabra vale para crudo y cocido: una ración grande es ya cocida */
var PAR={arroz:'arrozc',pastat:'pastac',lentejas:'lenteja',garbanzos:'garbanzo'};
var JUNTAS=null;
function lee(txt){
  if(!JUNTAS){JUNTAS=[];Object.keys(A).forEach(function(id){[A[id][0]].concat(String(A[id][5]||'').split('|')).forEach(function(n){n=nx(n);if(/ (con|y|de una?) /.test(n))JUNTAS.push(n);});});JUNTAS.sort(function(a,b){return b.length-a.length;});}
  var nn=Object.keys(NUM).join('|'),t=' '+nx(txt).replace(/(\d)[,.](\d)/g,'$1·$2').replace(/½/g,'medio')+' ';
  t=t.replace(/(\d+|una?|uno) y medi[oa]\b/g,function(_,n){return (NUM[n]||+n)+'·5';}).replace(/\bmedio (kilo|litro)\b/g,'500 g').replace(/\b(?:un )?cuarto de (kilo|litro)\b/g,'250 g');
  JUNTAS.forEach(function(j){t=t.split(j).join(j.replace(/ /g,'_'));});
  /* al dictar no salen comas: cada cantidad empieza un alimento nuevo */
  t=t.replace(new RegExp('([a-z%_]) +(?=(?:\\d[\\d·]*|'+nn+')(?: |[a-z]))','g'),function(m,a,i,s){return /(?:^|[^a-z])(?:de|con|y|al)$/.test(s.slice(Math.max(0,i-3),i+1))?m:a+', ';});
  var o=[],no=[];
  t.split(/[,;\n+]| y | con | mas |\. /).forEach(function(s){
    s=s.replace(/_/g,' ').replace(/^[\s.]+|[\s.]+$/g,'').replace(/^(?:he comido|comi|y|de|con|luego|despues|tambien) /,'');if(!s)return;
    var n=null,peso=0,uni='',r=s,m=new RegExp('^(\\d[\\d·]*|'+nn+')(?= |[a-z]|$)\\s*(.*)$').exec(s);
    if(m&&!(m[1].length>0&&/^[a-z]/.test(m[1])&&s.charAt(m[1].length)!==' '&&s!==m[1])){n=NUM[m[1]]||parseFloat(m[1].replace('·','.'));r=m[2];
      var w=/^([a-z]+)\b\s*(.*)$/.exec(r);if(w&&PESO[w[1]]){peso=PESO[w[1]];r=w[2];}}
    var w2=/^([a-z]+)\s+(?:de\s+)?(.+)$/.exec(r);if(!peso&&w2&&raiz(w2[1]) in GR){uni=raiz(w2[1]);r=w2[2];}
    r=r.replace(/^(?:de|del|la|el|los|las)\s+/g,'');
    /* si sobra algo al final ("pollo muy hecho") se prueba con menos palabras, pero la primera tiene que encajar */
    var c=[],p=r.split(' ');while(p.length&&!c.length){c=busca(p.join(' '),uni);p.pop();}
    if(!c.length&&uni){c=busca(s.replace(/^\S+ /,''));uni='';}
    if(!c.length||!pal(r).length){if(pal(s).length)no.push(s);return;}
    var x=c[0],u=info(x).u,g;
    if(peso)g=(n||1)*peso;else if(uni){var suya=u&&(raiz(nx(u[0]))===uni||raiz(nx(u[1]))===uni);g=(n||1)*(suya?u[2]:GR[uni]||(u?u[2]:100));}else g=(n||1)*(u?u[2]:100);
    if(x.a&&PAR[x.a]&&g>=120&&!/crud|seco/.test(s)){var z=x.a;c=[{a:PAR[z]}].concat(c.filter(function(y){return y.a!==PAR[z];}));x=c[0];if(!peso&&!n&&info(x).u)g=info(x).u[2];}
    o.push({c:c.slice(0,8),i:0,g:Math.max(1,Math.min(5000,r1(g)))});
  });
  return {l:o,no:no};
}
/* ¿está buscando un alimento o contando lo que ha comido? */
function cuenta(t){return new RegExp('[,;\\n+]|\\d| y |(?:^| )(?:'+Object.keys(NUM).join('|')+') ').test(nx(t))&&!busca(t).some(function(x){return pal(info(x).n).join()===pal(t).join();});}

/* ---- pantallas: el plato, y encima la hoja de añadir (buscar, crear y escanear) ---- */
function f(n){return K.nf(Math.round(n),0).replace(/^(\d)(\d{3})$/,'$1.$2');}
function chips(t){return '<span class="di-mac">'+[0,1,2].map(function(j){return '<span class="di-lg" style="--c:var('+CV[j]+')">'+Math.round(t[j])+' g '+MC[j]+'</span>';}).join('')+'</span>';}
function fila(x,k,sel){
  var i=info(x),m=medida(x);
  return '<li class="pl-r"><div class="pl-t">'+(sel||'<b>'+esc(i.n)+'</b>')+'<span data-plk="'+k+'">'+f(kcal(macros([x])))+' kcal</span></div><div class="pl-c"><button data-pln="'+k+',-1" aria-label="Menos '+esc(i.n)+'">−</button><label><input inputmode="decimal" data-plg="'+k+'" value="'+K.nf(x.g,1).replace('.','')+'" aria-label="Gramos de '+esc(i.n)+'">g</label><button data-pln="'+k+',1" aria-label="Más '+esc(i.n)+'">+</button><span class="pl-u" data-plu="'+k+'">'+m+'</span><button class="pl-q" data-plq="'+k+'" aria-label="Quitar '+esc(i.n)+'">Quitar</button></div></li>';
}
function resul(x){
  var y=item(x,x.g),en=E.l.filter(function(z){return igual(z,x);})[0],i=info(x),m=medida(y),id=x.a||x.id||'';
  return '<li class="pl-li"><button class="pl-f" data-plf="'+esc(x.a?'a:'+x.a:'n:'+x.n)+'" data-g="'+y.g+'"><span><b>'+esc(i.n)+'</b><small>'+(en?'En el plato: '+K.nf(en.g,1)+' g':(m?m+', ':'')+K.nf(y.g,1)+' g · '+f(kcal(macros([y])))+' kcal')+'</small></span><span class="pl-mas'+(en?' on':'')+'" aria-hidden="true">+</span></button>'+(x.id?'<button class="link" data-ple="'+id+'">Editar</button>':'')+'</li>';
}
function lista(l){return '<ul class="pl-ul">'+l.map(resul).join('')+'</ul>';}
function anadir(){
  var t=E.q.trim();
  if(!t){
    var r=recientes(),m=docs('plato'),pr=propios();
    return (r.length?'<h4 class="pl-h">Recientes</h4>'+lista(r):'')+(m.length?'<h4 class="pl-h">Mis platos</h4><ul class="pl-ul">'+m.map(function(p){return '<li class="pl-li"><button class="pl-f" data-pmio="'+p.id+'"><span><b>'+esc(p.n)+'</b><small>'+p.l.length+(p.l.length===1?' alimento':' alimentos')+' · '+f(kcal(macros(p.l)))+' kcal</small></span><span class="pl-mas" aria-hidden="true">+</span></button><button class="link" data-plb="'+p.id+'">'+(E.seg===p.id?'¿Seguro? Borrar':'Borrar')+'</button></li>';}).join('')+'</ul>':'')+
      (pr.length?'<h4 class="pl-h">Creados por ti</h4>'+lista(pr):'')+
      '<h4 class="pl-h">Todos los alimentos</h4>'+lista(Object.keys(A).map(function(id){return {a:id};}).sort(function(a,b){return A[a.a][0].localeCompare(A[b.a][0],'es');}))+
      '<p class="in-s">Valores aproximados por 100 g. Fuentes: AESAN/BEDCA, Base de Datos Española de Composición de Alimentos v1.0, etiquetas de producto y valores de referencia.</p>';
  }
  if(E.p){
    return (E.p.no.length?'<div class="pl-no">'+E.p.no.map(function(n){return '<p>No conozco <b>'+esc(n)+'</b>. <button class="link" data-plcrear="'+esc(n.replace(/^[\d·]+\s*(?:g|gr|gramos|ml)?\s*(?:de )?/,''))+'">Crearlo</button></p>';}).join('')+'</div>':'')+
      (E.p.l.length?'<h4 class="pl-h">Esto es lo que he entendido</h4><ul class="pl-ul">'+E.p.l.map(function(o,k){
        var s=o.c.length>1?'<select data-palt="'+k+'" aria-label="Alimento">'+o.c.map(function(c,j){return '<option value="'+j+'"'+(j===o.i?' selected':'')+'>'+esc(info(c).n)+'</option>';}).join('')+'</select>':'';return fila(item(o.c[o.i],o.g),k,s);}).join('')+'</ul>':'');
  }
  var b=busca(t).slice(0,20);
  return b.length?lista(b):'<p class="in-s">No está en la lista. '+(window.ESCANER?'Escanea su código de barras o créalo':'Puedes crearlo')+' con los datos de su etiqueta.</p><button class="btn ghost block" data-plcrear="'+esc(t)+'" style="margin-top:12px">Crear «'+esc(t)+'»</button>';
}
/* si el alimento es una de las opciones del plan, se puede cambiar por otra ahí mismo */
function opcion(k){
  var r=null;(E.o.grupos||[]).forEach(function(G){G.forEach(function(o,j){if(!r&&o[0].a===E.l[k].a&&o.every(function(z){return E.l.some(function(x){return x.a===z.a;});}))r={G:G,j:j};});});return r;
}
function elige(k){
  var r=opcion(k);return r?'<select data-plw="'+k+'" aria-label="Opciones del plan">'+r.G.map(function(o,j){return '<option value="'+j+'"'+(j===r.j?' selected':'')+'>'+o.map(function(z){return info(z).n;}).join(' y ')+'</option>';}).join('')+'</select>':'';
}
function plato(){return E.l.length?'<ul class="pl-ul">'+E.l.map(function(x,k){return fila(x,k,elige(k));}).join('')+'</ul>':'<p class="in-s">El plato está vacío.</p>';}
function total(){
  var t=macros(E.l),k=kcal(t),d=E.o.plan?k-kcal(E.o.plan):0;
  return '<div class="pl-tot"><b>'+f(k)+' kcal</b><span>'+(E.o.plan&&E.l.length?(Math.abs(d)<10?'Como el plan':f(Math.abs(d))+(d>0?' más':' menos')+' que el plan'):E.l.length+(E.l.length===1?' alimento':' alimentos'))+'</span></div>'+chips(t);
}
function pie(){
  return (E.av?'<p class="pl-av" role="alert">'+E.av+'</p>':'')+total()+(E.l.length>1?'<label class="pl-ok"><input type="checkbox" id="pl-g"'+(E.g?' checked':'')+'>Guardar en Mis platos</label>'+(E.g?'<input class="pl-in" id="pl-nom" maxlength="40" placeholder="Nombre, por ejemplo: tostada de atún" aria-label="Nombre del plato" value="'+esc(E.nom)+'">':''):'')+'<button class="btn pri block" data-plok'+(E.l.length||E.o.vacio?'':' disabled')+'>Guardar</button>';
}
/* pie de la hoja de añadir */
function pieMo(){
  if(E.v==='crear')return '<button class="btn pri block" type="submit" form="pl-form">'+(E.c.id?'Guardar alimento':'Guardar y añadir al plato')+'</button>';
  if(E.v==='scan')return '';
  if(E.p){var n=E.p.l.length;return '<button class="btn pri block" data-plad'+(n?'':' disabled')+'>'+(n?'Añadir '+(n===1?'al plato':n+' alimentos'):'Añadir')+'</button>';}
  return (E.av?'<p class="pl-av" role="alert">'+E.av+'</p>':'')+total()+'<button class="btn pri block" data-plvolver>Listo</button>';
}
function crear(){
  var c=E.c,k=c.q.every(function(v){return v!=='';})?kcal(c.q.map(function(v){return +num(v)||0;})):null;
  return '<form id="pl-form" class="pl-form"><label>Nombre<input class="pl-in" data-plc="n" maxlength="40" required value="'+esc(c.n)+'"></label><p class="'+(c.ojo?'pl-av':'in-s')+'">'+(c.nota||'Copia de la etiqueta los gramos por 100 g o 100 ml.')+'</p><div class="pl-3">'+['Proteína','Hidratos','Grasa'].map(function(n,j){return '<label>'+n+'<input class="pl-in" data-plc="'+j+'" inputmode="decimal" required value="'+esc(c.q[j])+'"></label>';}).join('')+'</div><p class="in-s" id="pl-k">'+textoK(k)+'</p><label>Cuánto pesa una unidad, en gramos (opcional)<input class="pl-in" data-plc="u" inputmode="decimal" value="'+esc(c.u)+'"></label><p class="pl-av" id="pl-err" role="alert"></p>'+(c.id?'<button type="button" class="link" data-plbx>'+(E.seg==='x'?'¿Seguro? Borrar':'Borrar este alimento')+'</button><p class="in-s">Lo que ya apuntaste con él no cambia.</p>':'')+'</form>';
}
function textoK(k){return k===null?'Con esos tres datos calculo las calorías.':'Salen '+f(k)+' kcal por 100 g. Debería parecerse a lo que pone la etiqueta.';}
function num(v){return parseFloat(String(v).replace(',','.'));}
var ICO={cod:'<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M13.500 9v6M16 9v6"/>',lapiz:'<path d="M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500"/>',atras:'<path d="M15 5l-7 7 7 7"/>'};
function ico(n){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+ICO[n]+'</svg>';}
function escanear(){
  return '<div class="pl-cam"><video id="es-v" playsinline muted></video><i aria-hidden="true"></i></div><p class="in-s" id="es-msg" role="status">Apunta al código de barras del envase.</p>'+
    '<form id="es-form" class="es-form"><label for="es-n">O escribe los números que hay debajo del código</label><div><input class="pl-in" id="es-n" inputmode="numeric" autocomplete="off" maxlength="16"><button class="btn" type="submit">Buscar</button></div></form><p class="in-s">Los datos salen de Open Food Facts, una base abierta que rellenan sus usuarios. Solo se envía el número del código.</p>';
}
/* E.v dice qué se ve: 'plato' es la pantalla de editar; lo demás va en la hoja que sube encima: 'mas' (buscar), 'crear' y 'scan' */
function marco(){
  var v=E.v;if(window.ESCANER)ESCANER.cierra();
  if(v==='plato'||!ed.innerHTML){
    if(v==='plato'&&mo.open){mo.close();mo.innerHTML='';}
    ed.innerHTML='<div class="sheet-top"><h3 id="pl-tit">'+E.o.t+'</h3><button class="sheet-x" data-plx aria-label="Cerrar">×</button></div><div class="pl-b">'+(E.o.nota&&!sucio()?'<p class="in-s">'+E.o.nota+'</p>':'')+'<div id="pl-pl">'+plato()+'</div><button class="btn block" data-plmas style="margin-top:12px">Añadir un alimento</button><div id="pl-vac">'+vaciar()+'</div></div><div class="sheet-end" id="pl-pie">'+pie()+'</div>';
  }
  if(v==='plato')return;
  mo.innerHTML='<div class="mo-asa" aria-hidden="true"></div><div class="sheet-top">'+(v==='mas'?'<h3 id="mo-tit" tabindex="-1" autofocus>Añadir</h3><button class="sheet-x" data-plvolver aria-label="Cerrar">×</button>':'<button class="mo-atras" data-plvolver aria-label="Volver a la lista">'+ico('atras')+'</button><h3 id="mo-tit" tabindex="-1" autofocus>'+(v==='scan'?'Escanear':E.c.id?'Editar alimento':'Crear alimento')+'</h3>')+'</div>'+
    (v==='mas'?'<div class="mo-bus"><input class="pl-in" id="pl-tx" type="search" enterkeyhint="search" autocomplete="off" placeholder="Buscar un alimento" aria-label="Buscar un alimento" value="'+esc(E.q)+'">'+(window.ESCANER?'<button data-plscan aria-label="Escanear código de barras" title="Escanear código de barras">'+ico('cod')+'</button>':'')+'<button data-plcrear="" aria-label="Crear un alimento a mano" title="Crear un alimento a mano">'+ico('lapiz')+'</button></div>':'')+
    '<div class="pl-b">'+(v==='crear'?crear():v==='scan'?escanear():'<div id="pl-res">'+anadir()+'</div>')+'</div><div class="sheet-end" id="mo-pie">'+pieMo()+'</div>';
  if(!mo.open)mo.showModal();
  if(v==='scan')ESCANER.abre(mo.querySelector('#es-v'),codigo,function(e){
    mo.querySelector('.pl-cam').hidden=true;pon('#es-msg',e==='permiso'?'No tengo permiso para usar la cámara. Puedes dárselo en los ajustes del navegador, o escribir el código.':e==='sin-camara'?'No encuentro ninguna cámara. Escribe el código.':'No he podido cargar el lector. Revisa la conexión, o escribe el código.');});
}
/* con el código ya leído: primero los tuyos, luego Open Food Facts; si falta algo, se completa a mano */
function codigo(c){
  var yo=E,p=propios().filter(function(x){return x.c===c;})[0];
  if(p){mete(item(p));E.v='plato';marco();return;}
  pon('#es-msg','Buscando el producto…');
  ESCANER.busca(c).then(function(d){
    if(E!==yo||E.v!=='scan')return;
    var falta=!d||d.q.indexOf('')>-1,k=falta?0:kcal(d.q),mal=!falta&&d.k!==''&&Math.abs(k-d.k)>Math.max(25,d.k*.15);
    E.c={n:d?d.n:'',q:d?d.q.map(function(v){return v===''?'':K.nf(v,1);}):['','',''],u:'',c:c,g:d?d.g:0,ojo:falta||mal,
      nota:!d?'Este producto no está en Open Food Facts. Copia los datos de su etiqueta y la próxima vez lo reconoceré.':falta?'A la ficha de este producto le faltan datos. Complétalos con la etiqueta, por 100 g.':mal?'Ojo: la ficha dice '+f(d.k)+' kcal, pero sus macros suman '+f(k)+'. Compáralo con la etiqueta.':'Datos de Open Food Facts, por 100 g. Compáralos con la etiqueta.'};
    E.v='crear';marco();
  }).catch(function(){if(E===yo&&E.v==='scan'){mo.querySelector('.pl-cam').hidden=true;pon('#es-msg','No he podido consultar el producto. Revisa la conexión, o créalo a mano con el lápiz de la pantalla anterior. <button class="link" type="button" data-plscan>Volver a escanear</button>');}});
}
function vaciar(){return E.l.length>1?'<button class="link" data-plvac>Vaciar el plato</button>':'';}
function pon(id,h){var e=ed.querySelector(id)||mo.querySelector(id);if(e)e.innerHTML=h;}
/* el plato se ve detrás de la hoja, así que se pintan los dos */
function pinta(){pon('#pl-pl',plato());pon('#pl-vac',vaciar());pon('#pl-pie',pie());if(E.v!=='plato'){pon('#pl-res',anadir());pon('#mo-pie',pieMo());}}
function mete(x){var y=E.l.filter(function(z){return igual(z,x);})[0];if(y)y.g=Math.min(5000,r1(y.g+x.g));else if(E.l.length<(E.o.max||MAX))E.l.push(x);else E.av='No caben más alimentos aquí: el máximo son '+(E.o.max||MAX)+'.';}
function num1(x){var o=E.p&&E.v==='mas';return {l:o?E.p.l:E.l,o:o,k:+x};}
function cambia(k,g){var c=num1(k);c.l[c.k].g=g;}
function toca(){E.av='';}
function sucio(){return JSON.stringify(E.l)!==E.ini;}
function cierra(){if(sucio()&&!E.av){E.av='Hay cambios sin guardar. Cierra otra vez para salir sin guardarlos.';pon('#pl-pie',pie());return;}ed.close();}

/* con el teclado abierto, el iPhone tapa la parte de abajo: la hoja se ajusta a lo que se ve */
function alto(){
  var v=window.visualViewport;if(!ed||!ed.open||!v)return;var t=window.innerHeight-v.height>120;
  ed.style.height=t?v.height+'px':'';ed.style.marginTop=t?v.offsetTop+'px':'';
  mo.style.height=t?v.height-12+'px':'';mo.style.marginBottom=t?Math.max(0,window.innerHeight-v.height-v.offsetTop)+'px':'';
}
function vuelve(){var c=E.v==='crear'||E.v==='scan';E.v=c?'mas':'plato';if(!c)E.q='';E.p=E.q&&cuenta(E.q)?lee(E.q):null;E.seg='';E.c=null;marco();}
/* la hoja se cierra también arrastrándola hacia abajo desde la cabecera */
function arrastre(){
  var y=null,d=0;
  mo.addEventListener('touchstart',function(e){y=e.touches.length===1&&e.target.closest('.mo-asa,.sheet-top')&&!e.target.closest('button')?e.touches[0].clientY:null;d=0;},{passive:true});
  mo.addEventListener('touchmove',function(e){if(y===null)return;d=Math.max(0,e.touches[0].clientY-y);mo.style.transform=d?'translateY('+d+'px)':'';},{passive:true});
  function fin(){if(y===null)return;y=null;mo.style.transform='';mo.desde=d;if(d>90){E.v='mas';vuelve();}}
  mo.addEventListener('touchend',fin);mo.addEventListener('touchcancel',function(){d=0;fin();});
}
function caja(id,t){var d=document.createElement('dialog');d.className='sheet hoja';d.id=id;d.setAttribute('aria-labelledby',t);document.body.append(d);escucha(d);MOV.dialogo(d);return d;}
function monta(){
  ed=caja('plato','pl-tit');mo=caja('anadir','mo-tit');arrastre();
  if(window.visualViewport){visualViewport.addEventListener('resize',alto);visualViewport.addEventListener('scroll',alto);}
  ed.addEventListener('close',function(){if(mo.open)mo.close();E=null;ed.innerHTML='';ed.style.height=ed.style.marginTop='';document.documentElement.style.overflow='';});
  mo.addEventListener('close',function(){if(window.ESCANER)ESCANER.cierra();mo.innerHTML='';mo.style.cssText='';});
  ed.addEventListener('cancel',function(e){e.preventDefault();cierra();});
  mo.addEventListener('cancel',function(e){e.preventDefault();vuelve();});
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&E&&E.v==='scan'&&!mo.querySelector('#es-n').value)marco();});
}
function escucha(ed){
  ed.addEventListener('input',function(e){
    var t=e.target,a=function(n){return t.getAttribute(n);};
    if(t.id==='pl-tx'){E.q=t.value;E.p=E.q.trim()&&cuenta(E.q)?lee(E.q):null;pinta();}
    else if(t.id==='pl-nom')E.nom=t.value;
    else if(a('data-plg')!==null){
      var k=+a('data-plg'),g=num(t.value),c=num1(k);toca();c.l[k].g=g>0?Math.min(5000,r1(g)):0;var x=c.o?item(c.l[k].c[c.l[k].i],c.l[k].g):c.l[k];if(c.o&&!c.l[k].g)x.g=0;
      ed.querySelector('[data-plk="'+k+'"]').textContent=f(kcal(macros([x])))+' kcal';ed.querySelector('[data-plu="'+k+'"]').textContent=medida(x);if(!c.o)pon('#pl-pie',pie());
    }
    else if(a('data-plc')!==null){var h=a('data-plc');if(h==='n'||h==='u')E.c[h]=t.value;else E.c.q[+h]=t.value;pon('#pl-err','');ed.querySelector('#pl-k').textContent=textoK(E.c.q.every(function(v){return num(v)>=0;})?kcal(E.c.q.map(num)):null);}
  });
  ed.addEventListener('change',function(e){
    var t=e.target;if(t.id==='pl-g'){E.g=t.checked;pon('#pl-pie',pie());var n=ed.querySelector('#pl-nom');if(n)n.focus();}
    else if(t.hasAttribute('data-plw')){
      var k=+t.getAttribute('data-plw'),r=opcion(k),va=r.G[r.j],y=copia(r.G[+t.value]);toca();
      E.l=E.l.slice(0,k).concat(y,E.l.slice(k)).filter(function(x){return y.indexOf(x)>-1||!va.some(function(z){return z.a===x.a;});});pinta();
      var s=ed.querySelector('[data-plw="'+k+'"]');if(s)s.focus({preventScroll:true});
    }
    else if(t.hasAttribute('data-palt')){E.p.l[+t.getAttribute('data-palt')].i=+t.value;pinta();}
  });
  ed.addEventListener('submit',function(e){
    e.preventDefault();
    if(e.target.id==='es-form'){var cod=ESCANER.valida(ed.querySelector('#es-n').value);if(!cod){pon('#es-msg','Ese código no es correcto. Tiene 8 o 13 números.');return;}ESCANER.cierra();codigo(cod);return;}
    var c=E.c,q=limpiaQ(c.q.map(num)),u=num(c.u);if(!c.n.trim()||!q){pon('#pl-err',c.n.trim()?'Revisa los gramos: entre los tres no pueden pasar de 100.':'Ponle un nombre.');return;}
    var o={n:c.n.trim().slice(0,40),q:q};if(u>0)o.u=Math.min(2000,r1(u));if(c.c)o.c=c.c;K.put(c.id?'ajustes/'+c.id:nuevo('alimento'),o);
    if(!c.id)mete(item(o,c.g||0));E.v=c.id?'mas':'plato';E.q='';E.p=null;E.c=null;E.seg='';marco();
  });
  ed.addEventListener('click',function(e){
    if(e.target===ed){if(ed===mo)vuelve();else cierra();return;}
    var b=e.target.closest('button');if(!b||b.disabled)return;var a=function(n){return b.getAttribute(n);},h=function(n){return b.hasAttribute(n);},c,k,x;
    if(h('data-plx')){cierra();return;}
    if(h('data-pln')){
      toca();k=a('data-pln').split(',');c=num1(k[0]);x=c.o?item(c.l[c.k].c[c.l[c.k].i],c.l[c.k].g):c.l[c.k];var u=info(x).u,p=u?(u[2]<=60?u[2]:u[2]/2):x.g<50?5:x.g<200?10:25,g=r1(x.g+p*k[1]);
      if(g<=0)g=c.o?c.l[c.k].g:1;cambia(k[0],Math.min(5000,g));pinta();var s=ed.querySelector('[data-pln="'+a('data-pln')+'"]');if(s)s.focus({preventScroll:true});
    }
    else if(h('data-plq')){toca();c=num1(a('data-plq'));c.l.splice(c.k,1);pinta();}
    else if(h('data-plmas')){toca();E.v='mas';E.q='';E.p=null;marco();}
    else if(h('data-plvolver')){toca();vuelve();}
    else if(h('data-plscan')){E.v='scan';marco();}
    else if(h('data-plf')){
      var id=a('data-plf'),o=id.charAt(0)==='a'?{a:id.slice(2)}:propios().concat(recientes()).filter(function(y){return y.n===id.slice(2);})[0];
      if(o)mete(item(o,+a('data-g')));pinta();
    }
    else if(h('data-pmio')){x=docs('plato').filter(function(y){return y.id===a('data-pmio');})[0];if(x)copia(x.l).forEach(mete);E.v='plato';marco();}
    else if(h('data-plb')){if(E.seg!==a('data-plb')){E.seg=a('data-plb');pinta();}else{E.seg='';K.put('ajustes/'+a('data-plb'),null);pinta();}}
    else if(h('data-plad')){var fuera=E.p.no;E.p.l.forEach(function(y){if(y.g>0)mete(item(y.c[y.i],y.g));});E.q='';E.p=null;E.v='plato';E.av=fuera.length?'No he añadido: '+esc(fuera.join(', '))+'.':'';marco();E.av='';}
    else if(h('data-plcrear')){E.c={n:a('data-plcrear')||(E.q&&!E.p&&!busca(E.q).length?E.q.trim():''),q:['','',''],u:''};E.c.n=E.c.n.charAt(0).toUpperCase()+E.c.n.slice(1);E.v='crear';marco();}
    else if(h('data-ple')){x=propios().filter(function(y){return y.id===a('data-ple');})[0];if(x){E.c={id:x.id,n:x.n,q:x.q.map(function(v){return K.nf(v,1);}),u:x.u?K.nf(x.u,1):'',c:x.c};E.v='crear';marco();}}
    else if(h('data-plbx')){if(E.seg!=='x'){E.seg='x';b.textContent='¿Seguro? Borrar';}else{K.put('ajustes/'+E.c.id,null);E.seg='';E.c=null;E.v='mas';marco();}}
    else if(h('data-plvac')){toca();E.l=[];pinta();}
    else if(h('data-plok')){
      var l=limpia(E.l);if(E.g&&l.length>1)K.put(nuevo('plato'),{n:(E.nom.trim()||l.slice(0,2).map(function(y){return info(y).n;}).join(' y ')).slice(0,40),l:l});
      var fn=E.o.ok;ed.close();fn(l);
    }
  });
}
window.PLATO={
  macros:macros,kcal:kcal,limpia:limpia,limpiaQ:limpiaQ,info:info,medida:medida,lee:lee,busca:busca,
  /* o: {t título, l lista, plan macros del plan o null, nota, vacio si se puede guardar sin nada, ok función} */
  abre:function(o){
    K=window.REG.kit;if(!ed)monta();E={o:o,l:copia(o.l),ini:JSON.stringify(o.l),v:o.l.length?'plato':'mas',q:'',p:null,g:false,nom:'',av:'',seg:'',c:null};
    ed.innerHTML='';if(!ed.open)ed.showModal();marco();document.documentElement.style.overflow='hidden';
  }
};
})();
