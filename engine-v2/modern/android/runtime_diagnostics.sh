#!/usr/bin/env bash
set -u
out=android-evidence/runtime
mkdir -p "$out"
adb shell getprop > "$out/device-before.txt" || true
adb shell dumpsys webviewupdate > "$out/webview-provider.txt" || true
adb logcat -c || true
adb logcat -v threadtime > "$out/logcat-live.txt" 2>&1 &
logpid=$!
(
  while true; do
    date -Is
    free -m
    ps -eo pid,comm,rss --sort=-rss | head -n 15
    timeout 5 adb shell cat /proc/meminfo | head -n 6
    sleep 5
  done
) > "$out/memory-timeline.txt" 2>&1 &
mempid=$!
cleanup() {
  kill "$logpid" "$mempid" 2>/dev/null || true
  timeout 10 adb logcat -d -t 1500 > "$out/logcat-tail.txt" 2>&1 || true
  timeout 10 adb shell dumpsys activity exit-info vn.ngoalong.v2internal > "$out/exit-info.txt" 2>&1 || true
  timeout 10 adb shell dumpsys meminfo vn.ngoalong.v2internal > "$out/meminfo-final.txt" 2>&1 || true
  timeout 10 adb exec-out screencap -p > "$out/android-device-final.png" 2>/dev/null || rm -f "$out/android-device-final.png"
  test -s "$out/android-device-final.png" || rm -f "$out/android-device-final.png"
}
trap cleanup EXIT
python -u engine-v2/modern/android_smoke.py "$out" 2>&1 | tee "$out/runtime-console.txt"
exit ${PIPESTATUS[0]}
