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
  linked:function(n,clash){var s=get(KS);if(s){s.link=false;put(KS,s);}say(n||clash?(n?'Hemos subido a tu cuenta '+n+(n===1?' registro':' registros')+' de este dispositivo.':'')+(clash?' En '+clash+(clash===1?' caso':' casos')+' ya había otro en la nube y se ha dejado ese.':''):'');}
};
function again(){if(!document.hidden&&subs.length&&get(KS)&&Date.now()-lastPull>20000)pull();}
document.addEventListener('visibilitychange',again);window.addEventListener('online',function(){lastPull=0;again();});
/* ---- pantalla: Menú > Tu cuenta ---- */
var box,note='';
function esc(t){return String(t).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function say(t){note=t;var m=document.getElementById('nb-msg');if(m)m.textContent=t;}
function draw(expired){
  if(!box)return;var s=get(KS),inn=s&&!expired;
  box.innerHTML='<h3>Tu cuenta</h3>'+(inn?'<p>Has entrado como '+esc(s.email)+'. Tus registros se guardan en la nube y los verás en cualquier dispositivo donde entres.</p><div class="rg-acts"><button class="btn ghost" id="nb-out" type="button">Cerrar sesión</button></div>':
    '<p>'+(expired?'La sesión ha caducado. Entra otra vez para seguir sincronizando: lo que apuntes mientras tanto se guarda aquí.':'Entra para guardar tus registros en la nube y verlos en cualquier dispositivo.')+'</p><form id="nb-form" class="nb-form"><label>Correo<input id="nb-mail" type="email" autocomplete="username" autocapitalize="none" required value="'+esc(s?s.email:'')+'"></label><label>Contraseña<input id="nb-pass" type="password" autocomplete="current-password" required></label><button class="btn pri" type="submit">Entrar</button></form>')+'<p id="nb-msg" role="status"></p>';
  say(note);
}
function login(e){
  e.preventDefault();var b=box.querySelector('[type=submit]'),mail=box.querySelector('#nb-mail').value.trim(),old=get(KS),k=get(KC);b.disabled=true;say('Entrando…');
  call('/auth/v1/token?grant_type=password',{m:'POST',body:{email:mail,password:box.querySelector('#nb-pass').value}}).then(function(r){
    return r.json().catch(function(){return {};}).then(function(j){
      if(!r.ok){say(r.status===400?'El correo o la contraseña no son correctos.':r.status===429?'Demasiados intentos. Espera un minuto.':'La nube no responde bien ahora mismo. Prueba más tarde.');b.disabled=false;return;}
      var same=old&&!old.link&&k&&k.uid===j.user.id;if(!same)put(KC,null);
      keepSes(j,{link:!same});try{sessionStorage.setItem('aula-menu','1');}catch(x){}location.reload();});
  }).catch(function(){say('No hay conexión con la nube. Prueba en un momento.');b.disabled=false;});
}
function logout(){
  if(window.REG&&REG.pending()){say('Aún hay cambios sin subir. Espera a que ponga "Todo guardado" y vuelve a pulsar.');return;}
  var s=get(KS);(s?call('/auth/v1/logout?scope=local',{m:'POST',token:s.access}).catch(function(){}):Promise.resolve()).then(function(){put(KS,null);put(KC,null);location.reload();});
}
function mount(){
  var d=document.getElementById('m-cuenta');if(!d)return;box=document.createElement('div');box.className='rg-data';box.id='nube';d.append(box);draw();
  /* tras entrar se recarga: se vuelve a abrir el menú para ver el resultado */
  try{if(sessionStorage.getItem('aula-menu')){sessionStorage.removeItem('aula-menu');setTimeout(function(){if(window.AULA_MENU)AULA_MENU();},0);}}catch(x){}
  box.addEventListener('submit',login);box.addEventListener('click',function(e){if(e.target.id==='nb-out')logout();});
}
window.AULA_NUBE={use:function(){return Promise.resolve(get(KS)?db:null);},expired:function(){draw(true);}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
