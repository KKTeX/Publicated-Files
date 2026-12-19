# kkbeamer

[README の PDF](README.pdf) ／ [LuaLaTeX 原稿](README.tex)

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
    script = ja,                         % ja / latin（欧文が主のスライド）
  },
  color = {
    palette = texconf2026,               % default / texconf2026 / kkbookmaker / 自分の配色
    scheme  = light,                     % light / dark
    accent  = 2CA3A0,                    % 役割の色を変える（16 進か xcolor の式）
  },
}
```

## 必要なもの

- LuaLaTeX（TeX Live 2026 で確かめている）。使うパッケージ（luatexja、tcolorbox、tabularray、pgfplots、KKluaverb、luwa-ul など）は、どれも TeX Live に入っている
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
| `examples/guide.tex` | kkbeamer と look=ivory の使い方を、ivory で組んだスライド（34 枚）。書き方のページは、左にコード、右にその組み上がり |
| `examples/guide-en.tex` | guide の英語版（34 枚。同じページを同じ順に組む。look=ivory に `font={script=latin}`） |
| `examples/animation-demo.tex` | 1 から 5 までの和を図で示す。フェード・プッシュ・ワイプを使う（5 ページ、配布用は 4 ページ） |
| `examples/motion-demo.tex` | 文字・図・経路・モーフの見本（10 ページ） |
| `examples/studio-demo.tex` | 線描画、カメラ、分配法則、データ、コード、特殊効果（14 ページ、配布用は 12 ページ） |
| `examples/rare-demo.tex` | 動きの標本室。紙吹雪、手描きの印、点が残す軌跡など（8 ページ） |
| `examples/advanced-demo.tex` | 放物線を動かす。平方完成の途中式、グラフの平行移動、ヒントと答えの開閉（8 ページ、配布用は 6 ページ） |

```sh
bash tools/build.sh --render examples/guide.tex
bash tools/build.sh --render examples/guide-en.tex   # 英語版
```

## アニメーション（`animation`）

[アニメーションマニュアル](viewer/animation.md) に、TeX64 での再生手順、[コマンド早見表](viewer/animation.md#コマンド早見表)、[効果名一覧](viewer/animation.md#効果名一覧)、[Ivory MV 全 18 枚の解説](viewer/animation.md#実例-ivory-mv) をまとめた。

通常の PDF には文字や図をそのまま残す。オブジェクトの動きは対応プレイヤーで再生できる。見本は `examples/motion-demo.tex`（10 ページ）。対応する TeX64 開発版では `node tools/tex64-preview.mjs` で実演を開ける。開発版の接続方法、ブラウザでの再生方法、PDF.js からの使い方は [viewer/README.md](viewer/README.md) にまとめた。

```sh
bash tools/build.sh examples/motion-demo.tex
node tools/animation-preview.mjs build/motion-demo.pdf  # build/motion-demo.html
node tools/animation-gallery.mjs                      # build/animation-gallery.html で効果を選んでコードをコピー
```

### 式変形を一行ずつ見せる

```latex
\begin{frame}{平方完成}
  \begin{kkbderive}
    y=x^2-4x+3 \\
    y=x^2-4x+4-1 \\
    y &=& (x-2)^2 &-& 1
  \end{kkbderive}
\end{frame}
```

`\\` で区切ると、通常の PDF では 1 行ずつページを送り、`handout` と `trans` では全行を縦に並べる。フレームの先頭からオーバーレイ番号を使うので、式変形だけのフレームに入れるとよい。`\begin{kkbderive}[.6]` で切り替えを 0.6 秒にする（既定は 0.8 秒）。

プレイヤーでは同じ項が次の位置に移る。`=`、`+`、`-`、`\times`、`\cdot`、`\le`、`\ge`、`\approx`、`\Rightarrow` で自動分割する。区切りを自分で決める行では、上の最終行のように `&` を置く。その行では自動分割を行わない。対応は TeX の記述で決めるため、同じ意味の別表記は別の項として扱う。自分でフレームを分ける場合は `transition=morph` と `\kkbmath[式の名前]{x+1=y}` を使う。複数の式には別々の名前を付ける。

### クリックで説明を進める

```latex
\begin{frame}{頂点を求めよう}
  \kkbobject{hint}{ヒント}\quad
  \kkbanimate[trigger=hint,in=wipe]{平方完成してみよう。}
  \begin{kkbsteps}
    \item $x^2-4x+4$ を $(x-2)^2$ にまとめる。
    \item 頂点は $(2,-1)$。
  \end{kkbsteps}
\end{frame}
```

「ヒント」を押すと説明が開き、もう一度押すと閉じる。ほかの場所をクリックすると箇条書きが一つずつ現れる。`kkbsteps` は一段の箇条書き用。`[start=with,stagger=.2]` なら 0.2 秒間隔で自動的に現れる。静止 PDF ではヒントも答えも見える。

### 同じ図を続けて動かす

```latex
\kkbNewAnimation{notice}{emphasis=pulse,duration=.6}
\begin{frame}
  \kkbobject{point}{$\bullet$}\hfill\kkbobject{goal}{$\circ$}
  \kkbplay{point}{move={80,0}}
  \kkbplay{point}{to=goal,path=arc,duration=.9}
  \kkbplay{goal}{style=notice,start=with}
  \kkbplay{point}{home}
\end{frame}
```

1 回目で点が右に 80 移り、2 回目で弧を描いて丸の中心に移る。丸も同時に強調される。3 回目で点が元に戻る。

- `\kkbplay{名前}{設定}` は本文中の効果に続き、記述順に実行する。既定は `start=click,out-start=after`。`\kkbplay<2>{a,b}{style=notice,stagger=.1}` なら 2 枚目のオーバーレイで a と b を 0.1 秒ずらして強調する。`style` より後ろの指定で秒数などを上書きできる。
- `move={横,縦}` は現在地からの移動量。右と下が正。`to` は相手の組版時の位置を使う。`home` は元の位置・角度・倍率に戻す。
- 自由な経路は効果一覧の「移動経路」→「経路を描く」で作れる。クリックで点を足し、ドラッグで移動して、コードをコピーする。`smooth` で点を通る曲線にし、`orient` で進行方向に向ける。

`examples/advanced-demo.tex` はこれらを一緒に使う見本。`node tools/animation-preview.mjs build/advanced-demo.pdf` で操作できる HTML、`node tools/animation-video.mjs build/advanced-demo.pdf` で無音の MP4 を作れる。必要なソフトとオプションは [再生方法](viewer/README.md) を参照。

### 文字・数式・図を動かす

```latex
\begin{frame}{平方完成}
  $x^2+6x+5$\par
  \kkbanimate[in=wipe,start=click]{$=x^2+6x+9-4$}\par
  \kkbanimate[in=rise,emphasis=highlight,start=click]{$=(x+3)^2-4$}
