#!/usr/bin/env bash
# color の検査。
#  1. tests/color-measure.tex を組み、役割の色の値を照合する（配色、白地と黒地、
#     足した色、自分の配色、自分で書いた \colorlet が残るか）
#  2. 同じ PDF のページを画像にして、地と本文の文字の色を照合する（フレーム単位の
#     黒地、本文中の切り替え、beamer=false）
#  3. 役割の色が TikZ・tcolorbox・tabularray からそのまま使えるかを確かめる
#  4. 誤った使い方がエラーになるかを確かめる
#  5. 字の役（accentstrong / infostrong）が、どの配色でも地と淡い面の上で読めるか
set -uo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
export TEXINPUTS="$root/tex//:$root/tests//:${TEXINPUTS:-}"
export max_print_line=10000
fail=0
tmp="$root/build/tests"; mkdir -p "$tmp"

echo "== 1. color values (tests/color-measure.tex)"
if bash "$root/tools/build.sh" "$root/tests/color-measure.tex" >/dev/null; then
  grep -h "^KKTEST" "$root/build/color-measure.log" | sed 's/^KKTEST //' | grep -v "^PASS\|^SUMMARY" || true
  summary=$(grep -h "^KKTEST SUMMARY" "$root/build/color-measure.log" | sed 's/ *\[.*//')
  echo "${summary#KKTEST }"
  [[ "$summary" == *"fail=0"* ]] || fail=1
else
  echo "FAIL build (build/color-measure.log)"; fail=1
fi

# $1=PDF $2=ページ $3=x(0..1) $4=y(0..1) → その点の色（16進）
pixel() {
  local png="$tmp/color-px-$2"
  pdftoppm -r 30 -f "$2" -l "$2" -singlefile -png "$1" "$png"
  magick "$png.png" -format "%[hex:p{%[fx:int(w*$3)],%[fx:int(h*$4)]}]" info: | cut -c1-6
}
check_px() {  # $1=ラベル $2=PDF $3=ページ $4=x $5=y $6=期待
  local got; got=$(pixel "$2" "$3" "$4" "$5")
  if [[ "$got" == "$6" ]]; then echo "PASS $1: $got"; else echo "FAIL $1: got $got (expected $6)"; fail=1; fi
}

echo "== 2. background and text color on the page"
if [[ -f "$root/build/color-measure.pdf" ]]; then
  while read -r _ page bg fg; do
    check_px "page $page background" "$root/build/color-measure.pdf" "$page" 0.01 0.01 "$bg"
    check_px "page $page text"       "$root/build/color-measure.pdf" "$page" 0.5  0.5  "$fg"
  done < <(grep -h "^KKBG" "$root/build/color-measure.log")
fi

echo "== 3. roles in TikZ / tcolorbox / tabularray"
cat > "$tmp/color-parts.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\usepackage{tikz}
\usepackage{tcolorbox}
\usepackage{tabularray}
\kkbeamersetup{geometry/paper=16:9}
\setbeamertemplate{navigation symbols}{}
\begin{document}
\begin{frame}[plain]
  \tikz[remember picture, overlay]\fill[accentsoft] (current page.south west) rectangle (current page.north east);
\end{frame}
\begin{frame}[plain]
  \vspace*{-1cm}
  \begin{tcolorbox}[colback=panel, colframe=line, height=12cm, boxrule=0pt, arc=0pt, sharp corners]x\end{tcolorbox}
\end{frame}
\begin{frame}[plain]
  \centering
  \begin{tblr}{colspec={Q[c,wd=10cm]}, row{1}={bg=infosoft, ht=8cm}}x\end{tblr}
\end{frame}
\end{document}
TEX
if (cd "$tmp" && lualatex -interaction=nonstopmode -halt-on-error color-parts.tex >/dev/null 2>&1 \
      && lualatex -interaction=nonstopmode -halt-on-error color-parts.tex >/dev/null 2>&1); then
  ref() {  # 期待値は xcolor に計算させる
    printf '%s\n' "\\documentclass{article}\\usepackage{xcolor}" \
      "\\definecolor{a}{HTML}{$1}\\definecolor{b}{HTML}{$3}\\colorlet{m}{a!$2!b}" \
      "\\extractcolorspecs{m}\\mm\\ss\\convertcolorspec{\\mm}{\\ss}{HTML}\\hh\\typeout{KKREF \\hh}\\stop" > "$tmp/color-ref.tex"
    (cd "$tmp" && lualatex -interaction=nonstopmode color-ref.tex 2>/dev/null | awk '/^KKREF/{print $2}')
  }
  check_px "tikz fill=accentsoft"      "$tmp/color-parts.pdf" 1 0.5 0.5 "$(ref 2D609E 12 FFFFFF)"
  check_px "tcolorbox colback=panel"   "$tmp/color-parts.pdf" 2 0.5 0.5 "$(ref 1A1A1A 5 FFFFFF)"
  check_px "tblr bg=infosoft"          "$tmp/color-parts.pdf" 3 0.5 0.5 "$(ref 1A7A8A 12 FFFFFF)"
