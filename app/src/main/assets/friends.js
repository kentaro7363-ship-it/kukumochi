'use strict';
// ときどき あそびに くる おともだち（オリジナルの 5ひき）。
// fav：だいすきな たべもの、gift：なかよしハート GIFT_AT こで もらえる へやの かざり
const FRIENDS={
 popo:{n:'ぽぽ',d:'げんきな ひよこ',b:'#fff0a3',s:'#ffd34e',l:'#8a6414',fav:'onigiri',gift:'g_popo',
  hi:'ぴよっ！ はしって きちゃった！',talk:['ぴよぴよ！ {n}と かけっこ したいな！','6のだん、ぴよっと おぼえちゃおう！','いつか おおきな はねで そらを とぶんだ！','{n}って ぷにぷにで きもちいいね！'],yum:'つぶつぶ おいしい ぴよ〜！'},
 mokota:{n:'もこた',d:'のんびりやの くま',b:'#e9c39c',s:'#fbe6cc',l:'#74462a',fav:'pancake',gift:'g_mokota',
  hi:'のそのそ… やっと ついたよ〜',talk:['ゆっくりで いいんだよ〜。ぼくも ゆっくり おぼえたよ','もりで おひるね すると きもちいいよ〜','{n}と いっしょに ひなたぼっこ したいな〜','はちみつの においが する… きの せいかな？'],yum:'ふわふわ〜 しあわせ〜'},
 tsururu:{n:'つるる',d:'おしゃれな ペンギン',b:'#7f9fe0',s:'#ffffff',l:'#2f3f7a',fav:'icecream',gift:'g_tsururu',
  hi:'つるーっと すべって きました！',talk:['こおりの うえなら だれにも まけません！','7のだんは むずかしいけど、いえると かっこいいですよ！','{n}の おへや、とっても すてきですね！','さむい ひは みんなで くっつくと あったかいですよ'],yum:'ひんやり さいこうです！'},
 mikepon:{n:'みけぽん',d:'きまぐれな みけねこ',b:'#fffaf0',s:'#f5a65b',l:'#6b4a3a',fav:'sushi',gift:'g_mikepon',
  hi:'ひまだから きてあげたにゃ',talk:['べ、べつに さみしかった わけじゃ ないにゃ！','ここの ひなた、なかなか いいにゃ','{n}の しっぽ、つい おいかけたく なるにゃ','まちがえても へいきにゃ。ねこも きから おちるにゃ'],yum:'うみゃい！ …べ、べつに ふつうにゃ'},
 keromin:{n:'けろみん',d:'うたが すきな かえる',b:'#b5e48c',s:'#e9f9d2',l:'#3f6f25',fav:'grape',gift:'g_keromin',
  hi:'けろけろ〜♪ うたいに きたよ〜♪',talk:['8のだんの うた、いっしょに うたお〜♪','あめの ひは おさんぽ びよりだよ〜♪','{n}と デュエット したいな〜♪','けろけろ、けろくが 54〜♪ …なんちゃって！'],yum:'あま〜い♪ うたいたく なっちゃう〜♪'}};
const GIFT_AT=5,HMAX=10,STAY=60*6e4,GAP=3*36e5;
Object.assign(GOODS,{
 g_popo:{e:'🍀',n:'ぽぽの よつば',slot:'deco',gift:true},
 g_mokota:{e:'🍯',n:'もこたの はちみつ',slot:'left',gift:true},
 g_tsururu:{e:'⛄',n:'つるるの ゆきだるま',slot:'right',gift:true},
 g_mikepon:{e:'🐾',n:'みけぽんの あしあと',slot:'deco',gift:true},
 g_keromin:{e:'☔',n:'けろみんの かさ',slot:'left',gift:true}});