\end{frame}
```

- `\kkbanimate[設定]{内容}` は内容を一つの横箱にする。オプションを省くとフェードイン。数式は `{$...$}`、画像は `{\includegraphics{...}}`、TikZ は絵全体を囲むか、ノードの中に書く。入れ子では一番外側を動かす。
- `\kkbanimate<2->[in=zoom]{答え}` と書くと、通常の PDF でも 2 ページ目から答えが出る。表示前は幅と高さを確保する。`start=click` だけでは PDF のページは増えない。配布時にも段階を分けたいときは beamer のオーバーレイを併用する。
- `\begin{kkbanimation}[in=fly]{.6\linewidth} ... \end{kkbanimation}` は幅を指定し、複数段落や箱をまとめて動かす。オーバーレイ指定は環境名の直後に書く。
- `\kkbanimatetext[in=rise,by=letter,stagger=.06]{順に見せる}` は文字ごとに動かす。`by=word` は空白で区切る。装飾命令や数式を含まない短いテキスト向け。文字ごとに箱を分けるため、通常のカーニングや合字は引き継がれない。

| オブジェクトのキー | 既定値 | 意味 |
|---|---|---|
| `in`, `emphasis`, `path`, `out` | それぞれ `none` | 登場 → 強調と移動を同時に再生 → 退場。必要な種類だけ指定する |
| `start`, `out-start` | `with`, `click` | 最初の動作と退場の開始。`click` は次のクリック、`with` は直前と同時、`after` は直前までの動作が終わった後 |
| `duration`, `delay`, `hold` | 共有の秒数、0、0 | 1 動作の秒数、開始の遅延、退場前の待ち時間 |
| `repeat`, `reverse` | 1、`false` | 強調・移動を 1〜99 回繰り返す。往復は `reverse`。強調・移動がなければ登場、登場もなければ退場を繰り返す |
| `ease` | `smooth` | 加減速。`linear`、`in`、`out`、`spring` も選べる |
| `direction` | `right` | 飛び込みなどの進行方向。`left`, `up`, `down`, `up-right`, `up-left`, `down-right`, `down-left` も使える |
| `dx`, `dy` | 160、0 | 移動の基準ベクトル。用紙幅を `design-width` として右と下が正。閉じた経路では大きさと向きを決める |
| `route` | なし | `route={90/-60,200/0,250/50}` のように元の位置からの整数座標を順に指定し、折れ線で結ぶ |
| `scale`, `angle`, `color` | 1.3、360、`F29B32` | 強調の拡大倍率、時計回りの回転角（度）、色（6 桁の 16 進数） |
| `id` | 自動 | ページ間で同じ要素に付ける名前。英数字、ハイフン、ピリオド、下線で 1〜48 字。ページ内で重複させない |
| `by`, `stagger` | `letter`、0.05 | `\kkbanimatetext` で分ける単位と開始間隔（秒） |

同じフレームの続きでは、前のページにあった要素の登場は繰り返さない。`\only` などで対象の順番が変わる場合は `id` を明示する。クリックで要素が消える指定も、静止 PDF では消える前の状態で残る。

### モーフ

前後のページで同じ ID を付け、移動先に `transition=morph` を指定する。位置・大きさはそれぞれのページで組んだ結果から決まる。中身が違えば移動しながらフェードで入れ替わる。

```latex
\begin{frame}
  \kkbmorph{eq}{$a^2+b^2=c^2$}
\end{frame}
\begin{frame}[kkb={animation={transition=morph,duration=.9}}]
  \hfill{\Large\kkbmorph{eq}{$a^2+b^2=c^2$}}
\end{frame}
```

### 画面切り替え

切り替え先のフレームに指定する。例えば、フレームが変わるときはプッシュ、同じフレームで答えが出るときはフェードにする。

```latex
\kkbeamersetup{animation={transition=push, overlay=fade, duration=0.4}}
\begin{frame}{問題}
  $1+2+3+4+5=$\uncover<2->{$15$}
\end{frame}

% このフレームに入るときだけワイプ。次のフレームでプッシュに戻る
\begin{frame}[kkb={animation={transition=wipe, duration=0.55}}]{解き方}
  同じ階段を二つ合わせると、5 行 6 列の長方形になる。
\end{frame}
```

| キー | 既定値 | 効果 |
|---|---|---|
| `transition` | `none` | フレームの最初のページに入るとき |
| `overlay` | `none` | 同じフレームの 2 ページ目以降に進むとき（`\pause`、`\uncover` など） |
| `direction` | `right` | プッシュ・ワイプなどの進行方向。`left`, `up`, `down` も使える |
| `duration` | `0.35` | 切り替えにかける秒数（0.001〜3600）。ページは自動で進まない |
| `enabled` | `true` | `false` で kkbeamer の画面切り替えと要素のアニメーションをまとめて切る |

`transition` と `overlay` には `none`（指定なし）、`fade`（徐々に重ねる）、`push`（左から新しいページで押し出す）、`wipe`（左から順に見せる）を指定できる。ページ全体に効く。本文で `\transfade<2>[duration=0.2]` などを直接書くと、そのページではそちらが優先される。

標準の切り替え効果は beamer の命令で PDF のページ属性 `/Trans` に記録する。対応していないビューアでも、通常のページ送りで同じ内容を読める。`handout` と `trans` では kkbeamer の効果を自動で切る。重ねて表示する内容の選び方は、通常どおり beamer のオーバーレイ指定に従う。

モーフなど PDF 標準に対応する効果がない場合は、PDF 側にフェードを指定する。PDF の閲覧ソフトによっては全画面表示が必要な場合や、効果が再生されない場合がある。

### 線を描き、式の一部に注目する

見本は [examples/studio-demo.tex](examples/studio-demo.tex)。`bash tools/build.sh examples/studio-demo.tex` の後、`node tools/animation-preview.mjs build/studio-demo.pdf` で操作できる HTML を作る。`node tools/animation-gallery.mjs --studio` は、今回の登場・退場・強調を選んで試せる一覧を作る。

```latex
\begin{frame}
  \begin{tikzpicture}
    \draw[kkb draw=2,thick] (0,0) parabola (3,2);
    \draw[kkb scan=1.5,blue] (0,0) -- (3,0);
  \end{tikzpicture}
  \kkbanimate[emphasis=spotlight,start=click,duration=2]{$y=x^2$}
\end{frame}
```

- `kkb draw` は線を描く（既定 1.5 秒）。`kkb scan` は光を走らせる（既定 1.2 秒）。続けて行うときは `\draw[kkb fx={in=draw,emphasis=scan,duration=2,color=FFD369}] ...;` と書く。消すときは `out=draw`。一筆ごとに指定する。塗りつぶし、複雑なクリップ、画像、文字の輪郭は対象外。線の情報を取得できないときは横方向に表示する。
- `spotlight` は対象を残して周囲を暗くする。既存の要素なら `\kkbplay{formula}{emphasis=spotlight,duration=2}` を使う。実際の ID には半角英数字などを使う。
- `\kkbcamera{graph}` は `\kkbobject{graph}{...}` に寄る。`\kkbcamera[scale=2.5,duration=1]{formula}` で次の対象に移り、`\kkbcamera{home}` で全景に戻る。既定はクリックで開始、2 倍、0.85 秒。対象やページの端が切れないよう倍率と位置を調整する。`home` はカメラで予約した名前。

### 式を分ける、まとめる

```latex
\begin{frame}
  \begin{kkbderive}[1.2]
    a(b+c) \\ ab+ac \\ a(b+c)
  \end{kkbderive}
