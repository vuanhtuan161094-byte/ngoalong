#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
root="$(cd ../../.. && pwd)"
# Prefer the documented alternative Central hostname if the former is rate limited.
# Both are canonical TLS endpoints. Do not disable TLS or change dependency versions.
mkdir -p "$root/android-evidence/build"
logs="$root/android-evidence/build"
npm install --no-audit --no-fund
npx --no-install cap add android
npx --no-install cap sync android
python - <<'PY'
from pathlib import Path
p=Path('android/app/src/main/AndroidManifest.xml')
s=p.read_text()
assert s.count('android:name=".MainActivity"')==1
if 'android:screenOrientation=' not in s:s=s.replace('android:name=".MainActivity"','android:name=".MainActivity" android:screenOrientation="landscape"')
p.write_text(s)
PY
cp package-lock.json "$logs/"
cd android
# Select once via a bounded probe. One retry only, for Maven Central 429 specifically.
central=https://repo.maven.apache.org/maven2
alternate=https://repo1.maven.org/maven2
probe=org/jetbrains/kotlin/kotlin-stdlib/2.2.0/kotlin-stdlib-2.2.0.pom
code=$(curl -sS --max-time 20 -o /dev/null -w '%{http_code}' "$central/$probe" || true)
if [[ "$code" == 429 ]]; then central=$alternate; alternate=https://repo.maven.apache.org/maven2; fi
for attempt in 1 2; do
  export NL_CENTRAL_URL="$central"
  echo "Gradle attempt $attempt Central=$central"
  set +e
  ./gradlew -I ../central.gradle assembleDebug --no-daemon --max-workers=2 --stacktrace 2>&1 | tee "$logs/gradle-$attempt.log"
  status=${PIPESTATUS[0]}
  set -e
  if [[ "$status" == 0 ]]; then break; fi
  if [[ "$attempt" == 2 ]] || ! grep -E 'status code 429|HTTP 429' "$logs/gradle-$attempt.log" >/dev/null; then exit "$status"; fi
  sleep 45
  central=$alternate
done
cp app/build/outputs/apk/debug/app-debug.apk "$logs/ngoalong-v2-internal.apk"
cd "$root"
python engine-v2/modern/android/prepare_stream.py verify-apk android-evidence/build/ngoalong-v2-internal.apk
sha256sum android-evidence/build/ngoalong-v2-internal.apk | tee android-evidence/build/apk.sha256
