#!/bin/bash
# فحص التطبيق على المحاكي: تثبيت، فتح، روابط، ودخول تجريبي واستعمال فعلي عبر Chrome DevTools
OUT=out; mkdir -p $OUT
# كل أمر adb إله حد أقصى للوقت (بأندرويد 16 uiautomator ممكن يعلّك للأبد ويوكف كل الفحص)
adb(){ timeout "${ADB_T:-90}" adb "$@"; local rc=$?   # timeout ينفّذ ملف adb الحقيقي (مو الدالة)
  if [ $rc -eq 124 ]; then echo "adb timeout: $*" >> $OUT/adb-timeouts.txt; timeout 20 adb reconnect >/dev/null 2>&1; timeout 60 adb wait-for-device >/dev/null 2>&1; fi
  return $rc; }
shot(){ adb exec-out screencap -p > $OUT/$1.png; }
log(){ echo "$@" | tee -a $OUT/report.txt; }
log "== device: Android $(adb shell getprop ro.build.version.release | tr -d '\r') · $(adb shell getprop ro.product.model | tr -d '\r')"
log "== chrome: $(adb shell dumpsys package com.android.chrome | grep -m1 versionName | tr -d '\r ')"
log "== install: $(adb install -r "${APK:-app/mucom50.apk}" 2>&1 | tail -1)"
log "== package: $(adb shell dumpsys package com.mucom50.app | grep -m1 versionName | tr -d '\r ')"
# 🛡️ فحص الصلاحيات والإعدادات على الجهاز نفسه
DP=$(adb shell dumpsys package com.mucom50.app | tr -d '\r')
log "== requested permissions: $(echo "$DP" | sed -n '/requested permissions:/,/install permissions:/p' | grep -v 'permissions:' | tr -d ' ' | tr '\n' ' ')"
log "== INTERNET permission lines: $(echo "$DP" | grep -c 'android.permission.INTERNET') (expected 0)"
log "== ALLOW_BACKUP flag lines: $(echo "$DP" | grep -c 'ALLOW_BACKUP') (expected 0)"
log "== DEBUGGABLE flag lines: $(echo "$DP" | grep -c 'DEBUGGABLE') (expected 0)"
log "== minSdk/targetSdk: $(echo "$DP" | grep -m1 -oE 'minSdk=[0-9]+ targetSdk=[0-9]+')"
# 🧪 أول فتح على تلفون جديد (Chrome عمره ما انفتح، بدون أي تعديل) — مثل طالب أول مرة
adb shell monkey -p com.mucom50.app -c android.intent.category.LAUNCHER 1 >/dev/null
for t in 5 15 30 45; do sleep $([ $t = 5 ] && echo 5 || echo 15); shot 00-fresh-${t}s; done
log "== fresh first launch top: $(adb shell dumpsys activity activities | grep -m1 topResumedActivity | tr -d '\r' | sed 's/^ *//')"
adb logcat -d -v brief | grep -iE "androidbrowserhelper|TwaLauncher|LauncherActivity|TrustedWeb|cr_FirstRun|FirstRun|cr_CustomTabs|AndroidRuntime" | tail -60 > $OUT/logcat-fresh.txt
adb shell am force-stop com.mucom50.app; adb shell am force-stop com.android.chrome
# بعدها: نوكف شاشة الترحيب حتى باقي الفحص يكون تلقائي
adb shell am set-debug-app --persistent com.android.chrome
adb shell 'echo "_ --disable-fre --no-default-browser-check --no-first-run" > /data/local/tmp/chrome-command-line'
adb shell pm verify-app-links --re-verify com.mucom50.app; sleep 8
# تشغيل بارد + وقت الفتح
log "== cold start: $(ADB_T=60 adb shell am start -W -n com.mucom50.app/com.google.androidbrowserhelper.trusted.LauncherActivity | grep -E 'TotalTime|Status' | tr -d '\r' | tr '\n' ' ')"
sleep 2; shot 01-splash
sleep 14; shot 02-opened
log "== foreground: $(adb shell dumpsys activity activities | grep -m2 -E 'topResumedActivity|mResumedActivity' | tr -d '\r' | sed 's/^ *//' | tr '\n' ' ')"
log "== app links:"; adb shell pm get-app-links com.mucom50.app | tr -d '\r' | tee -a $OUT/report.txt
adb logcat -d -v brief > $OUT/logcat-1.txt
grep -iE "TrustedWebActivity|TwaLauncher|androidbrowserhelper|LauncherActivity|CustomTabs|AndroidRuntime|FATAL|cr_|chromium|SplashScreen|FileProvider" $OUT/logcat-1.txt | tail -120 > $OUT/logcat-twa-1.txt
log "== chrome processes: $(adb shell pidof com.android.chrome | tr -d '\r')"
if ! adb shell pidof com.android.chrome >/dev/null; then
  log "== Chrome not running after launch → warm-up Chrome then relaunch app"
  adb shell am force-stop com.mucom50.app
  adb shell am start -a android.intent.action.VIEW -d about:blank -n com.android.chrome/com.google.android.apps.chrome.Main; sleep 12; shot 02b-chrome-warm
  adb shell am force-stop com.android.chrome; sleep 2
  adb logcat -c
  adb shell monkey -p com.mucom50.app -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 20; shot 02c-relaunch
  adb logcat -d -v brief > $OUT/logcat-2.txt
  grep -iE "TrustedWebActivity|TwaLauncher|androidbrowserhelper|LauncherActivity|CustomTabs|AndroidRuntime|FATAL|cr_|chromium|SplashScreen|FileProvider" $OUT/logcat-2.txt | tail -120 > $OUT/logcat-twa-2.txt
  log "== chrome after relaunch: $(adb shell pidof com.android.chrome | tr -d '\r')"
fi
adb forward tcp:9222 localabstract:chrome_devtools_remote
timeout 900 python3 .github/scripts/android_cdp.py $OUT > $OUT/cdp.txt 2>&1; RC=$?; cat $OUT/cdp.txt | tee -a $OUT/report.txt; [ $RC -eq 0 ] || log "  ❌ فحص المتصفح ما كمل (rc=$RC)"
CR=$(adb logcat -d | grep -A2 "FATAL EXCEPTION" | grep -c "Process: com.mucom50.app")
[ "$CR" = "0" ] && log "  ✅ التطبيق ما طفى ولا مرة (crashes=0)" || log "  ❌ التطبيق طفى $CR مرة"
log "== untrusted-URL rejections in logcat: $(adb logcat -d | grep -c -i 'Dropping untrusted Intent URI')"
adb logcat -d | grep -i -E 'Dropping untrusted|LauncherActivity|TwaLauncher' | tail -20 > $OUT/logcat-rejections.txt
# رابط المنصة من برّا (مثلاً من التلكرام): لازم ينفتح بالتطبيق
adb shell am force-stop com.mucom50.app
log "== deep link resolves to: $(ADB_T=60 adb shell am start -W -a android.intent.action.VIEW -d 'https://mucom50.github.io/' | grep -E 'Activity|Status' | tr -d '\r' | tr '\n' ' ')"
sleep 10; shot 30-deeplink
# بدون إنترنت
adb shell am force-stop com.mucom50.app; adb shell svc wifi disable; adb shell svc data disable; sleep 3
adb shell monkey -p com.mucom50.app -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 15; shot 31-offline
adb shell svc wifi enable; adb shell svc data enable
log "== done"
exit 0
