#!/usr/bin/env bash
# heading / box / look の検査。
#  1. タイトルだけのフレーム（beamer で本文になってしまう形）がタイトルとして扱われるか
#  2. kkb={heading=...} が1枚だけ効いて次のフレームで戻るか、本文中の \kkbeamersetup が続くか
#  3. \kkbNewBox・\kkbNewInlineBox・box={...} の既定が効くか（ページの色で照合）
#  4. 誤った使い方がエラーになるか
#  5. look=ivory の見本が組めるか
#  11. \kkbsectionlabel が短い題（\section[短い題]{長い題} の短い題）を出すか
#  12. 見出しの部品の箱が中身の幅になるか（色を付けても欄いっぱいにならない、和文の約物の空きが増えない、
#      空の小見出しは無いものとして扱う）
#  13. heading/balance（font/script=latin の既定）で、2行になった欧文の題の行の長さがそろうか
#  14. ivory の \marker が行をまたいで塗れるか（luwa-ul）
set -uo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
export TEXINPUTS="$root/tex//:$root/tests//:${TEXINPUTS:-}"
export max_print_line=10000
fail=0
tmp="$root/build/tests"; mkdir -p "$tmp"
pass() { echo "PASS $1"; }
bad()  { echo "FAIL $1"; fail=1; }
run()  { ( cd "$tmp" && lualatex -interaction=nonstopmode -halt-on-error "$1.tex" >/dev/null 2>&1 ) ; }

echo "== 1-2. title-only frames and heading state"
cat > "$tmp/hb-state.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, heading={layout=left, meta=base}}
\setbeamertemplate{navigation symbols}{}
\ExplSyntaxOn
\setbeamertemplate{footline}
  {
    \cs_if_exist:NT \insertframetitle
      { \iow_term:e { KKSTATE~\insertframenumber | \insertframetitle | \prop_item:Nn \l__kkbeamer_heading_prop { meta } | } }
  }
\ExplSyntaxOff
\begin{document}
\begin{frame}{ABC}\end{frame}
\begin{frame}{日本語のタイトル}
\end{frame}
\begin{frame}{Title}{Sub}\end{frame}
\begin{frame}[kkb={heading/meta=one}]{Once}body\end{frame}
\begin{frame}{After}body\end{frame}
\kkbeamersetup{heading/meta=rest}
\begin{frame}{Rest}body\end{frame}
\begin{frame}[fragile]{Fragile}
\verb|x|
\end{frame}
\begin{frame}{Pause}a\pause b\end{frame}
\end{document}
TEX
if run hb-state; then
  # beamer は次のフレームの頭でもフッターを組んで高さを測るので、同じ番号の行が2つ出る。
  # 「番号 | そのフレームの題 | そのフレームの meta」の組が含まれていればよい
  expect=( "1|{ABC}|base|" "2|{日本語のタイトル}|base|" "3|{Title}|base|" "4|{Once}|one|" "5|{After}|base|"
           "6|{Rest}|rest|" "7|{Fragile}|rest|" "8|{Pause}|rest|" )
  got=$(grep -h "^KKSTATE" "$tmp/hb-state.log" | sed 's/^KKSTATE //' | awk '!seen[$0]++')
  for e in "${expect[@]}"; do
    if grep -qxF "$e" <<<"$got"; then pass "state $e"; else bad "state $e (got: $(tr '\n' ' ' <<<"$got"))"; fi
  done
  grep -q "frameenv-changed" "$tmp/hb-state.log" && bad "frameenv guard was not installed" || pass "frameenv guard installed"
else
  bad "build hb-state (build/tests/hb-state.log)"
fi

