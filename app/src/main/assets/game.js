'use strict';
const $=s=>document.querySelector(s),app=$('#app'),N=window.Native;
const rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
const key=(a,b)=>a+'x'+b;

/* ---------- セーブ ---------- */
const fresh=()=>({v:1,name:'',color:'pink',stage:0,form:null,forms:{},fav:pick(['strawberry','donut','ramen','melon','cake','icecream']),favKnown:false,exp:0,lv:1,
 coins:10,hunger:60,mood:70,last:Date.now(),foods:{onigiri:2},owned:{},wear:{},room:{},open:0,cleared:0,facts:{},combo:0,best:0,rounds:0,noEvent:0,
 album:{},medals:{},fed:{sweet:0,fruit:0,meal:0},stamps:0,stampDay:'',day:{},log:{},vlog:[],micIntro:false,vclear:{},kira:{},kbest:0,kpt:null,kday:'',kdan:{},tre:null,gems:{},chests:0,round:null,mem:null,memBest:null,memWin:0,pad:false,ngs:0,sulk:null,fr:{},vis:null,visT:0,visMiss:1,visLast:'',sound:true,voice:true,rest:20});
let S=null;
function readSave(){
 const tryParse=t=>{try{const o=JSON.parse(t);return o&&o.v?o:null;}catch(e){return null;}};
 const raw=N?[N.load(),N.loadPrev()]:[localStorage.getItem('kukumochi')];
 for(const t of raw){const o=t&&tryParse(t);if(o)return migrate(Object.assign(fresh(),o));}
 return null;}
// ふるい セーブを あたらしい かたちに する
function migrate(s){s.open=Math.min(COURSES.length-1,Math.max(s.open,s.cleared));
 // 1.4.0 の とくてんは 10ばい だった
 if(s.kpt==null){s.kpt=Math.round((s.kbest||0)/10);if(s.round&&s.round.pt)s.round.pt=Math.round(s.round.pt/10);}
 for(const k in s.facts){const f=s.facts[k];if(f.r==null)f.r=f.w&&f.s<3?2:0;}return s;}
function save(){if(!S||!S.name)return;S.last=Date.now();const t=JSON.stringify(S);if(N)N.save(t);else localStorage.setItem('kukumochi',t);}
// はなれていた じかんぶん おなかが へる。よる（21じ〜7じ）は ねているので へらない。
// るすばん ちゅうは AWAY より したに ならない。ぜったいに しんだり もどったり しない
const AWAY={hunger:20,mood:35},drop=(v,d,floor)=>Math.max(Math.min(v,floor),v-d);
function dayHours(from,to){let n=0;for(let t=Math.max(from,to-72*36e5);t<to;t+=6e5){const h=new Date(t).getHours();if(h>=7&&h<21)n+=Math.min(6e5,to-t)/36e5;}return n;}
function tick(){const now=Date.now(),h=clamp((now-S.last)/36e5,0,72),d=dayHours(S.last,now);S.hunger=drop(S.hunger,d*6,AWAY.hunger);S.mood=drop(S.mood,d*4,AWAY.mood);S.last=Date.now();if(h>=3)calm();newDay();return h;}
function newDay(){if(S.day.d!==today()){const ks=shuffle(Object.keys(WISHES).filter(k=>S.cleared>=(WISHES[k].need||0))).slice(0,3);S.day={d:today(),sec:0,rest:0,wish:ks.map(k=>({k,c:0,done:false}))};}}

/* ---------- たから（にがてな もんだい） ---------- */
// にがてな ほど おおきい。まちがえた わりあい・おぼえぐあい・しばらく といていない ひかず
function weakness(k){const f=S.facts[k],[a,b]=k.split('x').map(Number);return (f.r||0)*3+f.w/(f.c+f.w)*6+(5-f.s)+(b>5&&b<9?1:0)+Math.min(2,(Date.now()-(f.t||0))/864e5*.4);}
// あさと ごご3じに あたらしい たからが かくれる
function refreshTre(){const h=new Date().getHours(),id=today()+(h<15?'a':'b');if(S.round||S.tre&&S.tre.id===id)return;
 const ks=Object.keys(S.facts);if(!S.stage||ks.length<9)return;
 const w={};ks.forEach(k=>w[k]=weakness(k));S.tre={id,chest:false,list:ks.sort((a,b)=>w[b]-w[a]).slice(0,TREV.length).map((k,i)=>({k,v:TREV[i],done:false}))};}
const treLeft=()=>S.tre?S.tre.list.filter(t=>!t.done):[];
const treOf=k=>treLeft().find(t=>t.k===k);
const genki=()=>S.stage>0&&S.hunger>=60&&S.mood>=60&&!S.sulk;
/* ---------- ふきげん ---------- */
// 3かい つづけて まちがえると ふきげんに なる。こたえを みてからの せいかいでは つづきが きれない。
// じぶんの ちからで 1もん せいかいすると、ごきげんも もとに もどる（3じかん いじょう はなれても なおる）
const SULK_AT=3;let cured=false;
function missed(){S.ngs++;if(!S.stage||S.ngs<SULK_AT)return false;if(!S.sulk)S.sulk={m:S.mood};S.mood=Math.min(S.mood,Math.max(10,25-(S.ngs-SULK_AT)*5));return true;}
function calm(){S.ngs=0;if(!S.sulk)return false;S.mood=Math.max(S.mood,S.sulk.m);S.sulk=null;return true;}

/* ---------- おと ---------- */
let AC=null;
function tone(f,t,d,type='triangle',v=.16){const o=AC.createOscillator(),g=AC.createGain(),s=AC.currentTime+t;o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g).connect(AC.destination);o.start(s);o.stop(s+d);}
const SFX={tap:[[660,0,.07]],ok:[[784,0,.12],[1047,.1,.25]],ng:[[330,0,.15],[277,.13,.25]],coin:[[988,0,.08],[1319,.07,.3]],eat:[[300,0,.08],[340,.15,.08],[300,.3,.08]],
 pet:[[880,0,.08],[1100,.08,.12]],fan:[[523,0,.15],[659,.13,.15],[784,.26,.15],[1047,.39,.5],[784,.39,.5]],kira:[[1047,0,.1],[1319,.07,.1],[1568,.14,.1],[2093,.21,.45]],grow:[[392,0,.2],[523,.18,.2],[659,.36,.2],[784,.54,.2],[1047,.72,.7],[1319,.72,.7]]};
function sfx(n){if(!S||!S.sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();SFX[n].forEach(a=>tone(...a));}catch(e){}}
// ひらがなだと「ろくは」が「ろくわ」、「はち」が「わち」と よまれることが あるので、カタカナで わたす
const kata=t=>t.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96));
function speak(t){if(S.voice&&N)N.speak(kata(t));}
const sayFact=(a,b)=>speak(YOMI[a][b-1].join(' '));

/* ---------- ちいさな どうぐ ---------- */
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(toastT);toastT=setTimeout(()=>e.className='',1900);}
function fx(list,n=10,x=.5,y=.45){for(let i=0;i<n;i++){const s=document.createElement('span');s.textContent=pick(list);s.style.left=x*100+'%';s.style.top=y*100+'%';s.style.setProperty('--dx',(Math.random()*2-1)*170+'px');s.style.setProperty('--dy',(-Math.random()*220+40)+'px');s.style.setProperty('--r',(rnd(240)-120)+'deg');s.style.animationDelay=Math.random()*.2+'s';$('#fx').append(s);setTimeout(()=>s.remove(),1500);}}
const bar=(l,v,c,cls='')=>`<div class="bar ${cls}">${l}<i><b style="width:${v}%;background:${c}"></b></i></div>`;
const line=(k,o={})=>pick(LINES[k]).replace(/\{n\}/g,S.name).replace('{c}',o.c||'');
const me=(face='normal',o={})=>petSVG(Object.assign({stage:S.stage,form:S.form,color:S.color,wear:S.wear,face,crack:Math.min(3,Math.floor(S.exp/3))},o));
const unlocked=id=>S.cleared>=(GOODS[id].need||0);
const icon=id=>{const g=GOODS[id];return g.e?`<em>${g.e}</em>`:WEAR[id]?wearIcon(id):g.slot==='rug'?`<span class="sw" style="${rugCSS(id)}"></span>`:`<span class="sw room ${id}"></span>`;};
const rugCSS=id=>{const c=GOODS[id].c;return `background:radial-gradient(closest-side,${c.map((x,i)=>`${x} ${i*100/c.length}% ${(i+1)*100/c.length}%`).join(',')})`+(WEAR[id]?'':';border-radius:50%');};

let dlgDone=null;
function dlg({pet,big='',t,x='',html='',c=['OK'],close=false}){return new Promise(res=>{
 $('#modal').innerHTML=`<div class="dlg">${pet?`<div class="petv">${pet}</div>`:big?`<div class="big">${big}</div>`:''}<h2>${esc(t)}</h2>${x?`<p class="${/[ぁ-ん] [ぁ-んァ-ヶ一-龠]/.test(x)?"":"ad"}">${esc(x)}</p>`:''}${html}${c.map((k,i)=>`<button class="btn ${i?(close&&i===c.length-1?'w':['','b','g'][i]):''}" data-act="dlg" data-v="${i}">${esc(k)}</button>`).join('')}</div>`;
 dlgDone=i=>{dlgDone=null;$('#modal').innerHTML='';res(i);};dlgDone.close=close;});}

/* ---------- ごほうび ---------- */
function give(r){const o=[];
 if(r.coin){S.coins+=r.coin;o.push('🪙 +'+r.coin);}
 if(r.food){S.foods[r.food]=(S.foods[r.food]||0)+(r.n||1);o.push(FOODS[r.food].e+' ×'+(r.n||1));}
 if(r.exp&&S.stage){S.exp+=r.exp;o.push('💗 +'+r.exp);}
 if(r.mood){S.mood=clamp(S.mood+r.mood,0,100);}
 if(r.goods){S.owned[r.goods]=1;o.push((GOODS[r.goods].e||'🎁')+' '+GOODS[r.goods].n);}
 save();return `<div class="gain">${o.map(t=>`<span>${t}</span>`).join('')}</div>`;}
function wish(k,n=1){newDay();const w=S.day.wish.find(w=>w.k===k);if(!w||w.done)return;w.c+=n;if(w.c>=WISHES[k].g){w.done=true;S.coins+=WISHES[k].r;setTimeout(()=>{toast(`おねがい たっせい！ 🪙+${WISHES[k].r}`);sfx('coin');},900);}}