function friendSVG(id,face='normal'){const f=FRIENDS[id],st=`stroke="${f.l}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`,k='#33232e';
 const two=(fn)=>fn(-1)+fn(1),X=(s,d)=>100+s*d;let back='',on='',nose='',front='',ey=118,ex=25;
 const foot=c=>two(s=>`<ellipse cx="${X(s,27)}" cy="181" rx="16" ry="8" fill="${c}" ${st}/>`);
 const arm=c=>two(s=>`<ellipse cx="${X(s,54)}" cy="146" rx="10" ry="17" transform="rotate(${s*-26} ${X(s,54)} 146)" fill="${c}" ${st}/>`);
 const belly=`<ellipse cx="100" cy="154" rx="33" ry="24" fill="${f.s}"/>`;
 const smile=y=>`<path d="M91,${y} Q95.500,${y+6} 100,${y} Q104.500,${y+6} 109,${y}" fill="none" stroke="${k}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`;
 if(id==='popo'){back=foot('#ff9f45');on=two(s=>`<path d="M${X(s,52)},128 C${X(s,78)},126 ${X(s,80)},150 ${X(s,54)},156Z" fill="${f.s}" ${st}/>`);nose=`<path d="M88,130 Q100,120 112,130 Q100,144 88,130Z" fill="#ff9f45" stroke="#b5601a" stroke-width="3" stroke-linejoin="round"/>`;
  front=`<path d="M100,70 C92,60 82,58 80,48 C92,46 98,54 100,60 C100,48 106,40 116,40 C118,54 108,60 100,70Z" fill="${f.s}" ${st}/>`;}
 if(id==='mokota'){back=foot(f.b)+two(s=>`<circle cx="${X(s,42)}" cy="82" r="18" fill="${f.b}" ${st}/><circle cx="${X(s,42)}" cy="83" r="8" fill="${f.s}"/>`);on=belly+arm(f.b);nose=`<ellipse cx="100" cy="132" rx="17" ry="12" fill="${f.s}"/><ellipse cx="100" cy="127" rx="6" ry="4.500" fill="${k}"/>`+smile(133);
  front=`<path d="M58,152 C80,166 120,166 142,152 L141,163 C120,176 80,176 59,163Z" fill="#6cc48a" stroke="#2f7a4c" stroke-width="3" stroke-linejoin="round"/>`;}
 if(id==='tsururu'){back=foot('#ff9f45');on=`<path d="M100,96 C112,84 144,92 142,126 C146,160 128,176 100,176 C72,176 54,160 58,126 C56,92 88,84 100,96Z" fill="${f.s}"/>`+arm(f.b);nose=`<path d="M90,130 Q100,124 110,130 Q100,140 90,130Z" fill="#ffb84d" stroke="#b5601a" stroke-width="3" stroke-linejoin="round"/>`;
  front=`<g transform="translate(100,153) scale(.72)">${WEAR.bowtie.replace(/#5a74e0/,'#f0476d').replace('#2f3f86','#a32242')}</g>`;}
 if(id==='mikepon'){back=foot(f.b)+`<path d="M146,168 C184,170 184,132 170,122" fill="none" stroke="${f.l}" stroke-width="18" stroke-linecap="round"/><path d="M146,168 C184,170 184,132 170,122" fill="none" stroke="${f.s}" stroke-width="10" stroke-linecap="round"/>`+two(s=>`<path d="M${X(s,52)},104 L${X(s,50)},58 L${X(s,16)},80Z" fill="${s<0?f.s:'#6b5a55'}" ${st}/><path d="M${X(s,45)},88 L${X(s,44)},70 L${X(s,29)},81Z" fill="#ffb3c7"/>`);
  on=`<path d="M44,116 C46,90 62,76 84,73 C88,92 72,108 44,116Z" fill="${f.s}"/><path d="M116,73 C138,76 154,90 156,116 C132,110 114,92 116,73Z" fill="#6b5a55"/>`+arm(f.b);nose=`<path d="M95,126 L105,126 L100,131Z" fill="#ff8fa8" stroke="#ff8fa8" stroke-width="3" stroke-linejoin="round"/>`+smile(133)+two(s=>`<path d="M${X(s,44)},130 L${X(s,64)},126 M${X(s,44)},137 L${X(s,64)},139" stroke="${f.l}" stroke-width="2.500" stroke-linecap="round"/>`);
  front=`<g transform="translate(100,154) scale(.8)">${WEAR.bell}</g>`;}
 if(id==='keromin'){ey=88;ex=30;back=foot(f.b);on=belly+arm(f.b)+two(s=>`<circle cx="${X(s,30)}" cy="86" r="20" fill="${f.b}" ${st}/><circle cx="${X(s,30)}" cy="88" r="14" fill="#fff"/>`);nose=`<path d="M76,122 Q100,142 124,122" fill="none" stroke="${k}" stroke-width="4" stroke-linecap="round"/>`;
  front=`<g transform="translate(134,64) scale(.9)">${bloom(0,0,13,'#ff9dbd')}</g>`;}
 const eye=face==='happy'?two(s=>`<path d="M${X(s,ex)-8},${ey+3} Q${X(s,ex)},${ey-9} ${X(s,ex)+8},${ey+3}" fill="none" stroke="${k}" stroke-width="4.500" stroke-linecap="round"/>`)
  :two(s=>`<g class="eye"><ellipse cx="${X(s,ex)}" cy="${ey}" rx="7.500" ry="9.500" fill="${k}"/><circle cx="${X(s,ex)+2.500}" cy="${ey-4}" r="3.300" fill="#fff"/></g>`);
 const cheek=two(s=>`<ellipse cx="${X(s,39)}" cy="${id==='keromin'?122:132}" rx="8" ry="5" fill="#ff7f9f" opacity=".6"/>`);
 return `<svg viewBox="0 0 200 200" class="pet"><ellipse cx="100" cy="188" rx="54" ry="7" fill="#0002"/><g class="body">${back}<path d="M100,70 C140,70 160,96 160,132 C160,170 136,182 100,182 C64,182 40,170 40,132 C40,96 60,70 100,70Z" fill="${f.b}" ${st}/>${on}${cheek}${eye}${nose}${front}</g></svg>`;}

