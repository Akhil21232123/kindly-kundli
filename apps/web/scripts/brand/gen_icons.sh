#!/usr/bin/env bash
# Rebuild favicon / app icons from the sticker mark (public/mascot/mark.svg) on the Midnight canvas (#0B0B0F).
set -euo pipefail
W=/home/claude/kindly-kundli/apps/web
T=$(mktemp -d)
mk() { # size  scale%  out
  local s=$1 pct=$2 out=$3 inner=$(( $1 * $2 / 100 ))
  rsvg-convert -w "$inner" -h "$inner" "$W/public/mascot/mark.svg" -o "$T/m.png"
  convert -size "${s}x${s}" xc:'#0B0B0F' "$T/m.png" -gravity center -composite -strip -depth 8 -define png:color-type=2 "$out"
}
mk 64 92 "$W/src/app/icon.png"
mk 180 82 "$W/src/app/apple-icon.png"
mk 64 92 "$W/public/icon-64.png"
mk 180 82 "$W/public/icon-180.png"
mk 192 82 "$W/public/icon-192.png"
mk 512 80 "$W/public/icon-512.png"
rm -rf "$T"
file "$W/src/app/icon.png" "$W/src/app/apple-icon.png" "$W/public"/icon-*.png
