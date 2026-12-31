#!/bin/bash
# Builds the iPhone app on a Mac with Xcode 27 or later. Usage: tools/build-ios.sh test | testflight | public
#   test        only checks that the app builds; needs no Apple account
#   testflight  signs it and sends it to Apple, for your own testers only
#   public      the same, but the build may go on the public App Store
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
mode=${1:?test, testflight or public}
case $mode in test|testflight|public) ;; *) echo "Unknown: $mode"; exit 1 ;; esac
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
team=
# Real ads only in builds for the App Store. Everything else shows Google's test ads, so testers can't harm the AdMob account.
if [ "$mode" = public ]; then node tools/use-ads.js; export ADS=real; fi
if [ "$mode" != test ]; then team=$(node tools/check-apple.js); fi

# The logs are public, so the team id and the name on the certificate are left out.
clean() { sed -E "s/${team:-NO_TEAM}/TEAM/g; s/(Apple (Distribution|Development)|iPhone [A-Za-z]+): [^\"(]*/\\1: NAME /g"; }
# limit MINUTES LOG COMMAND...: stops a command that hangs, and shows what it was waiting for.
limit() {
  local ends=$((SECONDS + $1 * 60)) log=$2 pid; shift 2
  "$@" > "$log" 2>&1 & pid=$!
  while kill -0 $pid 2>/dev/null; do
    if [ $SECONDS -ge $ends ]; then
      echo "ERROR: still running after the time limit. Its programs:"
      ps -axo pid,ppid,etime,comm | grep -iE 'xcodebuild|codesign|security|altool|ipatool|swift|clang|xcrun' | grep -v grep || true
      kill $pid 2>/dev/null || true; sleep 3; kill -9 $pid 2>/dev/null || true
      return 124
    fi
    sleep 2
  done
  wait $pid
}

npm ci --ignore-scripts
npm run sync
xcodebuild -version
sdk=$(xcrun --sdk iphoneos --show-sdk-version)
if [ "${sdk%%.*}" -lt 27 ]; then echo "This Mac has the iOS $sdk SDK. Apple requires 27 or later from April 2027."; exit 1; fi
mkdir -p build
# The build number is the date and time, because Apple needs it to rise.
# Signed ad hoc here; the real App Store signature is added at export.
if ! limit 12 build/xcodebuild.log xcodebuild archive -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination generic/platform=iOS -archivePath "$work/app.xcarchive" \
  CURRENT_PROJECT_VERSION="$(date -u +%Y%m%d%H%M)" CODE_SIGN_STYLE=Automatic \
  CODE_SIGN_IDENTITY=- AD_HOC_CODE_SIGNING_ALLOWED=YES DEVELOPMENT_TEAM="$team"; then
  grep -E 'error:' build/xcodebuild.log | sort -u | head -20 | clean || true
  tail -80 build/xcodebuild.log | clean; rm build/xcodebuild.log; exit 1
fi
rm build/xcodebuild.log
test -d "$work/app.xcarchive/Products/Applications/App.app"
echo "The app builds"
if [ "$mode" = test ]; then exit 0; fi

printf '%s\n' "$APP_STORE_CONNECT_PRIVATE_KEY" > "$work/key.p8"
sed "s/TEAM_ID/$team/" ios/ExportOptions.plist > "$work/export.plist"
if [ "$mode" = public ]; then /usr/libexec/PlistBuddy -c 'Delete :testFlightInternalTestingOnly' "$work/export.plist"; fi
if ! limit 12 "$work/export.log" xcodebuild -exportArchive -archivePath "$work/app.xcarchive" -exportPath "$work/out" \
  -exportOptionsPlist "$work/export.plist" -allowProvisioningUpdates \
  -authenticationKeyPath "$work/key.p8" -authenticationKeyID "$APP_STORE_CONNECT_KEY_IDENTIFIER" \
  -authenticationKeyIssuerID "$APP_STORE_CONNECT_ISSUER_ID"; then
  grep -hoE 'error: .*|NSLocalized(Description|RecoverySuggestion)=[^,}]*' "$work/export.log" | cut -c1-300 | sort -u | head -20 | clean || true
  exit 1
fi
tail -5 "$work/export.log" | clean
echo "Sent to Apple"
