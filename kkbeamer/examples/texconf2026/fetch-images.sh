#!/usr/bin/env bash
# 発表者の写真と実演の画面を、元の発表の PowerPoint から talk-assets/ に取り出す。
# どちらも発表の持ち物（公開リポジトリ KKTeX/TeXConf2026-talk）なので、ここには入れない。
# 表紙・章の扉・アイコンは画像生成で描いたもの（images/）。
#   bash fetch-images.sh                 # GitHub から PowerPoint を取ってきて取り出す
#   bash fetch-images.sh <pptx のパス>   # 手元の PowerPoint から取り出す
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
url="https://media.githubusercontent.com/media/KKTeX/TeXConf2026-talk/main/realtime-tex-preview.pptx"
if [[ $# -ge 1 ]]; then
  pptx="$1"
else
  tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
  pptx="$tmp/realtime-tex-preview.pptx"
  echo "download: $url"
  curl -fsSL -o "$pptx" "$url"
fi
mkdir -p "$here/talk-assets"
unzip -q -o -j "$pptx" ppt/media/image1.png ppt/media/image4.png -d "$here/talk-assets"
mv "$here/talk-assets/image1.png" "$here/talk-assets/photo.png"
mv "$here/talk-assets/image4.png" "$here/talk-assets/demo.png"
echo "talk-assets: photo.png demo.png"
