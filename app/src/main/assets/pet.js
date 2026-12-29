'use strict';
// キャラクターは すべて この SVG で えがく（オリジナル）
const PAL={pink:{b:'#ffdbe6',s:'#f8b4ca',l:'#8d4663'},mint:{b:'#cff4e3',s:'#8fd9b9',l:'#2c6a55'},sky:{b:'#d6e9ff',s:'#9cc5f3',l:'#39598c'}};
const starPath=(x,y,r)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.5:r;d+=(i?'L':'M')+(x+q*Math.cos(a)).toFixed(1)+','+(y+q*Math.sin(a)).toFixed(1);}return d+'Z';};
const bloom=(x,y,r,c,m='#ffd34e')=>{let s='';for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*.4;s+=`<circle cx="${x+r*.75*Math.cos(a)}" cy="${y+r*.75*Math.sin(a)}" r="${r*.58}" fill="${c}"/>`;}return s+`<circle cx="${x}" cy="${y}" r="${r*.42}" fill="${m}"/>`;};
const WEAR={
 ribbon:'<g stroke="#a32242" stroke-width="2.5" stroke-linejoin="round" fill="#f0476d"><path d="M0,0 C-14,-20 -34,-20 -32,0 C-32,16 -14,14 0,0Z"/><path d="M0,0 C14,-20 34,-20 32,0 C32,16 14,14 0,0Z"/><circle r="7" fill="#ff7b98"/></g>',
 flower:[[-34,12],[-18,2],[0,-2],[18,2],[34,12]].map(([x,y],i)=>bloom(x,y,11,['#ff8fb3','#fff','#ffb45e','#fff','#a992f5'][i])).join(''),
 straw:'<g stroke="#a8741f" stroke-width="2.5"><ellipse cy="6" rx="52" ry="12" fill="#f7d27a"/><path d="M-28,4 C-28,-34 28,-34 28,4Z" fill="#fbdf97"/><path d="M-28,3 C-14,10 14,10 28,3 L28,-6 C14,1 -14,1 -28,-6Z" fill="#e8536f" stroke="none"/></g>',
 cat:'<g stroke="#4c4152" stroke-width="2.5" stroke-linejoin="round" fill="#6c5f75"><path d="M-46,20 L-40,-22 L-12,3Z"/><path d="M46,20 L40,-22 L12,3Z"/><path d="M-39,8 L-36,-11 L-22,2Z" fill="#ffb3c7" stroke="none"/><path d="M39,8 L36,-11 L22,2Z" fill="#ffb3c7" stroke="none"/></g>',
 party:'<g stroke="#3b5fb5" stroke-width="2.5" stroke-linejoin="round"><path d="M-22,8 L0,-46 L22,8 C8,14 -8,14 -22,8Z" fill="#6fa3ff"/><circle cx="-6" cy="-4" r="4" fill="#ffe066" stroke="none"/><circle cx="8" cy="0" r="4" fill="#ff8fb3" stroke="none"/><circle cx="1" cy="-20" r="4" fill="#fff" stroke="none"/><circle cy="-47" r="8" fill="#ffe066"/></g>',
 crown:'<g stroke="#b57d0c" stroke-width="2.5" stroke-linejoin="round"><path d="M-30,8 L-34,-24 L-15,-8 L0,-32 L15,-8 L34,-24 L30,8 C12,14 -12,14 -30,8Z" fill="#ffd23f"/><circle cy="-2" r="5.5" fill="#f0476d"/><circle cx="-18" cy="0" r="4" fill="#54b4ff"/><circle cx="18" cy="0" r="4" fill="#54d69a"/></g>',
 glasses:'<g fill="#ffffff66" stroke="#5b4636" stroke-width="3.5"><circle cx="-25" r="16"/><circle cx="25" r="16"/><path d="M-9,0 Q0,-6 9,0" fill="none"/></g>',
 starglass:`<g fill="#ff5f8ed0" stroke="#a11d4b" stroke-width="3" stroke-linejoin="round"><path d="${starPath(-25,1,20)}"/><path d="${starPath(25,1,20)}"/><path d="M-9,-3 L9,-3"/></g>`,
 scarf:'<g stroke="#a33a2c" stroke-width="2.5"><path d="M16,4 L36,6 L38,40 L20,40Z" fill="#fff3e4"/><path d="M18,14 L37,15 L37.500,24 L19,24Z M20,33 L38,33 L38,40 L20,40Z" fill="#ef6a52" stroke="none"/><path d="M-54,-10 C-30,6 30,6 54,-10 C60,0 56,10 50,12 C28,22 -28,22 -50,12 C-56,10 -60,0 -54,-10Z" fill="#ef6a52"/></g>',
 bowtie:'<g stroke="#2f3f86" stroke-width="2.500" stroke-linejoin="round" fill="#5a74e0"><path d="M0,4 L-24,-8 L-24,18Z"/><path d="M0,4 L24,-8 L24,18Z"/><circle cy="4" r="6"/></g>',
 beret:'<g stroke="#8f2f3f" stroke-width="2.5" stroke-linejoin="round" fill="#e0566c"><path d="M-38,4 C-52,-22 -10,-34 14,-28 C44,-22 50,-4 34,5 C12,12 -16,12 -38,4Z"/><path d="M6,-29 Q8,-38 14,-39" fill="none" stroke-width="5" stroke-linecap="round"/></g>',
 bearear:'<g stroke="#7a4a2b" stroke-width="2.5" fill="#b97a4c"><circle cx="-34" cy="-2" r="17"/><circle cx="34" cy="-2" r="17"/><g fill="#f6cfa6" stroke="none"><circle cx="-34" cy="0" r="9"/><circle cx="34" cy="0" r="9"/></g></g>',
 phones:'<g stroke="#2f6f8f" stroke-width="2.5"><path d="M-52,30 C-56,-34 56,-34 52,30" fill="none" stroke="#2f6f8f" stroke-width="11"/><path d="M-52,30 C-56,-34 56,-34 52,30" fill="none" stroke="#6fd0ef" stroke-width="6"/><rect x="-62" y="20" width="18" height="28" rx="8" fill="#ff8fb3"/><rect x="44" y="20" width="18" height="28" rx="8" fill="#ff8fb3"/></g>',
 magic:`<g stroke="#3d2f7a" stroke-width="2.5" stroke-linejoin="round"><path d="M-26,4 C-18,-14 -12,-34 4,-52 C8,-44 16,-46 20,-40 C14,-34 20,-12 26,4Z" fill="#7a62d8"/><ellipse cy="6" rx="46" ry="10" fill="#8f78ea"/><path d="M-25,2 C-10,8 10,8 25,2 L23,-6 C10,0 -10,0 -23,-6Z" fill="#ffd23f" stroke="none"/><path d="${starPath(2,-22,8)}" fill="#ffe37a" stroke="none"/></g>`,
 tiara:'<g stroke="#8a93b8" stroke-width="2.2" stroke-linejoin="round"><path d="M-34,8 C-30,-6 -24,-8 -18,-4 C-14,-18 -8,-20 0,-32 C8,-20 14,-18 18,-4 C24,-8 30,-6 34,8 C14,0 -14,0 -34,8Z" fill="#eef3ff"/><path d="M0,-22 L6,-13 L0,-4 L-6,-13Z" fill="#ff7fb0"/><circle cx="-19" cy="-1" r="3.5" fill="#7ce0f5"/><circle cx="19" cy="-1" r="3.5" fill="#7ce0f5"/></g>',
 shades:'<g fill="#3b3650e6" stroke="#221f33" stroke-width="3" stroke-linejoin="round"><path d="M-43,-10 L-8,-10 C-8,10 -14,15 -25,15 C-38,15 -43,6 -43,-10Z"/><path d="M43,-10 L8,-10 C8,10 14,15 25,15 C38,15 43,6 43,-10Z"/><path d="M-9,-8 L9,-8"/><path d="M-36,-4 L-28,-4 M15,-4 L23,-4" stroke="#fff" stroke-linecap="round"/></g>',
 heart:'<g fill="#ff7fb0c8" stroke="#b52f68" stroke-width="3" stroke-linejoin="round"><path d="M-25,17 C-48,2 -44,-16 -33,-15 C-28,-15 -26,-11 -25,-8 C-24,-11 -22,-15 -17,-15 C-6,-16 -2,2 -25,17Z"/><path d="M25,17 C2,2 6,-16 17,-15 C22,-15 24,-11 25,-8 C26,-11 28,-15 33,-15 C44,-16 48,2 25,17Z"/><path d="M-7,-4 L7,-4"/></g>',
 bell:'<g stroke="#a3283f" stroke-width="2.5"><path d="M-52,-10 C-30,8 30,8 52,-10 L51,0 C30,18 -30,18 -51,0Z" fill="#f0476d"/><g stroke="#a8741f"><circle cy="17" r="11" fill="#ffd23f"/><path d="M-10,16 L10,16 M0,20 L0,27"/></g></g>',
 lei:[-48,-32,-16,0,16,32,48].map((x,i)=>bloom(x,12-x*x/130,10,['#ff8fb3','#ffd06b','#fff','#a992f5','#fff','#ffd06b','#ff8fb3'][i])).join(''),
 pearl:'<g fill="#fff" stroke="#b9a6d6" stroke-width="1.8">'+[-42,-32,-21,-10,10,21,32,42].map(x=>`<circle cx="${x}" cy="${10-x*x/140}" r="5"/>`).join('')+'<path d="M0,6 L10,15 L0,29 L-10,15Z" fill="#7ce0f5" stroke="#3a9bb5"/></g>'};

