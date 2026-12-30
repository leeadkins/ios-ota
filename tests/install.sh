#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
app="$PWD/build/iOS OTA.app"
bin="$app/Contents/MacOS/ios-ota"
sandbox=$(mktemp -d)
trap '/usr/bin/find "$sandbox" -depth -delete' EXIT
export HOME="$sandbox/Test User"
mkdir -p "$HOME/.claude/skills/ios-ota"
printf 'preserve me' > "$HOME/.claude/skills/ios-ota/SKILL.md"
if "$bin" --install all >/dev/null 2>&1; then exit 1; fi
test "$(cat "$HOME/.claude/skills/ios-ota/SKILL.md")" = "preserve me"
test ! -L "$HOME/.local/bin/ios-ota"
mv "$HOME/.claude/skills/ios-ota" "$sandbox/existing"
"$bin" --install all
"$HOME/.local/bin/ios-ota" --install all
for folder in .agents .claude; do
    diff -r skills/ios-ota "$HOME/$folder/skills/ios-ota"
done
"$HOME/.local/bin/ios-ota" --help | grep -q 'Temporary install'
test ! -e "$HOME/Library/Application Support/ios-ota"
if "$bin" --library --minutes 0 >/dev/null 2>&1; then exit 1; fi
icon=$(plutil -extract CFBundleIconFile raw -o - "$app/Contents/Info.plist")
cmp assets/AppIcon.icns "$app/Contents/Resources/$icon"
cmp assets/OTAMarkTemplate.pdf "$app/Contents/Resources/OTAMarkTemplate.pdf"
codesign --verify --deep --strict "$app"
printf 'Bundle, installation, collision and idempotency checks passed.\n'
