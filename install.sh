#!/bin/sh
# Local, per-user installation. Never run with sudo.
set -eu
cd "$(dirname "$0")"
case "${1:-app}" in
    app|--all) ;;
    *) printf 'Usage: ./install.sh [--all]\n' >&2; exit 2 ;;
esac
[ "$#" -le 1 ] || exit 2
[ "$(id -u)" != 0 ] || { printf 'Run without sudo.\n' >&2; exit 1; }
./build.sh
apps="$HOME/Applications"
target="$apps/iOS OTA.app"
mkdir -p "$apps"
if [ -e "$target" ] || [ -L "$target" ]; then
    [ ! -L "$target" ] && [ "$(plutil -extract CFBundleIdentifier raw -o - "$target/Contents/Info.plist")" = com.github.leeadkins.ios-ota ] || {
        printf 'Another app exists at %s. Move it aside first.\n' "$target" >&2; exit 1;
    }
    if pgrep -f -x "$target/Contents/MacOS/ios-ota" >/dev/null; then
        printf 'Quit iOS OTA before upgrading.\n' >&2; exit 1
    fi
fi
stage=$(mktemp -d "$apps/.ios-ota.XXXXXXXX")
trap 'if [ -d "$stage/previous" ] && [ ! -e "$target" ]; then mv "$stage/previous" "$target"; fi; /usr/bin/find "$stage" -depth -delete' EXIT
ditto "build/iOS OTA.app" "$stage/iOS OTA.app"
codesign --verify --deep --strict "$stage/iOS OTA.app"
if [ -d "$target" ]; then mv "$target" "$stage/previous"; fi
mv "$stage/iOS OTA.app" "$target"
printf 'Installed %s\n' "$target"
if [ "${1:-}" = --all ]; then "$target/Contents/MacOS/ios-ota" --install all; fi
