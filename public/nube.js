/* Solo en la versión web: guarda los registros en Supabase para tenerlos en cualquier dispositivo.
   Da a registro.js la misma interfaz que la base de datos de Claude (doc().set/delete y collection().onSnapshot).
   Sin conexión se trabaja con la copia local y lo pendiente se envía después. */
(function(){
'use strict';
var C=window.AULA_SUPABASE||{};if(!C.url||!C.key)return;
var URL0=C.url.replace(/\/+$/,''),KS='aula-fuerza-sesion-v1',KC='aula-fuerza-nube-v1',PAGE=1000;
var subs=[],rows={},chain=Promise.resolve(),lastPull=0;
function get(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function put(k,v){try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function err(code,msg){var e=new Error(msg||code);e.code=code;return e;}
function call(path,o){
  o=o||{};var h={apikey:C.key};if(o.token)h.Authorization='Bearer '+o.token;if(o.body)h['Content-Type']='application/json';for(var k in o.h)h[k]=o.h[k];
  var ac=new AbortController(),t=setTimeout(function(){ac.abort();},20000);
  return fetch(URL0+path,{method:o.m||'GET',headers:h,body:o.body?JSON.stringify(o.body):undefined,signal:ac.signal,cache:'no-store'})
    .catch(function(){throw err('unavailable');}).finally(function(){clearTimeout(t);});
}
/* ---- sesión ---- */
function keepSes(j,extra){var s=get(KS)||{};s={access:j.access_token,refresh:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,uid:j.user.id,email:j.user.email,link:!!s.link};for(var k in extra)s[k]=extra[k];put(KS,s);return s;}
function refresh(old){
  function run(){
    var s=get(KS);if(!s)throw err('auth');if(s.access!==old&&s.exp>Date.now()+30000)return s.access; /* otra pestaña ya la renovó */
    return call('/auth/v1/token?grant_type=refresh_token',{m:'POST',body:{refresh_token:s.refresh}}).then(function(r){
      if(r.ok)return r.json().then(function(j){return keepSes(j).access;});
      if(r.status===400||r.status===401||r.status===403)throw err('auth');throw err('unavailable');});
  }
  return navigator.locks?navigator.locks.request('aula-sesion',run):Promise.resolve().then(run);
}
function api(path,o){
  var s=get(KS);if(!s)return Promise.reject(err('auth'));
  function go(tk){return call(path,Object.assign({},o,{token:tk}));}
  return (s.exp>Date.now()+30000?Promise.resolve(s.access):refresh(s.access)).then(function(tk){
    return go(tk).then(function(r){return r.status===401?refresh(tk).then(go):r;});
  }).then(function(r){if(r.ok)return r;throw err(r.status===401?'auth':'unavailable',String(r.status));});
}
/* las operaciones van de una en una: una lectura nunca puede pisar un cambio que aún se está guardando */
function queue(f){var p=chain.then(f);chain=p.catch(function(){});return p;}
/* ---- datos ---- */
function cache(){var s=get(KS);if(s)put(KC,{uid:s.uid,rows:rows});}
function emit(from){
  subs.forEach(function(s){
    var docs=Object.keys(rows).filter(function(k){return k.indexOf(s.c+'/')===0;}).map(function(k){return {id:k.slice(s.c.length+1),data:function(){return rows[k];}};});
    s.ok({docs:docs,metadata:{fromCache:from}});});
}
function pull(){
  lastPull=Date.now();
  return queue(function(){
    var o={};
    function page(n){return api('/rest/v1/registros?select=id,data&order=id&limit='+PAGE+'&offset='+n).then(function(r){return r.json();}).then(function(a){a.forEach(function(x){o[x.id]=x.data;});return a.length===PAGE?page(n+PAGE):null;});}
    return page(0).then(function(){rows=o;cache();emit(false);});
  }).catch(function(e){subs.forEach(function(s){s.no(e);});});
}
var db={
  doc:function(k){return {
    set:function(d){return queue(function(){return api('/rest/v1/registros?on_conflict=user_id,id',{m:'POST',h:{Prefer:'resolution=merge-duplicates,return=minimal'},body:{id:k,data:d}}).then(function(){rows[k]=d;cache();});});},
    delete:function(){return queue(function(){return api('/rest/v1/registros?id=eq.'+encodeURIComponent(k),{m:'DELETE',h:{Prefer:'return=minimal'}}).then(function(){delete rows[k];cache();});});}
  };},
  collection:function(c){return {onSnapshot:function(ok,no){
    subs.push({c:c,ok:ok,no:no});if(subs.length>1)return;
    setTimeout(function(){var s=get(KS),k=get(KC);if(s&&k&&k.uid===s.uid){rows=k.rows||{};emit(true);}pull();},0);
  }};},
  /* la primera vez que se entra en un dispositivo hay que juntar lo que ya tuviera apuntado */
  linking:function(){var s=get(KS);return !!(s&&s.link);},
  linked:function(n,clash){var s=get(KS);if(s){s.link=false;put(KS,s);}if(!n&&!clash)return;avisa((n?'Hemos subido a tu cuenta '+n+(n===1?' registro':' registros')+' de este dispositivo.':'')+(clash?' En '+clash+(clash===1?' caso':' casos')+' ya había otro en la nube y se ha dejado ese.':''));if(window.AULA_MENU)AULA_MENU();}
};
function again(){if(!document.hidden&&subs.length&&get(KS)&&Date.now()-lastPull>20000)pull();}
document.addEventListener('visibilitychange',again);window.addEventListener('online',function(){lastPull=0;again();});
/* ---- pantallas: la de entrada, y Menú > Tu cuenta ---- */
var box,acc,note='',cad=false,antes='';
function esc(t){return String(t).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function say(t){note=t;var m=document.getElementById('nb-msg');if(m)m.textContent=t;}
/* la pestaña Entrar, que se ve sin sesión. Con la sesión caducada no echa a nadie: se abre desde el menú y se puede dejar */
function entrada(){
  var s=get(KS),n=window.REG?REG.pending():0,menu=document.getElementById('menu');if(menu&&menu.open)menu.close();note='';
  acc.innerHTML='<div class="ac"><img src="/icon-192.png" alt=""><h2 id="ac-t">Aula de fuerza</h2><p>'+(cad?'Tu sesión ha caducado. Entra otra vez para seguir sincronizando.':'Entra para ver tus entrenos, tu dieta y tu peso.')+'</p>'+
    (n?'<p class="ac-pend">'+(n===1?'Hay 1 cambio guardado':'Hay '+n+' cambios guardados')+' solo en este dispositivo. Al entrar se '+(n===1?'subirá':'subirán')+' a tu cuenta.</p>':'')+
    '<form id="nb-form" class="nb-form"><label>Correo<input id="nb-mail" name="email" type="email" autocomplete="username" autocapitalize="none" required value="'+esc(s?s.email:'')+'"></label>'+
    '<label for="nb-pass">Contraseña<span class="ac-pw"><input id="nb-pass" name="password" type="password" autocomplete="current-password" required><button type="button" id="nb-ver" aria-label="Mostrar contraseña">Mostrar</button></span></label>'+
    '<p id="nb-msg" role="status"></p><button class="btn pri" type="submit">Entrar</button></form>'+
    (cad?'<button class="link" type="button" id="nb-no">Ahora no</button>':'<p class="ac-pie">Solo pueden entrar las cuentas ya creadas. El registro está cerrado.</p>')+'</div>';
}
function ve(){entrada();antes=AULA_IR('entrar');}
function draw(){
  if(!box)return;var s=get(KS);
  box.innerHTML='<h3>Tu cuenta</h3>'+(!s?'<p>Entra para apuntar tus entrenos, tu dieta y tu peso, y verlos en cualquier dispositivo.</p><div class="rg-acts"><button class="btn pri" id="nb-in" type="button">Entrar</button></div>':cad?'<p>La sesión ha caducado. Lo que apuntes mientras tanto se guarda en este dispositivo.</p><div class="rg-acts"><button class="btn pri" id="nb-in" type="button">Entrar otra vez</button></div>':
    '<p>Has entrado como '+esc(s.email)+'. Tus registros se guardan en la nube y los verás en cualquier dispositivo donde entres.</p><div class="rg-acts"><button class="btn ghost" id="nb-out" type="button">Cerrar sesión</button></div>')+'<p id="nb-aviso" role="status">'+esc(note)+'</p>';
}
function avisa(t){note=t;draw();}
function login(e){
  e.preventDefault();var b=acc.querySelector('[type=submit]'),mail=acc.querySelector('#nb-mail').value.trim(),old=get(KS),k=get(KC);b.disabled=true;say('Entrando…');
  call('/auth/v1/token?grant_type=password',{m:'POST',body:{email:mail,password:acc.querySelector('#nb-pass').value}}).then(function(r){
    return r.json().catch(function(){return {};}).then(function(j){
      if(!r.ok){say(r.status===400?'El correo o la contraseña no son correctos.':r.status===429?'Demasiados intentos. Espera un minuto.':'La nube no responde bien ahora mismo. Prueba más tarde.');b.disabled=false;return;}
      var same=old&&!old.link&&k&&k.uid===j.user.id;if(!same)put(KC,null);
      keepSes(j,{link:!same});history.replaceState(null,'',location.pathname+(cad&&antes&&antes!=='entrar'?'#'+antes:''));location.reload();}); /* si había caducado, se sigue donde se estaba */
  }).catch(function(){say('No hay conexión con la nube. Prueba en un momento.');b.disabled=false;});
}
function logout(){
  if(window.REG&&REG.pending()){avisa('Aún hay cambios sin subir. Espera unos segundos y vuelve a pulsar.');return;}
  var s=get(KS);(s?call('/auth/v1/logout?scope=local',{m:'POST',token:s.access}).catch(function(){}):Promise.resolve()).then(function(){put(KS,null);put(KC,null);history.replaceState(null,'',location.pathname);location.reload(); /* al volver a entrar se empieza en Inicio */});
}
function mount(){
  var d=document.getElementById('m-cuenta');if(!d)return;box=document.createElement('div');box.className='rg-data';box.id='nube';d.append(box);
  acc=document.getElementById('acceso');
  box.addEventListener('click',function(e){if(e.target.id==='nb-out')logout();else if(e.target.id==='nb-in')ve();});
  acc.addEventListener('submit',login);
  acc.addEventListener('click',function(e){
    if(e.target.id==='nb-no')AULA_IR(antes&&antes!=='entrar'?antes:'inicio');
    else if(e.target.id==='nb-ver'){var i=acc.querySelector('#nb-pass'),v=i.type==='password';i.type=v?'text':'password';e.target.textContent=v?'Ocultar':'Mostrar';e.target.setAttribute('aria-label',(v?'Ocultar':'Mostrar')+' contraseña');}
  });
  draw();if(!get(KS))entrada();
  /* entrar o salir en otra pestaña vale también para esta */
  window.addEventListener('storage',function(e){if(e.key===KS&&!e.oldValue!==!e.newValue)location.reload();});
}
window.AULA_NUBE={use:function(){return Promise.resolve(get(KS)?db:null);},expired:function(){cad=true;draw();},puede:function(){return cad;}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
