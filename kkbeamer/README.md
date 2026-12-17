# kkbeamer

カスタム性を最優先にした beamer テーマ。色・フォント・型・部品・寸法を `\kkbeamersetup` の key=value で差し替えられるようにする。LuaLaTeX 専用。

```latex
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{
  geometry = {
    paper     = 16:9,                    % 16:9 / 4:3 / powerpoint / a4 / {1280,720} / {20cm,10cm}
    margin    = {left=56, right=56},     % margin = 56 で左右とも
    head      = 40,                      % 用紙上端 → タイトル上端
    foot      = 32,                      % 本文領域の下端 → 用紙下端
    title-gap = 24,                      % タイトル箱の下端 → 本文
    valign    = top,                     % top / center / middle / bottom / stretch
                                         %   middle: 見出しの下と用紙の下端までの空きを等しく
    trim      = true,                    % 本文の頭と末尾の空き（箱の前後のアキなど）を除いてから置く
    ink       = true,                    % middle の上下の空きを本文の墨（字・罫線・絵）で測る
    guides,                              % 補助線を描く（確認用）
  },
  font = {
    preset = source,                     % source / texconf2026 / none
    sans   = {latin = Fira Sans},        % 役割ごとに欧文・和文を指定（片方だけでも可）
    family = {display = {ja = Harano Aji Gothic Light}},  % 役割を増やす（\kkbfamily{display}）
    math   = Fira Math,                  % unicode-math の数式フォント
    size   = 22,                         % \normalsize（単位）
    scale  = 1.2,                        % \large 以上は 1.2 倍ずつ
  },
  color = {
    palette = texconf2026,               % default / texconf2026 / kkbookmaker / 自分の配色
    scheme  = light,                     % light / dark
    accent  = 2CA3A0,                    % 役割の色を変える（16 進か xcolor の式）
  },
}
```

## 必要なもの

