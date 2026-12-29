#!/bin/bash
# 1.5.0 で遊び始める → 新しい版に更新 → 続きから始まるかを確認
set -ex
P=com.kukumochi.app
adb install dist/kukumochi-1.5.0.apk
ui() { adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb shell cat /sdcard/u.xml; }
tap() { # 文字が出るまで待ってタップ
  for i in $(seq 15); do
    B=$(ui | grep -o "text=\"$1\"[^>]*bounds=\"[^\"]*\"" | head -1 | sed 's/.*bounds="\[\([0-9]*\),\([0-9]*\)\]\[\([0-9]*\),\([0-9]*\)\]"/\1 \2 \3 \4/') || true
    if [ -n "$B" ]; then set -- $B; adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); return 0; fi
    sleep 2
  done; ui; adb logcat -d | tail -80; return 1; }
adb shell am start -W -n $P/.MainActivity
sleep 8; adb exec-out screencap -p > s1.png
tap 'ぷにこ'; sleep 1; tap 'そだてる！'; tap 'やってみる！'
sleep 1; adb exec-out screencap -p > s2.png
adb shell am force-stop $P
adb install -r "$1"
adb shell am start -W -n $P/.MainActivity
sleep 5; adb exec-out screencap -p > s3.png
OK=; for i in 1 2 3 4 5; do U=$(ui || true); if grep -q 'ぷにこ' <<<"$U" && grep -q 'たまごが かえるまで' <<<"$U"; then OK=1; break; fi; sleep 2; done
[ -n "$OK" ] || { echo '続きから始まりません'; exit 1; }; echo SAVE_OK
# 九九のうた：別の画面で開いて、落ちずにもどれること（YouTube 側の都合で止まることがあるので、再生の成否は記録だけ）
tap '九九の もんだいを とく！'; sleep 1; tap '[^"]*うたで おぼえる'; sleep 25
adb exec-out screencap -p > s5.png; adb shell dumpsys activity activities | grep -m1 'ResumedActivity.*SongActivity'
adb logcat -d | grep -iE 'chromium.*(CONSOLE|error)' | tail -10 || true
tap '[^"]*8のだん'; sleep 12; adb exec-out screencap -p > s6.png
adb shell input keyevent BACK; sleep 2; adb shell dumpsys activity activities | grep -m1 'ResumedActivity.*MainActivity'
adb shell input keyevent BACK; sleep 2
# 声の聞き取りテスト画面：マイクを押すと録音と聞き取りが始まり、落ちないこと
adb shell pm grant $P android.permission.RECORD_AUDIO
tap '⚙️'; sleep 2
Q=$(ui | grep -oE '[0-9]+ × [0-9]+ ＝' | head -1); set -- $Q; tap "$(($1*$3))"
sleep 1; for i in 1 2 3 4; do adb shell input swipe 160 500 160 150 200; done; sleep 1
tap '声の聞き取りテスト[^"]*'; sleep 2; tap '&#127908;'; sleep 1; tap 'わかった！'; sleep 2; adb exec-out screencap -p > s4.png
# 何も言わないと 7 秒で録音が終わり、モデルを読みこんで聞き取った結果が出る
U=; for i in $(seq 12); do sleep 3; U=$(ui || true); if grep -qE '聞き取れませんでした|と聞こえました' <<<"$U"; then break; fi; done
grep -oE '聞き取れませんでした|と聞こえました|マイクを使えませんでした' <<<"$U" || { adb logcat -d | grep -iE 'voice|vosk|jna' | tail -40; exit 1; }; adb shell pidof $P
if adb logcat -d --pid=$(adb shell pidof $P) | grep -A5 -E "Process: $P|chromium.*Uncaught"; then exit 1; fi
set +x; for f in s1 s3 s4 s5 s6; do echo "PNG $f $(base64 -w0 $f.png)"; done
# 子ども風に高くした合成音声を、Android の上で聞き取れること（署名が違うので入れ直す）
set -x; adb uninstall $P
adb install app/build/outputs/apk/debug/app-debug.apk
adb install app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
adb shell am instrument -w $P.test/androidx.test.runner.AndroidJUnitRunner | tee ears.txt
grep -q '^OK (' ears.txt || { adb logcat -d | grep -iE 'vosk|jna' | tail -40; exit 1; }