const frOf=id=>S.fr[id]||(S.fr[id]={v:0,h:0,fav:false});
const hearts=n=>'❤️'.repeat(Math.floor(n/2))+(n%2?'💗':'')||'🤍';
const vis=()=>S.vis&&FRIENDS[S.vis.id]?S.vis:null;
// かえる じかんに なったら ひとことを かえす
function visitEnd(){const v=vis();if(!v||Date.now()<v.until&&v.until-Date.now()<=STAY)return '';S.vis=null;S.visT=Date.now();save();return `${FRIENDS[v.id].n}は おうちに かえったよ。また きてね〜！`;}
// あさ7じ〜よる9じ、まえの おきゃくさんから 3じかん あいたら、ときどき くる。3かい つづけて こなかったら つぎは かならず くる
async function visitCheck(){const h=new Date().getHours(),now=Date.now();
 if(!S.stage||vis()||h<7||h>=21||S.visT<=now&&now-S.visT<GAP)return false;
 if(S.visMiss<3&&Math.random()>.35){S.visMiss++;save();return false;}
 const ids=Object.keys(FRIENDS),nw=ids.filter(i=>!S.fr[i]),old=ids.filter(i=>S.fr[i]&&i!==S.visLast);
 const id=pick(nw.length&&(!old.length||Math.random()<.7)?nw:old),f=FRIENDS[id],first=!S.fr[id];
 S.visMiss=0;S.visLast=id;S.visT=now;S.vis={id,until:now+STAY,quiz:false,snack:false};frOf(id).v++;S.mood=clamp(S.mood+10,0,100);save();
 go('home');sfx('fan');
 await dlg({pet:friendSVG(id,'happy'),t:`ピンポーン！ ${f.n}が あそびに きたよ！`,x:`「${f.hi}」${first?`\n\nはじめての おともだち！\n${f.d}の ${f.n}だよ。`:''}`,c:['いらっしゃい！']});
 await friendUp(1);if(screen==='home')go('home');return true;}
async function friendUp(n){const id=S.vis.id,f=FRIENDS[id],r=frOf(id),was=r.h;r.h=Math.min(HMAX,was+n);save();
 if(was<GIFT_AT&&r.h>=GIFT_AT){const g=give({goods:f.gift});sfx('grow');fx(['💗','✨','🎁'],20);await dlg({pet:friendSVG(id,'happy'),t:`${f.n}と なかよしに なった！`,x:`${f.n}から プレゼントが とどいたよ！\nきせかえで おへやに かざれるよ。`,html:g,c:['ありがとう！']});}
 if(was<HMAX&&r.h>=HMAX){const g=give({coin:50,food:f.fav,n:1});sfx('grow');fx(['💗','✨','🎉'],24);await dlg({pet:friendSVG(id,'happy'),t:`${f.n}と だいしんゆう！`,x:'ハートが ぜんぶ たまったよ！',html:g,c:['やったー！']});}}