/* ---------- ホーム ---------- */
let screen='',bub='',face=null,faceT;
const baseFace=()=>{if(S.sulk)return 'angry';const h=new Date().getHours();return S.hunger<30?'sad':(h>=21||h<5)?'sleep':S.mood>75?'happy':'normal';};
function chat(){if(!S.stage)return line('egg');if(S.sulk)return line('sulk');const h=new Date().getHours(),r=Math.random();
 if(S.hunger<45&&r<.7)return line(treLeft().length&&Math.random()<.6?'quest':'hungry');
 if(genki()&&r<.12)return line('genki');
 if(treLeft().length&&r>.88)return pick(LINES.quest.slice(1));
 if(S.mood<45&&r<.5)return line('lonely');
 // にがてな 九九を キャラクターが つぶやく
 const weak=Object.keys(S.facts).filter(k=>S.facts[k].w>0&&S.facts[k].s<3);
 if(weak.length&&r<.3){const [a,b]=pick(weak).split('x').map(Number);return pick([`${a}×${b}は ${a*b}！ おぼえたよ！`,`ねごと いってた？ 「${YOMI[a][b-1].join(' ')}」って！`]);}
 if(r<.42&&(h>=5&&h<10))return line('morning');if(r<.5&&(h>=19||h<5))return line('night');
 return line(S.mood>75&&Math.random()<.4?'happy':'normal');}
function go(s,...a){screen=s;app.className='';RENDER[s](...a);}
function setBub(t){bub=t;const b=$('.bubble');if(b){const c=b.cloneNode();c.textContent=t;b.replaceWith(c);}}
function setFace(f,anim,ms=1300){const p=$('.petbox');if(!p)return;p.innerHTML=me(f);if(anim){p.classList.remove('jump','wig');void p.offsetWidth;p.classList.add(anim);}clearTimeout(faceT);faceT=setTimeout(()=>{if($('.petbox'))$('.petbox').innerHTML=me(baseFace());},ms);}
const RENDER={};
RENDER.home=()=>{refreshTre();const bye=visitEnd(),v=vis();if(bye)bub=bye;const tl=S.round?0:treLeft().length,kon=!S.round&&kpool().length>4;const h=new Date().getHours(),tm=h>=5&&h<16?['','☀️']:h>=16&&h<19?['eve','🌇']:['nig','🌙'],r=S.room;
 const nx=GROW[S.stage+1],egg=!S.stage,g=egg?Math.min(100,S.exp/9*100):nx?(S.exp-GROW[S.stage])/(nx-GROW[S.stage])*100:S.exp%40/40*100;
 const wishDot=S.day.wish.some(w=>!w.done);
 app.innerHTML=`<div class="top"><span class="pill">🪙 ${S.coins}</span><span class="pill">${esc(S.name)}</span><span class="sp"></span><button class="icon" data-act="wishes">${wishDot?'📋':'✅'}</button><button class="icon" data-act="parentGate">⚙️</button></div>
 <div class="bars">${egg?'':bar('おなか',S.hunger,S.hunger<45?'#f0705a':'#ffa640')+bar('ごきげん',S.mood,'#f77fa5')}${bar(egg?'たまごが かえるまで':nx?'つぎの せいちょうまで':'なかよし レベル '+S.lv,g,'#5cc792','wide')}${genki()?'<div class="gk">✨ げんき ボーナス！ せいかいの コイン +1 ✨</div>':''}</div>
 <div class="room ${r.wall||''} ${v?'vis':''}"><div class="win ${tm[0]}">${tm[1]}</div>${r.deco?`<div class="deco">${GOODS[r.deco].e}</div>`:''}<div class="floor"></div>${r.rug?`<div class="rug" style="${rugCSS(r.rug)}"></div>`:''}${r.left?`<div class="fl left">${GOODS[r.left].e}</div>`:''}${r.right?`<div class="fl right">${GOODS[r.right].e}</div>`:''}
 <div class="bubble" style="--hd:${[.77,.56,S.wear.head?.88:.8,.94,1][S.stage]}">${esc(bub||chat())}</div><div class="petbox" data-act="pet">${me(baseFace())}</div>${v?`<button class="friend" data-act="friend">${friendSVG(v.id)}<b>💬 ${FRIENDS[v.id].n}</b></button>`:''}</div>
 <div class="menu">${tl?`<button class="btn tr" data-act="start" data-v="-2">💰 たからさがし<small>コイン ザクザク！ あと ${tl}こ</small></button>`:''}${kon?`<button class="btn kr ${tl?'full':''}" data-act="start" data-v="-3">✨ キラキラ おもいだし<small>${S.kday!==today()?'きょうの ボーナス 🪙+15！':S.kpt?`さいこう ${S.kpt}てん`:'こうとくてんを めざそう！'}</small></button>`:''}<button class="btn ${tl||kon?'half':''}" data-act="play">${tl||kon?'もんだい<small>コースを えらぶ</small>':S.round?'つづきから とく！':'九九の もんだいを とく！'}</button>
 ${[['food','🍙','ごはん'],['shop','🛍️','おみせ'],['dress','🎀','きせかえ'],['mem','🃏','カード'],['book','📖','ずかん']].map(m=>`<button class="tile" data-act="go" data-v="${m[0]}"><em>${m[1]}</em>${m[2]}</button>`).join('')}</div>`;};
setInterval(()=>{if(S&&screen==='home'&&!dlgDone&&!document.hidden)setBub(chat());},9000);

/* ホームに もどったとき：そだつ → メダル → イベント → きゅうけい */
let flowing=false;
async function goHome(afterRound=false){go('home');save();if(flowing)return;flowing=true;
 try{await growth();await medals();await chest();if(afterRound&&S.stage){if(!await visitCheck())await maybeEvent();await growth();await restTime();}}finally{flowing=false;}
 if(screen==='home')go('home');}
async function growth(){
 if(!S.stage&&S.exp>=9){ sfx('grow');await dlg({pet:eggSVG(S.color,3),t:'あっ！ たまごが…！',x:'ぴし… ぴしぴし…！',c:['ドキドキ…']});
  S.stage=1;S.exp=0;S.hunger=40;save();sfx('fan');fx(['✨','🎉','💗'],22);await dlg({pet:me('happy'),t:`${S.name}が うまれた！`,x:'「はじめまして！ ずっと いっしょに いてね」\n\nおなかが すいているみたい。ごはんを あげてみよう！',c:['よろしくね！']});}
 while(S.stage&&S.stage<4&&S.exp>=GROW[S.stage+1]){const old=me('happy');let form=S.form;
  if(S.stage===3)form=Object.keys(FORMS).sort((a,b)=>S.fed[FORMS[b].k]-S.fed[FORMS[a].k])[0];
  sfx('grow');await dlg({pet:old,t:'あれ…？',x:`${S.name}の からだが ひかりだした！`,c:['なになに！？']});
  S.stage++;S.form=form;if(form)S.forms[form]=1;save();sfx('fan');fx(['✨','🎉','⭐'],24);
  await dlg({pet:me('happy'),t:`${form?FORMS[form].n:STAGEN[S.stage]}に そだった！`,x:form?'「りっぱに なったでしょ？ きみの おかげだよ！」':'「みてみて！ おおきく なったよ！」',html:give({coin:30}),c:['すごい！']});}
 const lv=1+Math.floor(S.exp/40);if(S.stage&&lv>S.lv){S.lv=lv;const g=give({coin:15,food:pick(Object.keys(FOODS).filter(k=>!FOODS[k].gift)),n:1});sfx('fan');await dlg({pet:me('happy'),t:`なかよし レベル ${lv}！`,x:`「${S.name}は きみが だいすき！」`,html:g,c:['やったー！']});}}
const st=(a,b)=>(S.facts[key(a,b)]||{s:0}).s;
async function medals(){for(const d of DANS)if(!S.medals[d]&&[1,2,3,4,5,6,7,8,9].every(b=>st(d,b)>=3)){S.medals[d]=today();const g=give({goods:'medal'+d,coin:50});sfx('fan');fx(['🎉','⭐','🏅'],24);await dlg({big:GOODS['medal'+d].e,t:`${d}のだん マスター！`,x:`${d}のだんを ぜんぶ おぼえたね！\n「きみは 九九の てんさいだ〜！」`,html:g,c:['やったー！']});}}
async function chest(){const T=S.tre;if(!T||T.chest||treLeft().length)return;T.chest=true;S.chests++;
 const left=GEMS.map((g,i)=>i).filter(i=>!S.gems[i]),i=left.length?pick(left):-1;if(i>=0)S.gems[i]=today();const g=give({coin:i<0?60:20,food:'bento',n:1,mood:15});sfx('grow');
 await dlg({big:'🧰',t:'おたからを ぜんぶ みつけた！',x:'ごほうびの たからばこが でてきたよ！',c:['あける！']});sfx('fan');fx(['💎','✨','🎉'],24);
 await dlg({big:i<0?'💰':GEMS[i][0],t:i<0?'コインが ザクザク！':`「${GEMS[i][1]}」を てにいれた！`,x:`${i<0?'':`たからもの ${Object.keys(S.gems).length}/${GEMS.length}\n`}つぎの おたからは ${new Date().getHours()<15?'ごご 3じ':'あした'}に かくれるよ！`,html:g,c:['やったー！']});}
async function maybeEvent(){if(S.noEvent<1&&Math.random()>.6){S.noEvent++;return;}
 S.noEvent=0;const un=EVENTS.filter(e=>!S.album[e.id]);await runEvent(un.length&&Math.random()<.7?pick(un):pick(EVENTS));}
async function runEvent(ev){const sub=t=>t.replace(/\{n\}/g,S.name);sfx('coin');
 S.album[ev.id]=(S.album[ev.id]||0)+1;save();
 if(ev.quiz){await dlg({big:ev.e,t:ev.t,x:sub(ev.x),c:['ちょうせん！']});const ok=await quickQuiz();
  if(ok){sfx('fan');fx(['✨','🎉'],16);await dlg({big:'🎉',t:'せいかい！',x:'みごとに クリア！',html:give(ev.quiz),c:['やったー！']});}
  else await dlg({big:'🍬',t:'おしかったね！',x:'ちょうせんした ゆうきに ごほうび！',html:give({food:'candy',n:1}),c:['ありがとう！']});return;}
 const i=await dlg({big:ev.e,t:ev.t,x:sub(ev.x),c:ev.c.map(c=>c[0])});sfx('coin');fx(['✨','💗'],10);
 await dlg({pet:me('happy'),t:sub(ev.c[i][2]),html:give(ev.c[i][1]),c:['わーい！']});}
