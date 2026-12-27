'use strict';
// ゆびで かいた すうじの よみとり。MNIST と日本の書き方の合成データで学習した小さな CNN（通信なし、model.js）
const DIGIT=(()=>{
 const raw=atob(MODEL.d);let p=0;
 const W=MODEL.t.map((sh,i)=>{const n=sh.reduce((a,b)=>a*b,1),o=new Float32Array(n);for(let j=0;j<n;j++){const v=raw.charCodeAt(p++);o[j]=(v>127?v-256:v)*MODEL.s[i];}return o;});
 function conv(x,n,ci,w,b,k,co,s){const m=Math.floor((n-k)/s)+1,o=new Float32Array(m*m*co);
  for(let y=0;y<m;y++)for(let c=0;c<m;c++)for(let f=0;f<co;f++){let v=b[f];for(let i=0;i<k;i++)for(let j=0;j<k;j++){const q=((y*s+i)*n+c*s+j)*ci,r=(i*k+j)*ci;for(let d=0;d<ci;d++)v+=x[q+d]*w[(r+d)*co+f];}o[(y*m+c)*co+f]=v>0?v:0;}
  return [o,m];}
 function run(x){let n=28,ci=1;for(let l=0;l<3;l++){const sh=MODEL.t[l*2];[x,n]=conv(x,n,ci,W[l*2],W[l*2+1],sh[0],sh[3],l<2?2:1);ci=sh[3];}
  const z=Array.from({length:10},(_,d)=>{let v=W[7][d];for(let i=0;i<x.length;i++)v+=x[i]*W[6][i*10+d];return v;}),m=Math.max(...z),e=z.map(v=>Math.exp(v-m)),s=e.reduce((a,b)=>a+b);
  return e.map(v=>v/s);}
 const K=4,cv=document.createElement('canvas');cv.width=cv.height=28*K;const cx=cv.getContext('2d',{willReadFrequently:true});
 // せんの おおきさ・いちを そろえて 28×28 に する
 function image(strokes){const a=strokes.flat(),xs=a.map(p=>p[0]),ys=a.map(p=>p[1]),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0,s=18/Math.max(w,h,1);
  cx.fillStyle='#000';cx.fillRect(0,0,28*K,28*K);cx.strokeStyle='#fff';cx.lineWidth=2.3*K;cx.lineCap=cx.lineJoin='round';
  for(const st of strokes){cx.beginPath();st.forEach((p,i)=>{const X=((p[0]-x0-w/2)*s+14)*K,Y=((p[1]-y0-h/2)*s+14)*K;i?cx.lineTo(X,Y):cx.moveTo(X,Y);if(st.length===1)cx.lineTo(X+.1,Y);});cx.stroke();}
  const d=cx.getImageData(0,0,28*K,28*K).data,o=new Float32Array(784);let m=0,mx=0,my=0;
  for(let y=0;y<28;y++)for(let x=0;x<28;x++){let v=0;for(let i=0;i<K;i++)for(let j=0;j<K;j++)v+=d[((y*K+i)*28*K+x*K+j)*4];v/=255*K*K;o[y*28+x]=v;m+=v;mx+=v*x;my+=v*y;}
  const dx=Math.round(13.5-mx/m),dy=Math.round(13.5-my/m),r=new Float32Array(784);
  for(let y=0;y<28;y++)for(let x=0;x<28;x++){const a=x-dx,b=y-dy;if(a>=0&&a<28&&b>=0&&b<28)r[y*28+x]=o[b*28+a];}
  return r;}
 return {run,read(strokes){const p=run(image(strokes)),d=p.indexOf(Math.max(...p));return {d,p:p[d]};}};})();

// かく マス。onread(すうじ か null) が よばれる
function writeBox(cv,strokes,onread){const r=cv.getBoundingClientRect(),dpr=window.devicePixelRatio||1;cv.width=r.width*dpr;cv.height=r.height*dpr;const c=cv.getContext('2d');let cur=null,t;
 const paint=()=>{c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,r.width,r.height);c.setLineDash([5,6]);c.strokeStyle='#f3d5dd';c.lineWidth=2;c.beginPath();c.moveTo(r.width/2,8);c.lineTo(r.width/2,r.height-8);c.moveTo(8,r.height/2);c.lineTo(r.width-8,r.height/2);c.stroke();
  c.setLineDash([]);c.strokeStyle='#4a3346';c.lineWidth=r.width*.065;c.lineCap=c.lineJoin='round';for(const s of strokes){c.beginPath();c.moveTo(...s[0]);for(const p of s)c.lineTo(...p);if(s.length===1)c.lineTo(s[0][0]+.1,s[0][1]);c.stroke();}};
 const read=()=>{clearTimeout(t);if(!strokes.length)return onread(null);
  // ゆびが ふれただけの てんは よまない
  const a=strokes.flat(),sz=Math.max(...[0,1].map(i=>Math.max(...a.map(p=>p[i]))-Math.min(...a.map(p=>p[i]))));if(sz<r.width*.12)return onread(null);
  const g=DIGIT.read(strokes);onread(g.p>.45?g.d:'?');};
 const pos=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
 cv.onpointerdown=e=>{e.preventDefault();clearTimeout(t);try{cv.setPointerCapture(e.pointerId);}catch(_){}cur=[pos(e)];strokes.push(cur);paint();};
 cv.onpointermove=e=>{if(!cur)return;cur.push(pos(e));paint();};
 cv.onpointerup=cv.onpointercancel=()=>{if(!cur)return;cur=null;t=setTimeout(read,350);};
 paint();return {read,clear(){clearTimeout(t);strokes.length=0;paint();onread(null);}};}
