#!/bin/sh
# Maintainer only. Requires librsvg and macOS iconutil.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap '/usr/bin/find "$tmp" -depth -delete' EXIT
icons="$tmp/AppIcon.iconset"
mkdir "$icons"
for n in 16 32 128 256 512; do
    rsvg-convert -w "$n" AppIcon.svg > "$icons/icon_${n}x${n}.png"
    rsvg-convert -w "$((2*n))" AppIcon.svg > "$icons/icon_${n}x${n}@2x.png"
done
iconutil -c icns -o AppIcon.icns "$icons"
rsvg-convert -f pdf -o OTAMarkTemplate.pdf Mark.svg