async function quickQuiz(q,pet){const seen=[];for(const d of DANS)for(let b=1;b<10;b++)if(S.facts[key(d,b)])seen.push([d,b]);
 const [a,b]=q||(seen.length?pick(seen):[6,1+rnd(9)]),o=options(a,b);const i=await dlg({pet,big:'✨',t:`${a} × ${b} ＝ ？`,x:YOMI[a][b-1][0]+'…',c:o.map(String)});
 const ok=o[i]===a*b;record(a,b,ok);save();if(!ok){missed();save();sfx('ng');sayFact(a,b);await dlg({big:'💡',t:`${a} × ${b} ＝ ${a*b}`,x:YOMI[a][b-1].join(' '),c:['おぼえた！']});}else sayFact(a,b);return ok;}
async function restTime(){if(!S.rest||S.day.sec<S.rest*60*(S.day.rest+1))return;S.day.rest=Math.floor(S.day.sec/(S.rest*60));save();
 const i=await dlg({pet:me('sleep'),t:'ちょっと ひとやすみ しよう？',x:`きょうは いっぱい がんばったね！\n${S.name}も ねむく なってきたみたい。\nちゃんと セーブ してあるよ。`,c:['おやすみ する','もうすこし だけ']});
 if(!i)go('night');}
RENDER.night=()=>{app.innerHTML=`<div class="scroll night" style="display:flex;flex-direction:column;border-radius:0;background:#262b5c">${me('sleep')}<h2>すやすや… また あそぼうね</h2><button class="btn b" data-act="exit">ゲームを とじる</button><button class="btn w" data-act="home">おこす</button></div>`;};

/* ---------- もんだい ---------- */
let Q=null,busy=false;
const fact=(a,b)=>S.facts[key(a,b)]||(S.facts[key(a,b)]={c:0,w:0,s:0,r:0});
const crs=i=>COURSES[i]||(i>=100?VOICES[i-100]:null)||{'-2':QUEST,'-3':KIRA,'-4':KFIX}[i]||WEAK;
// r：あと なんかい せいかい したら「おぼえた」か。0 に なるまで なんども だす
const owed=()=>Object.keys(S.facts).filter(k=>S.facts[k].r>0).sort((a,b)=>S.facts[b].r-S.facts[a].r).map(k=>k.split('x').map(Number));
function record(a,b,ok){cured=ok&&calm();const f=fact(a,b);let beat=false;if(ok){f.c++;f.s=Math.min(5,f.s+1);f.t=Date.now();if(f.r>0&&!--f.r)beat=true;}else{f.w++;f.s=Math.max(0,f.s-2);f.r=3;f.wd=today();}const l=S.log[today()]||(S.log[today()]={c:0,w:0});l[ok?'c':'w']++;const ks=Object.keys(S.log);if(ks.length>60)delete S.log[ks[0]];return beat;}
function options(a,b){const ans=a*b,c=[a*(b+1),b>1?a*(b-1):a*3,(a===8?7:a+1)*b,(a===6?7:a-1)*b,ans+10,ans-10,ans+1,ans+2,ans-2].filter(x=>x>0&&x!==ans);
 const near=shuffle([...new Set(c.slice(0,4))]),far=shuffle([...new Set(c.slice(4))]);const o=[...new Set([...near.slice(0,2),...far,...near])].slice(0,3);return shuffle([ans,...o]);}
function weighted(dans,n){const pool=[];for(const a of dans)for(let b=1;b<10;b++){const f=S.facts[key(a,b)]||{s:0,w:0};pool.push([a,b,6-f.s+(f.r||0)*4]);}
 const o=[];while(o.length<n&&pool.length){let r=Math.random()*pool.reduce((s,p)=>s+p[2],0),i=0;while(i<pool.length-1&&(r-=pool[i][2])>0)i++;o.push(pool.splice(i,1)[0].slice(0,2));}return shuffle(o);}
RENDER.course=()=>{app.innerHTML=`<div class="top"><button class="icon" data-act="home">🏠</button><h1>どれに ちょうせんする？</h1></div><div class="scroll">
 ${treLeft().length?`<button class="row now" data-act="start" data-v="-2"><span class="em">💰</span><span class="x">たからさがし（あと ${treLeft().length}こ）<small>にがてな もんだいほど コインが いっぱい！</small></span></button>`:''}${kpool().length>4?`<button class="row krow" data-act="start" data-v="-3"><span class="em">✨</span><span class="x">キラキラ おもいだし<small>かくれた すうじは どっち？ コインも ちょっと おおめ！${S.kpt?`<br>さいこう ${S.kpt}てん`:''}</small></span></button>${owed().length?`<button class="row krow" data-act="start" data-v="-4"><span class="em">🔥</span><span class="x">まちがいだけ とっくん（${owed().length}もん）<small>まちがえた もんだいだけ おもいだすよ</small></span></button>`:''}`:owed().length?`<button class="row" data-act="start" data-v="-1"><span class="em">👾</span><span class="x">にがて たいじ（${owed().length}もん）<small>まちがえた もんだいだけ とくよ</small></span></button>`:''}<button class="row" data-act="song" data-v="6"><span class="em">🎵</span><span class="x">九九の うた（6・7・8のだん）<small>うたって おぼえよう！（インターネットを つかうよ）</small></span></button>${COURSES.map((c,i)=>{const op=i<=S.open;return `<button class="row ${op?i===S.open?'now':'':'off'}" data-act="${op?'start':'locked'}" data-v="${i}"><span class="em">${op?(i<S.cleared?'👑':c.write?'✏️':c.order?'🚶':c.dan.length>1?'🌈':'🎲'):'🔒'}</span><span class="x">${c.name}<small>${op?i===S.open&&i>=S.cleared?'つぎは これ！':'なんども やって もっと おぼえよう':'まえの もんだいを クリアすると あくよ'}</small></span></button>`;}).join('')}
 <h2>こえで こたえる</h2>${VOICES.map((c,i)=>{const op=S.cleared>=c.need;return `<button class="row ${op?'':'off'}" data-act="${op?'start':'vlocked'}" data-v="${op?100+i:c.need}"><span class="em">${op?(S.vclear[i]?'👑':'🎤'):'🔒'}</span><span class="x">${c.name}<small>${op?'九九を こえに だして いおう！ ごほうび 2ばい':'「'+COURSES[c.need-1].name+'」を クリアすると あくよ'}</small></span></button>`;}).join('')}
 <h2>きいて おぼえる</h2>${DANS.map(d=>`<button class="row" data-act="table" data-v="${d}"><span class="em">👂</span><span class="x">${d}のだんを きく<small>タップすると よみあげるよ</small></span></button>`).join('')}</div>`;};
function start(i){const c=crs(i),ow=owed();if(c.quest&&!treLeft().length)return go('course');let list=c.kira&&!c.weak?kpick(10):c.quest?shuffle(treLeft().map(t=>t.k.split('x').map(Number))):c.weak?shuffle(ow.slice(0,8)):c.order?[1,2,3,4,5,6,7,8,9].map(b=>[c.dan[0],b]):c.dan.length>1?weighted(c.dan,10):shuffle([1,2,3,4,5,6,7,8,9]).map(b=>[c.dan[0],b]);
 const total=list.length;
 // まえに まちがえた もんだいを まぜる（クリアの はんていには いれない）
 if(!c.weak&&!c.kira){const add=shuffle(ow.filter(([a,b])=>!list.some(l=>l[0]===a&&l[1]===b))).slice(0,3).map(l=>[...l,1]);
  if(c.order)list.push(...add);else for(const l of add)list.splice(1+rnd(list.length),0,l);}
 S.round={i,list,total,done:0,first:0,coin:0,beat:0,tre:0,miss:{},...(c.kira?{pt:0,fix:[],phase:0,got:[]}:{})};S.combo=0;save();ask();}
function tableScreen(d,next){app.innerHTML=`<div class="top"><button class="icon" data-act="home">🏠</button><h1>${d}のだんを おぼえよう</h1></div><div class="scroll"><button class="btn b" style="width:100%;margin:6px 0 14px" data-act="readAll" data-v="${d}">🔊 ぜんぶ きく</button><button class="btn w" style="width:100%;margin:0 0 14px" data-act="song" data-v="${d}">🎵 うたで おぼえる</button>
 ${[1,2,3,4,5,6,7,8,9].map(b=>`<button class="kk" data-act="hear" data-v="${d},${b}"><b>${d}×${b}=${d*b}</b><span>${YOMI[d][b-1].join(' ')}</span><em>${'★'.repeat(Math.ceil(st(d,b)/2))}</em></button>`).join('')}
 ${next!=null?`<button class="btn" style="width:100%;margin-top:14px" data-act="startNow" data-v="${next}">もんだいに ちょうせん！</button>`:''}</div>`;}
RENDER.table=tableScreen;
function ask(){screen='quiz';micStop();busy=false;const r=S.round;if(r&&r.fix&&!r.list.length)return kiraNext();if(!r||!r.list.length)return finish();const [a,b,rev]=r.list[0],c=crs(r.i);
 // ミックスを クリアしたら えらばずに じぶんで こたえを かく（ごほうび 2ばい）
 Q={a,b,ans:a*b,opts:options(a,b),rev,voice:!!c.voice&&!r.nov,miss:0,kira:!!c.kira,two:c.kira?kiraOpts(a,b):null,pad:!!c.write||!!c.voice&&!!r.nov||!!c.weak&&S.cleared>=7,input:'',ink:[[],[]],read:[null,null],wrong:false};
 if(Q.kira)Q.say=S.stage?line(r.phase?'again':'kira'):line('egg');else Q.say=r.miss[key(a,b)]?line('again'):treOf(key(a,b))&&S.stage?line('treasure'):rev||c.weak?line('review'):r.done===0&&!S.stage?'…（たまごが みている）':S.stage?line('think'):line('egg');
 draw();if(!Q.voice)speak(YOMI[a][b-1][0]);}
