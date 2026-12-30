#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p build
app="$PWD/build/iOS OTA.app"
stage=$(mktemp -d "$PWD/build/stage.XXXXXXXX")
trap 'if [ -e "$stage/previous" ] && [ ! -e "$app" ]; then mv "$stage/previous" "$app"; fi; /usr/bin/find "$stage" -depth -delete' EXIT
(cd menu && blood build -o "$stage/ios-ota")
mkdir -p "$stage/app/Contents/MacOS"
mv "$stage/ios-ota" "$stage/app/Contents/MacOS/"
cp Info.plist "$stage/app/Contents/"
mkdir -p "$stage/app/Contents/Resources/skills/ios-ota/agents"
cp assets/AppIcon.icns assets/OTAMarkTemplate.pdf "$stage/app/Contents/Resources/"
cp skills/ios-ota/SKILL.md "$stage/app/Contents/Resources/skills/ios-ota/"
cp skills/ios-ota/agents/openai.yaml "$stage/app/Contents/Resources/skills/ios-ota/agents/"
cp LICENSE "$stage/app/Contents/Resources/LICENSE"
cp -R notices "$stage/app/Contents/Resources/"
codesign --force --sign - "$stage/app"
codesign --verify --deep --strict "$stage/app"
if [ -d "$app" ]; then mv "$app" "$stage/previous"; fi
mv "$stage/app" "$app"
