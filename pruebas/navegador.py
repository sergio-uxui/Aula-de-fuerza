"""Código que se ejecuta dentro del navegador."""

# Base de datos de Claude simulada (window.claude.use('db')), guardada en sessionStorage
BASE_CLAUDE = """window.__S=JSON.parse(sessionStorage.s||'{}');window.__W=0;window.__fail=false;(()=>{const L=[];const snap=(c)=>({docs:Object.keys(__S).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.slice(c.length+1),exists:true,data:()=>Object.freeze(__S[k])})),metadata:{fromCache:false}});
const ping=()=>{sessionStorage.s=JSON.stringify(__S);L.forEach(([c,f])=>setTimeout(()=>f(snap(c)),20))};
const go=f=>new Promise((r,j)=>setTimeout(()=>{if(__fail)return j({code:'unavailable'});__W++;f();ping();r()},60));
window.claude={use:n=>new Promise(r=>setTimeout(()=>r(n!=='db'?null:{doc:p=>{if(p.split('/').length%2)throw TypeError(p);if(!/^[\\w\\-.~:@+/]+$/.test(p))throw TypeError(p);return{set:d=>go(()=>{__S[p]=d}),delete:()=>go(()=>{delete __S[p]})}},collection:c=>({onSnapshot:f=>{L.push([c,f]);setTimeout(()=>f(snap(c)),30)}})}),80))}})();"""

# Devuelve los textos visibles con contraste por debajo de AA (4,5 o 3 si son grandes)
CONTRASTE = """()=>{const lum=c=>{const f=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]},P=s=>{const m=s.match(/[\\d.]+/g).map(Number);return s.startsWith('color(srgb')?[m[0]*255,m[1]*255,m[2]*255,m[3]??1]:[m[0],m[1],m[2],m[3]??1]};
const bad={};const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){if(!n.textContent.trim())continue;const e=n.parentElement;if(['SCRIPT','STYLE'].includes(e.tagName)||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;if(e.closest(':disabled,.sr'))continue;
let bg=[0,0,0,0],p=e,op=1;const st=[];while(p){st.push(P(getComputedStyle(p).backgroundColor));p=p.parentElement}bg=[14,16,20];for(const c of st.reverse())if(c[3]>0)bg=bg.map((v,i)=>v*(1-c[3])+c[i]*c[3]);
const cs=getComputedStyle(e),svg=e.closest('svg'),fg=P(svg?cs.fill:cs.color);const a=lum(fg.slice(0,3)),b=lum(bg),r=(Math.max(a,b)+.05)/(Math.min(a,b)+.05),big=parseFloat(cs.fontSize)>=24||(parseFloat(cs.fontSize)>=18.6&&+cs.fontWeight>=700);if(r<(big?3:4.5))bad[(e.className.baseVal??e.className)+'|'+e.tagName+'|'+n.textContent.trim().slice(0,22)]=+r.toFixed(2)}return bad}"""