function draw(hint=''){const r=S.round,q=Q,ink=q.pad&&!S.pad,tr=q.shown?null:treOf(key(q.a,q.b));app.className=q.kira?'kb':'';app.innerHTML=`<div class="top"><button class="icon" data-act="quit">🏠</button><div class="prog"><b style="width:${r.done/(r.done+r.list.length)*100}%"></b></div><span class="combo">${S.combo>1?'🔥'+S.combo:''}</span><span class="pill">${q.kira&&r.i===-3?'⭐ '+r.pt+'てん':'🪙 '+S.coins}</span></div>
 <div class="quiz"><div class="qpet"><div class="p">${me(q.face||(S.sulk?'angry':'normal'))}</div><div class="say">${esc(q.say)}</div></div>
 <div class="card ${q.kira?(q.shown&&!q.learn?'kc open':'kc'):q.pad||q.voice||tr?'gold':''}">${N&&S.voice&&!q.voice?'<button class="spk" data-act="hearQ">🔊</button>':''}${q.pt?`<div class="pt">+${q.pt}てん！</div>`:''}${q.kira?r.phase&&!q.shown?'<div class="tag">🔥 とっくん タイム</div> ':'':q.shown?'':q.rev||r.miss[key(q.a,q.b)]&&!q.wrong?'<div class="tag">🔁 まちがえた もんだい</div> ':''}${tr?`<div class="tag t">💰 おたから ${tr.v}まい</div>`:''}<div class="q">${q.a}×${q.b}=${q.kira&&!q.shown&&q.ans>9?`<span class="tn">${Math.floor(q.ans/10)}</span>`:''}<u class="${q.kira&&!q.shown?'cov':''}">${q.shown||q.input||'？'}</u></div><div class="y">${q.kira&&!q.shown?'かくれた すうじは どっち？ <button class="peek" data-act="peek">👀 みる</button>':q.voice&&!q.shown?(q.wrong?YOMI[q.a][q.b-1].join(' '):'✨ ごほうび 2ばい！ こえで こたえよう'):q.pad&&!q.shown?(q.wrong?YOMI[q.a][q.b-1].join(' '):'✨ ごほうび 2ばい！ じぶんで '+(ink?'かこう':'うとう')):YOMI[q.a][q.b-1][0]+(q.shown?' '+YOMI[q.a][q.b-1][1]:'…')}</div>${hint}</div>
 ${q.learn?`<div class="rev"><p><b>よーく みて、こえに だして おぼえよう！</b></p><button class="btn b" data-act="hearFact">🔊 もういちど きく</button><button class="btn" data-act="cover">🙈 おぼえた！ かくす</button></div>`:q.reveal?`<div class="rev">${q.heard?`<p>「${esc(q.heard)}」って きこえたよ</p>`:''}<p><b>おなじ こたえを いえたかな？</b></p><button class="btn g" data-act="revealed" data-v="1">⭕ いえた！</button><button class="btn w" data-act="revealed" data-v="0">まだ むずかしい</button></div>`:q.voice?`<div class="mic"><button class="micb" data-act="mic">🎤</button><p></p></div><div class="vb"><button class="era seeb" data-act="reveal" style="${q.miss?'':'display:none'}">👀 こたえを みる</button><button class="era" data-act="toWrite">✏️ かいて こたえる</button></div>`:q.kira?`<div class="anss">${q.two.map(d=>`<button class="ans ${q.shown&&d===q.ans%10?'ok':''}" data-act="ans" data-v="${d}">${d}</button>`).join('')}</div>`:ink?`<div class="ink">${['十のくらい','一のくらい'].map((n,i)=>`<div><small>${n}</small><canvas data-i="${i}"></canvas><button class="era" data-act="erase" data-v="${i}">けす</button></div>`).join('')}</div><div class="inkb"><button class="btn w" data-act="padmode">🔢 ボタン</button><button class="btn" data-act="inkok">これで OK！</button></div>`
 :q.pad?`<div class="keys">${[1,2,3,4,5,6,7,8,9,0].map(n=>`<button class="key" data-act="num" data-v="${n}">${n}</button>`).join('')}<button class="key" data-act="num" data-v="x">←</button><button class="key go" data-act="num" data-v="ok">OK</button></div><button class="era" style="margin-top:10px" data-act="padmode">✏️ ゆびで かく</button>`
 :`<div class="anss">${q.opts.map(o=>`<button class="ans ${q.shown&&o===q.ans?'ok':(q.ng||[]).includes(o)?'ng':''}" data-act="ans" data-v="${o}">${o}</button>`).join('')}</div>`}</div>`;
 q.box=ink?[...document.querySelectorAll('.ink canvas')].map((cv,i)=>writeBox(cv,q.ink[i],v=>{q.read[i]=v;showInk();})):null;if(ink&&!q.shown)showInk();if(q.voice)micUI();}
// よみとった すうじを しきの ところに だす
function showInk(){const u=$('.q u');if(!u||Q.shown)return;const [t,o]=Q.read;u.textContent=t==null&&o==null?'？':(t??'')+''+(o??'＿');}
function hintHTML(){const {a,b,ans}=Q;const col=`<span>${'<i></i>'.repeat(a)}</span>`;return `<div class="hint"><div class="dots">${col.repeat(b)}</div>${b>1?`${a}×${b-1}=${a*(b-1)} に ${a}を たすと <b>${ans}</b>`:`${a}が 1つで <b>${a}</b>`}<br>「${YOMI[a][b-1].join(' ')}」</div>`;}
async function answer(v){if(busy)return;if(Q.kira)return kiraAnswer(v);micStop();const q=Q,r=S.round,k=key(q.a,q.b);
 if(v===q.ans){busy=true;const again=r.miss[k];let coin=1;
  let beat=false,got=0;
  if(S.stage)S.hunger=drop(S.hunger,.7,10);if(!q.wrong){beat=record(q.a,q.b,true);r.done++;if(!again){if(!q.rev)r.first++;S.combo++;S.best=Math.max(S.best,S.combo);if(S.combo===5)wish('combo');coin=(3+(S.combo>=5?2:S.combo>=3?1:0))*(q.pad||q.voice?2:1)+(genki()?1:0);}else coin=2;
   const t=treOf(k);if(t){t.done=true;coin+=t.v;r.tre=(r.tre||0)+1;got=t.v;wish('tre');}
   r.list.shift();wish('q');if(beat){if(fact(q.a,q.b).wd!==today())coin+=5;r.beat=(r.beat||0)+1;}
   // まちがえた もんだいは 1かい できても、すこし あとに もういちど だす
   else if(again===1&&fact(q.a,q.b).r>0){r.miss[k]=2;r.list.splice(Math.min(4,r.list.length),0,[q.a,q.b,q.rev]);}}
  else{r.miss[k]=1;r.list.shift();r.list.splice(Math.min(2,r.list.length),0,[q.a,q.b,q.rev]);}
  S.coins+=coin;r.coin+=coin;if(!q.wrong)S.exp+=1;S.mood=clamp(S.mood+1,0,100);save();
  q.shown=q.ans;q.face=S.sulk?'angry':'happy';q.say=q.wrong?S.sulk?line('sulk'):'おぼえたね！ また あとで でるよ':cured?line('cured'):got&&S.stage?line('got'):beat&&S.stage?line('beat'):S.stage?(S.combo>=3?line('combo',{c:S.combo}):line('right')):'ぴくっ！ ことこと…！';
  draw();sfx(got?'fan':S.combo>=3?'coin':'ok');fx(got?['🪙','💰','✨']:['🪙','✨'],got?18:4+Math.min(S.combo,8),.5,.5);if(got)toast(`おたから 🪙+${got}！`);$('.qpet .p').classList.add(S.stage?'jump':'wig');sayFact(q.a,q.b);
  await wait(S.voice&&N?2300:1200);if(screen==='quiz'&&Q===q)ask();
 }else{missed();sfx('ng');S.combo=0;if(!q.wrong){record(q.a,q.b,false);const t=treOf(k);if(t&&!t.half){t.half=true;t.v=Math.ceil(t.v/2);}}q.wrong=true;r.miss[k]=1;save();q.ng=[...(q.ng||[]),v];q.input='';q.ink=[[],[]];q.read=[null,null];q.miss=0;q.mic='';q.msg='';q.say=S.sulk?line('sulk'):S.stage?line('wrong'):'…ころん（だいじょうぶ！）';draw(hintHTML());$('.card').classList.add('shake');sayFact(q.a,q.b);}}
async function finish(){const r=S.round,c=crs(r.i),ok=r.first>=c.pass,perfect=!Object.keys(r.miss).length;
 const isNew=ok&&r.i===S.cleared;if(isNew){S.cleared++;S.open=Math.min(COURSES.length-1,S.cleared);}
 const vi=r.i-100,vnew=!!c.voice&&ok&&!r.nov&&!S.vclear[vi];if(vnew)S.vclear[vi]=today();
 S.round=null;S.rounds++;wish('round');const f=pick(perfect?['cake','melon','omurice','icecream']:['onigiri','apple','strawberry','donut']);
 const g=give({coin:(perfect?20:10)+(c.write||c.voice?10:0)+(vnew?30:0),food:f,n:1,mood:5});sfx('fan');fx(['🎉','✨','⭐'],20);screen='result';
 app.innerHTML='';
 const fin=isNew&&r.i===COURSES.length-1;
 await dlg({pet:me(S.sulk?'normal':'happy'),t:perfect?'ぜんもん せいかい！！':ok?'クリア！':'よく がんばったね！',html:`<div class="stars">${'⭐'.repeat(perfect?3:ok?2:1)}</div><p>${r.total}もんちゅう ${r.first}もん いっぱつ せいかい！${isNew?`<br><b>${fin?'ぜんぶの コースを クリアしたよ！':'「'+COURSES[S.open].name+'」が あいたよ！'}</b>`:vnew?`<br><b>🎤 こえの ${c.name} マスター！</b>`:ok?'':c.voice?'<br>また こえに だして いってみよう！':'<br>もう1かい やると つぎへ すすめるかも！'}</p>${r.tre?`<p>💰 おたからを ${r.tre}こ みつけた！${treLeft().length?`（あと ${treLeft().length}こ）`:''}</p>`:''}${r.beat?`<p>👾 にがてを ${r.beat}こ やっつけた！</p>`:''}${owed().length?`<p style="font-size:15px">のこりの にがて：${owed().slice(0,4).map(([a,b])=>a+'×'+b).join('、')}${owed().length>4?' など':''}<br>つぎも でてくるよ！</p>`:''}<p style="margin:0">もんだいで 🪙${r.coin} ゲット！ さらに…</p>${g}`,c:['つぎへ']});
 bub='';goHome(true);}

