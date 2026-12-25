/* Solo en la versión web: leer el código de barras de un envase y buscarlo en Open Food Facts.
   El lector (vendor/zxing, licencia MIT) pesa casi 1 MB: se carga al abrir la cámara, no antes. Safari no trae uno propio.
   Lo único que sale del móvil es el número del código. */
(function(){
'use strict';
var lib=null,parar=null;
function carga(){
  if(!lib)lib=new Promise(function(ok,no){
    var s=document.createElement('script');s.src='/vendor/zxing/lector.js';s.onerror=function(){lib=null;no(new Error('lector'));};
    s.onload=function(){try{window.ZXingWASM.prepareZXingModule({overrides:{locateFile:function(f,p){return /\.wasm$/.test(f)?'/vendor/zxing/'+f:p+f;}},fireImmediately:true}).then(function(){ok(window.ZXingWASM);},function(e){lib=null;no(e);});}catch(e){lib=null;no(e);}};
    document.head.append(s);
  });
  return lib;
}
/* quita espacios, pasa los de 12 cifras a 13 y comprueba la última cifra; devuelve '' si no es un código */
function valida(c){
  c=String(c).replace(/\D/g,'');if(c.length===12)c='0'+c;if(c.length!==13&&c.length!==8)return '';
  var s=0;for(var i=c.length-2,p=3;i>=0;i--,p=4-p)s+=c[i]*p;return (10-s%10)%10===+c[c.length-1]?c:'';
}
function cierra(){if(parar)parar();parar=null;}
/* enciende la cámara en ese vídeo y avisa con el primer código que lea */
function abre(video,ok,no){
  cierra();var vivo=true,flujo=null;
  parar=function(){vivo=false;if(flujo)flujo.getTracks().forEach(function(t){t.stop();});video.srcObject=null;};
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){no('sin-camara');return;}
  var cam=navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
  cam.then(function(f){if(!vivo){f.getTracks().forEach(function(t){t.stop();});return;}flujo=f;video.srcObject=f;return video.play();}).then(carga).then(function(z){
    var cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
    function mira(){
      if(!vivo)return;var w=video.videoWidth,h=video.videoHeight;if(!w||video.readyState<2){setTimeout(mira,120);return;}
      var e=Math.min(1,1100/w);cv.width=Math.round(w*e);cv.height=Math.round(h*e);cx.drawImage(video,0,0,cv.width,cv.height);
      z.readBarcodes(cx.getImageData(0,0,cv.width,cv.height),{formats:['EAN13','EAN8','UPCA','UPCE'],tryHarder:true,maxNumberOfSymbols:1}).then(function(r){
        if(!vivo)return;var c=r.length&&valida(r[0].text);if(c){cierra();if(navigator.vibrate)navigator.vibrate(60);ok(c);}else setTimeout(mira,120);
      }).catch(function(){if(vivo)setTimeout(mira,400);});
    }
    mira();
  }).catch(function(e){if(!vivo)return;cierra();no(e&&e.name==='NotAllowedError'?'permiso':e&&/NotFound|Overconstrained/.test(e.name)?'sin-camara':'lector');});
}
/* null si no está; si está, {n, q:[prot, hidr, grasa] con '' en lo que falte, k: kcal de la ficha, g: ración} */
function busca(c){
  var ac=new AbortController(),t=setTimeout(function(){ac.abort();},12000);
  return fetch('https://world.openfoodfacts.org/api/v2/product/'+c+'.json?fields=product_name,product_name_es,brands,nutriments,serving_quantity&app_name=AulaDeFuerza',{signal:ac.signal}).then(function(r){
    if(r.status===404)return null;if(!r.ok)throw new Error(r.status);return r.json();
  }).then(function(j){
    var p=j&&j.status!==0&&j.product;if(!p)return null;
    var u=p.nutriments||{},v=function(k){var x=u[k+'_100g'];return x===undefined||x===null||x===''||!(+x>=0)?'':Math.round(x*10)/10;},m=String(p.brands||'').split(',')[0].trim(),n=String(p.product_name_es||p.product_name||'').trim();
    if(m&&n.toLowerCase().indexOf(m.toLowerCase())<0)n=(n+' '+m).trim();
    return {n:n.slice(0,40),q:[v('proteins'),v('carbohydrates'),v('fat')],k:v('energy-kcal'),g:+p.serving_quantity>=1&&+p.serving_quantity<=1000?Math.round(p.serving_quantity):0};
  }).finally(function(){clearTimeout(t);});
}
document.addEventListener('visibilitychange',function(){if(document.hidden)cierra();});
window.ESCANER={abre:abre,cierra:cierra,busca:busca,valida:valida};
})();
