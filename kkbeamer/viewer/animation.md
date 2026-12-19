# kkbeamer アニメーションマニュアル

Beamer の原稿に動きを指定し、TeX64 のスライドモードで再生する方法を説明します。最初の作例では、クリックするたびに平方完成の途中式と答えが現れます。

- [準備と再生](#準備) ／ [コマンド早見表](#コマンド早見表) ／ [ブラウザでの再生](#ブラウザでの再生)
- [動きの組み合わせ](#動きの組み合わせ) ／ [文字と箇条書き](#文字と箇条書き) ／ [名前付きの操作](#名前付きの操作) ／ [画面切り替え](#画面切り替え)
- [式変形](#式変形) ／ [TikZ の描画](#tikz-の描画) ／ [数値・グラフ・表](#数値グラフ表) ／ [コードの行操作](#コードの行操作)
- [配布用 PDF](#配布用-pdf) ／ [効果名一覧](#効果名一覧) ／ [実例 Ivory MV](#実例-ivory-mv)

## 数式の表示

動かしたい部分を `\kkbanimate[設定]{内容}` で囲みます。数式は `$...$` ごと入れます。

```latex
\kkbanimate[in=wipe,start=click,duration=.6]{$=x^2+6x+9-4$}
```

`start=click` でクリックを待ち、`in=wipe` で左から右へ、`duration=.6` で 0.6 秒かけて表示します。

![表紙に下線を引き、2 枚目で平方完成の途中式と答えを順に表示する例](images/first-motion.gif)

### 準備

1. [TeX64 v0.1.37 以降](https://tex64.com/releases/0.1.37) と LuaLaTeX を用意します。
2. `kkbeamer-animation.sty` を含む版の kkbeamer を使います。プロジェクト内に置く場合は `tex` フォルダの中身をすべて `main.tex` と同じ場所にコピーします。
3. 作例の `look=ivory` に使う [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) と [Noto Sans JP](https://fonts.google.com/noto/specimen/Noto+Sans+JP) をインストールします。

### サンプル全文

次の内容を `main.tex` として保存します。

```latex
\documentclass{beamer}
\usepackage{kkbeamer}
\usepackage{tikz}
\kkbeamersetup{look=ivory,geometry/paper=16:9}
\setbeamertemplate{navigation symbols}{}

\begin{document}
\begin{frame}[plain]
  \centering
  \begin{tikzpicture}
    \node[font=\Huge] at (0,0) {kkbeamer};
    \draw[claydeep,line width=2pt,line cap=round,
          kkb fx={in=draw,duration=1.5,ease=smooth}]
      (-2.4,-.6) .. controls (-1,-.45) and (1,-.65) .. (2.4,-.5);
  \end{tikzpicture}
\end{frame}

\begin{frame}[plain,kkb={animation={transition=push,direction=left,duration=.6}}]
  \centering\Large
  $x^2+6x+5$\par\medskip
  \kkbanimate[in=wipe,start=click,duration=.6]{$=x^2+6x+9-4$}\par\medskip
  \kkbanimate[in=rise,start=click,duration=.5]{$=(x+3)^2-4$}
\end{frame}
\end{document}
```

### TeX64 での再生

`main.tex` を LuaLaTeX で組版し、ライブプレビュー上部の「スライド」を押します。下のサムネイルで表紙を選び、プレビューにフォーカスを移して **R** を押します。

下線を描き終えたら **→** で 2 枚目に進みます。最初に $x^2+6x+5$ が見え、次のクリックで途中式が左から現れ、もう一度クリックすると答えが下から上がります。

| 操作 | 動作 |
| --- | --- |
| クリック、→ | 次の動きに進む |
| ← | 1 段階戻る |
| ↓、↑ | 途中の動きを飛ばして次のスライド、前のスライドへ移る |
| R | 今のスライドを最初から再生する |
| Esc | 通常のプレビューに戻る |
| 「発表」 | 今の位置から発表画面を開く |

[サンプル全文を開く](../examples/first-motion.tex)

## コマンド早見表

以下の作例は、最初のサンプルと同じプリアンブルで使えます。`frame` を含む例は `\begin{document}` と `\end{document}` の間に、内容だけの例は `frame` の中に置きます。

| 目的 | 書式 |
| --- | --- |
| スライド全体の切り替え | `\kkbeamersetup{animation={設定}}` |
| 文字・数式・画像を動かす | `\kkbanimate[設定]{内容}` |
| 複数行をまとめて動かす | `\begin{kkbanimation}[設定]{幅}` |
| 文字・単語を順に表示する | `\kkbanimatetext[設定]{テキスト}` |
| 箇条書きを順に表示する | `\begin{kkbsteps}[設定]` |
| 対象に名前を付ける | `\kkbobject{ID}{内容}` |
| 名前を付けた対象を操作する | `\kkbplay{IDのリスト}{設定}` |
| 設定を再利用する | `\kkbNewAnimation{名前}{設定}` |
| 対象に寄る・全景に戻る | `\kkbcamera[設定]{ID}`、`\kkbcamera{home}` |
| 前後のページで同じ対象を対応付ける | `\kkbmorph{ID}{内容}` |
| 式の各部分を対応付ける | `\kkbmath[式のID]{式}` |
| 式変形を 1 行ずつ見せる | `\begin{kkbderive}[秒数]` |
| 数値を変化させる | `\kkbcount[設定]{始値}{終値}` |
| 棒グラフ・円グラフを描く | `\kkbchart[設定]{データ}` |
| 行・列・セルごとに表を見せる | `\begin{kkbtableanim}[設定]{列指定}` |
| TikZ の線や塗りを動かす | `kkb fx`、`kkb draw`、`kkb scan`、`kkb bar`、`kkb connect` |
| コードの行を強調・移動する | `focus lines`、`morph code` |

[コマンドの作例集](../examples/animation-reference.tex)には、各節のコードをフレームごとに収録しています。

### ブラウザでの再生

[変換に必要な環境](README.md)を用意し、リポジトリのルートで次のコマンドを実行します。

```sh
bash tools/build.sh examples/first-motion.tex examples/animation-reference.tex
node tools/animation-preview.mjs build/first-motion.pdf
node tools/animation-preview.mjs build/animation-reference.pdf
node tools/animation-gallery.mjs
```

`build/first-motion.html` で平方完成を、`build/animation-reference.html` で各コマンドの作例を再生できます。`build/animation-gallery.html` では効果を選んで動きを確認し、対応するコードをコピーできます。

CTAN 版では、展開先で `lualatex examples/first-motion.tex` を実行し、続いて `node tools/animation-preview.mjs first-motion.pdf` を実行します。作例集も同様にファイル名を `animation-reference` に変更して変換できます。

## 動きの組み合わせ

`\kkbanimate` は、指定した部分を **登場 → 強調と移動 → 退場** の順に動かします。強調と移動を両方指定すると、その 2 つは同時に始まります。

```latex
\kkbanimate[in=fade,emphasis=pulse,out=wipe,
  start=click,out-start=click,duration=.5]{ここに注目}
```

1 回目のクリックで 0.5 秒かけて現れ、続く 0.5 秒で脈打ちます。2 回目のクリックで消えます。`out-start=after,hold=1` に変えると、強調の終了から 1 秒待って自動で消えます。

| キー | 既定値 | 指定する内容 |
| --- | --- | --- |
| `in`、`emphasis`、`path`、`out` | 各 `none` | 登場、強調、移動経路、退場。`\kkbanimate{内容}` のように設定を丸ごと省略するとフェードイン |
| `start` | `with` | 最初の動作を開始するタイミング |
| `out-start` | `click` | 退場を開始するタイミング |
| `duration` | 全体設定を継承 | 1 動作の秒数。0.001～3600 |
| `delay`、`hold` | 各 0 | 最初の動作の前、退場の前に待つ秒数。0～3600 |
| `ease` | `smooth` | `linear` は等速、`in` は加速、`out` は減速、`smooth` は加速して減速、`spring` は弾む動き |
| `direction` | `right` | `right`、`left`、`up`、`down` と斜め 4 方向。斜めは `up-right`、`up-left`、`down-right`、`down-left` |
| `repeat` | 1 | 1～99 回。`until-click` は次のクリックまで繰り返す |
| `reverse` | `false` | 強調・移動を往復させる。往復で `duration` の 2 倍の時間がかかる |
| `scale`、`angle` | 1.3、360 | 拡大倍率は 0.01～100、回転角は時計回りを正として −36000～36000 度 |
| `color` | `F29B32` | 強調色などを `#` なしの 16 進数 6 桁で指定 |

### 開始のタイミング

![問題、ヒント、答えの順に表示](images/timing.gif)

`start` と `out-start` には `click`、`with`、`after` を指定できます。

```latex
\kkbanimate[in=rise,start=click,duration=.6]{問題}\quad
\kkbanimate[in=fade,start=with,delay=.2,duration=.6]{ヒント}\quad
\kkbanimate[in=wipe,start=after,duration=.4]{答え}
```

クリックを 0 秒とすると、「問題」は 0 秒、「ヒント」は 0.2 秒、「答え」は 0.8 秒に始まります。`with` は同じ開始時点を基準にし、`after` はそれまでの動きがすべて終わるのを待ちます。

`repeat` は強調・移動があればその部分を、なければ登場を、退場だけの指定なら退場を繰り返します。発表中に視線を留めたい箇所には、例えば `\kkbanimate[emphasis=breathing,duration=2,repeat=until-click]{注目}` を使います。

### 段落と画像

`\kkbanimate` は内容を横一列に組みます。画像なら `\kkbanimate[in=zoom]{\includegraphics[width=3cm]{図のファイル名}}` と書けます。複数行を一緒に動かすときは、幅を指定できる `kkbanimation` 環境を使います。

```latex
\begin{kkbanimation}[in=fly,start=click]{.7\linewidth}
  \textbf{平方完成の手順}\par
  一次の係数を半分にし、その二乗を足して引きます。
\end{kkbanimation}
```

効果を入れ子にすると、一番外側のまとまりが動きます。別々に動かす場合は、対象ごとに命令を分けます。

## 文字と箇条書き

### 文字と単語

![日本語を文字ごと、英語を単語ごとに表示](images/letters.gif)

```latex
\kkbanimatetext[in=rise,by=letter,stagger=.065]{奇数を足すと？}\par
\kkbanimatetext[in=fade,by=word,start=click,stagger=.2]{Design once. Just write.}
```

`by=letter` は 1 文字ずつ、`by=word` は空白で区切った単語ごとに動かします。`start=click` でも、最初の 1 回で一連の動きが始まります。数式や装飾命令を含む文字列には `\kkbanimate` を使います。

| キー | 選択肢と使い方 |
| --- | --- |
| `stagger` | 隣り合う要素の開始間隔。0～60 秒。文字の既定値は 0.05 秒 |
| `order=forward` | 先頭から順に表示。既定の順序 |
| `order=backward` | 末尾から順に表示 |
| `order=center-out` | 中央から両端へ表示 |
| `order=edges-in` | 両端から中央へ表示 |

`order` は複数の ID を指定した `\kkbplay` にも使えます。`duration=.5,stagger=.1` の場合、1 文字目の動きが終わる前に 2 文字目が動き始めます。

### 箇条書き

```latex
\begin{kkbsteps}[dim]
  \item 一次の係数を半分にする。
  \item その数を二乗する。
  \item 同じ数を足して引く。
\end{kkbsteps}
```

`kkbsteps` は 1 階層の箇条書き用です。既定の `in=rise,start=click` では、クリックごとに 1 項目ずつ現れます。`dim` を付けると、次の項目が現れたときに前の項目が薄くなります。自動で進める場合は `[start=with,stagger=.3]` とします。自動表示の既定間隔は 0.15 秒です。

## 名前付きの操作

### 対象とスタイル

```latex
\kkbNewAnimation{notice}{emphasis=pulse,duration=.6}
\begin{frame}{点を移動する}
  \kkbobject{point}{$\bullet$}\hfill\kkbobject{goal}{$\circ$}
  \kkbplay{point}{move={80,0}}
  \kkbplay{point}{to=goal,path=arc,duration=.9}
  \kkbplay{goal}{style=notice,start=with}
  \kkbplay{point}{home}
\end{frame}
```

1. クリックすると、黒い点が右へ 80 単位移動します。
2. 次のクリックで、点が弧を描いて白い丸まで移動します。同時に白い丸が脈打ちます。
3. もう一度クリックすると、点が元の位置へ戻ります。

`\kkbobject{point}{内容}` は `\kkbanimate[id=point]{内容}` と同じです。`id` には半角英数字、`-`、`_`、`.` を使い、1～48 文字で指定します。同じページに同じ ID を 2 回使わないようにします。

`\kkbplay` は本文中の効果に続き、記述順に実行します。既定は `start=click,out-start=after,stagger=0` です。`\kkbplay{a,b,c}{style=notice,stagger=.1}` なら、1 回のクリックで 3 個を 0.1 秒ずつずらして強調します。

`\kkbNewAnimation` で登録した設定は `style=名前` で呼び出します。`style=notice,duration=1` のように後ろに書いた値で上書きできます。

### クリック対象

```latex
\kkbobject{hint}{ヒント}\quad
\kkbanimate[trigger=hint,in=wipe]{一次の係数を半分にします。}
```

`trigger=hint` は、ID が `hint` の要素をクリックしたときに動きます。この例では「ヒント」をクリックすると説明が現れ、再度クリックすると閉じます。スライドのほかの場所をクリックすると通常の順番で進みます。

### 移動経路

```latex
\kkbanimate[route={80/-50,160/0,240/-50},smooth,orient,trace,
  duration=2,ease=linear,color=CC5533]{$\blacktriangleright$}
```

出発点を原点として、右へ 80・上へ 50 の点、右へ 160 の点、右へ 240・上へ 50 の点を順に通ります。既定の用紙幅は 960 単位です。**右と下が正**なので、上への移動には負の値を使います。

| 指定 | 意味 |
| --- | --- |
| `move={80,-40}` | 現在地から右に 80、上に 40。`path=line,dx=80,dy=-40` の省略形 |
| `path=arc,dx=160,dy=0` | 基準ベクトルに沿って弧を描く。`dx`、`dy` は各 −10000～10000。閉じた経路では大きさと向きを決める |
| `to=goal` | 指定した ID の組版時の中心に向かう。経路を省くと直線 |
| `route={x/y,...}` | 出発点からの相対座標を列挙。各座標は符号付きで最大 4 桁の整数。`path=custom` が自動で設定される |
| `smooth` | `route` の各点を曲線で結ぶ。`ease=smooth` は速度の変化を指定する |
| `orient`、`trace` | 進行方向に向ける、軌跡を残す |
| `home` | 対象を元の位置・角度・倍率に戻す |

### 視点の移動

![式に寄ってから全景に戻る](images/camera.gif)

```latex
\begin{frame}{式を拡大する}
  \centering
  \kkbobject{formula}{$(x+3)^2-4$}
  \kkbcamera[scale=2.5,duration=1]{formula}
  \kkbcamera{home}
\end{frame}
```

`\kkbcamera{ID}` は対象を中心に画面全体を拡大します。既定はクリック開始、倍率 2、所要時間 0.85 秒です。別の ID を続けて指定すると、その位置へ視点が移ります。`home` は全景に戻るための予約名です。

`\kkbcamera` は `\kkbplay` の `camera=focus`、`camera=home` を使う短縮形です。`\kkbplay{point}{home}` は点だけを元に戻し、`\kkbcamera{home}` は視点を元に戻します。

## 画面切り替え

### 全体設定

```latex
\kkbeamersetup{animation={
  transition=push,direction=left,overlay=fade,duration=.4
}}
```

この設定では、新しいフレームは右から入り、同じフレームの中で `\pause` や `\uncover` によってページが進むとフェードします。

| キー | 既定値 | 対象 |
| --- | --- | --- |
| `transition` | `none` | フレームの最初のページに入るとき |
| `overlay` | `none` | 同じフレームの 2 ページ目以降に進むとき |
| `duration` | `.35` | 切り替えにかける秒数。個別に秒数を指定していない要素にも適用 |
| `direction` | `right` | 進行方向。`right`、`left`、`up`、`down` の 4 方向 |
| `enabled` | `true` | `false` で kkbeamer の画面切り替えと要素の動きを無効にする |

### フレーム別の設定

```latex
\begin{frame}[kkb={animation={transition=wipe,duration=.55}}]{解き方}
  $1+3+5+7=$\uncover<2->{$16$}
\end{frame}
```

**移動先のフレーム**に書きます。上の全体設定と組み合わせると、「解き方」にはワイプで入り、答えの 16 はフェードで表示されます。次のフレームでは全体設定のプッシュに戻ります。

1 項目だけ変える場合は `[kkb={animation/transition=fade}]` と書けます。フレームの外で `\kkbeamersetup{animation/duration=.2}` と書くと、以降の既定値が変わります。`duration` はページを自動で送る間隔には影響しません。

### モーフ

![同じ式を右に移動しながら拡大](images/morph.gif)

```latex
\begin{frame}
  \kkbmorph{eq}{$a^2+b^2=c^2$}
\end{frame}
\begin{frame}[kkb={animation={transition=morph,duration=.9}}]
  \hfill{\Large\kkbmorph{eq}{$a^2+b^2=c^2$}}
\end{frame}
```

前後のページで同じ ID を付けると、位置と大きさが連続して変化します。中身が違う場合は、移動しながらフェードで入れ替わります。

`\kkbmorph` と `\kkbobject` の働きは同じです。最初のページだけ登場効果を付ける場合は `\kkbanimate[id=eq,in=zoom]{内容}` とし、次のページで `\kkbmorph{eq}{内容}` と書きます。

## 式変形

### 行ごとの変形

![分配法則で式を展開して元に戻す](images/derive.gif)

```latex
\begin{frame}{分配法則}
  \begin{kkbderive}[1.2]
    a(b+c) \\
    ab+ac \\
    a(b+c)
  \end{kkbderive}
\end{frame}
```

`kkbderive` は `\\` で区切った式を 1 行ずつ表示します。角括弧は変形にかける秒数で、既定値は 0.8 秒です。上の例では `a` が 2 か所に分かれ、次の変形で 1 か所に集まります。

フレームの先頭からオーバーレイ番号を使うため、式変形専用のフレームに置きます。通常の Beamer ではこの例は 3 ページになり、`handout` と `trans` では 3 行が縦に並びます。

### 式の対応付け

```latex
\begin{frame}
  \kkbmath[sum]{x+3=7}
\end{frame}
\begin{frame}[kkb={animation/transition=morph}]
  \kkbmath[sum]{x=7-3}
\end{frame}
```

`\kkbmath[式のID]{式}` は前後のページで同じ式片を対応付けます。式の ID は既定で `eq` です。複数の式を扱う場合はそれぞれに別の ID を付けます。式の外側の `$` は省略できます。

`=`、`+`、`-`、`\times`、`\cdot`、`\le`、`\ge`、`\approx`、`\Rightarrow` で自動分割します。`kkbderive` では単純な分配式を文字単位で分けることもあります。

区切りを自分で決める場合は `a&(&b&+&c&)`、`a&b&+&a&c` と書きます。`&` を含む行では自動で分割しません。式片の対応は TeX の記述で決まり、数式の同値性は判定しません。

## TikZ の描画

### 線と塗り

![曲線の描画、直線に沿う光、棒の伸び](images/tikz.gif)

```latex
\begin{tikzpicture}
  \draw[thick,kkb draw=1.5] (0,0) parabola (2,1);
  \draw[blue,kkb scan=1.2] (0,0) -- (2,0);
  \fill[orange,kkb bar=.8] (3,0) rectangle (3.5,1.5);
\end{tikzpicture}
```

| TikZ キー | 既定の秒数 | 動作 |
| --- | --- | --- |
| `kkb draw` | 1.5 | 始点から終点に向かって等速で線を描く |
| `kkb scan` | 1.2 | 線に沿って等速で光を走らせる |
| `kkb bar` | 0.8 | 棒を下から伸ばす |
| `kkb fx={設定}` | 全体設定を継承 | パスに登場、強調、移動、退場を直接指定する |

線を描いた後に光を走らせるには、1 本の `\draw` に 2 つの効果をまとめて指定します。

```latex
\begin{tikzpicture}
  \draw[thick,kkb fx={in=draw,emphasis=scan,duration=1,
        ease=linear,color=FF9900}]
    (0,0) .. controls (1,1) and (2,-1) .. (3,0);
\end{tikzpicture}
```

線を消す場合は `out=draw` を使います。一筆ずつ別のパスに分けてください。塗りつぶし、複雑なクリップ、画像、文字の輪郭には線描画を使えません。線の情報を取得できない場合は横方向に表示します。

### 動く点の接続

```latex
\begin{frame}
  \begin{tikzpicture}
    \node (A) at (0,0) {\kkbobject{first}{A}};
    \node (B) at (4,0) {\kkbobject{last}{B}};
    \draw[->,kkb connect=first/last] (A)--(B);
  \end{tikzpicture}
  \kkbplay{first}{move={40,-60},duration=1}
  \kkbplay{last}{move={-40,60},duration=1,start=with}
  \kkbplay{first,last}{home}
\end{frame}
```

`(A)` と `(B)` は TikZ のノード名、`first` と `last` はアニメーション用の ID です。`kkb connect` には ID を `/` で区切って渡します。対象が動くと、その外接矩形を基に直線の長さと向きが変わります。

## 数値・グラフ・表

### カウント

```latex
\kkbcount[duration=2,decimals=2]{0}{3.14}
```

0 から 3.14 まで 2 秒かけて表示します。所要時間の既定値は 1.5 秒です。始値と終値は −999999999～999999999、`decimals` は小数点以下の桁数で 0～5、既定値は 0 です。再生中はビューアが数字を描き、完了時と静止 PDF では TeX で組んだ終値を表示します。

### 棒グラフと円グラフ

![同じ数値を棒グラフと円グラフで表示](images/chart.gif)

```latex
\kkbchart[type=bar,stagger=.25]{A/12/blue,B/18/orange}
\qquad
\kkbchart[type=pie,start=click]{A/12/blue,B/18/orange}
```

データは `ラベル/正の数/色` をコンマで区切ります。色を省略するとテーマのアクセント色を使います。ここでの色は TikZ の色名です。

- `type=bar` は棒グラフです。最大値を基準に棒の長さを決め、下から伸ばします。
- `type=pie` は円グラフです。合計に対する割合で扇形を作り、ラベルと一緒にフェードで表示します。

既定は `type=bar,start=with,duration=.9,stagger=.22` です。`start=click` を指定すると、データごとにクリックして進めます。

### 表

```latex
\begin{kkbtableanim}[by=column,in=rise]{lrr}
  月   & 4月 & 5月 \\
  人数 & 12  & 18
\end{kkbtableanim}
```

列指定は `tabular` と同じです。`by=row` は行ごと、`by=column` は列ごと、`by=cell` は左上から行順に 1 セルずつ表示します。見出しも対象です。

既定は `by=row,in=fade,start=click,stagger=.15` です。自動で列を出すなら `[by=column,start=with,stagger=.25]` とします。結合セルや罫線コマンドを含む複雑な表は、通常の表を `kkbanimation` で囲むと全体を一緒に動かせます。

## コードの行操作

`look=ivory` の `codeblock` と `terminal` で使えます。環境の開始と終了は、それぞれ単独の行に書きます。

```latex
\begin{frame}
\begin{codeblock}[title=area.py,focus lines={1|2-3|4},morph code=area]
a, b, c = 3, 4, 6
left = a * b
right = a * c
print(left + right)
\end{codeblock}
\end{frame}

\begin{frame}[kkb={animation={transition=morph,duration=1}}]
\begin{codeblock}[title=area.py,morph code=area]
a, b, c = 3, 4, 6
print(a * (b + c))
\end{codeblock}
\end{frame}
```

- `focus lines={1|2-3|4}` はクリックごとに 1 行目、2～3 行目、4 行目を強調します。`|` で段階を、`-` で範囲を区切ります。
- `morph code=area` は前後のコードに同じ名前を付けます。次のフレームに `transition=morph` を指定すると、同じ内容の行は位置を引き継ぎ、変更された行はフェードで入れ替わります。名前には半角英数字、`_`、`-` を使い、36 文字以内にします。

## 配布用 PDF

### 答えの表示

`start=click` は再生時にクリックを待つ指定です。PDF のページは増えません。冒頭のサンプルを普通の PDF ビューアで開くと、2 ページ目には途中式も答えも表示されます。退場させた文字やクリックで開くヒントも紙面に残ります。

配布する PDF でも答えを次のページまで隠すには、Beamer のオーバーレイを使います。

```latex
\begin{frame}{平方完成}
  $x^2+6x+5$\par
  \kkbanimate<2->[in=rise]{$=(x+3)^2-4$}
\end{frame}
```

このフレームは PDF では 2 ページです。1 ページ目では答えの位置に余白を確保し、2 ページ目で答えを表示します。

### オーバーレイの書式

`<2->` は 2 ページ目以降、`<2>` は 2 ページ目だけを指定します。

| 対象 | 記述例 |
| --- | --- |
| 要素と文字 | `\kkbanimate<2->[in=rise]{答え}`、`\kkbanimatetext<2->[in=fade]{正解}` |
| 複数行 | `\begin{kkbanimation}<2->[in=fly]{.7\linewidth}` |
| 名前付きの対象 | `\kkbobject<2->{pt}{点}`、`\kkbmorph<2->{pt}{点}` |
| 後から加える操作 | `\kkbplay<2>{pt}{emphasis=pulse}`、`\kkbcamera<2>{pt}` |

同じフレームの次のページでは、すでに表示した要素の登場を繰り返しません。`\only` などで要素の順序が変わる場合は `id` を明示します。TeX64 で重ね合わせを 1 枚にまとめるには、PDF と同じ組版で生成した `.nav` が必要です。

### 再生環境の違い

通常の PDF ビューアでも、対応する画面切り替えは全画面表示などで再生できる場合があります。PDF 標準にないモーフなどには代わりにフェードを指定します。要素の動きは TeX64 などの対応プレイヤーで再生します。

`handout` と `trans` では kkbeamer のアニメーションが無効になります。配布時の内容は Beamer のオーバーレイ指定に従います。

## 効果名一覧

各キーの効果を外すには `none` を指定します。同じ名前でも `in=wipe` は囲んだ要素に、`transition=wipe` はページ全体に効きます。

### 登場と退場

`in` と `out` で共通の名前を使えます。瞬時に出すときは `in=appear`、瞬時に消すときは `out=disappear` と書きます。

| 分類 | 効果名と動き |
| --- | --- |
| **表示** | `appear` 即座に表示 ／ `disappear` 即座に非表示 ／ `fade` 徐々に表示 ／ `wipe` 端から表示 ／ `peek` のぞかせる ／ `dissolve` 粒状に切り替える |
| **移動** | `fly` 飛び込む ／ `float` 浮かぶ ／ `rise` せり上がる ／ `sink` 沈む ／ `drift` 漂う ／ `drop` 落下 ／ `glide` 滑り込む ／ `crawl` 一定方向に移動 ／ `credits` 字幕のように流れる |
| **加速と反動** | `bounce` 弾む ／ `boomerang` 戻ってくる ／ `whip` しなる ／ `light-speed` 高速で通過 ／ `slingshot` 引いて放つ ／ `arc` 弧を描く ／ `magnet` 引き寄せる ／ `elastic` ゴムのように弾む ／ `stamp` 判を押す |
| **拡大と伸縮** | `zoom` 拡大縮小 ／ `faded-zoom` 透けながら拡大 ／ `expand` 広げる ／ `contract` 縮める ／ `stretch` 引き伸ばす ／ `compress` 圧縮する ／ `bar` 棒を伸ばす |
| **回転** | `spin` 回転 ／ `grow-turn` 拡大しながら回転 ／ `swivel` 軸回りに回転 ／ `faded-swivel` 透けながら旋回 ／ `spiral` らせん ／ `pinwheel` 風車 ／ `swing` 振り子 ／ `flip` 裏返す |
| **折りたたみ** | `fold` 折る ／ `unfold` 開く ／ `origami` 折り紙 ／ `accordion` じゃばら ／ `domino` ドミノ |
| **図形** | `shape` 図形で開く ／ `box` 四角 ／ `circle` 円 ／ `diamond` ひし形 ／ `plus` 十字 ／ `wedge` くさび ／ `wheel` 車輪 ／ `iris` 絞り ／ `rings` 同心円 |
| **分割** | `split` 分割 ／ `bars` 帯 ／ `blinds` ブラインド ／ `checkerboard` 市松模様 ／ `strips` 短冊 ／ `zipper` ファスナー ／ `spiral-wipe` 渦巻き状に開く |
| **文字と線** | `draw` 線を描く ／ `typewriter` タイプ入力 ／ `scramble` 文字の入れ替え ／ `brushstroke` 筆のかすれ |
| **光と画質** | `shimmer` 光沢 ／ `flash` 閃光 ／ `halftone` 網点 ／ `pixelate` モザイク ／ `glitch` 映像の乱れ ／ `chromatic` 色ずれ |
| **素材** | `ink` インク ／ `liquid` 液体 ／ `smoke` 煙 ／ `burn` 焼ける ／ `confetti` 紙吹雪 ／ `sand` 砂 ／ `random` 自動選択 |

### 強調

`emphasis` は表示中の要素に使います。例えば `emphasis=spotlight` は周囲を暗くし、`emphasis=encircle` は対象を丸で囲みます。

| 分類 | 効果名と動き |
| --- | --- |
| **大きさ** | `pulse` 脈動 ／ `grow` 拡大 ／ `shrink` 縮小 ／ `grow-shrink` 拡大して縮小 ／ `vertical-grow` 縦に伸ばす ／ `pop` 飛び出す ／ `breathing` 呼吸 ／ `heartbeat` 鼓動 |
| **揺れと回転** | `spin` 回転 ／ `teeter` 傾く ／ `wave` 波打つ ／ `shake` 振動 ／ `bounce` 弾む ／ `wobble` ぐらつく ／ `swing` 揺れる ／ `pendulum` 振り子 |
| **色と濃淡** | `transparency` 半透明 ／ `color` 色替え ／ `color-pulse` 色の脈動 ／ `color-wave` 色の波 ／ `darken` 暗くする ／ `lighten` 明るくする ／ `desaturate` 彩度を下げる ／ `contrast` コントラスト ／ `complement` 補色 |
| **注釈** | `highlight` マーカー ／ `underline` 下線 ／ `bold` 太くする ／ `brush` 筆跡 ／ `encircle` 丸囲み ／ `brackets` 角括弧 ／ `squiggle` 波下線 |
| **光** | `blink` 点滅 ／ `flash` 閃光 ／ `shimmer` 光沢 ／ `glow` 発光 ／ `flicker` ちらつき ／ `sparkles` きらめき ／ `scan` 線上を走る光 ／ `spotlight` 周囲を暗くする |
| **周囲の効果** | `blast` 放射 ／ `echo` 残像 ／ `sonar` 波紋 ／ `crosshair` 照準 ／ `magnify` 虫めがね |

### 経路の種類

`path` に経路を指定します。例えば `path=circle,dx=120,dy=0,trace` は円を描きながら軌跡を残します。

| 分類 | 効果名と動き |
| --- | --- |
| **基本** | `line` 直線 ／ `arc` 弧 ／ `curve` 曲線 ／ `s-curve` S字 ／ `turn` 方向転換 ／ `stairs` 階段 ／ `zigzag` ジグザグ ／ `custom` 自作経路 |
| **波** | `wave` 波 ／ `decaying-wave` 減衰波 ／ `bounce` バウンド ／ `spring` ばね ／ `heartbeat` 心電図 |
| **回転と交差** | `loop` ループ ／ `loop-de-loop` 宙返り ／ `spiral` らせん ／ `figure-eight` 横向きの8 ／ `vertical-eight` 縦向きの8 |
| **図形** | `circle` 円 ／ `square` 正方形 ／ `triangle` 三角形 ／ `diamond` ひし形 ／ `pentagon` 五角形 ／ `hexagon` 六角形 ／ `octagon` 八角形 ／ `trapezoid` 台形 ／ `plus` 十字 |
| **星と輪郭** | `star` 五芒星 ／ `star-4` 四芒星 ／ `star-6` 六芒星 ／ `star-8` 八芒星 ／ `heart` ハート ／ `crescent` 三日月 ／ `teardrop` しずく ／ `football` ボール ／ `peanut` ピーナツ |
| **数学曲線** | `cycloid` サイクロイド ／ `trochoid` トロコイド ／ `cardioid` カージオイド ／ `astroid` アステロイド ／ `deltoid` 三尖点曲線 ／ `rose` バラ曲線 ／ `lissajous` リサージュ曲線 ／ `spirograph` スピログラフ |

### 画面効果

`transition` と `overlay` は同じ一覧から選べます。`push` では両方のページが動き、`cover` では新しいページが古いページの上に重なり、`uncover` では古いページが退きます。

| 分類 | 効果名と動き |
| --- | --- |
| **基本** | `cut` 即時切り替え ／ `fade` フェード ／ `fade-black` 暗転 ／ `push` 押し出す ／ `wipe` 端から表示 ／ `cover` 覆う ／ `uncover` 下のページを見せる ／ `morph` 対応する要素を移動 |
| **画面の移動** | `fly` 飛び込む ／ `zoom` 拡大縮小 ／ `pan` 陰影付きの移動 ／ `flip` 裏返す ／ `cube` 立方体 ／ `rotate` 回転 ／ `gallery` ギャラリー ／ `switch` 入れ替え |
| **開閉** | `split-in` 両端から中央 ／ `split-out` 中央から両端 ／ `box-in` 外から内 ／ `box-out` 内から外 ／ `blinds` ブラインド ／ `doors` 扉 ／ `curtain` カーテン ／ `iris` 絞り ／ `zipper` ファスナー |
| **模様** | `checkerboard` 市松模様 ／ `bars` 帯 ／ `circle` 円 ／ `diamond` ひし形 ／ `wheel` 車輪 ／ `honeycomb` 蜂の巣 ／ `strips` 短冊 ／ `rings` 同心円 ／ `halftone` 網点 |
| **粒子と光** | `dissolve` 粒状に切り替える ／ `glitter` きらめき ／ `flash` 閃光 ／ `confetti` 紙吹雪 ／ `sand` 砂 |
| **紙と筆** | `page-curl` ページめくり ／ `wind` 風 ／ `shred` 細断 ／ `fracture` 破片 ／ `fall` 落下 ／ `reveal` めくって表示 ／ `ink` インク ／ `brushstroke` 筆のかすれ ／ `accordion` じゃばら |
| **変形と映写** | `vortex` 渦 ／ `ripple` 波紋 ／ `spiral-wipe` 渦巻き状に開く ／ `split-flap` 反転式表示板 ／ `filmstrip` フィルム送り ／ `prism` 三角柱 ／ `random` 自動選択 |

## 実例 Ivory MV

[全 18 枚の TeX 原稿](../examples/ivory-mv.tex) ／ [作例の画像](../examples/images/)

この MV は 32 秒、120 BPM、60 fps です。1 拍は 0.5 秒、映像では 30 コマです。ここでは、**TeX64 のウィンドウから表紙へ寄る版**の時刻を使います。

![9～11 枚目で奇数の列が正方形に並び替わる様子](images/ivory-dots.gif)

### 全体の進行

| 開始時刻 | 枚目 | 画面 | 主な指定 |
| --- | --- | --- | --- |
| 0:00 | 1 | エディタから表紙へ寄る | 映像編集で拡大 |
| 0:01.5 | 1 | 表紙の下線と挿絵 | `draw`、`breathing` |
| 0:03 | 2 | 基本の書き方 | `push`、`left`、0.8 秒 |
| 0:05 | 3 | TeX の入力 | `fade`、`wipe`、`delay` |
| 0:08 | 4 | 見出し | `wipe`、0.55 秒 |
| 0:09.5 | 5 | 奇数を足すと？ | `rise`、`stagger`、`draw`、`zoom` |
| 0:12 | 6 | 箱と部品 | `push`、`up`、0.6 秒 |
| 0:13.5 | 7 | 3 列のカード | `rise`、`fade`、`delay` |
| 0:16 | 8 | 図と数式 | `fade`、0.25 秒 |
| 0:17.5 | 9 | 1、3、5、7 個の点 | `zoom`、`id`、`delay` |
| 0:20 | 10 | 4 × 4 の正方形 | `morph`、1.5 秒 |
| 0:22 | 11 | 左に寄せて等式を表示 | `morph`、0.8 秒、`wipe`、`draw` |
| 0:24 | 12 | 色を替える | `fade`、0.25 秒 |
| 0:26 | 13 | peach | `fade`、0.2 秒 |
| 0:26.5 | 14 | matcha | `fade`、0.2 秒 |
| 0:27 | 15 | heather | `fade`、0.2 秒 |
| 0:27.5 | 16 | cactus | `fade`、0.2 秒 |
| 0:28 | 17 | Design once. / Just write. | `fade`、0.6 秒 |
| 0:31 | 18 | 表紙に戻る | `push`、`left`、0.9 秒 |

### 共通設定

```latex
\kkbeamersetup{
  look=ivory,
  geometry={paper=16:9,margin=72},
  animation={transition=fade,duration=.25}
}
```

原稿の `\sheet` は横 960、縦 540 の領域に背景と要素を配置するための自作マクロです。左上を原点にし、右を $x$ の正方向、下を $y$ の正方向にしています。`\ruler` は上端の罫線と章名を描きます。

以下の `\front`、`\door`、`\codeword`、`\feature`、`\squarepicture`、`\chips` などもこの作例で定義したマクロです。コードをそのまま試すときは、上の原稿と `images` フォルダを同じ場所に置いてください。

### 表紙と下線

**1 枚目**では、`\front` の第 1 引数で右側の挿絵に動きを付け、第 2 引数でタイトルの下に線を引きます。

```latex
\front{\kkbanimate[emphasis=breathing,duration=3]}{%
  \draw[claydeep,line width=6\kkbunit,line cap=round,
        kkb fx={in=draw,duration=1.5,ease=smooth}]
    (77,336) .. controls (230,318) and (466,335) .. (598,326);
}
```

`breathing` は挿絵をゆっくり拡大・縮小させます。下線は曲線の始点から終点まで 1.5 秒で描きます。

動画の冒頭 1.5 秒は、編集画面の静止画からスライド部分へ寄る映像です。続く 1.5 秒では下線を原稿どおりの速さで再生し、右側の挿絵だけを 2 倍速にして、原稿の 3 秒分の動きを収めています。原稿を TeX64 で開くと、挿絵と下線が最初から同時に動きます。

### 章扉

**2、4、6、8、12 枚目**は同じ `\door` を使っています。引数は章番号、見出し、背景の差し色、画像名の末尾、文字サイズの順です。

```latex
\begin{frame}[plain,kkb={animation={transition=push,direction=left,duration=.8}}]
  \door{01}{基本の書き方}{matcha}{start}{62}
\end{frame}
```

ここでは 0.8 秒でページを左に押し出してから、見出しが `in=rise,duration=.6`、挿絵が `in=zoom,duration=.72` で同時に現れます。3 秒から 5 秒までの 2 秒間のうち、最後の 0.48 秒は両方が静止します。

「見出し」の扉ではワイプ、「箱と部品」では上へのプッシュに変え、「図と数式」と「色を替える」では共通のフェードを使っています。章扉の中の動きは 5 枚とも同じです。

### コードの入力

**3 枚目**では `\codeword` でコードの各行を配置します。第 3 引数が `delay` です。

```latex
\codeword{77}{202}{0}{heather}{\commandname{documentclass}\{beamer\}}
\codeword{77}{276}{.5}{ivorylight}{\commandname{usepackage}\{kkbeamer\}}
```

`\codeword` の中では `in=wipe,direction=right,duration=.49,ease=linear` を指定しています。行を 0.49 秒で左から右へ見せ、次の拍で次の行を出します。`\commandname` は命令名の前にバックスラッシュを印字するためのマクロです。

| 切り替え後の経過時間 | 見せる部分 |
| --- | --- |
| 0 秒 | `\documentclass{beamer}` |
| 0.5 秒 | `\usepackage{kkbeamer}` |
| 1 秒 | `\kkbeamersetup{` |
| 1.5 秒 | `look=ivory}` |
| 2 秒 | `look=ivory` の下線を 0.45 秒で描く |

このページのフェードは 0.5 秒です。動画では 5 秒でページが切り替わり始め、5.5 秒で 1 行目が動き、7.95 秒で下線が完成します。

### 見出しと数式

**5 枚目**では、見出し、下線、数式の順に動かします。

```latex
\kkbanimatetext[in=rise,duration=.56,stagger=.065,ease=smooth]{奇数を足すと？}
```

7 文字のうち最後の「？」は、先頭から $6\times0.065=0.39$ 秒後に動き始めます。最後の文字が止まるのは 0.95 秒後です。下線は `delay=.46,duration=.64` で、文字が動いている途中から引き始めます。

式の `1`、`+`、`3`、`+`、`5`、`+`、`7` は、各記号を個別の TikZ ノードに入れています。1 秒後から 0.125 秒ずつずらして `in=zoom,duration=.44` で表示します。120 BPM の 1 拍を 4 等分した間隔です。

### 3 列のカード

**7 枚目**では枠を先に描き、`\feature` で各列のアイコン、見出し、番号を配置します。

```latex
\feature{200}{0}{layout}{レイアウト}{01}
\feature{480}{.5}{ornament}{飾り}{02}
\feature{760}{1}{override}{上書き}{03}
```

第 1 引数は列の中心の $x$ 座標、第 2 引数は開始までの秒数です。同じ列の 3 要素には共通の `delay` を渡します。アイコンは `rise` で 0.65 秒、見出しと番号は `fade` で 0.45 秒かけて表示します。列ごとに 0.5 秒ずらすので、左から順に 1 拍ずつ現れます。

### 16 個の点

**9～11 枚目**では、$1+3+5+7=4^2$ を点の並べ替えで示します。3 枚を通して、一つひとつの点に `p0` から `p15` まで同じ ID を使います。

**9 枚目**は各列の下から順に点を出します。列の開始は 0.5 秒間隔、列の中では 0.045 秒間隔です。各列の点の数を示す数字にも、列と同じ開始時刻を指定します。

| 点の数 | 下から順に付ける ID | 色 | 開始 |
| --- | --- | --- | --- |
| 1 | `p0` | `clay` | 0 秒 |
| 3 | `p3`、`p2`、`p1` | `olive` | 0.5 秒 |
| 5 | `p8`、`p7`、`p6`、`p5`、`p4` | `sky` | 1 秒 |
| 7 | `p15`、`p14`、`p13`、`p12`、`p11`、`p10`、`p9` | `plum` | 1.5 秒 |

**10 枚目**は、同じ ID の点を次の位置に配置して `transition=morph` でつなぎます。左上の 1 個に、3 個、5 個、7 個の L 字を順に足すと、正方形が 1 辺ずつ大きくなります。

```text
 p0   p1   p4   p9
 p3   p2   p5  p10
 p8   p7   p6  p11
p15  p14  p13  p12
```

```latex
\begin{frame}[plain,kkb={animation={transition=morph,duration=1.5}}]
  \let\dotmark\bigdot
  \sheet{ivorylight}{\squarepicture{378}}
\end{frame}
```

`\squarepicture` は列番号を $i$、行番号を $j$ とし、左上を $(0,0)$ として $r=\max(i,j)$ を計算します。各 L 字の右辺では番号を $r^2+j$、下辺では $r^2+2r-i$ とします。例えば、右上は $3^2+0=9$ なので `p9`、左下は $3^2+6-0=15$ なので `p15` です。

`\layerdot` は各点を `\kkbobject` で囲みます。9 枚目で `\kkbanimate[id=p9,in=zoom,...]` として出した点を、10 枚目で `\kkbobject{p9}{...}` として置き直す仕組みです。`\let\dotmark\bigdot` によって、このページでは点の半径も 15.5 から 20 に変わります。

**11 枚目**は `\squarepicture{116}` とし、先頭列の中心を 378 から 116 へ移します。点は小さい半径に戻り、0.8 秒のモーフで正方形全体が左へ寄ります。

```latex
\node[font=\kkbfontsize{54}] at (641,270)
  {\kkbanimate[in=wipe,duration=.7]{$1+3+5+7=4^2$}};
\draw[clay,line cap=round,line width=4\kkbunit,
      kkb fx={in=draw,duration=.35,delay=.77}]
  (793,322)--(866,322);
```

22 秒から 22.8 秒までが移動、22.8 秒から 23.5 秒までが式の表示です。23.57 秒に下線を引き始め、23.92 秒で描き終えます。

### 配色の切り替え

**13～16 枚目**は、背景、色名、カラーコード、点の色を変えた 4 枚を 1 拍ずつ表示します。

```latex
\kkbeamersetup{animation/duration=.2}
\begin{frame}[plain]\chips{peach}{EBC9B7}{claydeep}\end{frame}
\begin{frame}[plain]\chips{matcha}{CED6BF}{olive}\end{frame}
\begin{frame}[plain]\chips{heather}{CBCADB}{plum}\end{frame}
\begin{frame}[plain]\chips{cactus}{BCD1CA}{mineral}\end{frame}
```

`\chips` の引数は背景色、画面に印字する 16 進数、点の色です。背景色には第 1 引数の色名を使います。第 2 引数だけを書き換えても背景色は変わりません。

4 枚とも点を同じ位置に置き、ページ全体を 0.2 秒でフェードさせます。色名とカラーコードには 0.1 秒のフェードを別に指定しています。

### 結びとループ

**17 枚目**は `color/scheme=dark` と `heading/style=statement` を使い、英語のメッセージを 2 行で表示します。

```latex
\begin{frame}[kkb={animation={transition=fade,duration=.6},color/scheme=dark,
    heading={style=statement,eyebrow={\kkbcaps{kkbeamer}},
      title-font={\sffamily\kkbweight{regular}\kkbfontsize{62}[1.15]}}}]{Design once.\\Just write.}
\end{frame}
```

`\sffamily` でサンセリフ体、`\kkbweight{regular}` で標準の太さを選びます。0.6 秒で画面を切り替え、残りの 2.4 秒は文字を止めておきます。

**18 枚目**は、最初の表紙と同じ `\front` を使います。

```latex
\begin{frame}[plain,kkb={animation={transition=push,direction=left,duration=.9}}]
  \front{}{}
\end{frame}
```

2 つの引数を空にして、挿絵の動きと下線を省きます。31 秒から 0.9 秒かけて表紙に戻り、32 秒で終わります。スライドだけを収録したループ版では、ここから 1 枚目の下線が描かれ始めます。

### 音楽との同期

動画では、TeX64 の投影画面を収録する際に 18 枚の開始時刻を指定し、後から音楽を合わせています。通常の発表では手動でスライドを送ります。

同じテンポで動きを組むには、まず 1 拍の長さを `60 ÷ BPM` で求めます。次に、ページの表示時間から切り替え時間を引きます。例えば 120 BPM で 4 拍使うページなら 2 秒です。切り替えに 0.5 秒使うと、残りは 1.5 秒です。

ここで 3 行を 1 拍ずつ見せるなら、各行に `delay=0`、`delay=.5`、`delay=1` を指定します。最後の行を `duration=.4` で出すと、次のスライドまで 0.1 秒の静止時間を残せます。