echo "== 3. boxes"
cat > "$tmp/hb-box.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, box={base={arc=0pt, boxrule=0pt}}}
\setbeamertemplate{navigation symbols}{}
\kkbNewBox{probe}{colback=accent, height=400\kkbunit}
\kkbNewInlineBox{\probechip}{colback=info, left=220\kkbunit, right=220\kkbunit, top=160\kkbunit, bottom=160\kkbunit}
\begin{document}
\begin{frame}[plain]\vspace*{0pt}\begin{probe}x\end{probe}\end{frame}
\begin{frame}[plain]\vspace*{0pt}\begin{probe}[colback=alert]x\end{probe}\end{frame}
\begin{frame}[plain]\vspace*{0pt}\noindent\probechip{\phantom{x}}\end{frame}
\begin{frame}[plain]\vspace*{0pt}\begin{tcolorbox}[kkb probe]x\end{tcolorbox}\end{frame}
\kkbeamersetup{box={probe={colback=highlight}}}
\begin{frame}[plain]\vspace*{0pt}\begin{probe}x\end{probe}\end{frame}
\end{document}
TEX
hex() { grep -h "^\\\\definecolor{$1}" -r /dev/null 2>/dev/null; }
if run hb-box; then
  pixel() { pdftoppm -r 30 -f "$1" -l "$1" -singlefile -png "$tmp/hb-box.pdf" "$tmp/hb-px-$1";
            magick "$tmp/hb-px-$1.png" -format "%[hex:p{%[fx:int(w*.3)],%[fx:int(h*.3)]}]" info: | cut -c1-6; }
  # 既定の配色の値（tests/color-measure と同じ default 配色）
  colors=$(cd "$tmp" && cat > hb-colors.tex <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\begin{document}
\ExplSyntaxOn
\clist_map_inline:nn {accent,alert,info,highlight}
  { \extractcolorspecs{#1}{\kkbm}{\kkbs} \convertcolorspec{\kkbm}{\kkbs}{HTML}\kkbh \typeout{KKCOL~#1~\kkbh} }
\ExplSyntaxOff
\end{document}
TEX
  lualatex -interaction=nonstopmode hb-colors.tex >/dev/null 2>&1; grep -h "^KKCOL" hb-colors.log)
  col() { awk -v n="$1" '$2==n{print $3}' <<<"$colors"; }
  for spec in "1 accent kkbNewBox" "2 alert option" "3 info kkbNewInlineBox" "4 accent tcb-style" "5 highlight box-setup"; do
    set -- $spec; got=$(pixel "$1"); want=$(col "$2")
    [[ "$got" == "$want" ]] && pass "$3: $got" || bad "$3: got $got (expected $want)"
  done
else
  bad "build hb-box (build/tests/hb-box.log)"
fi

echo "== 4. errors"
err() {  # $1=label $2=pattern $3=body
  printf '%s\n' '\documentclass{beamer}' '\usepackage{kkbeamer}' "$3" > "$tmp/hb-err.tex"
  ( cd "$tmp" && lualatex -interaction=nonstopmode hb-err.tex >/dev/null 2>&1 )
  grep -q "$2" "$tmp/hb-err.log" && pass "$1" || bad "$1"
}
err "unknown heading style" "Unknown heading style\|unknown-heading-style\|heading style 'nope'" '\kkbeamersetup{heading/style=nope}\begin{document}\end{document}'
err "unknown heading layout" "layout 'nope'\|unknown-heading-layout\|Unknown heading layout" '\kkbeamersetup{heading/layout=nope}\begin{document}\end{document}'
err "look in body" "look can only be used in the preamble" '\begin{document}\kkbeamersetup{look=ivory}\end{document}'

echo "== 5. look=ivory guide"
if bash "$root/tools/build.sh" "$root/examples/guide.tex" >/dev/null; then
  pages=$(pdfinfo "$root/build/guide.pdf" | awk '/^Pages/{print $2}')
  errs=$(grep -c "^!" "$root/build/guide.log")
  [[ "$errs" == 0 ]] && pass "guide builds ($pages pages, 0 errors)" || bad "guide has $errs errors"
else
  bad "build guide"
fi

echo "== 6. phrase breaks and one-line headings"
cat > "$tmp/hb-phrase.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, look=ivory}
\newcommand\try[2]{\par\noindent\parbox[t]{#1\kkbunit}{\raggedright\kkbfontsize{26}[1.3]#2}\par\vspace{30\kkbunit}}
\begin{document}
\begin{frame}[t]{Phrase}
  {\kkbphrasebreak\try{250}{レイアウトと飾りを分けた kkbeamer の見出しとテキストボックス}}
  {\kkbphrasebreak\try{240}{最新のお知らせと公式ベンチマークの読み方}}
  {\kkbphrasebreak\try{300}{見出しと箱をテンプレートにする}}
\end{frame}
\begin{frame}{この見出しはとても長いので一行には収まらずに折り返してしまうはずです}\end{frame}
\begin{frame}{短い見出し}\end{frame}
\begin{frame}[t]{Box}
  \begin{kkbgrid}\begin{tile}[title=出力ルーチンを差し替える]出力の瞬間に割り込む命令を送り出す\end{tile}\end{kkbgrid}
  {\kkbphrasebreak\try{150}{同じページの段落を送り出す}}
\end{frame}
\begin{frame}[t]{Off}
  \begin{kkbgrid}\begin{tile}[phrase break=false, title=出力ルーチンを差し替える]出力の瞬間に割り込む命令を送り出す\end{tile}\end{kkbgrid}
\end{frame}
\end{document}
TEX
if run hb-phrase; then
  # 箱の題と中身は既定で文節の切れ目で折り返す。漢字＋送り仮名1字＋漢字（差し替える・送り出す）は切らない
  txt=$(pdftotext -f 4 -l 4 -layout "$tmp/hb-phrase.pdf" - | sed 's/^ *//; s/ *$//' | grep -v '^$')
  for line in "出力ルーチンを" "差し替える" "命令を送り出す" "段落を" "送り出す"; do
    grep -qx "$line" <<<"$txt" && pass "box/compound line '$line'" || bad "box/compound line '$line' (got: $(tr '\n' '|' <<<"$txt"))"
  done
  txt=$(pdftotext -f 5 -l 5 -layout "$tmp/hb-phrase.pdf" - | sed 's/^ *//; s/ *$//' | grep -v '^$')
  grep -qx "を送り出す" <<<"$txt" && pass "phrase break=false turns it off" || bad "phrase break=false (got: $(tr '\n' '|' <<<"$txt"))"
  txt=$(pdftotext -f 1 -l 1 -layout "$tmp/hb-phrase.pdf" - | sed 's/^ *//; s/ *$//' | grep -v '^$')
  for line in "見出しと" "テキストボックス" "公式ベンチマークの" "読み方" "見出しと箱を" "テンプレートにする"; do
    grep -qx "$line" <<<"$txt" && pass "line '$line'" || bad "line '$line' (got: $(tr '\n' '|' <<<"$txt"))"
  done
  for bad_end in "ベンチマー" "お" "見出し"; do
    grep -qx ".*$bad_end" <<<"$txt" && bad "unnatural break after '$bad_end'" || pass "no break after '$bad_end'"
  done
  grep -q "Frame title on page 2 takes 2 lines" "$tmp/hb-phrase.log" && pass "warns: 2-line title" || bad "no warning for 2-line title"
  grep -q "Frame title on page 3" "$tmp/hb-phrase.log" && bad "warned for a 1-line title" || pass "no warning: 1-line title"
else
  bad "build hb-phrase (build/tests/hb-phrase.log)"
fi

echo "== 7. code boxes (KKluaverb)"
cat > "$tmp/hb-code.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, look=ivory}
\kkbNewCodeBox{mycode}{colback=white, code color=red}
\begin{document}
\begin{frame}{Code}
\begin{codeblock}[title=raw.tex, numbers]
\section{A} % #1 $x_1^2$ ~ & {}
  indented line
\end{codeblock}
\begin{mycode}
plain
\end{mycode}
\end{frame}
\end{document}
TEX
if run hb-code; then
  txt=$(pdftotext -layout "$tmp/hb-code.pdf" -)
  grep -qF '\section{A} % #1 $x_1^2$ ~ & {}' <<<"$txt" && pass "special characters stay raw" || bad "special characters (got: $txt)"
  grep -qE '^ *2 +indented line' <<<"$txt" && pass "line numbers and indentation" || bad "line numbers/indentation"
  grep -q "plain" <<<"$txt" && pass "\\kkbNewCodeBox makes a new code box" || bad "new code box"
else
  bad "build hb-code (build/tests/hb-code.log)"
fi
err "unknown code highlight" "Unknown code highlight 'nope'" '\kkbeamersetup{look=ivory}\begin{document}
\begin{codeblock}[highlight=nope]
x
\end{codeblock}
\end{document}'

echo "== 8. kkbgrid: every box and the head of a column"
# every box は「型のスタイル → every box → 箱ごとのキー」の順に効く。型でない箱には最後に効く。
# raster every box は tcolorbox のとおり型より先（型が勝つ）。入れ子の箱には渡らない。
# 段の頭の kkbgrid は前の空きを入れない（単独の箱と上端がそろう）
cat > "$tmp/hb-grid.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9}
\kkbNewBox{probe}{code={\def\probeval{type}}}
\newcommand\report[1]{\typeout{KKGRID #1 \probeval}}
\newcommand\pos[1]{\latelua{local h, v = pdf.getpos(); texio.write_nl("KKPOS #1 " .. v)}}
\begin{document}
\begin{frame}
  \begin{kkbgrid}[every box={code={\def\probeval{grid}}}]
    \begin{probe}\report{type-then-grid}\end{probe}
    \begin{probe}[code={\def\probeval{own}}]\report{own-wins}\end{probe}
    \begin{tcolorbox}[kkb probe]\report{plain-box-late}\end{tcolorbox}
  \end{kkbgrid}
  \begin{kkbgrid}[raster every box/.style={code={\def\probeval{raster}}}]
    \begin{probe}\report{raster-before-type}\end{probe}
  \end{kkbgrid}
  \begin{kkbgrid}[every box={code={\def\probeval{grid}}}]
    \begin{probe}\begin{probe}\report{nested-not-passed}\end{probe}\end{probe}
  \end{kkbgrid}
\end{frame}
\begin{frame}[t]
  \begin{columns}[T]
    \begin{column}{300\kkbunit}\begin{kkbgrid}[raster columns=1]\begin{probe}\pos{grid}x\end{probe}\end{kkbgrid}\end{column}
    \begin{column}{300\kkbunit}\begin{probe}\pos{single}x\end{probe}\end{column}
  \end{columns}
\end{frame}
\end{document}
TEX
if run hb-grid; then
  for spec in "type-then-grid grid" "own-wins own" "plain-box-late grid" "raster-before-type type" "nested-not-passed type"; do
    set -- $spec
    got=$(awk -v k="$1" '$1=="KKGRID" && $2==k{print $3; exit}' "$tmp/hb-grid.log")
    [[ "$got" == "$2" ]] && pass "every box: $1 -> $got" || bad "every box: $1 -> $got (expected $2)"
  done
  g=$(grep -o "KKPOS grid -*[0-9]*" "$tmp/hb-grid.log" | head -1 | awk '{print $3}')
  s=$(grep -o "KKPOS single -*[0-9]*" "$tmp/hb-grid.log" | head -1 | awk '{print $3}')
  [[ -n "$g" && "$g" == "$s" ]] && pass "kkbgrid at the head of a column: no space above ($g sp)" \
    || bad "kkbgrid at the head of a column: $g vs single box $s"
else
  bad "build hb-grid (build/tests/hb-grid.log)"
fi

echo "== 9. icons: icon position=left and \\kkbicon"
# 赤い正方形の絵を、題の左・中身の左・行の中に置き、絵の中心と字の墨の中心の上下の差を測る（96dpi で 2px 以内）
magick -size 100x100 xc:'#FF0000' "$tmp/hb-red.png"
cat > "$tmp/hb-icon.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9}
\setbeamertemplate{navigation symbols}{}
\setbeamercolor{background canvas}{bg=white}
\tcbset{probe/.style={kkb box, colback=white, colframe=white, colbacktitle=white, coltitle=black, colupper=white}}
\begin{document}
\begin{frame}[plain]\begin{tcolorbox}[probe, icon=hb-red, icon position=left, title=漢漢漢漢]x\end{tcolorbox}\end{frame}
\begin{frame}[plain]\begin{tcolorbox}[probe, icon=hb-red, icon position=left, title=題が長くて二行に折り返すときは絵を二行の中ほどに置くので題の行が増えても絵の位置は自然に見える]x\end{tcolorbox}\end{frame}
\begin{frame}[plain]\begin{tcolorbox}[probe, colupper=black, icon=hb-red, icon position=left]漢漢漢漢\end{tcolorbox}\end{frame}
\begin{frame}[plain]\color{black}漢漢\kkbicon[60]{hb-red}漢漢\end{frame}
\begin{frame}[plain]\color{black}\kkbfontsize{40}漢漢\kkbicon{hb-red}漢漢\end{frame}
\begin{frame}[plain]
  \begin{tcolorbox}[probe, icon=hb-red, icon position=left, icon size=60\kkbunit, icon width=200\kkbunit, title=漢漢]x\end{tcolorbox}
  \begin{tcolorbox}[probe, icon=hb-wide, icon position=left, icon size=60\kkbunit, icon width=200\kkbunit, title=漢漢]x\end{tcolorbox}
\end{frame}
\end{document}
TEX
magick -size 300x100 xc:'#FF0000' "$tmp/hb-wide.png"
if run hb-icon; then
  pdftoppm -r 96 "$tmp/hb-icon.pdf" "$tmp/hb-icon"
  python3 - "$tmp" <<'PY' | while read -r line; do case "$line" in PASS*) pass "${line#PASS }";; *) bad "${line#FAIL }";; esac; done
import sys, glob
tmp = sys.argv[1]
names = ["left of a 1-line title", "left of a 2-line title", "left of the body (no title)", "\\kkbicon[60]", "\\kkbicon (default 1.5em)"]
for i, f in enumerate(sorted(glob.glob(tmp + "/hb-icon-*.ppm"))):
    data = open(f, "rb").read().split(maxsplit=4); w, h, px = int(data[1]), int(data[2]), data[4]
    if i == 5:
        # icon width: 幅の違う絵を同じ欄に置くと、題の書き出し（墨の左端）がそろう
        groups, last = [], -9
        for y in range(h):
            row = [x for x in range(w) if px[3*(y*w+x)] < 100 and px[3*(y*w+x)+1] < 100 and px[3*(y*w+x)+2] < 100]
            if row:
                if y - last > 5: groups.append([])
                groups[-1].append(min(row)); last = y
        a, b = (min(groups[0]), min(groups[1])) if len(groups) == 2 else (0, -99)
        print(("PASS" if abs(a - b) <= 1 else "FAIL") + f" icon width: titles start at {a}px and {b}px")
        continue
    red, ink = [], []
    for y in range(h):
        for x in range(0, w, 2):
            r, g, b = px[3*(y*w+x)], px[3*(y*w+x)+1], px[3*(y*w+x)+2]
            if r > 200 and g < 80 and b < 80: red.append(y)
            elif r < 100 and g < 100 and b < 100: ink.append(y)
    if not red or not ink:
        print(f"FAIL {names[i]}: nothing found"); continue
    cr, ci = (min(red) + max(red)) / 2, (min(ink) + max(ink)) / 2
    print(("PASS" if abs(cr - ci) <= 2 else "FAIL") + f" {names[i]}: icon center {cr:.1f}px, text center {ci:.1f}px")
PY
  grep -q "Overfull \\\\hbox" "$tmp/hb-icon.log" && bad "icon position=left: overfull hbox" || pass "icon position=left: no overfull hbox"
else
  bad "build hb-icon (build/tests/hb-icon.log)"
fi

echo "== 10. ivory color contrast (light and dark)"
# 字と地の組み合わせが読めるか（WCAG のコントラスト比）。字の役 / 地の役 / 下限
cat > "$tmp/hb-contrast.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, look=ivory}
\ExplSyntaxOn
\cs_new_protected:Npn \kkbtestcolors #1
  {
    \clist_map_inline:nn
      { ink, body, muted, surface, panel, chip, accent, accentstrong, accentsoft, info, infostrong, infosoft,
        clay, onaccent, paper, paperink, marker, markerink, codeink, benchwin }
      { \extractcolorspecs{##1}{\kkbm}{\kkbs} \convertcolorspec{\kkbm}{\kkbs}{HTML}\kkbh
        \iow_term:e { KKCOL~#1~##1~\kkbh } }
  }
\ExplSyntaxOff
\begin{document}
\kkbtestcolors{light}
\kkbeamersetup{color/scheme=dark}
\kkbtestcolors{dark}
\begin{frame}x\end{frame}
\end{document}
TEX
if run hb-contrast; then
  grep -h "^KKCOL" "$tmp/hb-contrast.log" | python3 -c '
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
pairs = [("ink", "surface", 7), ("body", "surface", 4.5), ("muted", "surface", 4.5), ("ink", "panel", 7),
         ("body", "chip", 4.5), ("muted", "chip", 4.5), ("accentstrong", "surface", 4.5),
         ("accentstrong", "accentsoft", 3), ("ink", "accentsoft", 4.5), ("infostrong", "surface", 4.5),
         ("infostrong", "infosoft", 3), ("ink", "infosoft", 4.5), ("onaccent", "clay", 4.5),
         ("paperink", "paper", 7), ("markerink", "marker", 7), ("codeink", "panel", 4.5), ("ink", "benchwin", 4.5)]
bad = 0
for scheme in ("light", "dark"):
    for fg, bg, need in pairs:
        r = ratio(col[(scheme, fg)], col[(scheme, bg)])
        ok = r >= need
        bad |= not ok
        print(("PASS" if ok else "FAIL") + f" {scheme}: {fg} on {bg} {r:.2f} (>= {need})")
sys.exit(bad)
' || fail=1
else
  bad "build hb-contrast (build/tests/hb-contrast.log)"
fi

echo "== 11. \\kkbsectionlabel shows the short section title"
# \section[短い題]{長い題} の短い題を出す（beamer の慣習。\insertsectionhead と同じ）。
# 見出しの eyebrow と本文の両方で確かめる。章の前は空
cat > "$tmp/hb-section.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, heading={layout=left, eyebrow=\kkbsectionlabel}}
\setbeamertemplate{navigation symbols}{}
\begin{document}
\begin{frame}{Before}[\kkbsectionlabel]\end{frame}
\section[Shortname]{Longname of the section}
\begin{frame}{After}[\kkbsectionlabel]\end{frame}
\section{Onlyname}
\begin{frame}{Third}[\kkbsectionlabel]\end{frame}
\end{document}
TEX
if run hb-section; then
  for spec in "1|[]" "2|01 Shortname" "3|02 Onlyname"; do
    page=${spec%%|*}; want=${spec#*|}
    txt=$(pdftotext -f "$page" -l "$page" "$tmp/hb-section.pdf" - | tr -s ' \n' ' ')
    case "$page" in
      1) [[ "$txt" == *"[]"* && "$txt" != *"01"* ]] && pass "no section: empty label" || bad "no section: '$txt'" ;;
      *) n=$(grep -o "$want" <<<"$txt" | wc -l | tr -d ' ')
         # eyebrow と本文の2か所に短い題が出て、長い題は出ない
         [[ "$n" == 2 && "$txt" != *"Longname"* ]] && pass "page $page: '$want' (eyebrow and body)" \
           || bad "page $page: expected '$want' twice, got '$txt'" ;;
    esac
  done
else
  bad "build hb-section (build/tests/hb-section.log)"
fi

echo "== 12. heading parts have the width of their contents"
cat > "$tmp/hb-width.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9}
\setbeamertemplate{navigation symbols}{}
\kkbNewHeadingDecoration{probe}{%
  \pgfpointdiff{\pgfpointanchor{title}{west}}{\pgfpointanchor{title}{east}}%
  \pgfgetlastxy{\kkx}{\kky}%
  \kkbheadingifeyebrow{\def\kke{eyebrow}}{\def\kke{noeyebrow}}%
  \typeout{KKW \insertframenumber\space\kkx\space\kke}}
\kkbNewHeadingStyle{probe}{layout = left, decorations = {probe}, eyebrow = {},
  title-font = \normalfont\Large, title-color = red, eyebrow-color = blue}
\kkbeamersetup{heading/style=probe}
\newlength\kkw
\begin{document}
\begin{frame}{AAA}\settowidth\kkw{\normalfont\Large AAA}\typeout{KKREF 1 \the\kkw}\end{frame}
\begin{frame}{「ブロック」に分ける}\settowidth\kkw{\normalfont\Large 「ブロック」に分ける}\typeout{KKREF 2 \the\kkw}\end{frame}
\end{document}
TEX
if run hb-width; then
  for page in 1 2; do
    got=$(grep -h "^KKW $page " "$tmp/hb-width.log" | head -1 | awk '{print $3}')
    eb=$(grep -h "^KKW $page " "$tmp/hb-width.log" | head -1 | awk '{print $4}')
    ref=$(grep -h "^KKREF $page " "$tmp/hb-width.log" | head -1 | awk '{print $3}')
    if python3 -c "import sys; g=float('${got%pt}'); r=float('${ref%pt}'); sys.exit(0 if abs(g-r)<0.05 else 1)" 2>/dev/null; then
      pass "page $page: title box $got = text $ref"
    else
      bad "page $page: title box '$got', text '$ref'"
    fi
    [[ "$eb" == noeyebrow ]] && pass "page $page: empty eyebrow is absent" || bad "page $page: empty eyebrow counted as '$eb'"
  done
  grep -q "Failed to reprocess" "$tmp/hb-width.log" && bad "varwidth warnings in the log" || pass "no varwidth warnings"
else
  bad "build hb-width (build/tests/hb-width.log)"
fi

echo "== 13. heading/balance: lines of even length for Latin headings"
# font/script=latin なら（balance=auto）、2行になった題の行の長さをそろえる（CSS の text-wrap: balance）。
# balance=false・script=ja（既定）は、TeX のまま1行目に詰める。\\ で決めた改行はそのまま。中央揃えでも同じ
cat > "$tmp/hb-balance.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, font/script=latin,
  heading={layout=left, padding={right=380}, title-font=\normalfont\kkbfontsize{40}[1.2]}}
\setbeamertemplate{navigation symbols}{}
\begin{document}
\begin{frame}{Where does decoration end and layout begin?}\end{frame}
\begin{frame}[kkb={heading/balance=false}]{Where does decoration end and layout begin?}\end{frame}
\begin{frame}[kkb={font/script=ja}]{Where does decoration end and layout begin?}\end{frame}
\begin{frame}[kkb={heading/align=center}]{Where does decoration end and layout begin?}\end{frame}
\begin{frame}{Two lines\\on purpose here}\end{frame}
\begin{frame}{A short heading}\end{frame}
\end{document}
TEX
if run hb-balance; then
  lines() { pdftotext -f "$1" -l "$1" -layout "$tmp/hb-balance.pdf" - | tr -d '\f' | sed 's/^ *//; s/ *$//' | grep -v '^$' | tr '\n' '|'; }
  for spec in "1|Where does decoration|end and layout begin?|" \
              "2|Where does decoration end|and layout begin?|" \
              "3|Where does decoration end|and layout begin?|" \
              "4|Where does decoration|end and layout begin?|" \
              "5|Two lines|on purpose here|" \
              "6|A short heading|"; do
    p=${spec%%|*}; want=${spec#*|}; got=$(lines "$p")
    [[ "$got" == "$want" ]] && pass "balance page $p: $got" || bad "balance page $p: '$got' (want '$want')"
  done
  grep -q "^!" "$tmp/hb-balance.log" && bad "balance: errors in the log" || pass "balance: no errors"
else
  bad "build hb-balance (build/tests/hb-balance.log)"
fi

echo "== 14. ivory \\marker wraps across lines (luwa-ul)"
# 狭い段に長い \marker を置く。2行以上に折り返し、塗り（#FBDB63）が行ごとに分かれて出て、
# はみ出しの警告が出ないこと。\marker[accentsoft] と luwa-ul の命令がそのまま使えること
cat > "$tmp/hb-marker.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, look=ivory}
\setbeamertemplate{navigation symbols}{}
\setbeamertemplate{footline}{}
\begin{document}
\begin{frame}
  \parbox{300\kkbunit}{前の段落と\marker{二つの記録を比べて変わったところだけを組み直す}という流れ}
  \par\bigskip
  \marker[accentsoft]{peach} と \underLineKK{下線} と \namiKK{波線}
\end{frame}
\end{document}
TEX
if run hb-marker; then
  grep -q "Overfull \\\\hbox" "$tmp/hb-marker.log" && bad "Overfull \\hbox with a long \\marker" || pass "no Overfull with a long \\marker"
  pdftoppm -r 144 -png -f 1 -l 1 -singlefile "$tmp/hb-marker.pdf" "$tmp/hb-marker"
  # 塗りの色（黄 #FBDB63）のある画素の行が、上下に何本の帯に分かれるか（= 塗られた行の数）
  bands() {
    local h; h=$(magick identify -format %h "$tmp/hb-marker.png")
    magick "$tmp/hb-marker.png" -fuzz 3% -fill black +opaque "$1" -fill white -opaque "$1" \
        -colorspace gray -scale "1x${h}!" -depth 8 txt:- \
      | python3 -c 'import sys,re
v=[int(m.group(1)) for m in (re.search(r"gray\((\d+)",l) for l in sys.stdin) if m]
print(sum(1 for i,x in enumerate(v) if x>0 and (i==0 or v[i-1]==0)))'
  }
  n=$(bands '#FBDB63')
  [[ "$n" -ge 2 ]] && pass "long \\marker is filled on $n lines" || bad "long \\marker filled on '$n' line(s), expected 2 or more"
  n=$(bands '#EBC9B7')
  [[ "$n" -ge 1 ]] && pass "\\marker[accentsoft] fills in peach" || bad "\\marker[accentsoft] has no peach fill"
else
  bad "build hb-marker (build/tests/hb-marker.log)"
fi

echo
[[ $fail == 0 ]] && echo "ALL PASS" || echo "SOME FAILED"
exit $fail
