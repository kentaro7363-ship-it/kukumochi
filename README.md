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
- 6〜9 のだんの神経衰弱（7×9 と 9×7 が斜めの線をはさんで鏡のように並ぶ）
- 声で九九を言って答えるコース。「ろくは／ろくわ」「し／よん」「しち／なな」「はっさん／はちさん」などの読み方の違いは `voice.js` で吸収する
- 苦手な問題ほどコインが多い「たからさがし」（朝と午後3時に更新）。1回のコインの合計は一定なので、わざと間違えても得をしない
- おなかとごきげんは起きている時間だけ減り、留守番中は一定より下がらない

## しくみ

- 手書き数字の読み取り（`write.js` / `model.js`）は端末内だけで動く小さな CNN。重みは MNIST と合成した筆跡で学習
- ゲーム本体は `app/src/main/assets/`（HTML / CSS / JavaScript、外部通信なし）
- 声の聞き取りは Android の端末内認識器（`createOnDeviceSpeechRecognizer`、Android 12 以上）だけを使う。端末の外に送られうる通常の認識器は、保護者が設定でオンにしたときだけ使う
- セーブデータは端末内のみ（SharedPreferences）に1問ごとに保存
- `app/build.gradle` の `versionCode` と `versionName` を上げ、`KEYSTORE_FILE` と `KEYSTORE_PASSWORD` を指定して `./gradlew assembleRelease` → APK を `dist/kukumochi-<versionName>.apk` に置いて `main` に push すると、GitHub Actions がエミュレーターで確認してから Releases に公開

フォントは [M PLUS Rounded 1c](https://github.com/coz-m/MPLUS_FONTS)（SIL Open Font License 1.1、`rounded-OFL.txt`）の文字を絞ったものです。文字を増やすときは再作成が必要です（ない文字は端末のフォントで表示されます）。