else
  echo "FAIL parts: build error ($tmp/color-parts.log)"; fail=1
fi

echo "== 4. errors"
check_error() {  # $1=名前 $2=プリアンブル $3=期待するメッセージ
  printf '%s\n' "\\documentclass{beamer}" "\\usepackage{kkbeamer}" "$2" \
    "\\begin{document}\\begin{frame}x\\end{frame}\\end{document}" > "$tmp/color-err-$1.tex"
  (cd "$tmp" && lualatex -interaction=nonstopmode "color-err-$1.tex" >/dev/null 2>&1)
  if grep -q "$3" "$tmp/color-err-$1.log"; then echo "PASS $1: \"$3\""; else echo "FAIL $1: \"$3\" not found"; fail=1; fi
}
check_error no-value       "\\kkbeamersetup{color={accent}}"                   "color/accent needs a value"
check_error light-no-value "\\kkbeamersetup{color={light={accent}}}"           "color/accent needs a value"
check_error palette        "\\kkbeamersetup{color/palette=nope}"               "Unknown color palette 'nope'"
check_error scheme         "\\kkbeamersetup{color/scheme=gray}"                "Key 'kkbeamer/color/scheme' accepts only a fixed set of"

echo "== 5. strong text colors on the ground (each palette, light and dark)"
# 字の役 accentstrong / infostrong が地（surface）と淡い面の上で読めるか（WCAG のコントラスト比）。
# 下限は本文の字の 4.5（面の上は 3）。kkbookmaker の accentstrong は原型の値（4.4）なので除く
cat > "$tmp/color-strong.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\ExplSyntaxOn
\cs_new_protected:Npn \kkbtestcolors #1
  {
    \clist_map_inline:nn { surface, accentstrong, accentsoft, infostrong, infosoft }
      { \extractcolorspecs{##1}{\kkbm}{\kkbs} \convertcolorspec{\kkbm}{\kkbs}{HTML}\kkbh
        \iow_term:e { KKCOL~#1~##1~\kkbh } }
  }
\ExplSyntaxOff
\begin{document}
\kkbtestcolors{default/light}
\kkbeamersetup{color/scheme=dark}\kkbtestcolors{default/dark}
\kkbeamersetup{color={palette=texconf2026, scheme=light}}\kkbtestcolors{texconf2026/light}
\kkbeamersetup{color/scheme=dark}\kkbtestcolors{texconf2026/dark}
\kkbeamersetup{color={palette=kkbookmaker, scheme=light}}\kkbtestcolors{kkbookmaker/light}
\kkbeamersetup{color/scheme=dark}\kkbtestcolors{kkbookmaker/dark}
\begin{frame}x\end{frame}
\end{document}
TEX
if (cd "$tmp" && lualatex -interaction=nonstopmode -halt-on-error color-strong.tex >/dev/null 2>&1); then
  out=$(grep -h "^KKCOL" "$tmp/color-strong.log" | python3 -c '
import sys
col = {}
for line in sys.stdin:
    _, scheme, name, hexv = line.split()
    col[(scheme, name)] = hexv
def lum(h):
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
def ratio(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)
for scheme in sorted({s for s, _ in col}):
    pairs = [("infostrong", "surface", 4.5), ("infostrong", "infosoft", 3)]
    if not scheme.startswith("kkbookmaker"):
        pairs += [("accentstrong", "surface", 4.5), ("accentstrong", "accentsoft", 3)]
    for fg, bg, need in pairs:
        r = ratio(col[(scheme, fg)], col[(scheme, bg)])
        print(("PASS" if r >= need else "FAIL") + f" {scheme}: {fg} {col[(scheme, fg)]} on {bg} {r:.2f} (>= {need})")
')
  echo "$out"
  grep -q "^FAIL" <<<"$out" && fail=1
  [[ $(grep -c "^PASS" <<<"$out") -eq 20 ]] || { echo "FAIL expected 20 contrast checks"; fail=1; }
else
  echo "FAIL strong colors: build error ($tmp/color-strong.log)"; fail=1
fi

echo
if [[ $fail -eq 0 ]]; then echo "ALL PASS"; else echo "SOME FAILED"; fi
exit $fail
