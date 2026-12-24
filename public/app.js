/* Solo en la versión web: funcionar sin conexión y pedir que el navegador no borre los datos. */
if('serviceWorker' in navigator)addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});
