#!/bin/bash
# 記事の図を作り直す: figures/ の hero-en.png（英語版のガイドから 7 枚）と、
# 表紙・章の扉の絵の置かれ方の図 4 枚（cover-place・cover-crop・door-place・door-fit）。
#   bash make-figures.sh
# kkbeamer の根は、このフォルダの 3 つ上（kkbeamer のリポジトリの中）か、
# Publicated-Files/kkbeamer（公開リポジトリの中）を使う。ImageMagick（magick）と pdftoppm が要る。
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
[[ -f "$root/kkbeamer/tex/kkbeamer.sty" ]] && root="$root/kkbeamer"
fig="$here/../figures"; work="$root/build/qiita-figures"
mkdir -p "$work"
img="$root/examples/images"

# 図に使う絵: 横長の絵（扉の絵2枚を横に並べた透明な PNG）と、地のある横長の絵（切り取りの見本）
magick -size 1700x800 xc:none \( "$img/door-start.png" -resize 720x720 \) -gravity center -geometry -420+0 -composite \
  \( "$img/door-tables.png" -resize 720x720 \) -gravity center -geometry +420+0 -composite "$work/wide.png"
magick -size 1600x900 xc:'#E3DACC' \( "$img/door-start.png" -resize 520x520 \) -gravity center -geometry -400+0 -composite \
  \( "$img/door-tables.png" -resize 520x520 \) -gravity center -geometry +400+0 -composite -alpha off "$work/scene.png"

export TEXINPUTS="$img:$work:$root/build:${TEXINPUTS:-}"
bash "$root/tools/build.sh" "$here/place-pages.tex" "$here/place-figures.tex"
for i in 1 2 3 4; do
  name=$(sed -n "${i}p" <<'NAMES'
cover-place
cover-crop
door-place
door-fit
NAMES
)
  pdftoppm -r 320 -png -f $i -l $i -singlefile "$root/build/place-figures.pdf" "$work/f$i"
  magick "$work/f$i.png" -resize 1996x -bordercolor '#DEDCD1' -border 2 "$fig/$name.png"
done

# 冒頭の図: 英語版のガイドの表紙（大）と 6 枚
bash "$root/tools/build.sh" "$root/examples/guide-en.tex"
for p in 1 17 19 26 21 24 34; do
  pdftoppm -r 320 -png -f $p -l $p -singlefile "$root/build/guide-en.pdf" "$work/p$p"
done
# 縁の 2 を含めて、小さいページは 644 × 364、表紙は 3 枚の幅（644 × 3 + 24 × 2）。間と外の余白は 24 と 12
magick "$work/p1.png" -resize 1976x1112! -bordercolor '#DEDCD1' -border 2 "$work/big.png"
for p in 17 19 26 21 24 34; do magick "$work/p$p.png" -resize 640x360! -bordercolor '#DEDCD1' -border 2 "$work/s$p.png"; done
magick -size 2004x1916 xc:white "$work/big.png" -geometry +12+12 -composite \
  "$work/s17.png" -geometry +12+1152 -composite "$work/s19.png" -geometry +680+1152 -composite \
  "$work/s26.png" -geometry +1348+1152 -composite "$work/s21.png" -geometry +12+1540 -composite \
  "$work/s24.png" -geometry +680+1540 -composite "$work/s34.png" -geometry +1348+1540 -composite \
  "$fig/hero-en.png"
echo "OK    figures: hero-en cover-place cover-crop door-place door-fit"
