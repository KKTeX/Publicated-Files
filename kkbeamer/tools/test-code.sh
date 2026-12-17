#!/usr/bin/env bash
# code モジュール（コードの箱）の検査。
#  1. tests/code-measure.tex（look なし）: 行番号の欄の幅・地の書体・和欧間の空き・行の印・はみ出しの数え方
#  2. はみ出しの警告の文面（何行目が何 pt）
#  3. 誤った使い方がエラーになるか（行の印の範囲、色分けの組の名前）
#  4. look=ivory の codeblock・terminal が code モジュールのキーで組まれるか（ivory の sty に Lua がないこと）
#  5. 用意済みの色分け tex・shell が look なしでも組めるか（使う色名を役割の色で補うこと）
set -uo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
export TEXINPUTS="$root/tex//:$root/tests//:${TEXINPUTS:-}"
export max_print_line=10000
fail=0
tmp="$root/build/tests"; mkdir -p "$tmp"
pass() { echo "PASS $1"; }
bad()  { echo "FAIL $1"; fail=1; }
run()  { ( cd "$tmp" && lualatex -interaction=nonstopmode -halt-on-error "$1" >/dev/null 2>&1 ) ; }

echo "== 1. code-measure"
if run "$root/tests/code-measure.tex"; then
  grep -h "^KKTEST FAIL" "$tmp/code-measure.log" | sed 's/^KKTEST //'
  summary=$(grep -h "^KKTEST SUMMARY" "$tmp/code-measure.log")
  echo "${summary#KKTEST }"
  [[ "$summary" == *"fail=0"* ]] || fail=1
else
  bad "code-measure does not build (build/tests/code-measure.log)"
fi

echo "== 2. overflow warning"
if grep -q "Package kkbeamer-code Warning: コードの 2 行目が箱の幅を [0-9.]*pt はみ出しています" "$tmp/code-measure.log"; then
  pass "overflow warning names the line and the amount"
else
  bad "overflow warning not found"
fi

echo "== 3. errors"
err() {  # $1=label $2=pattern $3=body（\begin{document} の後）
  { printf '%s\n' '\documentclass{beamer}' '\usepackage{kkbeamer}' '\kkbNewCodeBox{probe}{}' '\begin{document}' '\begin{frame}'
    printf '%s\n' "$3" '\end{frame}' '\end{document}'; } > "$tmp/code-err.tex"
  ( cd "$tmp" && lualatex -interaction=nonstopmode code-err.tex >/dev/null 2>&1 )
  grep -q "$2" "$tmp/code-err.log" && pass "$1" || bad "$1"
}
err "mark lines: bad range" "Invalid line range 'a-2/info' in 'mark lines'" $'\\begin{probe}[mark lines={a-2/info}]\nx\n\\end{probe}'
err "mark lines: open range" "Invalid line range '3-' in 'mark lines'" $'\\begin{probe}[mark lines={3-}]\nx\n\\end{probe}'
err "unknown highlight" "Unknown code highlight 'nope'" $'\\begin{probe}[highlight=nope]\nx\n\\end{probe}'

echo "== 4. look=ivory uses the code module"
if grep -q "directlua\|lua_now\|kkb ivory code" "$root/tex/kkbeamer-look-ivory.sty"; then
  bad "kkbeamer-look-ivory.sty still has its own Lua or code style"
else
  pass "no Lua in kkbeamer-look-ivory.sty"
fi
cat > "$tmp/code-ivory.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, look=ivory}
\newcommand\report[1]{\typeout{KKIVORY #1 \directlua{tex.sprint(table.concat(kkbeamer.code.last.marked, ","))}
  \directlua{local m = kkbeamer.code.last.geom or {} tex.sprint(tostring(m.width))}}}
\begin{document}
\begin{frame}
\begin{codeblock}[title=a.tex, numbers, mark lines={1-2/clay, 3/info}]
one
two
three
\end{codeblock}
\report{codeblock}
\begin{terminal}[title=zsh, mark lines={2}]
> one
two
\end{terminal}
\report{terminal}
\end{frame}
\end{document}
TEX
if run code-ivory.tex; then
  w=$(cd "$tmp" && printf '%s\n' '\documentclass{beamer}' '\usepackage{kkbeamer}' '\kkbeamersetup{geometry/paper=16:9}' \
        '\begin{document}\typeout{KKUNIT \number\dimexpr5\kkbunit\relax}\end{document}' > code-unit.tex \
      && lualatex -interaction=nonstopmode code-unit.tex >/dev/null 2>&1; awk '/^KKUNIT/{print $2}' code-unit.log)
  for want in "codeblock 1,2,3 $w" "terminal 2 $w"; do
    grep -qxF "KKIVORY $want" "$tmp/code-ivory.log" && pass "ivory $want" \
      || bad "ivory $want (got: $(grep -h '^KKIVORY' "$tmp/code-ivory.log" | tr '\n' ' '))"
  done
else
  bad "code-ivory does not build (build/tests/code-ivory.log)"
fi

echo "== 5. built-in highlights without a look"
cat > "$tmp/code-nolook.tex" <<'TEX'
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbNewCodeBox{probe}{}
\begin{document}
\begin{frame}
\begin{probe}[highlight=tex]
\begin{frame} % note
\kkbeamersetup{look=ivory}
\end{probe}
\begin{probe}[highlight=shell]
> bash tools/build.sh deck.tex  # note
\end{probe}
\end{frame}
\end{document}
TEX
if ( cd "$tmp" && lualatex -interaction=nonstopmode -halt-on-error code-nolook.tex >/dev/null 2>&1 ); then
  pass "highlight=tex and highlight=shell build without a look"
else
  bad "highlight=tex or highlight=shell fails without a look (build/tests/code-nolook.log)"
fi

[ $fail = 0 ] && echo "ALL PASS" || echo "SOME FAILED"
exit $fail
