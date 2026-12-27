'use strict';
// こえの こたえあわせ。音声認識の文字（かな・漢字・数字まじり）を、数の ならび（1〜9 と T=十）に なおして くらべる。
// 「ろくは しじゅうはち」「ろくわ よんじゅうはち」「六八四十八」「68 48」は どれも 6 8 4 T 8 になる
const VOX={
 1:'いち いっ いん 一 壱 位置 市',2:'に にん にー 二 弐 荷 2',3:'さん ざん 三 山 産 散 参 サン',4:'し しー よん よ 四 市 氏 死 士 詩 師 視 使 誌',5:'ご ごー 五 後 語 碁 伍',
 6:'ろく ろっ ろ 六 録 陸 緑',7:'しち なな ひち しっ 七 質 奈々',8:'はち はっ はー は ぱ っぱ ば わ わー 八 蜂 鉢 発 葉 歯 派 羽 覇 和 輪 把 波',9:'く くー くう きゅう きゅ 九 句 区 苦 球 急 久 玖',
 T:'じゅう じゅー じゅ じゅっ 十 拾 中 重 銃 住 従 充 獣 柔'};
const VSKIP='が は わ の って です だよ だ よ ね かける かけ いこーる えっと えーと えと うーんと うーん んー えー あ あの ー っ は、'.split(' ');
const VMULTI={'白':[8,9],'始終':[4,'T'],'四重':[4,'T'],'碌':[6],'獅子':[4,4],'獅子十':[4,4,'T'],'七夕':null,'ロック':[6,9],'ハッサン':[8,3]};
const VLEX=(()=>{const l=[];for(const k in VOX)for(const w of VOX[k].split(' '))l.push([kana(w),[k==='T'?k:+k]]);for(const k in VMULTI)if(VMULTI[k])l.push([kana(k),VMULTI[k]]);for(const w of VSKIP)l.push([kana(w),[]]);return l;})();
function kana(s){return s.normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).toLowerCase();}
const numTok=v=>v<10?[v]:[...(v>=20?[Math.floor(v/10)]:[]),'T',...(v%10?[v%10]:[])];
// ひとつの 文から ありえる 数の ならびを ぜんぶ つくる
function tokens(text){const s=kana(text).replace(/[\s、。,.!！?？「」・=×x*＊✕✖+-]/g,''),out=new Set();let n=0;
 (function go(i,t){if(n++>20000||t.length>9)return;if(i>=s.length){out.add(t.join(''));return;}
  const d=/^\d{1,2}/.exec(s.slice(i,i+2));if(d)for(let k=1;k<=d[0].length;k++){const v=+d[0].slice(0,k);if(v&&s[i]!=='0')go(i+k,t.concat(numTok(v)));}
  for(const [w,k] of VLEX)if(w&&s.startsWith(w,i))go(i+w.length,t.concat(k));})(0,[]);
 return out;}
function tokNum(t){const m=/^(?:([2-9])?(T))?([1-9])?$/.exec(t);if(!m||!t)return null;return m[2]?(+(m[1]||1))*10+ +(m[3]||0):+m[3];}
// {ok:true} せいかい / {num} べつの 数に きこえた / {half:true} もんだいだけ / {} わからない
function hear(alts,a,b){const ans=numTok(a*b).join(''),q=''+a+b,r=''+b+a,sets=alts.map(tokens);
 if(sets.some(s=>s.has(q+ans)||s.has(r+ans)||s.has(ans)))return {ok:true};
 if(sets.some(s=>s.has(q)))return {half:true};
 for(const s of sets)for(const t of s){const rest=t.startsWith(q)?t.slice(2):null,v=rest&&tokNum(rest);if(v)return {num:v};}
 for(const s of sets)for(const t of s){const v=tokNum(t);if(v&&v!==a&&v!==b)return {num:v};}
 return {};}
