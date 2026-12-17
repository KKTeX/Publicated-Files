#!/usr/bin/env bash
# geometry の検査。
#  1. tests/geometry-measure.tex を組み、余白・帯・タイトル・本文位置の実座標を照合する
#  2. geometry/paper の各書式で用紙寸法が期待どおりになるかを確かめる
#  3. 本文中で paper を指定するとエラーになるかを確かめる
#  4. valign=middle の上下の空きを本文の墨で測るか（ink）を、ページの画像で確かめる
#  5. フレームオプションの t・c・b・s・kkbmiddle と kkb={…} の順（後に書いたほうが勝つか）
set -uo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
export TEXINPUTS="$root/tex//:${TEXINPUTS:-}"
export max_print_line=10000
fail=0

echo "== 1. frame geometry (tests/geometry-measure.tex)"
if bash "$root/tools/build.sh" "$root/tests/geometry-measure.tex" >/dev/null; then
  size=$(pdfinfo "$root/build/geometry-measure.pdf" | awk -F': *' '/^Page size/{print $2}')
  [[ "$size" == "960 x 540 pts" ]] && echo "PASS page size $size" || { echo "FAIL page size $size"; fail=1; }
  grep -h "^KKTEST" "$root/build/geometry-measure.log" | sed 's/^KKTEST //' | grep -v "^PASS\|^SUMMARY" || true
  summary=$(grep -h "^KKTEST SUMMARY" "$root/build/geometry-measure.log")
  echo "${summary#KKTEST }"
  [[ "$summary" == *"fail=0"* ]] || fail=1
else
  echo "FAIL build (build/geometry-measure.log)"; fail=1
fi

echo "== 2. paper sizes"
tmp="$root/build/tests"; mkdir -p "$tmp"
check_paper() {  # $1=名前 $2=クラスオプション $3=paper 指定（空なら省略） $4=期待幅bp $5=期待高さbp
  local f="$tmp/paper-$1.tex" setup=""
  [[ -n "$3" ]] && setup="\\kkbeamersetup{geometry/paper={$3}}"
  printf '%s\n' "\\documentclass[$2]{beamer}" "\\usepackage{kkbeamer}" "$setup" \
    "\\begin{document}\\begin{frame}{T}x\\end{frame}\\end{document}" > "$f"
  if ! (cd "$tmp" && lualatex -interaction=nonstopmode -halt-on-error "$f" >/dev/null 2>&1); then
    echo "FAIL $1: build error"; fail=1; return
  fi
  local got; got=$(pdfinfo "$tmp/paper-$1.pdf" | awk -F': *' '/^Page size/{print $2}')
  if python3 -c "import sys;p=sys.argv[1].split();sys.exit(0 if abs(float(p[0])-$4)<0.01 and abs(float(p[2])-$5)<0.01 else 1)" "$got"; then
    echo "PASS $1: paper=${3:-(class)} -> $got"
  else
    echo "FAIL $1: paper=${3:-(class)} -> $got (expected $4 x $5)"; fail=1
  fi
}
mm=$(python3 -c "print(72/25.4)")
check_paper ratio169   ""              "16:9"            $(python3 -c "print(160*$mm, 90*$mm)")
check_paper ratio43    ""              "4:3"             $(python3 -c "print(160*$mm, 120*$mm)")
check_paper ratio916   ""              "9:16"            $(python3 -c "print(160*$mm, 160*16/9*$mm)")
check_paper ppt        ""              "powerpoint"      960 540
check_paper ppt43      ""              "powerpoint-4:3"  720 540
check_paper a4         ""              "a4"              $(python3 -c "print(297*$mm, 210*$mm)")
check_paper unitless   ""              "1280,720"        1280 720
check_paper explicit   ""              "20cm,10cm"       $(python3 -c "print(200*$mm, 100*$mm)")
check_paper classopt   "aspectratio=1610" ""             $(python3 -c "print(160*$mm, 100*$mm)")

echo "== 3. paper in the document body is an error"
f="$tmp/paper-in-body.tex"
printf '%s\n' "\\documentclass{beamer}" "\\usepackage{kkbeamer}" \
  "\\begin{document}\\kkbeamersetup{geometry/paper=16:9}\\begin{frame}x\\end{frame}\\end{document}" > "$f"
