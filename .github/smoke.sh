#!/bin/bash
# 1.0.0 で遊び始める → 新しい版に更新 → 続きから始まるかを確認
set -ex
P=com.kukumochi.app
adb install dist/kukumochi-1.0.0.apk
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
if adb logcat -d --pid=$(adb shell pidof $P) | grep -A5 -E "Process: $P|chromium.*Uncaught"; then exit 1; fi
set +x; for f in s1 s3; do echo "PNG $f $(base64 -w0 $f.png)"; done