/* ---------- キラキラ おもいだし ---------- */
// 1かいでも といたことの ある 九九から だす。にがて・まだ キラキラに なっていない ものほど でやすい
const kpool=()=>DANS.flatMap(a=>[1,2,3,4,5,6,7,8,9].filter(b=>S.facts[key(a,b)]).map(b=>[a,b]));
// 一のくらいの 2たく。まちがいの ほうは となりの 九九の 一のくらいから えらぶ
function kiraOpts(a,b){const o=a*b%10,c=[a*(b+1),a*(b-1),(a+1)*b,(a-1)*b].map(x=>x%10).filter(x=>x!==o);return shuffle([o,pick(c)]);}
const KMAX=3,kiraN=(a,b)=>S.kira[key(a,b)]||0;
function kpick(n){const pool=kpool().map(([a,b])=>{const f=fact(a,b);return [a,b,6-f.s+(f.r||0)*4+(KMAX-kiraN(a,b))*2];}),o=[];
 while(o.length<n&&pool.length){let r=Math.random()*pool.reduce((s,p)=>s+p[2],0),i=0;while(i<pool.length-1&&(r-=pool[i][2])>0)i++;o.push(pool.splice(i,1)[0].slice(0,2));}return shuffle(o);}
// おもいだせなかった：こたえを みせて、おぼえたら また かくす。あとの とっくんで 2かい おもいだせたら おわり
function kiraMiss(peek){const q=Q,r=S.round,k=key(q.a,q.b);if(!peek)missed();sfx(peek?'tap':'ng');S.combo=0;
 if(!q.wrong){record(q.a,q.b,false);r.miss[k]=1;const t=treOf(k);if(t&&!t.half){t.half=true;t.v=Math.ceil(t.v/2);}}
 q.wrong=q.learn=true;q.shown=q.ans;q.input='';q.ink=[[],[]];q.read=[null,null];q.say=S.sulk?line('sulk'):peek?'だいじょうぶ！ みて おぼえよう！':S.stage?line('wrong'):'…ころん（だいじょうぶ！）';save();draw(hintHTML());sayFact(q.a,q.b);}
function cover(){if(!Q.learn)return;if(N)N.stop();sfx('tap');Q.learn=false;Q.shown=null;Q.two=kiraOpts(Q.a,Q.b);Q.say=S.stage?'かくしたよ！ おもいだせる？':line('egg');draw();}
// わざと まちがえても とくに ならない：いっぱつ 5まい・10てん いじょう、まちがえたら ぜんぶ あわせても 3まい・6てん
async function kiraAnswer(v){const q=Q,r=S.round,k=key(q.a,q.b);if(q.learn)return;if(v!==q.ans%10)return kiraMiss();
 busy=true;let coin=1,pt=0,got=0,beat=false,card=false;const m=r.miss[k];r.list.shift();if(S.stage)S.hunger=drop(S.hunger,.7,10);
 if(q.wrong)r.fix.push([q.a,q.b]);
 else{beat=record(q.a,q.b,true);S.combo++;S.best=Math.max(S.best,S.combo);if(S.combo===5)wish('combo');wish('q');S.exp+=1;
  if(m){pt=3;if(m===1){r.miss[k]=2;r.fix.push([q.a,q.b]);}else r.done++;}
  else{r.first++;r.done++;coin=5+(genki()?1:0);pt=10+Math.min(5,S.combo-1)*2;if(kiraN(q.a,q.b)<KMAX){S.kira[k]=kiraN(q.a,q.b)+1;card=S.kira[k]===KMAX;if(card)r.got.push(k);}}
  const t=treOf(k);if(t){t.done=true;got=t.v;coin+=got;r.tre++;wish('tre');}if(beat){r.beat++;if(fact(q.a,q.b).wd!==today())coin+=5;}}
 S.coins+=coin;r.coin+=coin;r.pt+=pt;S.mood=clamp(S.mood+1,0,100);save();
 q.shown=q.ans;q.pt=pt;q.face=S.sulk?'angry':'happy';q.say=q.wrong?S.sulk?line('sulk'):'おぼえたね！ あとの とっくんで また でるよ':cured?line('cured'):!S.stage?'ぴくっ！ ことこと…！':beat?line('beat'):line('kiraok');
 draw();sfx(card||got?'fan':'kira');fx(['✨','⭐','🌟','💫'],card?26:q.wrong?5:12+Math.min(S.combo,6)*2,.5,.45);$('.qpet .p').classList.add(S.stage?'jump':'wig');
 if(card)toast(`${q.a}×${q.b}が キラキラカードに なったよ！`);else if(got)toast(`おたから 🪙+${got}！`);sayFact(q.a,q.b);
 await wait(S.voice&&N?2300:1200);if(screen==='quiz'&&Q===q)ask();}
// ひとまわり おわったら、まちがえた もんだいだけを ばらばらに して もういちど（ながくなりすぎないように 5かいまで）
async function kiraNext(){const r=S.round;if(!r.fix.length||r.phase>=5)return kiraFinish();
 r.list=shuffle([...new Set(r.fix.map(x=>x.join('x')))].map(k=>k.split('x').map(Number)));r.fix=[];r.phase++;save();
 if(r.phase===1){busy=true;app.className='kb';app.innerHTML='';sfx('coin');await dlg({big:'🔥',t:'とっくん タイム！',x:`まちがえた ${r.list.length}もんだけ、もういちど おもいだそう！\n2かい おもいだせたら クリアだよ！`,c:['やってみる！']});if(S.round!==r)return;}
 ask();}
async function kiraFinish(){const r=S.round,main=r.i===-3,perfect=r.first===r.total,first=main&&S.kday!==today();if(perfect&&main&&r.total===10)r.pt+=30;
 const best=main&&r.pt>S.kpt;if(best)S.kpt=r.pt;if(main)S.kday=today();S.round=null;S.rounds++;wish('round');wish('kira');
 const g=give({coin:(perfect?15:8)+(first?15:0),food:pick(perfect?['cake','melon','omurice','icecream']:['strawberry','donut','ramen']),n:1,mood:8}),rk=RANKS.find(x=>r.pt>=x[0]);
 screen='result';app.className='kb';app.innerHTML='';sfx('fan');fx(['✨','⭐','🌟','💫','🎉'],perfect?40:26);
 await dlg({pet:me(S.sulk?'normal':'happy'),t:perfect?'ぜんぶ おもいだせた！！':'とっくん かんりょう！',html:`${main?`<div class="score">⭐ ${r.pt}てん</div>${best?'<p class="new">さいこう とくてん こうしん！！</p>':`<p>さいこう ${S.kpt}てん</p>`}<p><b>${rk[1]} ${rk[2]}</b></p>`:''}<p>${r.total}もんちゅう ${r.first}もん いっぱつで おもいだせた！${r.beat?`<br>👾 にがてを ${r.beat}こ やっつけた！`:''}${r.got.length?`<br>🌟 あたらしい キラキラカード ${r.got.length}まい！`:''}</p><p style="margin:0">もんだいで 🪙${r.coin} ゲット！${first?' きょうの ボーナスも！':' さらに…'}</p>${g}`,c:['つぎへ']});
 for(const d of DANS)if(!S.kdan[d]&&[1,2,3,4,5,6,7,8,9].every(b=>kiraN(d,b)>=KMAX)){S.kdan[d]=today();const g=give({coin:50});sfx('fan');fx(['🌟','✨'],30);await dlg({big:'🌟',t:`${d}のだんが ぜんぶ キラキラ！`,x:'キラキラカードを 9まい あつめたよ！',html:g,c:['やったー！']});}
 if(DANS.every(d=>S.kdan[d])&&!S.owned.w_kira){const g=give({goods:'w_kira',coin:100});sfx('grow');fx(['🌟','✨','🎉'],40);await dlg({big:'🌈',t:'キラキラカード コンプリート！！',x:'とくべつな「キラキラの かべ」を プレゼント！\nきせかえで おへやに かざってね！',html:g,c:['すごーい！']});}
 bub='';goHome(true);}

/* ---------- こえで こたえる ---------- */
let micLast=[],micOn='',micHeard='';
function micStop(){if(micOn){micOn='';if(N&&N.listenStop)N.listenStop();}}
function micUI(){const b=$('.micb'),p=$('.mic p');if(!b)return;b.className='micb '+micOn;
 p.textContent=micOn==='on'?(micHeard||'きいてるよ… 「ろくいちが ろく」みたいに いってね'):micOn==='wait'?'ちょっと まってね…':screen==='mic'?micHeard||'マイクを押して、九九を言ってみてください。':Q.shown?'':Q.msg||'マイクを おして、九九を ぜんぶ いってね！';}
async function micTap(){if(busy&&screen==='quiz')return;if(micOn){micStop();return micUI();}
 if(!N||!N.listen)return void toast('この がめんでは マイクを つかえないよ');
 if(!S.micIntro){if(await dlg({big:'🎤',t:'こえで こたえよう！',x:'マイクを つかうよ。\nつぎの がめんで「許可」を えらんでね。\n\n（おうちの方へ：声は端末の中だけで聞き取り、録音は残しません）',c:['わかった！','やめる'],close:true}))return;S.micIntro=true;save();}
 N.stop();micOn='wait';micHeard='';micUI();micLast=[];N.listen(screen==='quiz'&&Q?grammar(Q.a,Q.b):grammarAll());}
window.onVoice=e=>{if(e.t==='denied'){micOn='';micUI();return void dlg({big:'🎤',t:'マイクが つかえないよ',x:'おうちの方へ：Androidの設定 → アプリ → くくもち → 権限 で、マイクを許可してください。',c:['わかった']});}
 if(!micOn)return;
 if(e.t==='ready'){micOn='on';return micUI();}if(e.t==='rms'){const b=$('.micb');if(b)b.style.scale=1+clamp(e.v,0,10)*.018;return;}
 if(e.alts.length)micLast=e.alts;const alts=micLast,test=screen==='mic',h=!alts.length?{}:test?{ok:whichKuku(alts)}:Q&&Q.voice?hear(alts,Q.a,Q.b):{};
 // とちゅうでも あっていれば すぐ 正解。まだなら つづきを きく
 if(e.t==='partial'&&!h.ok){micHeard=h.half?'いいね！ つづけて こたえも いってね':'きいてるよ… もういちど いっても いいよ';return micUI();}
 micStop();if(test){micHeard=h.ok?`「${h.ok[0]}×${h.ok[1]}＝${h.ok[0]*h.ok[1]}」と聞こえました！`:e.t==='err'?'マイクを使えませんでした。ほかのアプリが使っていないか確かめてください。':alts.length?`「${say(alts[0])}」と聞こえました。九九をひとつ、続けて言ってみてください。`:'聞き取れませんでした。もう一度どうぞ。';return micUI();}
 if(screen!=='quiz'||!Q||!Q.voice||busy)return;
 // ききとれない ときは まちがいに しない。1かいめは じどうで ききなおし、2かいめは こたえを みせて じぶんで たしかめる
 S.vlog.push({q:`${Q.a}×${Q.b}`,h:alts.map(say),r:h.ok?h.near?'△':'○':'×'});S.vlog=S.vlog.slice(-20);save();
 if(h.ok)return answer(Q.ans);
 Q.miss++;Q.heard=h.num||'';if(Q.miss>=2)return reveal();
 Q.msg=h.num?`「${h.num}」って きこえたよ。もういちど いってみてね`:h.half?'おしい！ こたえまで つづけて いってね':e.t==='err'?'いま マイクが つかえないみたい':'うまく きこえなかったよ。もういちど いってね！';
 micUI();$('.seeb').style.display='';if(e.t!=='err'){const q=Q;setTimeout(()=>{if(screen==='quiz'&&Q===q&&!micOn&&!busy&&!q.reveal&&!dlgDone&&shown)micTap().then(()=>{if(micOn){micHeard=q.msg;micUI();}});},1100);}};