\end{frame}
```

同じ式片が一つから複数に増えたときはコピーが移動し、減ったときは一つに集まる。上のように英数字と括弧、加減号などで書いた単純な分配式では文字単位で分ける。複雑な式の区切りは `a&(&b&+&c&)` と `a&b&+&a&c` のように指定する。式の正しさや同値性は判定しない。

### 数値・グラフ・表・コード

```latex
\begin{frame}
  \kkbcount[duration=2,decimals=2]{0}{3.14}\par
  \kkbchart{A/12/blue,B/18/orange}\quad
  \kkbchart[type=pie,start=click]{A/12/blue,B/18/orange}
\end{frame}
\begin{frame}
  \begin{kkbtableanim}[by=column]{lrr}
    月 & 4月 & 5月 \\
    人数 & 12 & 18
  \end{kkbtableanim}
\end{frame}
```

- `\kkbcount` は始値から終値まで表示する。`decimals` は 0〜5（既定 0）。中間値はブラウザで描くため書体に差が出る。完了時と通常の PDF には TeX で組んだ終値を使う。
- `\kkbchart` は少数の正のデータを `名前/値/色` で指定する。色は省略可。棒グラフは最大値に合わせて伸び、円グラフは扇形とラベルが順に現れる。自分で描く棒は `\fill[kkb bar=1,blue] (0,0) rectangle (1,3);` で下から伸ばせる。
- `kkbtableanim` は単純な `tabular` 向け。`by=row`（既定）、`column`、`cell` の単位でクリック表示する。`start=with,stagger=.25` で自動表示もできる。結合セルや罫線コマンドを含む表には従来の表環境を使う。
- `codeblock` や `terminal` の開始行に `[focus lines={1|2-3|4}]` を付けると、クリックごとに 1 行目、2〜3 行目、4 行目を強調する。`morph code=area` のように同じ名前を付け、次のフレームで `transition=morph` を指定すると、内容が同じ行が新しい位置に移る。変更された行はフェードする。静止 PDF では全行が読める。

### 文字や図を連動させる

- `\kkbanimatetext[in=domino,order=center-out,stagger=.1]{MOTION}` で中央から倒す。`order` は `forward`、`backward`、`center-out`、`edges-in`。`\kkbplay{a,b,c}{in=magnet,order=edges-in,stagger=.2}` でも使える。`typewriter` と `scramble` には一文字ずつ動く `\kkbanimatetext` が向いている。
- `\begin{kkbsteps}[dim]` は次の項目が登場すると、前の項目を薄くする。
- `\kkbanimate[emphasis=breathing,duration=2,repeat=until-click]{注目}` は次のクリックまで繰り返す。通常の進行に沿う強調や移動向け。自動再生と動画は 1 周を目安に次に進む。
- TikZ のノード `(A)`、`(B)` の内容を `\kkbobject{a}{...}`、`\kkbobject{b}{...}` として、`\draw[->,kkb connect=a/b] (A)--(B);` と書く。移動に合わせて直線の向きと長さが変わる。接続位置は対象の外接矩形から近似する。静止 PDF は指定した元の線になる。

### 少し変わった動き

`examples/rare-demo.tex` は、図の登場・退場、式に付ける印、点が描く曲線をまとめた見本。`node tools/animation-gallery.mjs` で生成した一覧で「紙・曲線など」を押すと、日本語の名前を見ながら順に試せる。

```latex
\begin{frame}[kkb={animation={transition=split-flap,duration=1}}]
  \kkbanimate[in=confetti,out=sand,duration=1.4]{答えは}
  \kkbanimate[emphasis=encircle,color=E5542C,start=click]{$42$}
\end{frame}
\begin{frame}
  \centering
  \kkbanimate[path=lissajous,trace,dx=240,color=E5542C,
              duration=4,ease=linear]{$\bullet$}
