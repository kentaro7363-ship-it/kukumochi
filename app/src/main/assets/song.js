'use strict';
// 九九のうた。YouTube の 公式プレーヤーで、えらんだ だんの ところだけを ながす。
// じかん（びょう）は 作者が 動画の せつめいに のせている もくじの とおり
const VIDEO='fGqy08M9cGQ',PART={6:[118,150],7:[150,186],8:[186,214]};
const $=s=>document.querySelector(s);
let dan=+new URLSearchParams(location.search).get('dan'),player=null,ready=false,loop=false,done=false;
if(!PART[dan])dan=6;
const msg=t=>{$('#msg').textContent=t;};
function show(){$('h1').textContent=`🎵 ${dan}のだんの うた`;
 $('.tabs').innerHTML=Object.keys(PART).map(d=>`<button class="${+d===dan?'on':''}" data-d="${d}">${d}のだん</button>`).join('');
 $('ol').innerHTML=[1,2,3,4,5,6,7,8,9].map(b=>`<li>${dan}×${b}=${dan*b}</li>`).join('');$('#loop').className=loop?'on':'';}
function sing(){done=false;if(!ready)return;msg('');const [startSeconds,endSeconds]=PART[dan];player.loadVideoById({videoId:VIDEO,startSeconds,endSeconds});}
function finished(){if(done)return;done=true;if(loop)return sing();player.pauseVideo();msg('おしまい！ じょうずに うたえたかな？');}
const FAIL={2:'2',5:'5',100:'100',101:'101',150:'150',153:'153'};
window.onYouTubeIframeAPIReady=()=>{const [start,end]=PART[dan];
 player=new YT.Player('p',{host:'https://www.youtube-nocookie.com',videoId:VIDEO,playerVars:{start,end,playsinline:1,rel:0,fs:0,hl:'ja',origin:location.origin},events:{
  onReady(){ready=true;sing();},
  onStateChange(e){if(e.data===YT.PlayerState.PLAYING)msg('');if(e.data===YT.PlayerState.ENDED)finished();},
  onError(e){msg(`うたを ながせなかったよ。おうちの ひとに みせてね。（YouTube エラー ${FAIL[e.data]||e.data}）`);}}});};
// 動画の バーを うごかすと 終わりの じかんが きかなくなるので、じぶんでも みはる
setInterval(()=>{if(ready&&!done&&player.getPlayerState()===1&&player.getCurrentTime()>=PART[dan][1])finished();},400);
$('.tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;dan=+b.dataset.d;show();sing();};
$('#again').onclick=sing;$('#loop').onclick=()=>{loop=!loop;show();};$('#back').onclick=()=>{location.href='kuku:close';};
show();
const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>msg('インターネットに つながっていないみたい。つながる ところで もういちど ひらいてね。');document.head.append(s);
setTimeout(()=>{if(!ready&&player)msg('なかなか つながらないみたい。もうすこし まってね。');},12000);
