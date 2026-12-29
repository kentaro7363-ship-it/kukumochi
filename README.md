# くくもち

九九の 6・7・8 のだんを、もちもちの生き物を育てながら覚える Android アプリです（Android 8.0 以上）。

## インストール

**[📱 最新版をダウンロード（APK）](https://github.com/kentaro7363-ship-it/kukumochi/releases/latest/download/kukumochi.apk)**

Android の携帯でタップし、ダウンロードしたファイルを開くとインストールできます。初回だけ「この提供元のアプリを許可」が必要です。

### 自動で更新したいとき（Obtainium）

1. [Obtainium](https://github.com/ImranR98/Obtainium/releases) を入れる
2. 携帯で **[Obtainium に追加](https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/kentaro7363-ship-it/kukumochi)** をタップする（または `https://github.com/kentaro7363-ship-it/kukumochi` を「アプリを追加」に貼る）

更新しても、育てたキャラクターはそのまま残ります。

## 主な内容

- 6・7・8 のだんを順番 → バラバラ → ミックス → 手書き、の順に出題。間違えた問題は覚えるまで繰り返す
- 「キラキラ おもいだし」：答えの一の位だけを隠し、2 択で選ぶ。順番はばらばらで、間違えた問題だけを最後の「とっくん タイム」でもう一度出す。得点・最高記録・27 枚のキラキラカードつき。間違えた問題のコインは一発正解より必ず少ない
- 6〜9 のだんの神経衰弱（7×9 と 9×7 が斜めの線をはさんで鏡のように並ぶ）
- 声で九九を言って答えるコース。「ろくは／ろくわ」「し／よん」「しち／なな」「はっさん／はちさん」などの読み方の違いは `voice.js` で吸収する。2 回聞き取れなければ答えを見せ、言えたかを自分で確かめて先へ進む
- 苦手な問題ほどコインが多い「たからさがし」（朝と午後3時に更新）。1回のコインの合計は一定なので、わざと間違えても得をしない
- 5種類のおともだち（`friends.js`）がときどき遊びに来る（朝7時〜夜9時、3時間以上あけて、1時間いる）。問題の出しっこやおやつで仲よくなると部屋の飾りがもらえる
- 3回以上続けて間違えると、ふきげんになって「ごきげん」が下がる。答えを見ずに1問正解すると元に戻る
- おなかとごきげんは起きている時間だけ減り、留守番中は一定より下がらない

## しくみ

- 手書き数字の読み取り（`write.js` / `model.js`）は端末内だけで動く小さな CNN。重みは MNIST と合成した筆跡で学習
- ゲーム本体は `app/src/main/assets/`（HTML / CSS / JavaScript）。通信はしない（`setBlockNetworkLoads`）
- 「九九の うた」（`SongActivity` / `song.js`）だけがインターネットを使う。YouTube の公式プレーヤーで、結花乃さんの「[９９のうた](https://www.youtube.com/watch?v=fGqy08M9cGQ)」の 6・7・8 のだんの部分を流す。曲はアプリに入れていない
- 声の聞き取りは、アプリに入れた [Vosk](https://alphacephei.com/vosk/) で行う。言い方を「いまの問題の九九」と「1〜81 の数」だけに絞っているので、ふつうの文章には変わらない（`voice.js` の `grammar`）。子どもの高い声が通るよう、雑音を減らし、高さを変えた 3 通りで聞く（`Ears.java`）
- 声は端末の中だけで聞き取り、外へ送らない。録音も保存しない
- セーブデータは端末内のみ（SharedPreferences）に1問ごとに保存
- `app/build.gradle` の `versionCode` と `versionName` を上げ、`KEYSTORE_FILE` と `KEYSTORE_PASSWORD` を指定して `./gradlew assembleRelease` → APK を `dist/kukumochi-<versionName>.apk` に置いて `main` に push すると、GitHub Actions がエミュレーターで確認してから Releases に公開

フォントは [M PLUS Rounded 1c](https://github.com/coz-m/MPLUS_FONTS)（SIL Open Font License 1.1、`rounded-OFL.txt`）の文字を絞ったものです。文字を増やすときは再作成が必要です（ない文字は端末のフォントで表示されます）。

## 使っているもの

- [vosk-android](https://github.com/alphacep/vosk-api)（Apache License 2.0）
- 音声モデル `vosk-model-small-ja-0.22`（Apache License 2.0、Alpha Cephei）。`app/src/main/assets/vosk` に置く。九九だけの文法で使うので、一般の文章用の `graph/Gr.fst` は外してある
