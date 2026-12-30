#!/bin/sh
# Package the local, ad hoc signed app. No upload or notarization.
set -eu
cd "$(dirname "$0")"
(cd menu && blood test && blood check && blood lint)
./build.sh
./tests/install.sh
version=$(plutil -extract CFBundleShortVersionString raw -o - Info.plist)
cd build
zip="ios-ota-$version-macos-arm64.zip"
ditto -c -k --norsrc --keepParent "iOS OTA.app" "$zip"
shasum -a 256 "$zip" > "$zip.sha256"
shasum -a 256 -c "$zip.sha256"