function eggSVG(c,crack=0){const p=PAL[c]||PAL.pink;
 return `<svg viewBox="0 0 200 200" class="pet egg"><ellipse cx="100" cy="180" rx="46" ry="8" fill="#0002"/><g class="body"><path d="M100,48 C134,48 154,96 154,128 C154,160 131,180 100,180 C69,180 46,160 46,128 C46,96 66,48 100,48Z" fill="${p.b}" stroke="${p.l}" stroke-width="4"/><circle cx="76" cy="104" r="11" fill="${p.s}"/><circle cx="124" cy="88" r="8" fill="${p.s}"/><circle cx="128" cy="142" r="13" fill="${p.s}"/><circle cx="84" cy="150" r="8" fill="${p.s}"/><path d="M72,84 C76,70 84,62 92,60" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>
 ${crack>0?`<path d="M100,50 L94,66 L104,76 L97,88" fill="none" stroke="${p.l}" stroke-width="3.5" stroke-linejoin="round"/>`:''}${crack>1?`<path d="M97,88 L84,98 L90,110 M97,88 L112,98 L108,114" fill="none" stroke="${p.l}" stroke-width="3.5" stroke-linejoin="round"/>`:''}${crack>2?`<path d="M50,112 L64,120 L74,112 L90,110 M108,114 L122,120 L136,110 L150,116" fill="none" stroke="${p.l}" stroke-width="3.5" stroke-linejoin="round"/>`:''}</g></svg>`;}