\end{frame}
```

- `confetti` は紙片が集まり、`sand` は細かい粒が集まる。`out` に使うと散っていく。紙を折り畳む `accordion`、インクのにじみ `ink`、網点 `halftone` なども登場・退場・画面切り替えに共通して使える。
- `encircle` は手描きの丸、`brackets` は角括弧、`squiggle` は波下線を残す。印が文字の外に付くので、前後や行間に余白を取る。`reverse` を加えると印を消すところまで再生する。
- `trace` は動く要素の中心が通った線を `color` で引く。すべての `path` と `route` に使える。往復や巻き戻しでは線も戻る。`ease=linear` は曲線のパラメータを一定の速さで進める。
- `cycloid` と `trochoid` は 2 周分進んで `(dx,dy)` に到着する。`cardioid`、`astroid`、`deltoid`、`rose`、`lissajous`、`spirograph` は出発点に戻る。`rose` と `lissajous` の出発点は模様の中央。静止 PDF にも軌跡を載せるには、見本のように TikZ で下絵を描く。

### 効果名の一覧

`none` は効果なし。登場と退場は同じ名前で指定できる。退場では登場の動きを逆にたどる。飛び出す方向は `direction` に従う。即時表示は `in=appear`、即時非表示は `out=disappear`。

- **登場・退場**　`fade`、`fly`、`float`、`split`、`wipe`、`shape`、`wheel`、`bars`、`grow-turn`、`zoom`、`swivel`、`bounce`、`blinds`、`box`、`checkerboard`、`circle`、`diamond`、`plus`、`dissolve`、`peek`、`strips`、`wedge`、`expand`、`contract`、`stretch`、`compress`、`spin`、`spiral`、`rise`、`sink`、`drift`、`flip`、`fold`、`unfold`、`boomerang`、`pinwheel`、`whip`、`swing`、`drop`、`crawl`、`credits`、`light-speed`、`slingshot`、`arc`、`glide`、`shimmer`、`flash`、`faded-zoom`、`faded-swivel`、`ink`、`halftone`、`iris`、`zipper`、`rings`、`brushstroke`、`spiral-wipe`、`confetti`、`accordion`、`sand`、`draw`、`bar`、`typewriter`、`scramble`、`pixelate`、`glitch`、`chromatic`、`liquid`、`smoke`、`burn`、`origami`、`magnet`、`domino`、`elastic`、`stamp`、`random`
- **強調**　`pulse`、`spin`、`grow`、`shrink`、`grow-shrink`、`teeter`、`wave`、`shake`、`bounce`、`blink`、`flash`、`transparency`、`color`、`color-pulse`、`highlight`、`underline`、`bold`、`darken`、`lighten`、`desaturate`、`contrast`、`complement`、`shimmer`、`wobble`、`swing`、`heartbeat`、`pop`、`glow`、`flicker`、`blast`、`brush`、`color-wave`、`vertical-grow`、`encircle`、`brackets`、`squiggle`、`sparkles`、`echo`、`sonar`、`crosshair`、`magnify`、`scan`、`spotlight`、`breathing`、`pendulum`
- **移動経路**　`line`、`arc`、`wave`、`zigzag`、`bounce`、`loop`、`circle`、`square`、`triangle`、`diamond`、`pentagon`、`hexagon`、`octagon`、`star`、`star-4`、`star-6`、`star-8`、`heart`、`figure-eight`、`vertical-eight`、`spiral`、`spring`、`turn`、`curve`、`stairs`、`s-curve`、`heartbeat`、`decaying-wave`、`loop-de-loop`、`football`、`peanut`、`teardrop`、`plus`、`crescent`、`trapezoid`、`cycloid`、`trochoid`、`cardioid`、`astroid`、`deltoid`、`rose`、`lissajous`、`spirograph`、`custom`
- **画面切り替え**　`fade`、`push`、`wipe`、`cut`、`cover`、`uncover`、`dissolve`、`glitter`、`fly`、`split-in`、`split-out`、`box-in`、`box-out`、`blinds`、`morph`、`zoom`、`pan`、`flip`、`cube`、`rotate`、`gallery`、`switch`、`doors`、`curtain`、`flash`、`fade-black`、`checkerboard`、`bars`、`circle`、`diamond`、`wheel`、`honeycomb`、`strips`、`vortex`、`ripple`、`page-curl`、`wind`、`shred`、`fracture`、`fall`、`reveal`、`ink`、`halftone`、`iris`、`zipper`、`rings`、`brushstroke`、`spiral-wipe`、`confetti`、`accordion`、`sand`、`split-flap`、`filmstrip`、`prism`、`random`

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

### 主な文字（どこでも書ける）

欧文だけのスライドや、欧文が主で和文が少し混ざるスライドは、`script=latin` と書く。書き方と検査は和文のスライドと同じ。

```latex
\kkbeamersetup{font={script=latin}}                    % 文書全体
\begin{frame}[kkb={font/script=ja}]{日本語のページ}     % 1枚だけ和文に戻す
```

| キー | 中身 |
|---|---|
| `script` | `ja`（既定）/ `latin`。luatexja が和文の字として組む範囲を決める |

- luatexja は既定で、’ “ ” — – … • などの記号と、ギリシャ文字・キリル文字・矢印・€・™ を和文の字として組む。英文に Unicode の引用符を書くと、「Claude’ s」のように和文の書体で組まれ、和欧文間の空きが入る。`latin` では、和文として組む字を CJK の字（かな・漢字・全角の記号。luatexja の文字範囲 6・7）だけにする。文中の和文の語は、そのまま和文の書体で組まれる。
- `latin` では記号も欧文の書体で組むので、欧文の書体に無い字は出ない（ログに Missing character が出る。ivory の Heuristica と Instrument Sans には ⇒ ≤ ≥ ✓ ★ ● やギリシャ文字が無い）。数式（`$\Rightarrow$`）か、字のある書体で書く。
- `ja` に戻すと、kkbeamer を読んだときの luatexja の状態に戻す。kkbeamer が `\ltjsetparameter{jacharrange=…}` を入れ直すのは `script` が変わったときだけなので、自分で書いた `\ltjsetparameter{jacharrange=…}` は、次に `script` を変えるまで残る。
- 見出しの `balance=auto`（既定）も `script` を見て、欧文の題の行の長さをそろえる（「見出し」の節）。
- 行末の揃え: beamer はフレームの本文と段組を左寄せ（`\raggedright`）で組むので、欧文でも行末はそろえず、語の途中でも切らない（1行より長い語だけは切れる）。箱の中は箱の `halign` に従う（ivory の箱は左寄せ）。`minipage` と `\parbox` の中は LaTeX のとおり両端揃えなので、左寄せにするなら中で `\raggedright` と書く。
- 行送りと文字サイズの段は、字の種類で分けない。英語のサイトの本文の行送りは 1.5〜1.6 で、既定の `leading=1.5` も ivory の 1.55 もその中にある。
- 欧文だけの文書でも luatexja は読む。読む時間は組む時間の 15% ほど（約 0.5 秒）で、読まないと `\setmainjfont` などを直接書けなくなるため。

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
- `balance = auto | true | false`: 2行以上になった題と副題の行の長さをそろえる（CSS の `text-wrap: balance` と同じ）。行の数は変えず、同じ行の数に収まるいちばん狭い幅で組み直す。`auto`（既定）は `font/script=latin` のときだけそろえる（和文は文節の切れ目で折り返すので、既定ではそろえない）。`\\` で決めた改行と小見出しはそのまま。

  ```text
  balance=false: Where does decoration end    balance=true: Where does decoration
                 and layout begin?                          end and layout begin?
  ```
- 飾りの中では `\kkbheadingifeyebrow{有}{無}`、`\kkbheadingifsubtitle{有}{無}`、`\kkbheadingifmeta{有}{無}` で部品の有無を分けられる。章番号は `\kkbsectionnumber`、章のラベルは `\kkbsectionlabel`（章番号と章の題。`\section[短い題]{長い題}` と書いた章では短い題を出す）。

## 箱（`box`）

テキストボックスは tcolorbox のスタイルに名前を付けた「型」。形も飾りも tcolorbox のキーで書く。

```latex
\kkbNewBox{memo}{colback=panel, colframe=line, arc=8\kkbunit}     % 環境 memo を作る
\begin{memo}[title=補足] … \end{memo}                             % 1回だけキーを足すのも可
\kkbNewInlineBox{\pill}{colback=accentsoft, arc=10\kkbunit}          % 行の中の箱 \pill{…}
\begin{kkbgrid}[raster columns=3] \begin{memo}…\end{memo} … \end{kkbgrid}   % 高さを揃えて並べる
\kkbeamersetup{box = {base = {arc=0pt}, memo = {colback=accentsoft}}}   % 土台・型にキーを足す
```

`\begin{tcolorbox}[kkb memo]` のように、型を tcolorbox のスタイルとしても使える。tcolorbox の命令はそのまま書いてよい。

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

### 自分の look を作る

look は普通の sty で、kkbeamer の命令と beamer のテンプレートを書き並べたもの。`kkbeamer-look-<名前>.sty` を原稿と同じフォルダ（か TEXINPUTS の通った場所）に置けば、`\kkbeamersetup{look=<名前>}` で読める。

1. 色の組を `\kkbNewColorPalette` で決める。白地（`light`）と黒地（`dark`）で役割の色を分けて書き、どちらの地でも同じ色は外に書く
2. 寸法・書体・配色を `\kkbeamersetup` で決める
3. 見出しのスタイルを `\kkbNewHeadingStyle` で作り、`heading/style` で既定にする（飾りが要れば `\kkbNewHeadingDecoration`）
4. 箱の型を `\kkbNewBox`（コードの箱は `\kkbNewCodeBox`、行の中の札は `\kkbNewInlineBox`）で作る。名前は beamer や他のパッケージとぶつからないものにする（`note` は beamer の `\note` とぶつかる）
5. フッター・箇条書き・表紙・章の扉は beamer の `\setbeamertemplate` で書く

```latex
\NeedsTeXFormat{LaTeX2e}
\ProvidesPackage{kkbeamer-look-mint}[2026/12/18 v0.1.0 my look]
\RequirePackage{kkbeamer}