// こたえを みせて、いえたか じぶんで きめてもらう（とまらずに さきへ すすめる）
function reveal(){if(busy||Q.reveal)return;micStop();Q.reveal=true;Q.shown=Q.ans;Q.say=S.stage?(Q.heard?'ききまちがえちゃったかも… ごめんね！':'こたえは これだよ！'):line('egg');draw();sayFact(Q.a,Q.b);}
function revealed(ok){if(busy||!Q.reveal)return;const q=Q,r=S.round,k=key(q.a,q.b);if(N)N.stop();r.list.shift();
 if(ok){if(calm())toast(line('cured'));r.done++;if(!r.miss[k]&&!q.rev&&!q.wrong)r.first++;const c=3+(genki()?1:0);S.coins+=c;r.coin+=c;S.exp+=1;sfx('ok');fx(['🪙','✨'],5);}
 else{missed();if(!q.wrong)record(q.a,q.b,false);S.combo=0;r.miss[k]=1;const t=treOf(k);if(t&&!t.half){t.half=true;t.v=Math.ceil(t.v/2);}r.list.splice(Math.min(2,r.list.length),0,[q.a,q.b,q.rev]);S.coins+=1;r.coin+=1;toast('だいじょうぶ！ また あとで でるよ');}
 save();ask();}
const say=t=>t.replace(/ /g,'');
RENDER.mic=()=>{micHeard='';app.innerHTML=`<div class="top"><button class="icon" data-act="micBack">🏠</button><h1>聞き取りテスト</h1></div><div class="scroll" style="padding-top:40px"><div class="mic"><button class="micb" data-act="mic">🎤</button><p></p></div><h2>最近の聞き取り</h2><p style="font-size:13px;margin-bottom:8px">問題中に聞こえた言葉です（文字だけ。録音はしていません）。○正解 △答えの部分だけ聞こえて正解 ×聞き取れず</p>${S.vlog.length?S.vlog.slice().reverse().map(v=>`<div class="row"><span class="em">${v.r}</span><span class="x">${v.q}<small>${v.h.length?esc(v.h.join('／')):'（何も聞こえず）'}</small></span></div>`).join(''):'<p>まだありません。</p>'}</div>`;micUI();};

/* ---------- しんけいすいじゃく（6〜9の だんの かがみ） ---------- */
const MN=[6,7,8,9],mpos=i=>[MN[i>>2],MN[i%4]],mirror=i=>(i%4)*4+(i>>2);let memBusy=false,memMsg='';
RENDER.mem=()=>{const g=S.mem||(S.mem={open:[],first:null,miss:0,peek:true}),end=g.open.length===16;
 const card=i=>{const [a,b]=mpos(i),v=a*b,up=g.peek||g.open.includes(i)||g.first===i||(g.show||[]).includes(i),c=a===b?'#fff':PAIRC[v];return `<button class="mc ${up?'up':''} ${a===b?'dia':''} ${g.pop&&g.pop.includes(i)?'pop':''}" data-act="memOpen" data-v="${i}" ${up?`style="background:${c}"`:''}>${up?`<small>${a}×${b}</small><b>${v}</b>`:'<b>？</b>'}</button>`;};
 app.innerHTML=`<div class="top"><button class="icon" data-act="home">🏠</button><h1>しんけいすいじゃく</h1></div><div class="memw"><div class="qpet"><div class="p">${me(end?'happy':'normal')}</div><div class="say">${esc(memMsg||(g.peek?'おなじ いろが かがみみたいに ならんでるよ。よーく みて おぼえてね！':end?'みて！ ななめの せんで おると ぴったり かさなるよ！':'おなじ こたえの カードを 2まい さがしてね！'))}</div></div>
 <div class="mg"><span class="mh">×</span>${MN.map(n=>`<span class="mh">${n}</span>`).join('')}${MN.map((n,r)=>`<span class="mh">${n}</span>`+[0,1,2,3].map(c=>card(r*4+c)).join('')).join('')}${g.peek||end?'<svg class="ml" viewBox="0 0 100 100"><path d="M1,1 L99,99"/></svg>':''}</div>
 <div class="memf">${g.peek?'<button class="btn" data-act="memStart">おぼえた！ はじめる</button>':end?'<button class="btn" data-act="memNew">もう1かい あそぶ</button>':`<span class="pill">まちがい ${g.miss}かい</span><span class="pill">あと ${6-g.open.filter(i=>i%4>i>>2).length}くみ</span>`}</div></div>`;};
function memStart(){Object.assign(S.mem,{peek:false,open:[],first:null,miss:0});memMsg='';save();sfx('tap');go('mem');}
async function memOpen(i){const g=S.mem;if(memBusy||g.peek||g.open.includes(i)||g.first===i)return;const [a,b]=mpos(i),v=a*b;sayFact(a,b);
 if(a===b){g.open.push(i);memMsg=`${a}×${b}は ${v}！ ひとつだけの「かがみカード」だよ`;sfx('coin');g.pop=[i];}
 else if(g.first==null){g.first=i;memMsg=`${a}×${b}は ${v}。もう 1まいの ${v}は どこかな？`;sfx('tap');}
 else{const f=g.first,[x,y]=mpos(f);
  if(mirror(f)===i){g.open.push(f,i);g.first=null;g.pop=[f,i];memMsg=`${x}×${y} と ${a}×${b}は どっちも ${v}！ かがみだね！`;S.coins+=2;sfx('ok');fx(['✨','💗'],8);}
  else{g.miss++;g.first=null;g.show=[f,i];memBusy=true;memMsg=`${x*y}と ${v}… ちがったね。${x}×${y}の かがみは どこかな？`;sfx('ng');go('mem');delete g.show;save();await wait(1700);memBusy=false;if(screen==='mem'&&S.mem===g)go('mem');return;}}
 const end=g.open.length===16;if(!end||g.paid){save();go('mem');delete g.pop;return;}
 // ごほうびは さきに セーブする。1にち 3かいまでは おおめ
 g.paid=true;S.memWin++;S.memBest=S.memBest==null?g.miss:Math.min(S.memBest,g.miss);S.day.mem=(S.day.mem||0)+1;wish('mem');
 const full=S.day.mem<=3,h=give(full?{coin:g.miss<=2?25:15,exp:3,mood:10}:{coin:4,mood:5});memMsg='';go('mem');delete g.pop;save();memBusy=true;await wait(1500);memBusy=false;if(screen!=='mem')return;
 sfx('fan');fx(['🎉','✨','🪞'],18);await dlg({pet:me('happy'),t:'ぜんぶ そろった！',html:`<div class="stars">${'⭐'.repeat(g.miss<=1?3:g.miss<=4?2:1)}</div><p>まちがい ${g.miss}かい（さいこう ${S.memBest}かい）</p>${h}`,c:['かがみの えを みる']});}

/* ---------- ごはん・おみせ・きせかえ ---------- */
RENDER.food=()=>{const have=Object.keys(FOODS).filter(k=>S.foods[k]);
 app.innerHTML=`<div class="top"><button class="icon" data-act="home">🏠</button><h1>ごはん</h1><span class="pill">🪙 ${S.coins}</span></div><div class="show petbox0"><div class="petbox" style="bottom:0;width:168px">${me(baseFace())}</div></div><div class="bars">${bar('おなか',S.hunger,'#ffa640','wide')}</div><div class="scroll">
 <h2>もっている ごはん（タップで あげる）</h2>${have.length?`<div class="grid">${have.map(k=>`<button class="tile" data-act="feed" data-v="${k}"><em>${FOODS[k].e}</em>${FOODS[k].n}<br><span class="price on">×${S.foods[k]}</span></button>`).join('')}</div>`:'<p>からっぽ だよ。もんだいを とくか、かってこよう！</p>'}
 <h2>かう</h2><div class="grid">${Object.keys(FOODS).filter(k=>!FOODS[k].gift).sort((a,b)=>FOODS[a].p-FOODS[b].p).map(k=>`<button class="tile" data-act="buyFood" data-v="${k}"><em>${FOODS[k].e}</em>${FOODS[k].n}<br><span class="price ${S.coins<FOODS[k].p?'no':''}">🪙${FOODS[k].p}</span></button>`).join('')}
 ${S.stage>=4?`<button class="tile" data-act="morph"><em>🌟</em>へんしんキャンディ<br><span class="price ${S.coins<200?'no':''}">🪙200</span></button>`:''}</div></div>`;};
function feed(k){if(!S.stage)return toast('たまごは まだ たべられないよ。もんだいを といて かえそう！');
 if(S.hunger>=96){sfx('ng');return toast(`「${line('full')}」`);}
 const f=FOODS[k],fav=S.fav===k;S.foods[k]--;S.hunger=clamp(S.hunger+f.h,0,100);S.mood=clamp(S.mood+(fav?15:6),0,100);S.exp+=f.x+(fav?3:0);S.fed[f.k]++;const found=fav&&!S.favKnown;if(fav)S.favKnown=true;wish('feed');save();
 const y=$('.scroll').scrollTop;go('food');$('.scroll').scrollTop=y;setFace('eat','jump',1400);sfx('eat');fx([f.e,'💗'],8,.5,.22);toast(`「${line(fav?'fav':'eat')}」`);
 if(found)setTimeout(()=>dlg({big:f.e,t:'だいこうぶつを はっけん！',x:`${S.name}の いちばん すきな たべものは ${f.n}だった！`,html:give({coin:20}),c:['おぼえておくね！']}),1500);}
