/* Red primero y copia guardada si no hay conexión: así cada despliegue se ve al momento. */
var C='aula-v40',F=['/','/ejercicios.js','/sim.js','/movimiento.js','/cuerpo.js','/camara.js','/plan.js','/registro.js','/inicio.js','/rutinas.js','/dieta.js','/alimentos.js','/plato.js','/config.js','/nube.js','/escaner.js','/app.js','/manifest.webmanifest','/icon-192.png'];
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(F);}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C;}).map(function(x){return caches.delete(x);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url),font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(e.request.method!=='GET'||(u.origin!==location.origin&&!font))return;
  var key=e.request.mode==='navigate'?'/':e.request;
  e.respondWith(fetch(e.request).then(function(r){if(r.ok||r.type==='opaque'){var k=r.clone();e.waitUntil(caches.open(C).then(function(c){return c.put(key,k);}));}return r;})
    .catch(function(){return caches.match(key).then(function(m){return m||Response.error();});}));
});