\kkbNewColorPalette{mint}{
  mint = 3EB489,
  light = { ink = 1A1A1A, surface = FFFFFF, panel = F2F7F5, line = D5E2DD,
            accent = 3EB489, accentstrong = 1F7A5A, accentsoft = D8F0E7 },
  dark  = { ink = F2F7F5, surface = 10201B, panel = 18302A, line = 2E4A42,
            accent = 6FD3AE, accentstrong = 9BE5C9, accentsoft = 1F4A3C },
}
\kkbeamersetup{
  geometry = { margin = 64 },
  font  = { preset = source, size = 24 },
  color = { palette = mint },
}
\kkbNewHeadingStyle{mint}{
  layout = left, decorations = {underline}, max-lines = 1,
  title-font = \sffamily\bfseries\kkbfontsize{40}[1.2], title-color = ink,
}
\kkbeamersetup{heading/style = mint}
\kkbNewBox{memo}{
  boxrule = 0pt, arc = 12\kkbunit, colback = panel,
  left = 24\kkbunit, right = 24\kkbunit, top = 20\kkbunit, bottom = 20\kkbunit,
  fonttitle = \sffamily\bfseries, coltitle = accentstrong,
}
\setbeamertemplate{navigation symbols}{}
\setbeamertemplate{footline}{\hfill{\color{accentstrong}\insertframenumber}\hspace{64\kkbunit}\vspace{24\kkbunit}}
\endinput
```

- 寸法は `\kkbunit`（用紙の幅の 1/960）の倍数で書くと、用紙の大きさを替えても比が崩れない
- 色は役割の名前（`ink`・`panel`・`accentstrong` など）で書くと、`scheme=dark` や1枚ごとの `kkb={color={…}}` にそのまま従う
- 利用者が後から書いた `\kkbeamersetup` や `\setbeamertemplate` が勝つので、look には既定だけを書く
- 大きな look の書き方は `tex/kkbeamer-look-ivory.sty` が手本になる

## `look=ivory` の部品

`ivory` の部品の一覧。寸法の数はすべて単位（用紙の幅の 1/960）。sty の冒頭と各定義の前のコメントに、値の出典を書いてある。

### ivory が決める設定

ivory を読むと、次の設定が入る。どれも後から `\kkbeamersetup` で上書きできる。

| モジュール | 値 |
|---|---|
| `geometry` | `margin=72, head=48, foot=56, title-gap=40, valign=middle` |
| `font` | `text=serif, size=24, leading=1.55`。書体は下の「書体」 |
| `color` | `palette=ivory` |
| `heading` | `style=ivory` |
| `box` | 箱の前後と並べた箱の間を `\kkbgap`（24）、絵の大きさ `icon size=104`、絵と中身の間 `icon gap=\kkbgap` |

ivory 自身の設定は `\kkbeamersetup{ivory={…}}` に書く。

| キー | 既定 | 意味 |
|---|---|---|
| `title-size` | `auto` | 見出しの題の大きさ。`auto` は1行に収まらなければ一段下げる（`ivory` 系 44 → 36、`ivory-sans` 46 → 38）。数を書けばその大きさに決める |

### 書体

明朝主体。見出し・本文・箱の文章は Heuristica と原ノ味明朝（= Noto Serif JP。見出しは Medium）、チップ・表・グラフは Instrument Sans（字幅 1.06 倍）と Noto Sans JP（和文の太字は Medium）、コードは JetBrains Mono、数式は Latin Modern Math（TeX 本来の数式の字）。Instrument Sans は TeX Live にないので別途インストールが要る。ゴシック主体にするなら `\kkbeamersetup{font={text=sans}}`
| 太さの名前（`\kkbweight{…}`） | sans | serif |
|---|---|---|
| `medium` | Medium | 欧文 Regular、和文 Medium（見出し） |
| `heavy` | Bold | — |
| `lead` | Regular（`\lead{…}` と `ivory-sans` の題） | — |

欧文のスライドは `\kkbeamersetup{look=ivory, font={script=latin}}`。書体・見出しの大きさ・行送りは和文のスライドと同じ。見本は `examples/guide-en.tex`（guide の英語版）。題は文頭と固有名詞だけを大文字にし（sentence case）、終わりにピリオドを付けない。

### 色の名前

役割の色（`ink`・`accent` など、「色」の節）に加えて、ivory は次の名前を持つ。どれも `color={<名前>=<値>}` で替えられる（`kkb={color={…}}` なら1枚だけ）。

| 名前 | 値（白地） | 使うところ |
|---|---|---|
| `slatedark` `slatemedium` `slatelight` `clouddark` `cloudmedium` `cloudlight` `ivorylight` `ivorymedium` `ivorydark` | 141413 3D3D3A 5E5D59 87867F B0AEA5 D1CFC5 FAF9F5 F0EEE6 E8E6DC | サイトの灰と地の色見本 |
| `clay` `claydeep` `kraft` `manilla` `oat` `peach` `olive` `sky` `plum` `fig` `mineral` `heather` `cactus` `matcha` `orchid` `coral` `poppy` `pencil` | D97757 C6613F D4A27F EBDBBC E3DACC EBC9B7 788C5D 6A9BCC 827DBD C46686 629987 CBCADB BCD1CA CED6BF E5CADA EBCECE DE6262 F0AC54 | サイトの色見本。章の扉の正方形の色などに名前で使う |
| `coverbg` | BCD1CA | 表紙 `talk` の地。黒地の設定でも変わらないので、`scheme=dark` で使うなら暗い色にする |
| `herobg` `herofg` | 0D0C0B F2EDE4 | 表紙 `hero` と `statement` の地と字 |
| `horizonsky` `horizonblue` `horizonpale` `horizonglow` `horizonlimb` `horizonground` | | 地平線の弧 |
| `appbg` `appside` `appline` `appdot` `appink` `appbody` `appmuted` | | `window`・`bubble`・`reply` |
| `marker` `markerink` | FBDB63 141413 | `\marker` の塗りと字 |
| `onaccent` | 141413 | clay の地に載せる字（`kkb fig hero`） |
| `paper` `paperink` | FFFFFF 141413 | 黒地の範囲でも白く描く紙と、その上の字 |
| `codeink` `codekeyword` `codefunction` `codeprompt` | 4D4D4C 7A4A9A 3766A3 clay | `codeblock` の字と色付け |
| `termbg` `termband` `termrule` `termfg` `termtext` `termdot` | 141413 30302E 262624 FAF9F5 B0AEA5 87867F | `terminal` |
| `benchwin` `benchrival` | clay!25!surface F0EEE6 | `kkbbench` の `\win`・`\rival` |
| `figline` `figbox` `chartaxis` `chartgrid` `chartorange` `chartblue` `chartgray` | 9C9A92 FFFFFF C2C0B6 DEDCD1 EB6834 4A90E2 9C9A93 | 図とグラフ |

強調は2色。`accent`（clay。字は `accentstrong` = B3583A、面は `accentsoft`）と、対比の `info`（sky。字は `infostrong`、面は `infosoft`）。アクセントは `color={accent=29AEA7, accentstrong=10706B, accentsoft=C7F1EF, clay=29AEA7}` の1行でティールにできる。

### 見出しのスタイル

`\kkbeamersetup{heading/style=<名前>}`（文書全体）か `kkb={heading/style=<名前>}`（1枚）で選ぶ。題は1行（`lede`・`statement` は2行）まで。

| スタイル | 中身 | 題の字 |
|---|---|---|
| `ivory`（既定） | 小見出しの行に章ナビ（今の章の番号と短い題）、その上に本文の幅の罫線（飾り `navrule`）。副題 | Serif Medium 44（2行になるなら 36） |
| `ivory-title` | `ivory` から章ナビと罫線を省く。図の多いページで本文を約 60 広く使う | `ivory` と同じ |
| `ivory-sans` | サンセリフの題と、右に罫線付きのメタ欄（飾り `metalist`。`heading/meta=…` の中身を出す）。見出しの高さ 104 | Sans Regular 46（38） |
| `ivory-bar` | 小見出しを上下の罫線で挟んだ帯（飾り `labelbar`）。帯の右端に日付などを入れるときは小見出しに `\kkbivorybar` | `ivory` と同じ |
| `lede` | 宣言文。`\lead{…}` の部分だけサンセリフ（和文は Noto Sans JP Regular） | Serif Medium 56 |
| `statement` | 黒地の扉。中央に大きな題、下に地平線（飾り `horizon`） | Serif Medium 62、字は `herofg` |

- 章ナビ・フッターは短い題、章の扉は長い題を出す（`\section[短い題]{長い題}`。beamer の慣習どおり）
- 段階の表示 `\kkbstages{<今の番号>}{<項目>, <項目>, …}`: 章ナビと同じ見た目で項目を並べ、今の項目に印を付ける。小見出しの行に置く。項目の間は 36。項目に `,` を含むときは `{ }` で囲む。今の番号を 0 にすれば全部灰色

  ```latex
  \begin{frame}[kkb={heading/eyebrow=\kkbstages{2}{振り分け, 重ねる, 答え合わせ}}]{…}
  ```

### 箱

どれも `\kkbNewBox` の型なので、box モジュールのキー（`title=`、`icon=` など。「箱」の節）と tcolorbox のキーをそのまま書ける。中に置く順の目安と既定の寸法は次のとおり。

| 箱 | 見た目 | 題 | 内余白（左右 / 上 / 下） | 本文の字 |
|---|---|---|---|---|
| `card` | 地 `panel`、角丸 16、枠なし | Sans 太字 27 | 32 / 33 / 32 | Serif 20、`body` |
| `tile` | 上に罫線だけ | Sans 太字 27 | 0 / 20 / 4 | Serif 20 |
| `step` | 上に罫線、頭に番号「01」（フレームごとに数え直す） | Serif Medium 30 | 0 / 24 / 0 | Serif 20 |
| `callout` | 地 `panel`、枠 `chip`、角丸 16 | Sans 太字 22 | 32 / 31 / 30 | Serif 20 |
| `aside` | 上に罫線、太字の題を本文に続けて組む | 太字 20（本文に続ける） | 0 / 16 / 4 | Serif 20 |
| `quotebox` | 推薦文。枠 `line`、角丸 4、題の下に罫線、「“」をぶら下げる | Sans 太字 20 | 28 / 30 / 28 | Serif 24、`ink` |
| `blockquote` | 左に罫線だけ | — | 左 22 / 4 / 4 | Serif 24 |
| `panel` | 図の枠。枠 `line`、角丸 4。下に `\kkbcaption` | Sans 太字 20 | 28 / 29 / 28 | Sans 18 |
| `datacard` | 地 `chip`、角丸 16。中に `kkbdata` | — | 28 / 16 / 14 | Sans 20 |
| `window` | アプリの窓。白、角丸 14、影、頭の帯に丸 3つと中央の題 | 帯の中央（Sans 16、`appmuted`） | 22 / 19 / 18 | Sans 20 |
| `bubble` | 自分の発言。右寄せ、幅 .72、地 `ivorymedium` | — | 18 / 12.5 / 11 | Sans 20 |
| `reply` | 返事。面なし | — | 0 / 2 / 2 | Serif 22 |
| `codeblock` | コード。外枠 `panel`、枠 `line`、角丸 12、頭の帯に題（ファイル名） | 帯の左（Mono 16）。書かなければ帯なし | 28 / 26 / 24 | Mono 18 |
| `terminal` | 端末。地 `termbg`、角丸 16、頭の帯に丸 3つと中央の題。`highlight=shell` が既定 | 帯の中央（Mono 15） | 34 / 33 / 30 | Mono 18 |

箱に足せるキー:

| キー | 箱 | 意味 |
|---|---|---|
| `meta={分類}{日付}` | `card`・`tile` | 題の上にメタ行（「···」分類 日付） |
| `source={名前}{肩書き}` | `quotebox` | 本文の下に出典の2行 |
| `primary` | `\button` | 墨の地のボタン（既定は淡い地の secondary） |

`codeblock`・`terminal` の中身は KKluaverb で書いたとおりに組む（`\begin{codeblock}[title=…]` と `\end{codeblock}` は単独の行）。行番号の欄・行の印（`mark lines={1-3/accent}`）・色付け（`highlight=tex|shell`）・和欧間の空き・はみ出しの警告は code モジュールのもの（「コードの枠」の節）。

### 行の中の部品

| 書き方 | 中身 |
|---|---|
| `\chip{字}` | 全丸の札。地 `chip`、Sans 18 |
| `\code{字}` | 行の中のコード。Mono（本文の 0.84 倍）、地 `chip`、枠 `line` |
| `\badge{NEW}` | 「NEW」の札。地 `ink`、字 `surface`、Sans Medium 14、字間を広げる |
| `\button{字}`、`\button[primary]{字}` | ボタン。字の後に → を付ける |
| `\marker{語}`、`\marker[<色名>]{語}` | 語の強調。黄（`marker`）の塗りと太字。塗りは luwa-ul の `\thickHighLightAuto`（高さ 1.15 字）で、和文でも行をまたいで塗れる。luwa-ul の `\underLineKK`・`\namiKK`・`\tenKK`・`\thinHighLight` なども、そのまま使える |
| `\lead{字}` | その部分だけサンセリフ（`lede` の見出しの導入） |
| `\kkbcaps[<字間>]{字}` | 字間を広げた大文字（既定の字間 12） |
| `\kkbtwodigits{<数>}` | 2桁の番号（`7` → `07`） |
| `\kkbmeta{分類}{日付}` | メタ行（「···」の札、分類、日付。Sans 18、`muted`） |
| `\prompt{入力}` | `terminal` の入力行（clay の「>」と入力） |

### 段落の部品

| 書き方 | 中身 |
|---|---|
| `\kkbrow{左}{右}` | 罫線付きの行。左に項目、右に値（カードの明細） |
| `\kkblabelbar{題}[右の字]` | 本文の幅の罫線で挟んだ帯。右の字は省ける |
| `\kkbcaption{番号}{題}{説明}` | 図の説明。左に「FIGURE 番号」の欄、28 あけて太字の題と説明。図との間は 24 |
| `\kkbcaption*{題}{説明}` | 番号の欄なし（説明は幅 .85 まで） |
| `\kkbagenda[<幅>]{項目, 項目, …}` | 目次。罫線で区切った行に、等幅の番号とセリフの章題（既定の幅 `\linewidth`） |
| `\kkbvgap[<倍>]` | 段落を終えて `\kkbgap` の倍数だけ縦にあける（既定 1 倍）。行送りの補いを足さないので、空きが刻みどおりになる |
| `\kkbgap` | 余白の刻み（24）の長さ。オブジェクトの間はこれだけを使う |

### 表

| 環境 | 中身 |
|---|---|
| `kkbtable` | 格子の表（tabularray）。全セルに `line` の線、1行目は地 `panel` の太字、Sans 18 |
| `kkbdata` | 行の罫線の表（tabularray。`datacard` の中に置く）。1行目は見出し（`body` の太字 18）、ほかは Sans 20。見出しの行がない表は `head=false` |
| `kkbbench` | ベンチマーク表。横罫だけ、主役の列を clay の角丸の線で囲む |

`kkbtable`・`kkbdata` には tabularray のキーをそのまま書く（`\begin{kkbdata}{colspec={Q[l] X[l]}, head=false}`）。

`kkbbench` は `\begin{kkbbench}[<キー>] … \end{kkbbench}` と書き、中身は tabularray と同じく `&` と `\\` で区切る。列の数は1行目の `&` から数え、値の列は残りの幅を等分する。

| キー | 既定 | 意味 |
|---|---|---|
| `hero` | `2` | 主役の列の番号。`1` なら囲みなし |
| `head` | `.34` | 行見出しの列の幅（本文の幅に対する比） |

セルの頭に `\win`（主役が勝ったセルを `benchwin` で塗って太字）、`\rival`（競合が勝ったセルを `benchrival` で塗って太字）を書く。

```latex
\begin{kkbbench}[hero=2, head=.34]
  方法 & 段落ごと & 全部 \\  1文字の修正 & \win 34 ms & 1.3 s \\
