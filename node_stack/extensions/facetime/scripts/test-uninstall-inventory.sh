#!/bin/sh
set -eu

root=$(/usr/bin/mktemp -d "${TMPDIR:-/tmp}/max-facetime-uninstall-test.XXXXXX")
cleanup() { /bin/rm -rf "$root"; }
trap cleanup EXIT
home="$root/home"
tmp="$root/tmp"
/bin/mkdir -p \
  "$home/Library/Caches/Max/FaceTime/driver/MaxBridge.driver" \
  "$home/Library/Application Support/Max/FaceTime" \
  "$home/Library/Containers/com.apple.FaceTime/Data/tmp" \
  "$home/Library/Containers/com.apple.mobilephone/Data/tmp" \
  "$tmp/max-facetime-macabi"
/usr/bin/touch \
  "$home/Library/Application Support/Max/FaceTime/helper-ipc-key" \
  "$home/Library/Application Support/Max/FaceTime/helper-build.sha256" \
  "$home/Library/Containers/com.apple.FaceTime/Data/tmp/FaceTimeHelper.dylib" \
  "$home/Library/Containers/com.apple.mobilephone/Data/tmp/FaceTimeHelper-1.dylib" \
  "$home/Library/Containers/com.apple.FaceTime/Data/tmp/unrelated" \
  "$tmp/max-facetime-macabi/FaceTimeHelper.dylib"

/bin/sh "$(dirname "$0")/remove-user-artifacts.sh" "$home" "$tmp"
test ! -e "$home/Library/Caches/Max/FaceTime/driver/MaxBridge.driver"
test ! -e "$home/Library/Application Support/Max/FaceTime/helper-ipc-key"
test ! -e "$home/Library/Application Support/Max/FaceTime/helper-build.sha256"
test ! -e "$home/Library/Containers/com.apple.FaceTime/Data/tmp/FaceTimeHelper.dylib"
test ! -e "$home/Library/Containers/com.apple.mobilephone/Data/tmp/FaceTimeHelper-1.dylib"
test ! -e "$tmp/max-facetime-macabi"
test -e "$home/Library/Containers/com.apple.FaceTime/Data/tmp/unrelated"