let shopTab='wear';
const TABS={wear:['きせかえ',['head','face','neck']],room:['おへや',['wall','rug','left','right','deco']]};
RENDER.shop=()=>{const ids=Object.keys(GOODS).filter(k=>!GOODS[k].gift&&TABS[shopTab][1].includes(GOODS[k].slot)).sort((a,b)=>(GOODS[a].need||0)-(GOODS[b].need||0)||GOODS[a].p-GOODS[b].p);
 app.innerHTML=`<div class="top"><button class="icon" data-act="home">🏠</button><h1>おみせ</h1><span class="pill">🪙 ${S.coins}</span></div><div class="tabs"><button class="${shopTab==='wear'?'on':''}" data-act="tab" data-v="wear">きせかえ</button><button class="${shopTab==='room'?'on':''}" data-act="tab" data-v="room">おへや</button><button data-act="go" data-v="food">ごはん</button></div>
 <div class="scroll" style="padding-top:14px"><div class="grid">${ids.map(k=>{const g=GOODS[k],u=unlocked(k);return `<button class="tile" data-act="buy" data-v="${k}">${u?icon(k):'<em>🔒</em>'}${u?g.n:'ひみつの グッズ'}<br><span class="price ${S.owned[k]?'on':!u||S.coins<g.p?'no':''}">${S.owned[k]?'もってる':u?'🪙'+g.p:`${COURSES[g.need-1].name.replace(' ','<br>')}<br>クリアで あく`}</span></button>`;}).join('')}</div></div>`;};
async function buy(k){const g=GOODS[k];if(!unlocked(k))return toast(`「${COURSES[g.need-1].name}」を クリアしてね！`);if(S.owned[k])return toast('もう もってるよ！ きせかえで つかってね');
 const prev=WEAR[k]&&S.stage?me('happy',{wear:Object.assign({},S.wear,{[g.slot]:k})}):null;
 if(S.coins<g.p)return dlg({pet:prev,big:g.e||'🛍️',t:g.n,x:`あと 🪙${g.p-S.coins}まい！\nもんだいを といて ためよう！`,c:['わかった！']});
 const i=await dlg({pet:prev,big:g.e||'🛍️',t:`${g.n}を かう？`,x:`🪙${g.p} つかうよ`,c:['かう！','やめる'],close:true});if(i)return;
 S.coins-=g.p;S.owned[k]=1;if(WEAR[k]){S.wear[g.slot]=k;bub=line('wear');}else{S.room[g.slot]=k;bub=pick(['わあ！ おへやが すてきに なった！','あたらしい グッズだ〜！']);}save();sfx('coin');fx(['✨','🎀','💗'],14);if(screen==='shop'){const y=$('.scroll').scrollTop;go('shop');$('.scroll').scrollTop=y;}toast(S.stage?'さっそく つかってみたよ！':'かったよ！ たのしみだね');}
RENDER.dress=()=>{const own=Object.keys(GOODS).filter(k=>S.owned[k]);
 app.innerHTML=`<div class="top"><button class="icon" data-act="home">🏠</button><h1>きせかえ・もようがえ</h1></div><div class="show">${me('happy')}</div><div class="scroll">${own.length?Object.keys(SLOTN).map(s=>{const l=own.filter(k=>GOODS[k].slot===s);if(!l.length)return '';const cur=(WEAR[l[0]]?S.wear:S.room)[s];return `<h2>${SLOTN[s]}</h2><div class="grid">${l.map(k=>`<button class="tile" data-act="use" data-v="${k}">${icon(k)}${GOODS[k].n}<br><span class="price ${cur===k?'on':''}">${cur===k?'つかってる':'つかう'}</span></button>`).join('')}</div>`;}).join(''):'<p style="text-align:center;padding:20px 0">まだ グッズが ないよ。<br>コインを ためて おみせで かおう！</p><button class="btn" style="width:100%" data-act="go" data-v="shop">おみせに いく</button>'}</div>`;};
function use(k){const g=GOODS[k],o=WEAR[k]?S.wear:S.room;if(o[g.slot]===k)delete o[g.slot];else{o[g.slot]=k;if(S.stage)toast(`「${line('wear')}」`);}save();sfx('pet');const y=$('.scroll').scrollTop;go('dress');$('.scroll').scrollTop=y;}
RENDER.book=()=>{const cnt=EVENTS.filter(e=>S.album[e.id]).length;app.innerHTML=`<div class="top"><button class="icon" data-act="home">🏠</button><h1>ずかん</h1></div><div class="scroll">
 <h2>${esc(S.name)}の せいちょう</h2><div class="grid">${[1,2,3].map(i=>`<div class="tile">${S.stage>=i?petSVG({stage:i,color:S.color}):'<em>❔</em>'}${S.stage>=i?STAGEN[i]:'？？？'}</div>`).join('')}${Object.keys(FORMS).map(f=>`<div class="tile">${S.forms[f]?petSVG({stage:4,form:f,color:S.color}):'<em>❔</em>'}${S.forms[f]?FORMS[f].n:'<small>'+FORMS[f].d+'</small>'}</div>`).join('')}</div>
 <div class="row" style="margin-top:12px"><span class="em">${S.favKnown?FOODS[S.fav].e:'❓'}</span><span class="x">だいこうぶつ：${S.favKnown?FOODS[S.fav].n:'まだ わからない'}</span></div>
 ${friendBook()}
 <h2>九九メダル</h2><div class="grid">${DANS.map(d=>`<button class="tile" data-act="table" data-v="${d}"><em>${S.medals[d]?GOODS['medal'+d].e:'⚪'}</em>${d}のだん<br>★${[1,2,3,4,5,6,7,8,9].filter(b=>st(d,b)>=3).length}/9</button>`).join('')}</div>
 <h2>たからもの（${Object.keys(S.gems).length}/${GEMS.length}）</h2><p style="font-size:14px;margin-bottom:8px">たからさがしで おたからを ぜんぶ みつけると、1こ もらえるよ！</p><div class="grid">${GEMS.map((g,i)=>`<div class="tile"><em>${S.gems[i]?g[0]:'❔'}</em>${S.gems[i]?g[1]:'？？？'}</div>`).join('')}</div>
 <h2>キラキラカード（${DANS.reduce((n,a)=>n+[1,2,3,4,5,6,7,8,9].filter(b=>kiraN(a,b)>=KMAX).length,0)}/27）</h2><p style="font-size:14px;margin-bottom:8px">「キラキラ おもいだし」で 3かい いっぱつで おもいだせたら ひかるよ！</p><div class="kcs">${DANS.flatMap(a=>[1,2,3,4,5,6,7,8,9].map(b=>{const n=kiraN(a,b);return `<div class="${n>=KMAX?'on':''}"><b>${a}×${b}</b>${n>=KMAX?a*b:'★'.repeat(n)+'☆'.repeat(KMAX-n)}</div>`;})).join('')}</div>
 <h2>おもいで（${cnt}/${EVENTS.length}）</h2><div class="grid">${EVENTS.map(e=>`<div class="tile"><em>${S.album[e.id]?e.e:'❔'}</em>${S.album[e.id]?e.t:'？？？'}</div>`).join('')}</div>
 <div class="row" style="margin-top:12px"><span class="em">📅</span><span class="x">スタンプ ${S.stamps}こ<small>あと ${7-S.stamps%7}こで スペシャル プレゼント！</small></span></div><div class="row"><span class="em">🔥</span><span class="x">さいこう れんぞく せいかい：${S.best}</span></div><div class="row"><span class="em">🃏</span><span class="x">しんけいすいじゃく クリア：${S.memWin}かい</span></div></div>`;};

/* ---------- おうちの ひと ---------- */
RENDER.parent=()=>{const d=S.log[today()]||{c:0,w:0},opt=(k,l)=>`<button class="row" data-act="opt" data-v="${k}"><span class="x">${l}</span><span class="price ${S[k]?'on':'no'}">${k==='rest'?(S.rest?S.rest+'分':'なし'):S[k]?'オン':'オフ'}</span></button>`;
 app.innerHTML=`<div class="top"><button class="icon" data-act="home">🏠</button><h1>おうちの方へ</h1></div><div class="scroll"><h2>今日の記録</h2><div class="row"><span class="x">正解 ${d.c}問 ／ 間違い ${d.w}問<small>あそんだ時間 約${Math.round(S.day.sec/60)}分 ・ 記録のある日数 ${Object.keys(S.log).length}日</small></span></div>
 <h2>覚え具合</h2>${DANS.map(a=>`<div style="margin-bottom:8px"><div class="stat">${[1,2,3,4,5,6,7,8,9].map(b=>{const f=S.facts[key(a,b)];return `<div class="${f?f.s>=3?'m3':f.s?'m2':'m1':''}">${a}×${b}<br>${f?Math.round(f.c/(f.c+f.w)*100)+'%':'–'}</div>`;}).join('')}</div></div>`).join('')}<p style="font-size:13px">間違えた問題は、正解を重ねて覚えるまで繰り返し出題します。${owed().length?`<br><b>いま繰り返し中：${owed().map(([a,b])=>a+'×'+b).join('、')}</b>`:''}<br>「たからさがし」は苦手な問題ほどコインが多い出題です。コインの合計は決まっているので、わざと間違えても得はしません。<br>「キラキラ おもいだし」は答えの一の位だけを隠し、2択で選ぶ練習です。間違えた問題だけを最後にもう一度出します。<br>3回以上続けて間違えると、キャラクターがふきげんになり「ごきげん」が下がります。答えを見ずに1問正解すると元に戻ります。<br>緑：覚えた　黄：もう少し　橙：苦手　灰：まだ（数字は正答率）</p>
 <h2>設定</h2>${opt('sound','効果音')}${opt('voice','九九の読み上げ')}${opt('rest','休憩をすすめる間隔')}<button class="row" data-act="micTest"><span class="x">声の聞き取りテスト<small>「こえで こたえる」が使えるか確かめます</small></span><span class="em">🎤</span></button><p style="font-size:13px;margin-bottom:8px">声は端末の中だけで聞き取ります。外に送ることも、録音を残すこともありません。<br>「九九の うた」を開いたときだけ、インターネットでYouTubeの動画を再生します（通信量がかかり、広告が出ることがあります）。</p>${N&&!N.canSpeak()?'<p style="font-size:13px">この端末に日本語の読み上げ音声が見つかりません。Android の設定で「テキスト読み上げ」の日本語音声を入れると使えます。</p>':''}
 <h2>セーブデータ</h2><p style="font-size:14px;margin-bottom:10px">1問ごとに自動で保存されます。アプリの更新でも消えませんが、アンインストールすると消えることがあります。</p><button class="row" data-act="reset"><span class="x">最初からやり直す</span><span class="em">🗑️</span></button></div>`;};
