#!/bin/bash
# فحص التطبيق على المحاكي: تثبيت، فتح، روابط، ودخول تجريبي واستعمال فعلي عبر Chrome DevTools
OUT=out; mkdir -p $OUT
shot(){ adb exec-out screencap -p > $OUT/$1.png; }
log(){ echo "$@" | tee -a $OUT/report.txt; }
log "== device: Android $(adb shell getprop ro.build.version.release | tr -d '\r') · $(adb shell getprop ro.product.model | tr -d '\r')"
log "== chrome: $(adb shell dumpsys package com.android.chrome | grep -m1 versionName | tr -d '\r ')"
# بدون شاشة الترحيب مال Chrome (أول تشغيل) حتى الفحص يكون تلقائي
adb shell am set-debug-app --persistent com.android.chrome
adb shell 'echo "_ --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'
adb shell am force-stop com.android.chrome
log "== install: $(adb install -r app/mucom50.apk 2>&1 | tail -1)"
log "== package: $(adb shell dumpsys package com.mucom50.app | grep -m1 versionName | tr -d '\r ')"
adb shell pm verify-app-links --re-verify com.mucom50.app; sleep 8
# تشغيل بارد + وقت الفتح
log "== cold start: $(adb shell am start -W -n com.mucom50.app/com.google.androidbrowserhelper.trusted.LauncherActivity | grep -E 'TotalTime|Status' | tr -d '\r' | tr '\n' ' ')"
sleep 2; shot 01-splash
sleep 14; shot 02-opened
adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb pull -q /sdcard/ui.xml $OUT/02-ui.xml >/dev/null 2>&1
log "== foreground: $(adb shell dumpsys activity activities | grep -m2 -E 'topResumedActivity|mResumedActivity' | tr -d '\r' | sed 's/^ *//' | tr '\n' ' ')"
log "== url bar visible: $(grep -c -E 'url_bar|title_url|location_bar|toolbar' $OUT/02-ui.xml 2>/dev/null)"
log "== app links:"; adb shell pm get-app-links com.mucom50.app | tr -d '\r' | tee -a $OUT/report.txt
adb forward tcp:9222 localabstract:chrome_devtools_remote
python3 .github/scripts/android_cdp.py $OUT 2>&1 | tee -a $OUT/report.txt
# رابط المنصة من برّا (مثلاً من التلكرام): لازم ينفتح بالتطبيق
adb shell am force-stop com.mucom50.app
log "== deep link resolves to: $(adb shell am start -W -a android.intent.action.VIEW -d 'https://mucom50.github.io/' | grep -E 'Activity|Status' | tr -d '\r' | tr '\n' ' ')"
sleep 10; shot 30-deeplink
# بدون إنترنت
adb shell am force-stop com.mucom50.app; adb shell svc wifi disable; adb shell svc data disable; sleep 3
adb shell monkey -p com.mucom50.app -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 15; shot 31-offline
adb shell svc wifi enable; adb shell svc data enable
log "== done"
exit 0