function petSVG({stage=1,form,color='pink',face='normal',wear={},crack=0}={}){
 if(!stage)return eggSVG(color,crack);
 const p=PAL[color]||PAL.pink,fin=stage>=4;
 const {w,h,cy}=[0,{w:54,h:46,cy:146},{w:58,h:58,cy:138},{w:64,h:70,cy:130},{w:65,h:72,cy:129}][Math.min(stage,4)];
 const top=cy-h,bot=cy+h*.68,ey=cy-h*.1,ex=w*.4,st=`stroke="${p.l}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
 let back='',front='',o='';
 if(form==='niji'&&fin)back+=['#ff8f8f','#ffc46b','#fff07f','#92e2a5','#8fc4ff','#c3a4f5'].map((c,i)=>`<path d="M${6+i*7},176 C${6+i*7},${-6+i*9} ${194-i*7},${-6+i*9} ${194-i*7},176" fill="none" stroke="${c}" stroke-width="8"/>`).join('');
 if(form==='hana'&&fin)for(let i=0;i<9;i++){const a=Math.PI*(1+i/8);back+=`<circle cx="${100+66*Math.cos(a)}" cy="${cy-6+72*Math.sin(a)}" r="21" fill="${i%2?'#ffc2d6':'#ff9dbd'}" stroke="#d1668c" stroke-width="3"/>`;}
 if(form==='hoshi'&&fin)back+=`<path d="${starPath(26,82,14)}" fill="#ffd84f" class="tw"/><path d="${starPath(176,66,17)}" fill="#ffd84f" class="tw t2"/><path d="${starPath(172,122,9)}" fill="#fff3b0" class="tw"/><path d="M52,112 C16,140 20,176 34,186 L166,186 C180,176 184,140 148,112Z" fill="#5b62b8" stroke="#383f86" stroke-width="4"/>`;
 if(stage>=2){const eh=stage===2?24:34; // みみ
  for(const s of[-1,1])back+=`<g transform="translate(${100+s*w*.56},${top+15}) rotate(${s*24})"><ellipse cy="${-eh*.55}" rx="${stage===2?14:16}" ry="${eh}" fill="${p.b}" ${st}/><ellipse cy="${-eh*.6}" rx="7" ry="${eh*.6}" fill="${p.s}"/></g>`;}
 if(stage>=3)back+=`<circle cx="${100+w*.95}" cy="${bot-20}" r="15" fill="#fff" ${st}/>`;
 if(stage>=2)back+=`<ellipse cx="${100-w*.45}" cy="${bot-1}" rx="15" ry="9" fill="${p.s}" ${st}/><ellipse cx="${100+w*.45}" cy="${bot-1}" rx="15" ry="9" fill="${p.s}" ${st}/>`;
 o+=`<path d="M100,${top} C${100+w*.72},${top} ${100+w},${cy-h*.3} ${100+w},${cy+h*.16} C${100+w},${bot} ${100+w*.62},${bot} 100,${bot} C${100-w*.62},${bot} ${100-w},${bot} ${100-w},${cy+h*.16} C${100-w},${cy-h*.3} ${100-w*.72},${top} 100,${top}Z" fill="${p.b}" ${st}/>`;
 if(stage>=3)o+=`<ellipse cx="100" cy="${cy+h*.4}" rx="${w*.5}" ry="${h*.22}" fill="#fff" opacity=".75"/>`;
 o+=`<path d="M${100-w*.66},${cy-h*.42} C${100-w*.56},${cy-h*.66} ${100-w*.4},${cy-h*.76} ${100-w*.3},${cy-h*.8}" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>`;
 // かお
 const L=100-ex,R=100+ex,k=p.l;let eye,mouth;
 const big=(x)=>`<g class="eye"><ellipse cx="${x}" cy="${ey}" rx="8" ry="10.500" fill="#33232e"/><circle cx="${x+2.500}" cy="${ey-4}" r="3.6" fill="#fff"/><circle cx="${x-3}" cy="${ey+4}" r="1.900" fill="#fff"/></g>`;
 const arc=(x,d)=>`<path d="M${x-9},${ey+d*3} Q${x},${ey-d*9} ${x+9},${ey+d*3}" fill="none" stroke="#33232e" stroke-width="4.500" stroke-linecap="round"/>`;
 const my=ey+15;
 if(face==='happy'){eye=arc(L,1)+arc(R,1);mouth=`<path d="M89,${my-3} Q100,${my+1} 111,${my-3} Q109,${my+13} 100,${my+13} Q91,${my+13} 89,${my-3}Z" fill="#c8405f" stroke="#33232e" stroke-width="3" stroke-linejoin="round"/>`;}
 else if(face==='sleep'){eye=arc(L,-.6)+arc(R,-.6);mouth=`<ellipse cx="100" cy="${my+3}" rx="4" ry="5" fill="#c8405f"/>`;}
 else if(face==='eat'){eye=arc(L,1)+arc(R,1);mouth=`<g class="chew"><ellipse cx="100" cy="${my+4}" rx="11" ry="10" fill="#c8405f" stroke="#33232e" stroke-width="3"/></g>`;}
 else if(face==='angry'){eye=big(L)+big(R)+`<path d="M${L-11},${ey-16} L${L+7},${ey-12} M${R+11},${ey-16} L${R-7},${ey-12}" stroke="#33232e" stroke-width="3.500" stroke-linecap="round"/><circle cx="${L-9}" cy="${my}" r="12" fill="#ff8fa8" opacity=".75"/><circle cx="${R+9}" cy="${my}" r="12" fill="#ff8fa8" opacity=".75"/>`;mouth=`<path d="M93,${my+5} Q100,${my-4} 107,${my+5}" fill="none" stroke="#33232e" stroke-width="4" stroke-linecap="round"/>`;}
 else if(face==='sad'){eye=big(L)+big(R)+`<path d="M${L-9},${ey-14} L${L+6},${ey-18} M${R+9},${ey-14} L${R-6},${ey-18}" stroke="${k}" stroke-width="3" stroke-linecap="round"/>`;mouth=`<path d="M92,${my+6} Q100,${my-2} 108,${my+6}" fill="none" stroke="#33232e" stroke-width="3.500" stroke-linecap="round"/>`;}
 else{eye=big(L)+big(R);mouth=`<path d="M90,${my} Q95,${my+7} 100,${my} Q105,${my+7} 110,${my}" fill="none" stroke="#33232e" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`;}
 o+=`<ellipse cx="${L-10}" cy="${ey+13}" rx="8.500" ry="5.500" fill="#ff7f9f" opacity=".6"/><ellipse cx="${R+10}" cy="${ey+13}" rx="8.500" ry="5.500" fill="#ff7f9f" opacity=".6"/>`+eye+mouth;
 const s=w/60;
 if(stage>=3&&!wear.neck||stage>=3)o+=`<ellipse cx="${100-w*.82}" cy="${cy+h*.24}" rx="9" ry="14" transform="rotate(24 ${100-w*.82} ${cy+h*.24})" fill="${p.b}" ${st}/><ellipse cx="${100+w*.82}" cy="${cy+h*.24}" rx="9" ry="14" transform="rotate(-24 ${100+w*.82} ${cy+h*.24})" fill="${p.b}" ${st}/>`;
 if(form==='hoshi'&&fin&&!wear.neck)o+=`<path d="${starPath(100,cy+h*.46,10)}" fill="#ffd23f" stroke="#b57d0c" stroke-width="2.500" stroke-linejoin="round"/>`;
 if(wear.neck)o+=`<g transform="translate(100,${cy+h*.25}) scale(${s})">${WEAR[wear.neck]}</g>`;
 if(wear.face)o+=`<g transform="translate(100,${ey}) scale(${ex/25})">${WEAR[wear.face]}</g>`;
 if(wear.head)front+=`<g transform="translate(100,${top+4}) scale(${s})">${WEAR[wear.head]}</g>`;
 else if(form==='hana'&&fin)front+=bloom(100,top-2,17,'#fff');
 else if(form==='hoshi'&&fin)front+=`<path d="M100,${top} Q96,${top-10} 100,${top-16}" fill="none" ${st}/><path d="${starPath(100,top-22,14)}" fill="#ffd23f" stroke="#b57d0c" stroke-width="2.500" stroke-linejoin="round"/>`;
 else front+=`<path d="M100,${top+1} C98,${top-10} 84,${top-20} 74,${top-14} C76,${top-3} 90,${top+2} 100,${top+1}Z" fill="#8fd06a" stroke="#44782c" stroke-width="3" stroke-linejoin="round"/><path d="M100,${top+1} C102,${top-12} 114,${top-24} 126,${top-19} C125,${top-6} 112,${top+2} 100,${top+1}Z" fill="#a9e082" stroke="#44782c" stroke-width="3" stroke-linejoin="round"/>`;
 return `<svg viewBox="0 0 200 200" class="pet"><ellipse cx="100" cy="${bot+7}" rx="${w*.95}" ry="7" fill="#0002"/><g class="body">${back}${o}${front}</g></svg>`;}
const wearIcon=id=>`<svg viewBox="-62 -56 124 104">${WEAR[id]}</svg>`;