\end{kkbbench}
```

### 比較の横棒（`kkbbars`）

項目の名前を棒の上に、値を棒の右に置く。棒の長さはいちばん大きい値に比例し、いちばん長い棒の右にいちばん幅の広い表示が収まるように決まる。

```latex
\begin{kkbbars}[width=300]
  \kkbbar{フルコンパイル}{1300}[約 1.3 s]
  \kkbbar[hero]{このエンジン}{34}[約 34 ms]
\end{kkbbars}
```

| 書き方 | 意味 |
|---|---|
| `\kkbbar[<キー>]{名前}{値}[表示]` | 1本の棒。値は数。`[表示]` を省くと値をそのまま出す。`kkbbars` の外では使えない |
| `\kkbbar` のキー `hero` / `color=<色名>` | 主役の色（`hero-color`）/ 好きな色 |

| `kkbbars` のキー | 既定 | 意味 |
|---|---|---|
| `width` | `\linewidth` | 図の幅（単位の数か寸法） |
| `bar` | `30` | 棒の太さ |
| `gap` | `24` | 棒の下から次の名前までの空き |
| `color` | `chartgray` | 比べる相手の棒の色 |
| `hero-color` | `clay` | 主役の棒の色 |

### 図とグラフのスタイル

図は tikzify で起こし、次のスタイルを付ける。

| スタイル | 中身 |
|---|---|
| TikZ `kkb fig box` | 白い角丸の箱（線 `figline`、幅 180・高さ 72 以上、Serif 24）。既定を替えるなら `\tikzset{kkb fig box/base/.append style={…}}` |
| TikZ `kkb fig hero` | 強調の箱。clay の地に黒い破線の枠。自分のスタイルの前に書いても後に書いても、寸法と書体は残る |
| TikZ `kkb fig arrow` | 灰の実線の矢印 |
| TikZ `kkb fig label` | 矢印のラベル（Sans 18、`body`） |
| pgfplots `kkb chart` | 軸は左と下だけ、横の目盛線だけ、刻みなし。目盛と軸の題は Sans 18 |
| pgfplots `kkb series=<色>` | 線（太さ 2.5）と白縁の点 |
| `\kkbendlabel{名前}` | 線の右端に系列名（`\addplot[kkb series=clay] … \kkbendlabel{名前};`）。凡例の代わり |

主役の系列だけ彩度の高い色（`clay` か `chartorange`）にし、比べる相手は `chartgray` にする。

### フッター・箇条書き・段組み

| 部品 | ivory の決め |
|---|---|
| フッター | 右下に「07 / 24」（Mono 14、`muted`）だけ。章の名前などの二次ラベルは出さない。表紙・扉・`[plain]` のページには出ない |
| 箇条書き | `itemize` は墨の小さな丸、2段目は灰の短い横線。`enumerate` は Mono の「01」。項目の間は 14 |
| 段組み | `columns` の列を本文の幅にそろえる（クラスオプションの `onlytextwidth` と同じ）。列の間は自分で `\begin{column}{…}` の幅を決めてあける |
| ナビゲーションの記号 | 出さない |
| `\alert{…}` | `accentstrong` の字 |

### 表紙

`\begin{frame}[plain]\titlepage\end{frame}` と書き、型は `\setbeamertemplate{title page}[<型>]` で選ぶ。表紙と章の扉は用紙の大きさの絵なので、フレームの縦位置（`[t]`・`[c]`・`[b]`、既定の `valign=middle`）によらず用紙の上端から組まれる。

| 型 | 中身 |
|---|---|
| `hero`（既定） | 黒地（`herobg`）に地平線。中央に字間を広げた日付、大きなセリフの題（幅 780）、副題、下に発表者 / 会の名前 |
| `talk` | 地 `coverbg` を全面に塗る。左上に会の名前（`\institute`、Mono）、左に大きなセリフの題（68）と副題、左下に発表者と日付、右に `\titlegraphic` の中身 |

`talk` の絵の置かれ方:

- `\titlegraphic{…}` の中身は、切らずにそのままの大きさで置く。右端は右の余白、上下は用紙の中央
- 題の幅は、本文の幅から絵の幅と 48 を引いた残り。題は2行まで（1行 7字ほど）に収める
- 決まった枠に切り取って入れるなら `\kkbcoverimage`（下）

### 章の扉

`\section{…}` の後に `\begin{frame}[plain]\sectionpage\end{frame}` と書く。左上に章の番号（Mono）、左に章の題（長い題）、右に色の正方形に入れた挿絵。

- 挿絵は `\kkbsectionart[<地の色>]{<画像>}` で、次の章の扉に付ける。付けなければ文字だけ
- 正方形の一辺は用紙の高さより 192 短い（16:9 で 348）。上端は用紙の上から 96、右端は右の余白
- 挿絵は切らない。正方形の 74% の枠に、縦横比を保ったまま収まる大きさまで拡大・縮小して中央に置く。背景が透明な PNG なら、正方形の色が絵のまわりに見える
- 番号は正方形の上端に、題は正方形の上下の中央にそろう（挿絵がなくても同じ位置）
- 題は和文を文節の切れ目でだけ折り返し、欧文の語の途中では切らない。2 行に収まるまで字を 64 → 56 → 48 と下げる

| `\kkbsectionart` のキー | 既定 | 意味 |
|---|---|---|
| `color` | `heather` | 正方形の色（`[cactus]` のようにキーなしで書いてもよい） |
| `title` | 章の長い題 | 扉に出す題（次の扉1枚だけに効く） |
| `title-width` | 挿絵の左 48 まで（16:9 で 420）。挿絵がなければ本文の幅 | 題の幅（単位の数か寸法） |

```latex
\kkbsectionart[color=sky, title={扉だけの題}, title-width=480]{images/door}
\section{章の題}
\begin{frame}[plain]\sectionpage\end{frame}
```

### 絵を主にしたページ

`\kkbcoverimage[<キー>]{<幅>}{<高さ>}{<画像>}`: 画像を縦横比を保ったまま枠を覆う大きさにして敷き、はみ出す分を切る（CSS の `object-fit: cover`）。幅・高さは単位の数か寸法。表紙の絵にも使える（`\titlegraphic{\kkbcoverimage[round=16]{296}{396}{…}}`）。

| キー | 既定 | 意味 |
|---|---|---|
| `focus` | `.5/.5` | 画像の中で見せたい点（0〜1、左下が `0/0`）。その点をできるだけ枠の中央に寄せる（画像が枠を覆う範囲で） |
| `round` | `0` | 枠の角の丸み |

`kkbphotopage`: 絵を主にした1枚（章の切り替え、問い、まとめ、終わりの挨拶）。ページ番号は出さない。写真に限らず、生成したイラストにも使える（`tests/ivory-photopage.tex`）。

```latex
\begin{kkbphotopage}[layout=split, side=right]{images/fern}{どうやって\\実現したの？}
  <本文（省いてよい）>
