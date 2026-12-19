#!/usr/bin/env bash
# PDF の /Trans と、効果を切ったときの各ページの見た目を検査する。
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
export TEXINPUTS="$root/tex//:$root/tests//:${TEXINPUTS:-}"
mkdir -p "$root/build/tests/animation"
cd "$root/build/tests/animation"

check_deck() {
  local name="$1" setup="$2" expected="$3"
  lualatex -interaction=nonstopmode -halt-on-error -jobname="$name" \
    "$setup\input{animation.tex}" > "$name.stdout" || { tail -25 "$name.stdout"; exit 1; }
  mutool show -g "$name.pdf" 'pages/*/Trans' > "$name.transitions"
  diff -u <(printf '%s\n' $expected) <(tr -d ' <>' < "$name.transitions")
  # 効果の所要時間 /Trans/D と、次ページへの自動送り /Dur は別。
  mutool show -g "$name.pdf" 'pages/*/Dur' > "$name.durations"
  if grep -vx null "$name.durations"; then
    echo "FAIL: unexpected auto-advance in $name.pdf"; exit 1
  fi
  echo "PASS $name"
}
check_deck normal '' '/S/R /S/Fade/D.35 /S/Wipe/Di0/D.35 /S/Push/Di0/D.5 /S/R /S/R /S/Fade/D.35 /S/Wipe/Di0/D.35 /S/Dissolve/D.2'
check_deck static '\def\StaticDeck{}' '/S/R /S/R /S/R /S/R /S/R /S/R /S/R /S/R /S/Dissolve/D.2'
for mode in handout trans; do
  check_deck "$mode" "\PassOptionsToClass{$mode}{beamer}" '/S/R /S/R /S/R /S/R /S/R /S/Dissolve/D.2'
done
for name in normal static; do
  pdftoppm -r 96 "$name.pdf" > "$name.ppm"
done
cmp normal.ppm static.ppm
echo 'PASS identical rendered pages'
