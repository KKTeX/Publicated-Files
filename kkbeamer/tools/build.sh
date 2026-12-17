#!/usr/bin/env bash
# kkbeamer のビルドと PNG 化。
#   bash tools/build.sh examples/geometry-demo.tex          # PDF だけ
#   bash tools/build.sh --render examples/geometry-demo.tex # PDF + ページ PNG
# 出力は build/<名前>.pdf、PNG は build/render/<名前>-NN.png。
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
render=0
if [[ "${1:-}" == "--render" ]]; then render=1; shift; fi
[[ $# -ge 1 ]] || { echo "usage: $0 [--render] file.tex..." >&2; exit 2; }

export TEXINPUTS="$root/tex//:${TEXINPUTS:-}"
export max_print_line=10000  # log の行を折り返さない
mkdir -p "$root/build/render"

status=0
for src in "$@"; do
  src="$(cd "$(dirname "$src")" && pwd)/$(basename "$src")"
  name="$(basename "$src" .tex)"
  if ! latexmk -cd -lualatex -interaction=nonstopmode -halt-on-error \
        -outdir="$root/build" "$src" >"$root/build/$name.latexmk.log" 2>&1; then
    echo "FAIL  $name  (build/$name.log)"; grep -n "^!" -A4 "$root/build/$name.log" | head -20
    status=1; continue
  fi
  warn=$(grep -c "Warning" "$root/build/$name.log" || true)
  echo "OK    $name  ($(pdfinfo "$root/build/$name.pdf" | awk '/^Pages/{print $2}') pages, $warn warnings)"
  if [[ $render -eq 1 ]]; then
    rm -f "$root/build/render/$name"-*.png
    pdftoppm -r 72 -png "$root/build/$name.pdf" "$root/build/render/$name"
  fi
done
exit $status