\end{kkbphotopage}
```

| `layout` | 中身 | 題の大きさ | 字の色 |
|---|---|---|---|
| `full`（既定） | 絵を全面に敷き、題と本文を左下（左の余白、下から 72）に置く | 72 | white |
| `split` | 絵を左右の片側に幅 `ratio` で敷き、もう片側に題と本文を上下の中央で置く | 52 | ink |
| `band` | 絵を上の帯（高さ `height`）にし、帯の下 48 から題と本文を置く | 48 | ink |
| `center` | 絵を全面に敷き、題と本文を下から 72 の中央に置く | 48 | ink |

| キー | 既定 | 意味 |
|---|---|---|
| `focus` | `.5/.5` | `\kkbcoverimage` と同じ |
| `side` | `right` | `split` の絵の側（`right` / `left`） |
| `ratio` | `.5` | `split` の絵の幅（用紙の幅に対する比） |
| `height` | `230` | `band` の帯の高さ |
| `width` | 型の空き | 題と本文の幅 |
| `color` | 型による | 字の色 |
| `size` | 型による | 題の大きさ |
| `kkb` | 空 | フレームの `kkb={…}`（黒地の範囲で白地にするなら `kkb={color/scheme=light}`） |

題はセリフの中太で、和文を文節の切れ目でだけ折り返す。本文は Serif 24（行送り 1.5）で、題の下 24 から。

## スライドの作法と検査

見本は次の作法で組む（`examples/guide.tex` の冒頭にも書いた）。

- 1枚に言うことは1つ。本文は 24 単位以上で、灰色の小さな二次ラベルを控える
- 余白は `\kkbgap`（24 単位）の刻み。揃えは左（扉と問いのスライドだけ中央）
- 見出しは短く1行。折り返すときは文節の切れ目で。欧文の見出しは sentence case で、終わりにピリオドを付けない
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
python3 tools/layout-check.py build/guide.pdf --pages 8 --verbose
```