- LuaLaTeX（TeX Live 2026 で確かめている）。使うパッケージ（luatexja、tcolorbox、tabularray、pgfplots、KKluaverb など）は、どれも TeX Live に入っている
- 書体: 既定の `font/preset=source` は、TeX Live に入っている書体（Source 系と原ノ味）だけを使う。`look=ivory` と `font/preset=texconf2026` は、TeX Live にない次の2つを OS に入れておく。どちらも Google Fonts で配られている（SIL Open Font License）
  - [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans)
  - [Noto Sans JP](https://fonts.google.com/noto/specimen/Noto+Sans+JP)

## 入れ方

`tex/` の中身を TeX から見える場所に置く。

- その場で組む: `tools/build.sh` が `tex/` を `TEXINPUTS` に足して組む。`bash tools/build.sh --render <文書>.tex` で、`build/` に PDF とページの PNG ができる
- いつでも使う: `tex/` の中身を個人の texmf に写す（macOS は `~/Library/texmf/tex/lualatex/kkbeamer/`、Linux は `~/texmf/tex/lualatex/kkbeamer/`）

## 見本

| 文書 | 中身 |
|---|---|
| `examples/ivory-demo.tex` | look=ivory の見本（19 枚。表紙・章の扉・見出しの型・箱・表・グラフ・コード） |
| `examples/texconf2026/` | TeXConf 2026 の発表（64 枚）を look=ivory で組み直した作例。組み方は中の README |

```sh
bash tools/build.sh --render examples/ivory-demo.tex
```

## フォント（`font`）

### 書体（プリアンブル専用）

書体の設定は、`\kkbeamersetup` を書いたその場で fontspec / luatexja-fontspec に渡す。書いた順に効くので、kkbeamer の後に自分で書いた fontspec の命令（`\setmainfont` など）がそのまま勝つ。

書体は「役割」ごとに欧文と和文の組で決める。`serif`（`\rmfamily`）・`sans`（`\sffamily`）・`mono`（`\ttfamily`）の3つは LaTeX の3系統に、`family={<名前>={...}}` で作った役割は `\kkbfamily{<名前>}` に対応する。`\kkbfamily{serif}` のように3系統も同じ命令で切り替えられる。

| キー | 中身 |
|---|---|
| `serif` / `sans` / `mono` | `{latin=<欧文>, latin-options={...}, ja=<和文>, ja-options={...}, weights={...}, command=<\命令>, text-command=<\命令>}`。書いた項目だけ置き換わる（`ja` だけ変える、など）。フォント名だけを変えると、前のフォント用の `-options` は捨てる |
| `family` | `{<名前>={latin=..., ja=...}, ...}`。任意の名前の役割を作る |
| `text` | 本文の役割。`sans`（既定）/ `serif`。和文も同じ側（ゴシック / 明朝）に揃う |
| `math` | 数式フォント（unicode-math の `\setmathfont`）。書いたその場で読み込む。`none` で beamer 既定の数式のまま |
| `math-options` | `\setmathfont` へのオプション |
| `ja-scale` | 和文の大きさ（欧文に対する倍率）。既定 1 |
| `preset` | 書体の一揃え。serif / sans / mono・`text`・既定の数式を入れ替える。`family` や `\kkbNewFontFamily` で足した役割は残る |

フォントはフォント名（`Noto Sans JP`）でもファイル名（`NotoSansJP-Regular.otf`）でも書ける。`-options` には fontspec のオプション（`BoldFont=...` など）をそのまま書く。

数式は、`math` を書かなければプリセットの既定（Latin Modern Math）を `\begin{document}` で入れる。ただし、それまでに自分で unicode-math を読んで `\setmathfont` を書いていれば、そちらを使う。

| プリセット | 欧文 serif / sans / mono | 和文 | 数式 | 必要なもの |
|---|---|---|---|---|
| `source`（既定） | Source Serif 4 / Source Sans 3 / Source Code Pro | 原ノ味明朝・原ノ味角ゴシック | Latin Modern Math | TeX Live だけ |
| `texconf2026` | Source Serif 4 / Instrument Sans / JetBrains Mono | Noto Sans JP（明朝は原ノ味）、`display` 役割（Source Serif 4 + Noto Sans JP Light） | Latin Modern Math | Instrument Sans・Noto Sans JP・JetBrains Mono のインストール |
| `none` | fontspec の既定（Latin Modern） | luatexja の既定（原ノ味） | beamer の既定 | — |

### 自分で書体の命令を作る

kkbookmaker の fontset と同じく、欧文と和文を組にした切り替え命令やウェイトの段を作れる。

```latex
% 欧文と和文を組にした切り替え命令。\kkbfamily{gothic} でも同じ
\kkbNewFontFamily\gothic{
  latin = SourceSans3,     latin-options = {Extension=.otf, UprightFont=*-Regular, BoldFont=*-Bold},
  ja    = HaranoAjiGothic, ja-options    = {Extension=.otf, UprightFont=*-Regular, BoldFont=*-Bold},
  weights = {                                 % ウェイトを足す（\kkbweight{<名前>} で切り替え）
    light = {latin = *-Light, ja = *-Light},
    w7    = {latin = *-Black, ja = *-Heavy},
  },
  text-command = \textgothic,                % \textgothic{...} も作る
}
\NewDocumentCommand\GothicW{m}{\gothic\kkbweight{w#1}}   % \HiraginoKakuGothic{N} と同じ形
\kkbRenewFontFamily\itshape{latin = SourceSerif4-RegularIt.otf}  % 既存の命令を作り直す
\kkbNewFontFamily\heavyja{ja = HaranoAjiGothic-Heavy.otf}        % 和文だけ・欧文だけでもよい
```

| 命令 | 中身 |
|---|---|
| `\kkbNewFontFamily{\命令}{<中身>}` | 切り替え命令を作る（定義済みならエラー）。中身は役割と同じキー。役割名は命令名（`\gothic` なら `gothic`） |
| `\kkbRenewFontFamily{\命令}{<中身>}` | 定義済みの命令（`\gtfamily`、`\itshape` など）を作り直す |
| `\kkbweight{<ウェイト>}` | `weights` で足したウェイトに切り替える。`\bfseries` と同じ仕組み（NFSS のシリーズ）なので、どの書体の中でも使える |
| `\kkbaddfontfeatures{latin={...}, ja={...}}` | 今の書体に OpenType の機能を足す（`Numbers=OldStyle`、`CharacterWidth=AlternateProportional` など）。局所 |

`weights` の名前は、`thin`・`extralight`・`light`・`semilight`・`regular`・`medium`・`semibold`・`bold`・`extrabold`・`black`（`heavy`）なら NFSS の標準のシリーズ名（`ul`・`el`・`l`・`sl`・`m`・`mb`・`sb`・`b`・`eb`・`ub`）に読み替える。ほかの名前（`w3` など）はそのままシリーズ名になる。各ウェイトのフォントは役割のオプション（`Extension` や `*` の型）を引き継ぐので、`*-Light` のように書ける。

fontspec・luatexja-fontspec の命令（`\newfontfamily`、`\newjfontfamily`、`\setmainfont`、`\addfontfeatures` …）もそのまま使える。

### 文字サイズ（どこでも書ける）

文字サイズも寸法と同じ単位で決めるので、用紙を変えても比率が保たれる（16:9 の 160mm 幅なら 22 単位 ≒ 10.4pt、`powerpoint` なら 22bp）。

| キー | 中身 |
|---|---|
| `size` | `\normalsize` の大きさ。既定 22 |
| `scale` | `\large` = size×scale、`\Large` = size×scale²、…、`\Huge` = size×scale⁵。既定 1.2 |
| `sizes` | `{large=30, LARGE=48, ...}` で各サイズを固定。`auto` で自動に戻す。`\small` 以下は自動なら size の 0.9 / 0.8 / 0.7 / 0.55 倍 |
| `leading` | `\normalsize` 以下の行送り（文字サイズの倍率）。既定 1.5 |
| `leading-large` | `\large` 以上の行送り。既定 1.25 |

任意の大きさは `\kkbfontsize{<値>}[<行送り倍率>]`（例 `\kkbfontsize{96}[1]`）。beamer の `\setbeamerfont{...}{size=\Large}` などはこのサイズの段に従う。値と行送りは展開してから読むので、マクロに入れておいて `\kkbfontsize{\mysize}[\mylead]` とも書ける（`\newcommand\mysize{20}`。`20/1.2` を入れたマクロや、`10pt` のような単位付きの値、`\the\mylen` でもよい）。

TikZ の `\node[…]` や tblr の `Q[…]` のように、オプションの中では `]` を書くとオプションがそこで閉じてしまう。行送りは `/` で区切って `\kkbfontsize{<値>/<行送り倍率>}` とも書けるので、そちらを使う。TikZ には、`font` の後ろに大きさを足すキー `kkb font size=<値>/<行送り倍率>` もある（`font=` を後に書くと中身ごと入れ替わるので、`font` の後に書く）。

```latex
\node[font=\sffamily\kkbfontsize{20/1.2}] {…};            % \kkbfontsize{20}[1.2] と同じ
\node[font=\sffamily\bfseries, kkb font size=20/1.2] {…};
\node[font=\sffamily, kkb font size=\mysize/\mylead] {…};  % マクロの値も同じ
\begin{tblr}{colspec={Q[l, font=\kkbfontsize{30/1.3}] X[l]}} … \end{tblr}
```

## 色（`color`）

xcolor の上に載る薄い層。役割の色はすべて xcolor の普通の色名として定義するので、`\color{accent}`、TikZ の `fill=accentsoft`、tcolorbox の `colback=panel`、tabularray の `bg=infosoft` のように、どこからでもそのまま使える。

| 役割 | 使いみち |
|---|---|
| `ink` / `muted` | 本文の文字 / 控えめな文字 |
| `surface` / `panel` / `line` | 地 / 箱の地 / 罫線 |
| `accent` / `accentstrong` / `accentsoft` | 主アクセント / その濃い色（見出しの文字など）/ 淡い色（塗り） |
| `info` / `infostrong` / `infosoft` | 副アクセント（補足）/ その濃い色（地や淡い色の上の字）/ 淡い色 |
| `alert` / `alertsoft` | 警告と淡い色 |
| `highlight` / `highlightsoft` | 強調（マーカーなど）と淡い色 |

| キー | 中身 |
|---|---|
| `palette` | 配色の一揃え。`default`（既定）・`texconf2026`・`kkbookmaker`、または `\kkbNewColorPalette` で作ったもの。切り替えても、自分で足した色は残る |
| `scheme` | `light`（白地、既定）/ `dark`（黒地）。`kkb={color/scheme=dark}` で1枚だけ、本文中の `\kkbeamersetup` で以降すべて |
| `<色名>=<値>` | 役割の色を白地・黒地の両方で変える。新しい名前なら色を足す（`brand=123456`） |
| `light={...}` / `dark={...}` | 白地だけ / 黒地だけの値（`dark={accent=7FD1CC}`）。白地の値は、黒地に別の値がなければ黒地でも使う |
| `beamer` | `true`（既定）なら beamer の本文の文字と地（`normal text`）を `ink` / `surface` にする。`false` で beamer 既定の黒と白に戻す |

値は 16 進の RGB（`2CA3A0`、`#2CA3A0` も可）か、xcolor の色の式（`teal`、`accent!20!surface`）。式は役割を定義するたびに計算し直すので、`default` 配色では `accent` を変えると `accentsoft` なども追随し、黒地では淡色が黒地向けに作り直される。

```latex
% 自分の配色。default の上に重ねるので、書かなかった役割は default の式で作られる
\kkbNewColorPalette{rose}{accent = C2185B, info = 00897B, dark = {accent = F06292}}
\kkbeamersetup{color/palette=rose}
```

自分で書いた `\definecolor` / `\colorlet`（`\colorlet{accent}{red}` など）は、そのまま効く。色と関係のない `\kkbeamersetup` や `kkb={...}` では消えない。色の設定が変わったとき（`color` を書いたとき、`kkb={color/...}` のフレームが終わったとき）は、役割の色がすべて設定の値で定義し直される。ずっと残したい色は `color={...}` に書く。

beamer の本文の文字と地のほかは、beamer の色（`frametitle`、`structure` など）には触らない。役割の色名を渡せば配色に追随する（`\setbeamercolor{frametitle}{fg=accentstrong}`）。

## 見出し（`heading`）

フレームタイトルを「レイアウト」と「飾り」の2層で作る。レイアウトはタイトル・小見出し（eyebrow）・副題をどこに置くかを決め、飾りはレイアウトが置いた部品の位置（TikZ のノード `title`・`eyebrow`・`subtitle`・`content`・`heading`・`page`）を使って描く。ノード `title`・`eyebrow`・`subtitle` は中身の幅の箱（複数行なら最も長い行の幅）なので、`title.east` は字の右端に来る。行の端まで広げたい部品は、中身を `\hbox to\linewidth{…}` で書く。

```latex
\kkbeamersetup{heading = {
  layout      = left,                    % left / center / right / side、または自分で作ったもの
  eyebrow     = \kkbsectionlabel,         % タイトルの上の小見出し
  decorations = {rule},                  % 描く飾りの名前（書いた順に重ねる）
  meta        = {December 17, 2026},     % 飾りに渡す自由な文字（\kkbheadingmeta）
  title-font  = \rmfamily\kkbfontsize{38}, title-color = ink,
}}
\kkbNewHeadingLayout{hero}{align=center, valign=center, height=360}
\kkbNewHeadingDecoration{dot}{\fill[accent] ([xshift=-12\kkbunit]eyebrow.west) circle (4\kkbunit);}
\kkbNewHeadingDecoration{glow}[behind]{...}          % [behind] で文字の後ろに描く
\kkbNewHeadingStyle{mine}{layout=hero, decorations={dot}, title-font=...}   % キーの組に名前を付ける
\begin{frame}[kkb={heading/style=mine}]{1枚だけ別の見出し}
```

- `heading` のキーを一度でも書くと、frametitle テンプレートが kkb のものに替わる。後から自分で `\setbeamertemplate{frametitle}{...}` を書けばそちらが勝つ。
- `phrase-break = true`（既定）で、和文のタイトルを文節の切れ目でだけ折り返す（「ベンチマー｜ク」のような切れ方をしない）。箱の題と中身も既定で同じ（箱のキー `phrase break=false` で切る）。本文でも `\kkbphrasebreak` / `\kkbnophrasebreak` で切り替えられる。文節は字の種類の切り替わりで推定する（辞書は使わない）。漢字＋送り仮名1字＋漢字（「差し替える」「送り出す」「読み方」）は1語として扱う。
- `max-lines = 1` と書くと、タイトルが2行以上になったページをログで警告する（見出しを短く1行に保つための確認）。
- 飾りの中では `\kkbheadingifeyebrow{有}{無}`、`\kkbheadingifsubtitle{有}{無}`、`\kkbheadingifmeta{有}{無}` で部品の有無を分けられる。章番号は `\kkbsectionnumber`、章のラベルは `\kkbsectionlabel`（章番号と章の題。`\section[短い題]{長い題}` と書いた章では短い題を出す）。

## 箱（`box`）

テキストボックスは tcolorbox のスタイルに名前を付けた「型」。形も飾りも tcolorbox のキーで書く。

```latex
\kkbNewBox{note}{colback=panel, colframe=line, arc=8\kkbunit}     % 環境 note を作る
\begin{note}[title=補足] … \end{note}                             % 1回だけキーを足すのも可
\kkbNewInlineBox{\tag}{colback=chip, arc=10\kkbunit}                % 行の中の箱 \tag{…}
\begin{kkbgrid}[raster columns=3] \begin{note}…\end{note} … \end{kkbgrid}   % 高さを揃えて並べる
\kkbeamersetup{box = {base = {arc=0pt}, note = {colback=accentsoft}}}   % 土台・型にキーを足す
```

`\begin{tcolorbox}[kkb note]` のように、型を tcolorbox のスタイルとしても使える。tcolorbox の命令はそのまま書いてよい。

箱の題と中身は、見出しと同じく和文を文節の切れ目でだけ折り返す（土台 `kkb box` の `phrase break`。既定 true）。両端揃えの箱で字の間が広がるときは `phrase break=false` にする（`\kkbeamersetup{box={base={phrase break=false}}}` ですべての箱）。

`kkbgrid` の `[ ]` には tcbraster のキー（`raster columns=2` など）と、並べた箱すべてに足すキー `every box={…}` を書ける。tcolorbox の `raster every box` は型のスタイルより先に効くので、型が決めたキー（`fontupper`、`icon size`、余白）は変わらない。`every box` は型のスタイルの後、箱ごとのキーの前に効く（箱ごとに書いたキーが勝つ）。

```latex
\begin{kkbgrid}[raster columns=3, every box={icon size=72\kkbunit, top=16\kkbunit}]
  \begin{step}[icon=images/a, title=仮組み] … \end{step}
  \begin{step}[icon=images/b, title=パッチ, top=24\kkbunit] … \end{step}   % この箱だけ top=24
\end{kkbgrid}
```

`kkbgrid` を `column` の先頭に置いても、前の空き（`raster before skip`）は入らない（単独の箱と同じく、段の上端に箱の上端がそろう）。

どの型にも `icon=<画像>` で絵を置ける。

| キー | 中身 |
|---|---|
| `icon=<画像>` | 絵を置く |
| `icon position=top` | 中身の頭（番号やタイトルより上）。既定 |
| `icon position=left` | 題の左（題がなければ中身の左）。絵の中心を文字の塊の中心にそろえる（題が2行なら2行の中ほど）。絵の高さと間も左向きの既定（`icon size=2em`、`icon gap=.6em`。em は題の字の大きさ）にする |
| `icon size` | 絵の高さ（既定 88 単位） |
| `icon gap` | 絵と次の行の間（`top`）、絵と題の間（`left`）。既定 24 単位 |
| `icon width` | `left` のときの絵の欄の幅（既定は絵の幅）。絵は欄の左に置く。横幅の違う絵を並べても、題の書き出しがそろう |

`icon position=left` の後に `icon size` / `icon gap` を書けば、左に置いたときの大きさと間を変えられる。

```latex
\begin{kkbgrid}[raster columns=2, every box={icon position=left}]
  \begin{card}[icon=images/snapshot, title=① 見た目の記録] … \end{card}
  \begin{card}[icon=images/dials, title=② パラメータの記録] … \end{card}
\end{kkbgrid}
\begin{tile}[icon=images/definition, icon position=left, icon size=60\kkbunit, icon width=60\kkbunit]
  \textbf{定義を変える編集}\hfill 後ろは全部組み直す     % 題なし: 中身の左に絵
\end{tile}
```

行の中に絵を置くときは `\kkbicon[<高さ>]{<画像>}`（高さは単位なしなら単位、既定 `1.5em`）。`\includegraphics` は絵の下端を基線に載せるが、`\kkbicon` は絵の中心を字の中心（和文の字の箱の上下の中点）にそろえる。tblr の `valign=m` のセルに入れても、隣のセルの字と上下がそろう。

```latex
ふつうの文章の行 & → \kkbicon[60]{images/quick} 即描き \\
```

## コードの枠（`code`）

コードの枠は KKluaverb で中身を生のまま組む。`\begin{…}` と `\end{…}` を単独の行に書けば、`\`、`{ }`、`%`、`#` もそのまま書け、フレームに `fragile` も要らない（ファイルを読む段階で `\KKcodeS` / `\KKcodeE` に書き換えて KKluaverb に渡す）。

```latex
\kkbNewCodeBox{mycode}{colback=panel, code color=ink}   % コードを生のまま書ける箱を作る
\begin{codeblock}[title=deck.tex, numbers, highlight=tex]
\begin{frame}[kkb={heading/style=lede}]   % 行番号つき、LaTeX の色分け
\end{codeblock}
\kkbNewCodeHighlight{py}{ { map = { codekeyword = { "def", "return" } }, options = { comment_char = "#" } } }
```

- 箱のキー: `numbers`（行番号）、`code font`、`code color`、`number color`、`highlight`（`none` が既定。用意済みは `tex` と `shell`）
- 用意済みの色分けが使う色名は `codekeyword`・`codefunction`（tex）、`codeprompt`・`termtext`（shell。`termtext` は注釈）。look や利用者が定義していなければ、箱の中だけそれぞれ `accentstrong`・`infostrong`・`accent`・`muted` を当てる。`\colorlet{codeprompt}{…}` のように定義すれば、そちらが使われる
- 行番号の欄の幅は code font の字で測る（`number width`、既定 `2.4em`）。code font を小さくしても欄だけ広く空かない。箱の中身の地の書体（`fontupper`）も code font になる
- 箱の中では luatexja の和欧間の空きを切る（`autoxspacing=false` が既定）。コードの半角空白がそのまま 1 字分になる。和文と欧文の間を空けたいときは `autoxspacing=true`
- 行の印 `mark lines={<範囲>/<色名>, …}`: 範囲は `n` か `n-m`（箱の中の何行目か。1 から数える）、色を省くと `accent`。印は枠の左の余白に縦に引き、続く行はつながる。幅は `mark width`（既定 5）、位置は外枠の左端からの `mark inset`（既定 8）。範囲の書き間違いはエラーになる

  ```latex
  \begin{codeblock}[title=main.tex, numbers, mark lines={1-3/accent, 5-6/info, 8}]
  ```
- コードの行が箱の幅を超えたら「コードの 2 行目が箱の幅を 12.3pt はみ出しています」と警告する（overfull の警告だけではどの行か分からないため）。KKluaverb の折り返しで 1 行が 2 つの行の箱になっても、行の数え方は変わらない
- `number width`・`mark width`・`mark inset` は単位の数か寸法（`5` と書けば 5 単位）
- これらは look に依らない。`\kkbNewCodeBox` で作った箱はどれも同じに組む（検査は `bash tools/test-code.sh`）
- KKluaverb の命令（`\KKverb|…|`、`\KKvSetMap` など）はそのまま使える
- KKluaverb（v2.3.0 で確認）が TeX から見える場所に入っている必要がある

## 見た目の一揃え（`look`）

`\kkbeamersetup{look=<名前>}` で `kkbeamer-look-<名前>.sty` を読む（プリアンブル専用）。中身は寸法・書体・配色・見出しのスタイル・箱の型・beamer のテンプレートの組で、どれも後から `\kkbeamersetup` や `\setbeamertemplate` で上書きできる。

| look | 中身 |
|---|---|
| `ivory` | anthropic.com / claude.com の見た目に寄せた非公式の作例。Anthropic とは関係がなく、ロゴやマークは使っていない。書体は公開されている近いものに置き換えた |

`ivory` の主な部品（詳しくは `tex/kkbeamer-look-ivory.sty` の冒頭）:

- 書体: 明朝主体。見出し・本文・箱の文章は Heuristica と原ノ味明朝（= Noto Serif JP。見出しは Medium）、チップ・表・グラフは Instrument Sans と Noto Sans JP（和文の太字は Medium）。ゴシック主体にするなら `\kkbeamersetup{font={text=sans}}`
- 見出しのスタイル: `ivory`（章ナビ + セリフ）、`ivory-title`（章ナビを省いたセリフの見出し。図の多いページ）、`ivory-sans`（サンセリフの題 + 右のメタ欄）、`ivory-bar`（罫線で挟んだ帯）、`lede`（宣言文。`\lead{…}` の部分だけサンセリフ。和文は Noto Sans JP Regular）、`statement`（黒地の扉と地平線）
  - 見出しが1行に収まらなければ、字を一段下げる（`\kkbeamersetup{ivory={title-size=auto}}` が既定。`title-size=<数>` で大きさを決める）
  - 章ナビ・フッターは短い題、章の扉は長い題を出す（`\section[短い題]{長い題}`。beamer の慣習どおり）
- 箱: `card`、`tile`、`step`、`callout`、`aside`、`quotebox`、`blockquote`、`panel`、`datacard`、`codeblock`、`terminal`、`window`、`bubble`、`reply`
- 行内の部品: `\chip`、`\code`、`\badge`、`\button[primary]`、`\marker`（黄の塗りと太字。`\marker[accentsoft]{…}` で色を選ぶ）、`\kkbmeta{分類}{日付}`、`\kkbrow{左}{右}`、`\prompt{…}`
- そのほか: `\kkblabelbar`、`\kkbcaption`（番号の欄なしは `\kkbcaption*{題}{説明}`）、`\kkbagenda`（罫線で区切った番号と章題）、表 `kkbtable`（格子）と `kkbdata`（行の罫線。見出しの行がない表は `head=false`）、フッター
- 段階の表示 `\kkbstages{<今の番号>}{<項目>, <項目>, …}`: 章ナビと同じ見た目で項目を並べ、今の項目に印を付ける。見出しの小見出しの行に置く

  ```latex
  \begin{frame}[kkb={heading/eyebrow=\kkbstages{2}{振り分け, 重ねる, 答え合わせ}}]{…}
  ```
- 比較の横棒 `kkbbars`: 項目の名前を棒の上に、値を棒の右に置く。主役は `[hero]`（clay）、ほかの色は `[color=<色名>]`。環境のキーは `width`（図の幅）、`bar`（棒の太さ、既定 30）、`gap`（棒の下から次の名前まで、既定 24）

  ```latex
  \begin{kkbbars}[width=300]
    \kkbbar{フルコンパイル}{1300}[約 1.3 s]
    \kkbbar[hero]{このエンジン}{34}[約 34 ms]
  \end{kkbbars}
  ```
- 空き `\kkbvgap[<倍>]`: 段落を終えて `\kkbgap` の倍数だけ縦にあける（既定 1 倍）。行送りの補いを足さないので、空きが刻みどおりになる
- ベンチマーク表 `kkbbench`（X の発表画像の型）: 横罫だけ、主役の列を clay の細い線の角丸で囲み、塗るのは主役が勝ったセル（`\win`）だけ。競合が勝ったセルは `\rival`

  ```latex
  \begin{kkbbench}[hero=2, head=.34]
    方法 & 段落ごと & 全部 \\  1文字の修正 & \win 34 ms & 1.3 s \\
  \end{kkbbench}
  ```
- 図とグラフのスタイル（図は tikzify で起こす）: TikZ の `kkb fig box` / `kkb fig hero`（clay の地に黒い破線の枠。自分のスタイルの前に書いても後に書いても、寸法と書体は残る）/ `kkb fig arrow`、pgfplots の `kkb chart`（軸は左と下だけ、横の目盛線、刻みなし）と `kkb series=<色>`、線の右端の系列名 `\kkbendlabel{名前}`
- 表紙は2型: `hero`（既定。黒地と地平線）と `talk`（`\setbeamertemplate{title page}[talk]`。地 `coverbg` に左寄せのセリフの題、右に `\titlegraphic` の絵）。`\begin{frame}[plain]\titlepage\end{frame}` と書く。表紙と章の扉は用紙の大きさの絵なので、フレームの縦位置（`[t]`・`[c]`・`[b]`、既定の `valign=middle`）によらず用紙の上端から組まれる
- 章の扉 `\sectionpage`: 右に色の正方形に入れた挿絵、番号は正方形の上端、題は正方形の上下の中央（挿絵がなくても題は用紙の上下の中央）。挿絵は `\kkbsectionart[<地の色>]{<画像>}` で次の章に付ける
  - `[ ]` にはキーも書ける: `\kkbsectionart[color=sky, title={扉だけの題}, title-width=480]{<画像>}`
  - 題は和文を文節の切れ目でだけ折り返し、欧文の語の途中では切らない。2 行に収まるまで字を 64 → 56 → 48 と下げる
- 絵を主にしたページ `kkbphotopage` と、枠を覆うように絵を敷く `\kkbcoverimage[round=<角丸>, focus=<x>/<y>]{<幅>}{<高さ>}{<画像>}`。型は `layout=full|split|band|center`（全面・左右の片側・上の帯・全面で下の中央に題）。キーは `focus`・`side`・`ratio`・`height`・`width`・`color`・`size`・`kkb`。写真に限らず、生成したイラストを主にしたページにも使える（`tests/ivory-photopage.tex`）

  ```latex
  \begin{kkbphotopage}[layout=split, side=right]{images/fern}{どうやって\\実現したの？}
  \end{kkbphotopage}
  ```
- コードの箱 `codeblock`・`terminal`: 題を書かなければ上の帯を出さない。行番号の欄・行の印（`mark lines`）・和欧間の空き・はみ出しの警告は code モジュールのもの（「コードの枠」の節）
- 書体: Instrument Sans（字幅 1.06 倍）、Heuristica、JetBrains Mono、Noto Sans JP、Latin Modern Math（TeX 本来の数式の字）。Instrument Sans は TeX Live にないので別途インストールが要る
- 色の役割: 強調は2色。accent（clay。字は `accentstrong` = B3583A、面は `accentsoft`）と、対比の `info`（sky。字は `infostrong`、面は `infosoft`）。`paper` と `paperink` は黒地の範囲でも白い紙とその字、`onaccent` は clay の地に載せる字
- アクセントはサイトと同じ clay。`color={accent=29AEA7, accentstrong=10706B, accentsoft=C7F1EF, clay=29AEA7}` の1行でティールにできる

## スライドの作法と検査

見本は次の作法で組む（`examples/ivory-demo.tex` の冒頭にも書いた）。

- 1枚に言うことは1つ。本文は 24 単位以上で、灰色の小さな二次ラベルを控える
- 余白は `\kkbgap`（24 単位）の刻み。揃えは左（扉と問いのスライドだけ中央）
- 見出しは短く1行。折り返すときは文節の切れ目で
- 学問的なグラフは TikZ / pgfplots（tikzify）、表はベンチマーク表の型を tblr で

`tools/layout-check.py` は PDF を画像にして、墨のある範囲から次を調べる。

- 本文の左端・右端が余白にそろっているか、本文の中で揃えが混ざっていないか
- 本文が左右の余白に入り込んでいないか（図の箱が本文の幅を超えたときなど）
- 本文の塊の間が `\kkbgap` の倍数か
- 見出しの下の空きと用紙の下端までの空きが釣り合っているか
- 本文がフッターの帯に入り込んでいないか

見出しの位置と余白は、kkbeamer がログに書く `KKLAYOUT` 行から読む。

```sh
bash tools/test-layout.sh                                  # 検査用の文書と見本を組んで調べる
python3 tools/layout-check.py build/ivory-demo.pdf --pages 9 --verbose
```

## 絵

見本と作例の表紙・章の扉・アイコンは、画像生成で描いた絵（`examples/images/`、`examples/texconf2026/images/`）。kkbeamer の sty は絵を持たない。

## 設定の効く範囲

| 書く場所 | 効く範囲 |
|---|---|
| プリアンブルの `\kkbeamersetup{...}` | 文書全体。`geometry/paper` と `font` の書体はここでしか書けない |
| 本文中（フレームの間）の `\kkbeamersetup{...}` | それ以降のフレームすべて |
| フレームオプション `\begin{frame}[kkb={...}]` | そのフレームだけ。次のフレームで元に戻る |

## 寸法の単位

単位なしの数は「単位」として読む。1単位 = 用紙幅 / `geometry/design-width`（既定 960）。用紙を変えても、単位で書いた寸法は同じ比率で追随する。`10mm` のように単位を付ければ実寸になる。本文中では `\kkbunit` が 1 単位の長さ（例 `\hspace{30\kkbunit}`）。

`\kkbu{<数>}` は、<数> 単位を pt の値（`5.69055pt` のような文字）に展開する。`\kkbunit` は寸法のレジスタなので、値を展開して読む場所では使えない。たとえば arrows.meta の矢じりの `length=10\kkbunit` は Missing \endcsname で止まる。そういう場所では `\kkbu` を使う。

```latex
\draw[-{Stealth[length=\kkbu{10}, width=\kkbu{9}]}] (0,0) -- (100\kkbunit,0);
```

本文の大きさに合わせた寸法には、`\kkbbodywidth` と `\kkbbodyheight` を使う。普通の文書の `\linewidth`・`\textheight` のように `.6\kkbbodyheight` と書けて、用紙・余白・見出しが変わっても追随する。

- `\kkbbodywidth`: 本文の幅。段組（column）や minipage・箱の中でも、フレームの本文の幅のまま（`\linewidth` は段組の中では段の幅になる）
- `\kkbbodyheight`: 本文に使える高さ。見出しの下端から title-gap をあけた所から、フッターの帯の上端まで。見出しが2行になれば、その分だけ減る。`valign=middle` では、上下の空きを釣り合わせたまま帯に入らない高さ

```latex
\includegraphics[width=.5\kkbbodywidth, height=.6\kkbbodyheight, keepaspectratio]{…}
```

比で指定した用紙は幅 160mm 固定（16:9 なら 160×90mm）なので、1単位 = 1/6mm。`powerpoint`（960×540bp）なら 1単位 = 1bp。

## 落とし穴

kkbeamer の上で beamer・TikZ を書くときに、つまずきやすいところ。

- **フレームの本文を `{…}` で始めると、題か副題になる。** beamer は `\begin{frame}{題}` の後に続く `{…}` を副題として読む（題を書いていなければ題として読む）。間に改行や空白があっても同じ。本文の頭で字の設定を変えるときは、`\begingroup … \endgroup` で包むか、`{` の前に `\relax` を置く。

  ```latex
  \begin{frame}{題}
    \begingroup\rmfamily\kkbfontsize{30}[1.3] 本文の文。\par\endgroup   % {\rmfamily …} と書くと副題になる
  \end{frame}
  ```

- **自分で作る TikZ のスタイルの名前が、TikZ のキーとぶつかる。** `step`・`in`・`out`・`text` などは TikZ のキーなので、`\tikzset{step/.style={…}}` と書いて `\node[step]` に使うと「requires a value」のエラーになり、元のキー（`grid` の `step` など）も壊れる。自分のスタイルには `lb step`・`my title` のように前に語を足した名前を付ける。

- **TikZ や tblr のオプションの中では `]` を書けない。** `\node[font=\kkbfontsize{20}[1.2]]` は最初の `]` でオプションが閉じる。行送りは `\kkbfontsize{20/1.2}` と書く（「文字サイズ」の節）。

- **`valign=middle` の上下の空きは墨で測るが、TikZ の絵は外枠で測る。** `geometry/ink`（既定 true）は、本文の頭と末尾にある墨のない高さ・深さ（表の外側の rowsep、`cases` の支柱、`columns[T]` が段の頭に置く高さ、`\phantom`）を数えずに上下を釣り合わせる。ただし TikZ の絵と、回転・拡大した箱は中を見ずに外枠を墨とするので、複数行のノードの行送りの深さなど、絵の外枠の中の空きは数えられる（ノードに `text depth=0pt` を付けるか、`anchor=south` で置く）。また墨で測るのは本文の上端と下端だけで、本文の中の部品の間の空き（段組の下に表の外側の rowsep が残る、など）は箱の寸法のまま。以前の置き方に戻すには `ink=false`。

- **展開して読む寸法には `\kkbunit` が使えない。** 矢じりの `length=` などには `\kkbu{10}` を書く（「寸法の単位」の節）。

## 装飾との分担

geometry・font・color は寸法・書体・文字サイズ・色の値だけを決め、`headline`・`footline`・`frametitle`・`background` などのテンプレート（装飾）には一切触らない。heading は `heading` のキーを書いたときだけ frametitle テンプレートを持ち、look は自分のテンプレート（フッター・表紙など）を持つ。どれも後から書いた `\setbeamertemplate` が勝つ。装飾は別のモジュールや利用者が beamer のテンプレートとして書く。寸法は次のように効く。

- `headline` / `footline` テンプレートの出力は、高さ `head` / `foot` の箱に入る。箱の中では上詰めで、テンプレート側で `\vfill` を使えば下詰めや中央にできる。中身が帯より高くても帯の寸法は変わらない（下へはみ出す）。
- `frametitle` テンプレートの出力（タイトル箱）は上端が `head` の位置に来る。本文はタイトル箱の下端から `title-gap` 下で始まる。タイトル箱の内側の余白や位置はテンプレート次第（beamer 既定のテンプレートは用紙幅いっぱいの箱に 0.3cm の内余白で描く）。
- 補助線（`guides`）はテンプレートを使わず、ページ出力時に用紙全体へ重ねて描く。

## ディレクトリ

| パス | 役割 |
|---|---|
| `tex/kkbeamer.sty` | 入口。`\kkbeamersetup`、フレーム単位の上書き |
| `tex/kkbeamer-geometry.sty` | 用紙と寸法 |
| `tex/kkbeamer-font.sty` | 書体・数式フォント・文字サイズ |
| `tex/kkbeamer-color.sty` | 役割の色と配色 |
| `tex/kkbeamer-heading.sty` | 見出し（レイアウト + 飾り） |
| `tex/kkbeamer-box.sty` | 箱の型（tcolorbox） |
| `tex/kkbeamer-code.sty`、`kkbeamer-code.lua` | コードの枠（KKluaverb） |
| `tex/kkbeamer-phrase.lua` | 和文を文節の切れ目でだけ折り返す |
| `tex/kkbeamer-look-ivory.sty` | look=ivory |
| `examples/ivory-demo.tex` | look=ivory の見本（表紙・章の扉・見出し5型・箱・表・グラフ・コード） |
| `examples/images/` | 見本の絵（画像生成で描いたもの） |
| `examples/texconf2026/` | TeXConf 2026 の発表を look=ivory で組み直した作例 |
| `examples/geometry-demo.tex` | 補助線つきの見本 |
| `examples/font-demo.tex`、`font-demo-texconf.tex` | 同じ本文（`font-demo-body.tex`）をプリセットだけ替えて組む見本 |
| `examples/font-commands-demo.tex` | 自分で書体の命令を作る見本（ウェイトの段、見出し書体、斜体の差し替え、OpenType の機能） |
| `examples/color-demo.tex` | 3つの配色と自分の配色を、白地と黒地で並べる見本 |
| `tests/geometry-measure.tex` | PDF 上の実座標で寸法を照合する検査 |
| `tests/font-measure.tex` | 実フォント名と文字サイズ・行送りを照合する検査 |
| `tests/font-commands.tex` | 利用者が作る書体の命令を照合する検査（共通の道具は `tests/fonttest-lib.tex`） |
| `tests/color-measure.tex` | 役割の色の値と、ページの地・文字の色を照合する検査 |
| `tests/geometry-ink.tex` | 上下の中央を墨で測る検査 |
| `tests/code-measure.tex` | コードの枠（行番号の欄・行の印・はみ出しの警告）の検査 |
| `tests/ivory-fullpage.tex`、`ivory-photopage.tex` | look=ivory の全面の型と、絵を主にしたページの検査 |
| `tools/build.sh` | ビルド（`--render` でページ PNG も） |
| `tests/layout-measure.tex` | 余白・揃え・上下の釣り合いを調べる検査用の文書 |
| `tools/test-geometry.sh`、`test-font.sh`、`test-color.sh`、`test-heading-box.sh`、`test-layout.sh`、`test-code.sh` | 各モジュールの検査一式 |
| `tools/layout-check.py` | PDF の画像から余白・揃え・空きの釣り合いを調べる |

```sh
bash tools/build.sh --render examples/geometry-demo.tex   # build/ と build/render/
bash tools/build.sh --render examples/font-demo.tex       # 原稿のフォルダで組む（latexmk -cd）
bash tools/test-geometry.sh                               # ALL PASS で合格
bash tools/test-font.sh
bash tools/test-color.sh
bash tools/test-heading-box.sh
bash tools/test-layout.sh
bash tools/test-code.sh
bash tools/build.sh --render examples/ivory-demo.tex
```

## ライセンス

MIT ライセンス。
