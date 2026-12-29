'use strict';
// こえの こたえあわせ。音声認識（Vosk）には「いまの もんだいの よみかた」と「1〜81の 数」だけを おしえて、
// ふつうの 文章には ならないように する。もどってくる「ろく わ し じゅう はち」を 記号の ならびに なおして くらべる。
const VA={1:['いん','いち'],2:['に'],3:['さん'],4:['し','よん'],5:['ご'],6:['ろく'],7:['しち','なな'],8:['はち'],9:['く','きゅう']};
const VB={...VA,1:['いち が','いち'],8:['は','わ','はち']};
// よみかたが かわる 九九（ろっく・はっさん・はっぱ・はっく・さざん は「さん さん」で とどく）
const VX={'3x8':['さん ぱ'],'6x9':['ろっ く'],'8x3':['はっ さん'],'8x8':['はっ ぱ'],'8x9':['はっ く']};
const VT={2:['に'],3:['さん'],4:['し','よん'],5:['ご'],6:['ろく'],7:['しち','なな'],8:['はち']};
const SYM={'いん':'1','いち':'1','に':'2','さん':'3','し':'4','よん':'4','ご':'5','ろく':'6','ろっ':'6','しち':'7','なな':'7','はち':'8','はっ':'8','く':'9','きゅう':'9','は':'h','わ':'h','ぱ':'h','じゅう':'T','が':''};
const sayQ=(a,b)=>[...(VX[a+'x'+b]||[]),...VA[a].flatMap(x=>VB[b].map(y=>x+' '+y))];
const sayN=n=>{const t=Math.floor(n/10),o=n%10,T=t===0?['']:t===1?['じゅう']:VT[t].map(x=>x+' じゅう');return T.flatMap(x=>(o?VA[o].filter(y=>y!=='いん'):['']).map(y=>(x+' '+y).trim()));};
const VNUM=Array.from({length:81},(_,i)=>sayN(i+1)).flat();
// その もんだいの よみを おもく する。べつの こたえも いれておくので、まちがえて いえば べつの 数に きこえる
const grammar=(a,b)=>JSON.stringify([...VNUM,...sayQ(a,b).flatMap(q=>[q,...Array(20).fill(sayN(a*b).map(z=>q+' '+z)).flat(),...[1,2,3,4,5,6,7,8,9].flatMap(c=>sayN(a*c).map(z=>q+' '+z))]),...sayQ(b,a).flatMap(q=>sayN(a*b).map(z=>q+' '+z))]);
// ききとりテスト用：1〜9の だん ぜんぶ
const grammarAll=()=>JSON.stringify([...VNUM,...KK.flatMap(([a,b])=>sayQ(a,b).flatMap(q=>sayN(a*b).map(z=>q+' '+z)))]);
const KK=[1,2,3,4,5,6,7,8,9].flatMap(a=>[1,2,3,4,5,6,7,8,9].map(b=>[a,b]));
// 「はち」が「わ し」に きこえることが ある
const symbols=t=>t.split(' ').map(w=>SYM[w]||'').join('').replace(/h4$/,'8');
const numSym=n=>(n>=20?Math.floor(n/10):'')+(n>=10?'T':'')+(n%10||'');
const qSym=(a,b)=>b===8?[a+'h',a+'8']:[''+a+b];
const symNum=s=>{const m=/([2-9]?)(T)([1-9]?)$|(?:^|[h1-9])([1-9])$/.exec(s);return !m?null:m[2]?(+m[1]||1)*10+(+m[3]||0):+m[4];};
// {ok} せいかい（near は しきが あいまい） / {num} べつの 数に きこえた / {half} もんだいだけ / {} わからない
function hear(alts,a,b){const z=numSym(a*b),S=alts.map(symbols),Q=[...qSym(a,b),...qSym(b,a)];
 // ×1の だんは こたえが しきの はじめと おなじなので、しきも いえたときだけ
 if(S.some(s=>s===z&&a*b>9||Q.some(q=>s.endsWith(q+z))))return {ok:true};
 // しきが うまく きこえなくても、さいごの こたえが はっきり していれば 正解（18と48を まちがえないよう 20いじょうだけ）
 if(a*b>=20&&S.some(s=>s.endsWith(z)))return {ok:true,near:true};
 if(S.some(s=>Q.some(q=>s.endsWith(q))))return {half:true};
 for(const s of S){const n=symNum(s);if(n&&(n>9||s.length>2))return {num:n};}
 return {};}
// どの 九九に きこえたか
function whichKuku(alts){return KK.find(([a,b])=>alts.some(t=>qSym(a,b).some(q=>symbols(t).endsWith(q+numSym(a*b)))));}
