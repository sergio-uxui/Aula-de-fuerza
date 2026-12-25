/* Rutinas propias: lista, editor y selector de ejercicios de la Biblioteca. Los datos van por REG.rut; todo se guarda al momento. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s);},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};
var REPS=['3-5','5','4-6','6-8','8-10','8-12','10','10-12','10-15','12-15','15-20','20-30'],MAXD=10,MAXE=15;
var A=null,ed=null,tm=0; /* ed: {k número, o rutina, nueva} */
function R(){return window.REG.rut;}
function esc(t){return R().esc(t);}
function pl(n,a,b){return n+' '+(n===1?a:b);}
function count(o){return o.dias.reduce(function(a,d){return a+d.ex.length;},0);}
function ic(p){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>';}
var UP=ic('M6 15l6-6 6 6'),DN=ic('M6 9l6 6 6-6'),X=ic('M7 7l10 10M17 7L7 17');
/* ---- lista ---- */
function list(){
  var act=R().active(),L=R().list();
  function card(k,n,sub,own){var on=act===k;return '<li class="ficha rt-card'+(on?' on':'')+'"><div><b>'+n+'</b><small>'+sub+'</small></div><div class="rt-btns">'+(on?'<span class="rt-on">En uso</span>':own&&!L.filter(function(r){return r.k===k;})[0].dias.some(function(d){return d.ex.length;})?'':'<button class="btn" data-rtuse="'+k+'">Usar</button>')+(own?'<button class="btn ghost" data-rtedit="'+k+'" aria-label="Editar '+n+'">Editar</button>':'')+'</div></li>';}
  $('#rt-list').innerHTML=card(0,'PPLB x2','8 entrenos · 6 microciclos y descarga',false)+L.map(function(r){var d=r.dias.filter(function(x){return x.ex.length;}).length;return card(r.k,esc(r.n||'Mi rutina'),pl(d,'día','días')+' · '+pl(count(r),'ejercicio','ejercicios'),true);}).join('');
}
/* ---- editor ---- */
function sel(name,v,o,lab){if(o.indexOf(v)<0)o=[v].concat(o);return '<label><span>'+lab+'</span><select data-rt="'+name+'">'+o.map(function(x){return '<option value="'+x+'"'+(x===v?' selected':'')+'>'+String(x).replace('-','–')+'</option>';}).join('')+'</select></label>';}
function editor(){
  var o=ed.o,act=R().active()===ed.k,n=count(o);
  $('#rt-h').textContent=ed.nueva?'Nueva rutina':'Editar rutina';
  if(document.activeElement!==$('#rt-n'))$('#rt-n').value=o.n;
  $('#rt-dias').innerHTML=o.dias.map(function(d,i){
    return '<section class="ficha rt-dia" data-d="'+i+'"><div class="rt-dh"><input data-rt="dn" maxlength="30" value="'+esc(d.n)+'" placeholder="Día '+(i+1)+'" aria-label="Nombre del día '+(i+1)+'" autocomplete="off">'+
      (o.dias.length>1?'<button class="ib" data-rt="dup"'+(i?'':' disabled')+' aria-label="Subir este día">'+UP+'</button><button class="ib" data-rt="ddn"'+(i<o.dias.length-1?'':' disabled')+' aria-label="Bajar este día">'+DN+'</button><button class="ib" data-rt="ddel" aria-label="Quitar este día">'+X+'</button>':'')+'</div>'+
      '<ol>'+d.ex.map(function(e,j){var x=A.by[e.id];return '<li data-e="'+j+'"><div class="rt-en"><span><b>'+x.n+'</b><small>'+x.mu[0][0]+'</small></span><button class="ib" data-rt="eup"'+(j?'':' disabled')+' aria-label="Subir '+x.n+'">'+UP+'</button><button class="ib" data-rt="edn"'+(j<d.ex.length-1?'':' disabled')+' aria-label="Bajar '+x.n+'">'+DN+'</button><button class="ib" data-rt="edel" aria-label="Quitar '+x.n+'">'+X+'</button></div><div class="rt-sr">'+sel('s',e.s,[1,2,3,4,5,6,7,8,9,10],'Series')+sel('r',e.r,REPS,'Repeticiones')+'</div></li>';}).join('')+'</ol>'+
      (d.ex.length?'':'<p class="rt-vacio">Aún no hay ejercicios en este día.</p>')+(d.ex.length<MAXE?'<button class="addset" data-rt="add">Añadir ejercicios</button>':'')+'</section>';}).join('');
  $('#rt-addd').hidden=o.dias.length>=MAXD;$('#rt-del').hidden=ed.nueva&&!n;
  $('#rt-fab').innerHTML=n?'<button class="fab pri" id="rt-ok">'+(act?'Listo':'Usar esta rutina')+'</button>':'';
}
function save(){clearTimeout(tm);tm=0;if(!ed)return;var o=ed.o;if(ed.nueva&&!count(o)&&!o.n.trim())return;ed.nueva=false;R().save(ed.k,o);}
function later(){clearTimeout(tm);tm=setTimeout(save,500);}
function open(k){
  if(k)ed={k:k,o:JSON.parse(JSON.stringify(R().get(k))),nueva:false};
  else ed={k:R().next(),o:{n:'',dias:[{k:1,n:'Día 1',ex:[]}]},nueva:true};
  A.sub('rutina');
}
function swap(a,i,j){var t=a[i];a[i]=a[j];a[j]=t;}
function act(t){
  var w=t.getAttribute('data-rt'),o=ed.o,di=+t.closest('.rt-dia').getAttribute('data-d'),d=o.dias[di],li=t.closest('li'),j=li?+li.getAttribute('data-e'):0,foc='';
  if(w==='add'){pick(di);return;}
  if(w==='ddel'){if(d.ex.length&&!t._ok){t._ok=1;t.classList.add('sure');t.innerHTML='¿Quitar?';setTimeout(function(){if(t.isConnected&&t._ok){t._ok=0;t.classList.remove('sure');t.innerHTML=X;}},4000);return;}o.dias.splice(di,1);}
  else if(w==='dup'){swap(o.dias,di,di-1);foc='[data-d="'+(di-1)+'"] [data-rt="dup"]';}
  else if(w==='ddn'){swap(o.dias,di,di+1);foc='[data-d="'+(di+1)+'"] [data-rt="ddn"]';}
  else if(w==='eup'){swap(d.ex,j,j-1);foc='[data-d="'+di+'"] [data-e="'+(j-1)+'"] [data-rt="eup"]';}
  else if(w==='edn'){swap(d.ex,j,j+1);foc='[data-d="'+di+'"] [data-e="'+(j+1)+'"] [data-rt="edn"]';}
  else if(w==='edel')d.ex.splice(j,1);
  editor();save();var f=foc&&$('#rt-dias '+foc);if(f&&!f.disabled)f.focus({preventScroll:true});
}
/* ---- selector: la Biblioteca con casillas ---- */
var pk={di:0,sel:[],day:'all'};
function pick(di){pk={di:di,sel:[],day:'all'};$('#pk-q').value='';var d=ed.o.dias[di];$('#pk-t').textContent='Añadir a '+(d.n||'Día '+(di+1));$('#pk').showModal();document.documentElement.style.overflow='hidden';pkDraw();$('#pk-l').scrollTop=0;}
function pkDraw(){
  var q=A.plain($('#pk-q').value.trim()),ya={};ed.o.dias[pk.di].ex.forEach(function(e){ya[e.id]=1;});
  $('#pk-d').innerHTML=[['all','Todos']].concat(Object.keys(A.DAYS).map(function(k){return [k,A.DAYS[k]];})).map(function(x){return '<button class="chip" data-pkd="'+x[0]+'" aria-pressed="'+(pk.day===x[0])+'">'+x[1]+'</button>';}).join('');
  var L=A.EX.filter(function(e){return (pk.day==='all'||e.d===pk.day)&&(!q||A.plain(e.n+' '+e.mu.map(function(m){return m[0];}).join(' ')).indexOf(q)>-1);});
  $('#pk-l').innerHTML=L.map(function(e){return '<li><button class="pkr" data-pk="'+e.id+'"'+(ya[e.id]?' disabled':'')+' aria-pressed="'+(pk.sel.indexOf(e.id)>-1)+'"><canvas aria-hidden="true"></canvas><span>'+e.n+'<small>'+(ya[e.id]?'Ya está en este día':e.mu.slice(0,2).map(function(m){return m[0];}).join(', '))+'</small></span><i></i></button></li>';}).join('')||'<li class="empty">Ningún ejercicio coincide con la búsqueda.</li>';
  $$('#pk-l .pkr').forEach(function(b){A.thumb($('canvas',b),b.getAttribute('data-pk'));});pkFoot();
}
function pkFoot(){var n=pk.sel.length,left=MAXE-ed.o.dias[pk.di].ex.length;$('#pk-ok').disabled=!n;$('#pk-ok').textContent=n?(n>=left?'Añadir '+n+' (máximo)':'Añadir '+pl(n,'ejercicio','ejercicios')):'Elige ejercicios';}
function bind(){
  $('#v-rutina').addEventListener('input',function(e){
    var t=e.target;if(!ed)return;if(t.id==='rt-n'){ed.o.n=t.value;later();return;}
    var w=t.getAttribute('data-rt');if(!w)return;var d=ed.o.dias[+t.closest('.rt-dia').getAttribute('data-d')];
    if(w==='dn'){d.n=t.value;later();return;}var x=d.ex[+t.closest('li').getAttribute('data-e')];if(w==='s')x.s=+t.value;else if(w==='r')x.r=t.value;later();
  });
  $('#pk-q').addEventListener('input',pkDraw);
  $('#pk').addEventListener('close',function(){document.documentElement.style.overflow='';});
  window.addEventListener('pagehide',function(){if(tm)save();});
  document.addEventListener('click',function(e){
    if(e.target.id==='pk'){e.target.close();return;}
    var t=e.target.closest('button');if(!t)return;var g=function(n){return t.getAttribute(n);};
    if(t.hasAttribute('data-rutinas'))A.sub('rutinas');
    else if(t.id==='rt-new')open(0);
    else if(t.hasAttribute('data-rtedit'))open(+g('data-rtedit'));
    else if(t.hasAttribute('data-rtuse')){R().use(+g('data-rtuse'));A.go('entreno');}
    else if(t.hasAttribute('data-rtback'))A.back();
    else if(t.id==='rt-ok'){save();if(R().active()!==ed.k)R().use(ed.k);A.go('entreno');}
    else if(t.id==='rt-addd'){var o=ed.o,k=o.dias.reduce(function(m,d){return Math.max(m,d.k);},0)+1,cn=o.dias.length+1;if(k<100){o.dias.push({k:k,n:'Día '+cn,ex:[]});editor();save();var L=$$('.rt-dia');L[L.length-1].scrollIntoView({block:'center',behavior:A.rm?'auto':'smooth'});}}
    else if(t.id==='rt-del'){if(!R().twice(t,'¿Seguro? Pulsa otra vez para eliminar'))return;t._ok=0;t.textContent='Eliminar rutina';clearTimeout(tm);tm=0;var kk=ed.k;ed=null;R().remove(kk);A.back();}
    else if(t.closest('#v-rutina')&&t.hasAttribute('data-rt'))act(t);
    else if(t.hasAttribute('data-pkd')){pk.day=g('data-pkd');pkDraw();$('#pk-l').scrollTop=0;}
    else if(t.hasAttribute('data-pk')){var id=g('data-pk'),i=pk.sel.indexOf(id);if(i>-1)pk.sel.splice(i,1);else if(pk.sel.length<MAXE-ed.o.dias[pk.di].ex.length)pk.sel.push(id);t.setAttribute('aria-pressed',pk.sel.indexOf(id)>-1);pkFoot();}
    else if(t.id==='pk-x')$('#pk').close();
    else if(t.id==='pk-ok'){var dd=ed.o.dias[pk.di];pk.sel.forEach(function(id){dd.ex.push({id:id,s:3,r:'8-12'});});$('#pk').close();editor();save();}
  });
}
window.RUTINAS={
  init:function(o){A=o;bind();},
  /* soft: cambio llegado de la nube; no se repinta lo que se está editando */
  draw:function(soft){if(A.tab()==='rutinas')list();else if(!ed)A.go('rutinas');else if(!soft)editor();},
  leave:function(){if(tm)save();var d=$('#pk');if(d&&d.open)d.close();}
};
})();
