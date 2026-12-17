#!/usr/bin/env bash
# 余白・揃え・上下の釣り合いの検査。
#  1. tests/layout-measure.tex（valign=middle、本文端の空きの除去、段の頭の箱、図とキャプション、影）
#  2. examples/ivory-demo.tex（扉・目次・問いの黒地のページは除く）
#  3. tests/ivory-photopage.tex（ivory の絵を主にしたページ。作例では使わないので、ここで組んで位置を見る）
#  4. tests/ivory-fullpage.tex（全面に描く型 hero・talk・章の扉が、フレームの縦位置によらず同じ位置に来るか。#24）
#  5. 本文の右の余白にはみ出した図を、tools/layout-check.py が FAIL にするか
# 1・2 は tools/layout-check.py が ALL PASS を返すこと。3・4 は KKTEST の fail=0。
set -uo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
export TEXINPUTS="$root/tex//:$root/tests//:${TEXINPUTS:-}"
fail=0
tmp="$root/build/tests"; mkdir -p "$tmp"
echo "== 1. layout-measure"
( cd "$tmp" && lualatex -interaction=nonstopmode -halt-on-error "$root/tests/layout-measure.tex" >/dev/null 2>&1 ) \
  || { echo "FAIL layout-measure does not build"; exit 1; }
python3 "$root/tools/layout-check.py" "$tmp/layout-measure.pdf" || fail=1
echo "== 2. ivory-demo"
bash "$root/tools/build.sh" "$root/examples/ivory-demo.tex" >/dev/null 2>&1 || { echo "FAIL ivory-demo does not build"; exit 1; }
python3 "$root/tools/layout-check.py" "$root/build/ivory-demo.pdf" --skip 1,3,8,16,17 || fail=1
echo "== 3. ivory-photopage"
( cd "$tmp" && for i in 1 2; do lualatex -interaction=nonstopmode -halt-on-error "$root/tests/ivory-photopage.tex" >/dev/null 2>&1 || exit 1; done ) \
  || { echo "FAIL ivory-photopage does not build"; exit 1; }
summary=$(grep -h "^KKTEST SUMMARY" "$tmp/ivory-photopage.log")
grep -h "^KKTEST FAIL" "$tmp/ivory-photopage.log" | sed 's/^KKTEST //'
echo "${summary#KKTEST }"
[[ "$summary" == *"fail=0"* ]] || fail=1
echo "== 4. ivory-fullpage"
( cd "$tmp" && for i in 1 2; do lualatex -interaction=nonstopmode -halt-on-error "$root/tests/ivory-fullpage.tex" >/dev/null 2>&1 || exit 1; done ) \
  || { echo "FAIL ivory-fullpage does not build"; exit 1; }
summary=$(grep -h "^KKTEST SUMMARY" "$tmp/ivory-fullpage.log")
grep -h "^KKTEST FAIL" "$tmp/ivory-fullpage.log" | sed 's/^KKTEST //'
echo "${summary#KKTEST }"
[[ "$summary" == *"fail=0"* ]] || fail=1
echo "== 5. ink past the right margin"
cat > "$tmp/layout-overflow.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, look=ivory}
\begin{document}
\begin{frame}{はみ出す図}
  \noindent\rule{\dimexpr\textwidth+40\kkbunit\relax}{100\kkbunit}
\end{frame}
\end{document}
TEX
( cd "$tmp" && lualatex -interaction=nonstopmode -halt-on-error layout-overflow.tex >/dev/null 2>&1 ) \
  || { echo "FAIL layout-overflow does not build"; exit 1; }
out=$(python3 "$root/tools/layout-check.py" "$tmp/layout-overflow.pdf")  # FAIL を返すのが正しい
if grep -q "margin: .*past the text area" <<<"$out"; then
  echo "PASS overflow past the right margin is reported"
else
  echo "FAIL overflow past the right margin is not reported"; fail=1
fi
[ $fail = 0 ] && echo "ALL PASS" || echo "SOME FAILED"
exit $fail