async function parentGate(){if(await gate())go('parent');}
async function gate(){const a=12+rnd(8),b=3+rnd(6),ans=a*b,o=shuffle([ans,ans+a,ans-b,ans+10]);const i=await dlg({big:'🔑',t:'おうちの方へ',x:`${a} × ${b} ＝ ？`,c:[...o.map(String),'もどる'],close:true});return o[i]===ans;}
async function reset(){if(await dlg({big:'⚠️',t:'本当に消しますか？',x:`${S.name}とのデータがすべて消え、元に戻せません。`,c:['やめる','次へ'],close:false})!==1)return;
 if(await dlg({big:'⚠️',t:'最後の確認です',c:['やめる','すべて消す']})!==1)return;if(N)N.clear();else localStorage.removeItem('kukumochi');S=null;boot();}
async function wishes(){newDay();await dlg({big:'📋',t:'きょうの おねがい',html:S.day.wish.map(w=>`<div class="row"><span class="em">${w.done?'✅':'⬜'}</span><span class="x">${WISHES[w.k].n}<small>${Math.min(w.c,WISHES[w.k].g)}/${WISHES[w.k].g}</small></span><span class="price">🪙${WISHES[w.k].r}</span></div>`).join(''),c:['とじる'],close:true});}

/* ---------- はじめて ---------- */
let NB=null;
RENDER.intro=()=>{NB=NB||{color:'pink',name:''};app.innerHTML=`<div class="scroll" style="text-align:center;border-radius:0;padding-top:26px"><h1 style="font-size:36px;color:var(--pink);font-weight:900">くくもち</h1><p>ふしぎな たまごを みつけたよ！<br>どの たまごを そだてる？</p>
 <div class="eggs">${Object.keys(PAL).map(c=>`<button class="${NB.color===c?'on':''}" data-act="egg" data-v="${c}">${eggSVG(c)}</button>`).join('')}</div><p style="margin-bottom:8px">なまえを つけてね</p><input class="name" maxlength="8" placeholder="なまえ" value="${esc(NB.name)}">
 <div class="gain" style="margin:14px 0 20px">${['もちまる','ぷにこ','しろたま','ころもち'].map(n=>`<button class="pill" style="border:3px solid #f6b8cb" data-act="nm" data-v="${n}">${n}</button>`).join('')}</div><button class="btn" style="width:100%" data-act="begin">そだてる！</button></div>`;
 $('.name').oninput=e=>NB.name=e.target.value;};
async function begin(){const n=NB.name.trim();if(!n)return toast('なまえを つけてね！');const f=fresh();S=Object.assign(f,{name:n,color:NB.color});newDay();S.stamps=1;S.stampDay=today();NB=null;save();go('home');
 await dlg({pet:me(),t:`${n}の たまごだ！`,x:'九九の もんだいを とくと、\nたまごが かえるよ。\nまずは 6のだんから！',c:['やってみる！']});play();}
function play(){if(S.round)return ask();if(!S.rounds)return tableIntro(0);go('course');}
function tableIntro(i){screen='table';tableScreen(COURSES[i].dan[0],i);}

/* ---------- そうさ ---------- */
let reading=0;
const ACT={dlg:v=>dlgDone&&dlgDone(+v),go:v=>go(v),home:()=>{micStop();bub='';memMsg='';goHome();},play,
 pet(){if(!S.stage){sfx('pet');setBub(line('egg'));setFace('normal','wig');return;}if(!S.sulk)S.mood=clamp(S.mood+2,0,100);wish('pet');save();sfx('pet');if(S.sulk){setBub(line('sulkpet'));setFace('angry','wig');return;}setBub(line('pet'));setFace('happy',pick(['jump','wig']));fx(['💗','💕'],5,.5,.5);},
 start(v){const c=crs(+v);if(!c.weak&&S.cleared<=v&&c.order&&!S.facts[key(c.dan[0],1)])tableIntro(+v);else start(+v);},startNow:v=>start(+v),
 locked:()=>toast('まえの もんだいを クリアしてね！'),table:v=>{screen='table';tableScreen(+v);},
 hear(v){reading++;const [a,b]=v.split(',').map(Number);sfx('tap');sayFact(a,b);},
 async readAll(v){const id=++reading;for(let b=1;b<10;b++){if(id!==reading||screen!=='table')return;const e=document.querySelectorAll('.kk')[b-1];e.style.outline='4px solid var(--yel)';e.scrollIntoView({block:'nearest',behavior:'smooth'});sayFact(+v,b);await wait(2300);e.style.outline='';}},
 ans:v=>answer(+v),hearQ:()=>speak(YOMI[Q.a][Q.b-1][0]),peek(){if(!busy&&!Q.learn)kiraMiss(true);},cover,hearFact:()=>sayFact(Q.a,Q.b),quit:()=>{micStop();save();bub='つづきは いつでも できるよ！';goHome();},
 vlocked:v=>toast(`「${COURSES[v-1].name}」を クリアしてね！`),mic:micTap,reveal,revealed:v=>revealed(v==='1'),micTest(){go('mic');},
 toWrite(){if(busy)return;micStop();S.round.nov=true;Q.voice=false;Q.pad=true;save();draw(Q.wrong?hintHTML():'');},
 erase(v){if(!busy)Q.box[v].clear();},padmode(){if(busy)return;S.pad=!S.pad;Q.input='';Q.ink=[[],[]];Q.read=[null,null];save();draw(Q.wrong?hintHTML():'');},
 inkok(){if(busy)return;Q.box.forEach(b=>b.read());const [t,o]=Q.read;if(o==null)return toast(t==null?'マスに こたえを かいてね！':'一のくらいも かいてね！');if(t==='?'||o==='?')return toast('よめなかった… もういちど おおきく かいてね');answer((t||0)*10+o);},
 memOpen:v=>memOpen(+v),memStart,memNew:()=>{S.mem=null;go('mem');},
 num(v){if(busy)return;sfx('tap');if(v==='ok'){if(Q.input)answer(+Q.input);return;}Q.input=v==='x'?Q.input.slice(0,-1):(Q.input+v).slice(0,2);$('.q u').textContent=Q.input||'？';},
 feed,buyFood(k){const f=FOODS[k];if(S.coins<f.p)return toast(`コインが あと ${f.p-S.coins}まい たりないよ！`);S.coins-=f.p;S.foods[k]=(S.foods[k]||0)+1;save();sfx('coin');const y=$('.scroll').scrollTop;go('food');$('.scroll').scrollTop=y;toast(f.n+'を かったよ！');},
 async morph(){if(S.coins<200)return toast('🪙200まい ためてね！');const fs=Object.keys(FORMS),nx=fs.find(f=>!S.forms[f])||fs[(fs.indexOf(S.form)+1)%3];if(await dlg({big:'🌟',t:'へんしん する？',x:'🪙200 つかって べつの すがたに なるよ。まえの すがたも ずかんに のこるよ！',c:['へんしん！','やめる'],close:true}))return;S.coins-=200;S.form=nx;S.forms[nx]=1;save();sfx('grow');fx(['🌟','✨'],24);await dlg({pet:me('happy'),t:`${FORMS[nx].n}に へんしん！`,c:['かわいい！']});go('food');},
 song(v){if(!N||!N.song)return toast('この がめんでは うたを ながせないよ');N.stop();save();N.song(+v);},
 async friend(){if(flowing)return;flowing=true;try{await friendTalk();}finally{flowing=false;}},buy,use,tab:v=>{shopTab=v;go('shop');},wishes,parentGate,reset,
 micBack(){micStop();go('parent');},
 async opt(k){if(k==='rest')S.rest={0:15,15:20,20:30,30:0}[S.rest]??20;else S[k]=!S[k];save();const y=$('.scroll').scrollTop;go('parent');$('.scroll').scrollTop=y;},
 egg:v=>{NB.color=v;go('intro');},nm:v=>{NB.name=v;go('intro');},begin,exit:()=>{save();if(N)N.exit();}};
document.addEventListener('click',e=>{const t=e.target.closest('[data-act]');if(!t)return;if($('#modal').firstChild&&!t.closest('#modal'))return;const a=t.dataset.act;if(['dlg','go','home','play','tab','start','startNow','table'].includes(a)){sfx('tap');}if(a!=='hear'&&a!=='readAll')reading++;ACT[a](t.dataset.v);});
// Androidの もどるボタン。true=ゲームが しょりした
window.onBack=()=>{if(dlgDone){if(dlgDone.close)dlgDone($('#modal').querySelectorAll('.btn').length-1);return true;}if(!S||screen==='home'||screen==='intro'||screen==='night')return false;if(screen==='quiz')ACT.quit();else ACT.home();return true;};
let shown=Date.now();
window.onPauseGame=()=>{if(micOn==='on'){micOn='';micUI();}if(S){save();if(N)N.stop();}shown=0;};
window.onResumeGame=()=>{shown=Date.now();if(S&&S.name){tick();if(screen==='home'&&!dlgDone&&!flowing){daily();}}};
document.addEventListener('visibilitychange',()=>{if(!N)document.hidden?onPauseGame():onResumeGame();});
setInterval(()=>{if(S&&S.name&&shown&&!document.hidden){newDay();S.day.sec+=10;if(S.stage&&screen!=='night'){S.hunger=drop(S.hunger,.1,10);S.mood=drop(S.mood,.08,30);}if(S.day.sec%60===0)save();}},10000);
async function daily(h=0){if(flowing)return;flowing=true;try{
 if(S.stampDay!==today()){S.stampDay=today();S.stamps++;const sp=S.stamps%7===0,g=give(sp?{coin:80,food:'cake',n:2}:{coin:10,food:'apple',n:1});sfx('fan');fx(['🎉','✨'],14);
  await dlg({pet:me('happy'),t:sp?'スペシャル プレゼント！':`スタンプ ${S.stamps}こめ！`,x:S.stage?'「きてくれて うれしい！ プレゼントだよ」':'きょうも きてくれて ありがとう！',html:g,c:['ありがとう！']});}
 else if(h>=3&&S.stage)await dlg({pet:me('happy'),t:'おかえり！',x:`「まってたよ！ おるすばん してたら これ みつけたの」`,html:give({coin:5+rnd(8)}),c:['ただいま！']});
 await growth();await medals();await chest();await visitCheck();}finally{flowing=false;}if(screen==='home')go('home');}
function boot(){S=readSave();if(!S)return go('intro');const h=tick();save();go('home');daily(h);}
boot();
