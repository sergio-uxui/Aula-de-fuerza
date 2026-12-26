/* PROTOTIPO: tres formas de encoger el reproductor al bajar. Se añade a la app sin cambiarla.
   El hueco que deja al encoger se devuelve como margen, así el contenido no da saltos: el reproductor cede justo lo que se desplaza. */
(function(){
var css=`
html{overflow-anchor:none}
@media (max-width:820px){
.rp-on .player{--v:calc(1 - var(--k))}
.rp-on .player>*{position:absolute;overflow:hidden}
.rp-on .player .screen,.rp-on .player .ctl{overflow:visible}
.rp-on #cv{height:100%!important}
.rp-on .ctl{margin:0;padding:calc(8px*var(--v)) 0 calc(2px*var(--v));gap:calc(12px + 4px*var(--v));border-top-color:color-mix(in srgb,var(--line) calc(100%*var(--v)),transparent)}
.rp-on .play{width:calc(38px + 14px*var(--v));height:calc(38px + 14px*var(--v))}
.rp-on .play svg{width:calc(20px + 6px*var(--v));height:calc(20px + 6px*var(--v))}
.rp-on .play::after{content:"";position:absolute;width:48px;height:48px}
.rp-on .curve{height:calc(26px*var(--v));margin-bottom:calc(-6px*var(--v));opacity:var(--v)}
.rp-on .ends{height:calc(36px*var(--v));margin-top:calc(-10px*var(--v));opacity:calc(1 - 2*var(--k));overflow:hidden}
.rp-on .now{opacity:calc(1 - 2.2*var(--k))}
.rp-t{position:absolute;margin:0;opacity:0;pointer-events:none;color:var(--text);font-size:14px;line-height:1.4;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.rp-t,.rp-f{opacity:calc((var(--k) - .55)*2.4)}
.rp-f{position:absolute;margin:0;pointer-events:none;color:var(--mute);font:600 12px/1.3 var(--f-body);max-width:34%}
body:not(.rp-on) :is(.rp-t,.rp-f){display:none}
.rp-A .rp-t{left:16px;right:16px;bottom:52px}
.rp-A .rp-f,.rp-B .rp-f{left:16px;top:var(--ft)}
.rp-B .rp-t,.rp-C .rp-f{display:none}
.rp-B .giro{bottom:auto;top:4px}.rp-B .giro b{display:none}
.rp-B .ctl::before{content:"";position:absolute;z-index:-1;inset:-18px -16px -8px;background:linear-gradient(transparent,var(--panel) 62%);opacity:var(--k)}
.rp-C .rp-t{left:calc(46% + 4px);right:16px;top:38px;-webkit-line-clamp:3}
.rp-C.rp-on .onair{left:auto;right:auto;margin-left:calc(46vw + 4px);left:0;width:calc(54vw - 20px);top:13px;max-width:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:16px;opacity:calc((var(--k) - .55)*2.4)}
.rp-C.rp-on .giro{right:auto;left:0}.rp-C.rp-on .giro b{opacity:calc(1 - 2*var(--k))}
}
.rp-sel{position:fixed;z-index:60;right:8px;top:50%;display:grid;gap:2px;padding:4px;border:1px solid var(--edge);border-radius:26px;background:var(--panel2);box-shadow:0 6px 20px var(--sh)}
.rp-sel button{width:44px;height:44px;border:0;border-radius:50%;background:none;color:var(--text);font:700 15px/1 var(--f-body);cursor:pointer}
.rp-sel button:first-child{font-size:12px}
.rp-sel button[aria-pressed=true]{background:var(--text);color:var(--bg)}
body:not(.t-det) .rp-sel{display:none}`;
var st=document.createElement('style');st.textContent=css;document.head.append(st);
var q=function(s){return document.querySelector(s);},B=document.body,P=q('#player'),S=q('.screen'),N=q('.now'),C=q('.ctl'),modo='A',M=null,kk=-1;
var T=document.createElement('p');T.className='rp-t';P.append(T);var F=document.createElement('p');F.className='rp-f';S.append(F);
function textos(){T.textContent=q('#point').textContent;F.textContent=q('#phase').textContent.split(' · ')[0];}
new MutationObserver(textos).observe(N,{subtree:true,childList:true,characterData:true});
function caja(e,r){e.style.left=r[0]+'px';e.style.top=r[1]+'px';e.style.width=r[2]+'px';e.style.height=r[3]+'px';}
function suelta(){B.classList.remove('rp-on');[S,N,C].forEach(function(e){e.style.cssText='';});P.style.height=P.style.marginBottom='';P.style.setProperty('--k',0);}
function mide(){
  suelta();var W=P.clientWidth,h=S.offsetHeight,n=N.offsetHeight,c=C.offsetHeight,A=innerHeight;
  var a=Math.round(Math.max(136,Math.min(200,A*.22)));
  M={W:W,full:h+n+c,de:[[0,0,W,h],[0,h,W,n],[16,h+n,W-32,c]]};
  if(modo==='A'){M.min=a+98;M.a=[[0,0,W,a],[0,a,W,46],[16,a+50,W-32,44]];}
  if(modo==='B'){M.min=a+20;M.a=[[0,0,W,a-4],[0,a,W,0],[16,a-26,W-32,42]];}
  if(modo==='C'){M.min=154;M.a=[[0,0,W*.46,154],[0,60,W,60],[W*.46+4,103,W*.54-20,42]];}
}
function paso(){
  if(!B.classList.contains('t-det')||modo==='0'||innerWidth>820||B.classList.contains('typing')){if(kk>0||B.classList.contains('rp-on')){suelta();kk=-1;}return;}
  if(!M||kk<=0)mide();
  var y=scrollY-(q('.stage').getBoundingClientRect().top+scrollY),k=Math.max(0,Math.min(1,y/(M.full-M.min)));
  if(k===0){if(kk!==0){suelta();kk=0;}return;}
  B.classList.add('rp-on');P.style.setProperty('--k',k.toFixed(4));P.style.setProperty('--ft',(q('.onair').offsetTop+q('.onair').offsetHeight+4)+'px');
  [S,N,C].forEach(function(e,i){caja(e,M.de[i].map(function(v,j){return v+(M.a[i][j]-v)*k;}));});
  var h=M.full-(M.full-M.min)*k;P.style.height=h+'px';P.style.marginBottom=(M.full-h)+'px';
  if(k!==kk){kk=k;if(q('#play').getAttribute('aria-label')!=='Pausar')dispatchEvent(new Event('resize'));}
}
addEventListener('scroll',paso,{passive:true});var lw=innerWidth;addEventListener('resize',function(){if(innerWidth!==lw){lw=innerWidth;M=null;kk=-1;}paso();});
function pon(m){modo=m;B.classList.remove('rp-A','rp-B','rp-C');if(m!=='0')B.classList.add('rp-'+m);suelta();M=null;kk=-1;paso();sel.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.value===m);});}
var sel=document.createElement('div');sel.className='rp-sel';sel.setAttribute('role','group');sel.setAttribute('aria-label','Diseño');sel.innerHTML=[['0','Hoy'],['A','A'],['B','B'],['C','C']].map(function(x){return '<button value="'+x[0]+'" aria-label="'+(x[0]==='0'?'Como está hoy':'Diseño '+x[0])+'">'+x[1]+'</button>';}).join('');
B.append(sel);sel.addEventListener('click',function(e){if(e.target.value)pon(e.target.value);});
window.RP={pon:pon};
new MutationObserver(function(){M=null;kk=-1;setTimeout(paso,0);}).observe(q('#exname'),{childList:true,characterData:true,subtree:true});
textos();pon('A');
/* se abre ya dentro de un entreno */
setTimeout(function(){if(!B.classList.contains('t-det')){q('#t-entreno').click();setTimeout(function(){var b=q('.pl-list button');if(b)b.click();},80);}},120);
})();