(cd "$tmp" && lualatex -interaction=nonstopmode "$f" >/dev/null 2>&1)
if grep -q "geometry/paper can only be set in the preamble" "$tmp/paper-in-body.log"; then
  echo "PASS error message shown"
else
  echo "FAIL no error for paper in body"; fail=1
fi

echo "== 4. valign=middle measures the ink (tests/geometry-ink.tex)"
# 見出しの下端（70bp）から本文の墨の上端までと、墨の下端から用紙の下端（540bp）までを、
# ページの画像（144dpi、1bp = 2px）で測る。期待は tests/geometry-ink.tex が log に書く
if bash "$root/tools/build.sh" "$root/tests/geometry-ink.tex" >/dev/null; then
  pdftoppm -r 144 -gray "$root/build/geometry-ink.pdf" "$tmp/ink"
  out=$(python3 - "$tmp" "$root/build/geometry-ink.log" <<'PY'
import sys, glob, re
tmp, log = sys.argv[1], sys.argv[2]
def ink(path):
    data = open(path, "rb").read()
    m = re.match(rb"P5\s+(\d+)\s+(\d+)\s+(\d+)\s", data)
    w, h = int(m.group(1)), int(m.group(2)); px = data[m.end():]
    rows = [y for y in range(int(72 * 2), h) if min(px[y * w:(y + 1) * w]) < 128]
    return (rows[0] / 2, (rows[-1] + 1) / 2) if rows else (None, None)
pages = {int(re.search(r"-(\d+)\.pgm$", f).group(1)): f for f in glob.glob(tmp + "/ink-*.pgm")}
measured = {p: ink(f) for p, f in pages.items()}
for line in open(log, encoding="utf-8", errors="replace"):
    f = line.split()
    if not f or f[0] not in ("KKINK", "KKINKSAME", "KKINKREL"):
        continue
    page = int(f[1]); top, bottom = measured.get(page, (None, None))
    if top is None:
        print(f"FAIL page {page}: no ink found"); continue
    if f[0] == "KKINKREL":
        ref, label, lo, hi = int(f[2]), f[3], float(f[4]), float(f[5])
        rt, rb = measured.get(ref, (None, None))
        d = (540 - bottom) - (top - 70) - ((540 - rb) - (rt - 70))
        ok = lo <= d <= hi
        print(("PASS" if ok else "FAIL") + f" page {page} {label}: below-above {d:+.1f} against page {ref} (want {lo:+g}..{hi:+g})")
    elif f[0] == "KKINK":
        label, lo, hi = f[2], float(f[3]), float(f[4])
        above, below = top - 70, 540 - bottom
        d = below - above
        ok = lo <= d <= hi
        print(("PASS" if ok else "FAIL") + f" page {page} {label}: above {above:.1f}, below {below:.1f}, below-above {d:+.1f} (want {lo:+g}..{hi:+g})")
    else:
        ref, label = int(f[2]), f[3]
        rtop = measured.get(ref, (None, None))[0]
        ok = rtop is not None and abs(top - rtop) <= 0.5
        print(("PASS" if ok else "FAIL") + f" page {page} {label}: ink top {top:.1f} (page {ref}: {rtop})")
PY
)
  echo "$out"
  grep -q "^FAIL" <<<"$out" && fail=1
  [[ $(grep -c "^PASS" <<<"$out") -eq 21 ]] || { echo "FAIL expected 21 checks"; fail=1; }
else
  echo "FAIL build (build/geometry-ink.log)"; fail=1
fi

echo "== 5. frame options t/c/b/s and kkb={...} (tests/geometry-valign-order.tex)"
# [t, kkb={…}] でも t が残り、kkb の中の geometry/valign は前に書いた t より勝つ。
# 本文の上下の空きを、期待するキーを当てた値と比べて log に KKVALIGN で書く
if bash "$root/tools/build.sh" "$root/tests/geometry-valign-order.tex" >/dev/null; then
  out=$(grep "^KKVALIGN" "$root/build/geometry-valign-order.log" | sed 's/^KKVALIGN //')
  echo "$out"
  grep -q "^FAIL" <<<"$out" && fail=1
  [[ $(grep -c "^PASS" <<<"$out") -eq 13 ]] || { echo "FAIL expected 13 checks"; fail=1; }
else
  echo "FAIL build (build/geometry-valign-order.log)"; fail=1
fi

[[ $fail -eq 0 ]] && echo "ALL PASS" || echo "SOME FAILED"
exit $fail