## 絵

見本の表紙・章の扉・アイコンは、画像生成で描いた絵（`examples/images/`）。kkbeamer の sty は絵を持たない。

## 設定の効く範囲

| 書く場所 | 効く範囲 |
|---|---|
| プリアンブルの `\kkbeamersetup{...}` | 文書全体。`geometry/paper` と `font` の書体はここでしか書けない |
| 本文中（フレームの間）の `\kkbeamersetup{...}` | それ以降のフレームすべて |
| フレームオプション `\begin{frame}[kkb={...}]` | そのフレームだけ。次のフレームで元に戻る |

フレームの縦位置は、beamer のオプション `t`・`c`・`b`・`s`（と `kkbmiddle`）でも、`kkb={geometry/valign=…}` でも書ける。両方書いたときは後に書いたほうが勝つ。`[t, kkb={color/accent=red}]` のように、縦位置に関わらない kkb を後に書いても `t` のまま。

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
| `tex/kkbeamer-animation.sty` | 要素の動きと画面切り替え |
| `viewer/` | PDF.js 向けの描画・再生モジュールと HTML のひな型 |
| `tex/kkbeamer-font.sty` | 書体・数式フォント・文字サイズ |
| `tex/kkbeamer-color.sty` | 役割の色と配色 |
| `tex/kkbeamer-heading.sty` | 見出し（レイアウト + 飾り） |
| `tex/kkbeamer-box.sty` | 箱の型（tcolorbox） |
| `tex/kkbeamer-code.sty`、`kkbeamer-code.lua` | コードの枠（KKluaverb） |
| `tex/kkbeamer-phrase.lua` | 和文を文節の切れ目でだけ折り返す |
| `tex/kkbeamer-look-ivory.sty` | look=ivory |
| `examples/guide.tex` | kkbeamer と look=ivory の使い方のスライド |
| `examples/guide-en.tex` | guide の英語版（`font={script=latin}`） |
| `examples/images/` | 見本の絵（画像生成で描いたもの） |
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
| `tools/test-animation.sh` | `tests/animation.tex` の PDF の切り替え指定と、効果の有無で各ページの見た目が変わらないことを検査する（mutool、pdftoppm を使う） |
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
bash tools/build.sh --render examples/guide.tex
```

## ライセンス

MIT ライセンス。