async function friendTalk(){if(!vis())return;const id=vis().id,f=FRIENDS[id],say=()=>pick(f.talk).replace(/\{n\}/g,S.name);let x=say();sfx('pet');
 while(vis()){const v=S.vis,acts=[['おしゃべり','talk']];if(!v.snack)acts.unshift(['🍪 おやつを あげる','snack']);if(!v.quiz)acts.unshift(['❓ もんだい だしっこ（3もん）','quiz']);acts.push(['またね','']);
  const a=(acts[await dlg({pet:friendSVG(id),t:f.n,x:`「${x}」`,html:`<div class="hearts">${hearts(frOf(id).h)}</div>`,c:acts.map(c=>c[0]),close:true})]||[])[1];
  if(!a)break;if(a==='talk'){x=say();sfx('pet');}
  if(a==='quiz')x=await friendQuiz(id);if(a==='snack')x=await friendSnack(id)||x;}
 if(screen==='home')go('home');}
// にがてな ものから 3もん。まちがえても ごほうびは ある
async function friendQuiz(id){const f=FRIENDS[id],w={};Object.keys(S.facts).forEach(k=>w[k]=weakness(k));
 const ks=shuffle(Object.keys(w).sort((a,b)=>w[b]-w[a]).slice(0,8)).slice(0,3).map(k=>k.split('x').map(Number));let ok=0;
 for(const q of ks)if(await quickQuiz(q,friendSVG(id)))ok++;
 S.vis.quiz=true;const g=give({coin:3+ok*3,exp:3});sfx('fan');fx(['✨','💗'],14);
 await dlg({pet:friendSVG(id,'happy'),t:ok===ks.length?'ぜんぶ せいかい！':`${ok}もん せいかい！`,x:`「${ok===ks.length?'すごい すごい！':'たのしかった！'} また やろうね！」\n${f.n}との ハートが ふえたよ！`,html:g,c:['やったー！']});
 await friendUp(1);return 'さっきの もんだい、たのしかったね！';}
async function friendSnack(id){const f=FRIENDS[id],l=Object.keys(FOODS).filter(k=>S.foods[k]>0);
 if(!l.length){await dlg({big:'🍽️',t:'あげられる ものが ないよ',x:'「ごはん」の おみせで かってこよう！',c:['わかった！'],close:true});return '';}
 const i=await dlg({t:`${f.n}に なにを あげる？`,html:`<div class="grid">${l.map((k,i)=>`<button class="tile" data-act="dlg" data-v="${i+1}"><em>${FOODS[k].e}</em>${FOODS[k].n}<br>×${S.foods[k]}</button>`).join('')}</div>`,c:['やめる'],close:true});
 if(!i)return '';const k=l[i-1],love=k===f.fav;if(!--S.foods[k])delete S.foods[k];S.vis.snack=true;if(love)frOf(id).fav=true;save();sfx('eat');fx([FOODS[k].e,'💗'],12);
 await dlg({pet:friendSVG(id,'happy'),t:love?'だいこうぶつだ！！':'もぐもぐ… おいしい！',x:`「${love?f.yum:'ごちそうさま！ ありがとう！'}」\n${love?'ハートが 2こぶん ふえたよ！':'ハートが ふえたよ！ だいこうぶつは なにかな？'}`,c:['よかったね！']});
 await friendUp(love?2:1);return love?f.yum:'おなか いっぱい！ ありがとう！';}
const friendBook=()=>{const ids=Object.keys(FRIENDS);return `<h2>おともだち（${ids.filter(i=>S.fr[i]).length}/${ids.length}）</h2><p style="font-size:14px;margin-bottom:8px">ときどき あそびに くるよ。なかよく なると プレゼントが もらえるよ！</p><div class="grid">${ids.map(i=>{const r=S.fr[i];return r?`<div class="tile">${friendSVG(i)}${FRIENDS[i].n}<br><small>${hearts(r.h)}<br>すき：${r.fav?FOODS[FRIENDS[i].fav].e:'❓'}</small></div>`:'<div class="tile"><em>❔</em>？？？</div>';}).join('')}</div>`;};
