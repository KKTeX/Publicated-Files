---
title: 「AIに作らせるスライドはTeX」という新常識
tags: LaTeX beamer スライド ClaudeCode LuaLaTeX
author: KKTeX
slide: false
---
# 「AIに作らせるスライドはTeX」という新常識

AI にスライドを作らせるなら、PowerPoint より TeX が向いています。そのために、beamer のテーマ **kkbeamer** と、その見た目の一揃え **look=ivory** を作りました。この記事では ivory の使い方を紹介します。

**非公式**です。look=ivory は anthropic.com・claude.com の見た目に寄せた作例で、Anthropic とは関係ありません。ロゴやマークは使っていません。

kkbeamer 本体と見本は[公開ディレクトリ](https://github.com/KKTeX/Publicated-Files/tree/main/kkbeamer)にあります（MIT ライセンス）。

![look=ivory の見本（表紙・番号付きの3列・ベンチマーク表・コード）](figures/hero.png)

## なぜ TeX なのか

- **原稿が文字です。** AI がそのまま書けます。直した所は差分で見えるので、どこを変えたかを人が確かめられます
- **組み上がりが毎回同じです。** 余白や揃えを数値で検査できるので、「検査が通るまで直して」と AI に頼めます
- **見た目は型に任せられます。** `\kkbeamersetup{look=ivory}` の1行で、書体・色・見出し・箱が決まります。AI は中身と、どの型を使うかだけを書けば済みます

## 準備

- LuaLaTeX（TeX Live 2026 で確かめています）。使うパッケージはどれも TeX Live に入っています
- ivory は TeX Live にない書体を2つ使います。[Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) と [Noto Sans JP](https://fonts.google.com/noto/specimen/Noto+Sans+JP) を OS に入れてください
- [Publicated-Files](https://github.com/KKTeX/Publicated-Files) の `kkbeamer/tex/` を TeX から見える場所に置きます。`kkbeamer/tools/build.sh` を使えば、置かなくてもその場で組めます

```sh
bash kkbeamer/tools/build.sh --render kkbeamer/examples/ivory-demo.tex   # kkbeamer/build/ に PDF とページの画像
```

## いちばん小さいスライド

```latex
\documentclass{beamer}
\usepackage{kkbeamer}
\kkbeamersetup{geometry/paper=16:9, look=ivory}

\setbeamertemplate{title page}[talk]
\title{AI に書かせる\\スライド}
\author{KKTeX}
\institute{look = ivory}
\date{2026-12-17}
\titlegraphic{\includegraphics[height=.8\paperheight]{cover}}

\begin{document}
\begin{frame}[plain]\titlepage\end{frame}

\begin{frame}{原稿は文字、見た目は型}
  \begin{kkbgrid}[raster columns=2]
    \begin{card}[title=原稿は文字]
      AI がそのまま書けて、直した所は差分で見える
    \end{card}
    \begin{card}[title=見た目は型]
      look=ivory の1行で、書体・色・見出し・箱が決まる
    \end{card}
  \end{kkbgrid}
\end{frame}

\begin{frame}{AI に頼むときの流れ}
  \begin{kkbgrid}
    \begin{step}[title=書かせる]型の名前を指定して、中身だけを書かせる\end{step}
    \begin{step}[title=組む]\code{tools/build.sh} で PDF とページの画像にする\end{step}
    \begin{step}[title=検査する]余白と揃えを数値で確かめて直させる\end{step}
  \end{kkbgrid}
\end{frame}
\end{document}
```

![いちばん小さいスライドの3枚](figures/minimal.png)

表紙の絵は `kkbeamer/examples/images/cover.png` です。`\titlegraphic` の行を消せば、絵なしでも組めます。

寸法は「単位」で書きます。1 単位は用紙の幅の 1/960 で、16:9 なら 960×540 単位の紙に組むことになります。

## ivory の部品

ここに出てくるページは、どれも見本 `kkbeamer/examples/ivory-demo.tex` から取りました。コードもそこにあります。

### 見出し

見出しの型はフレームごとに `kkb={heading/style=…}` で選びます。下はフレームの頭の行だけを並べたものです。

```latex
\begin{frame}{\lead{見出しは2層} レイアウトと飾り}                       % ivory（既定）
\begin{frame}[kkb={heading={style=ivory-sans,
    meta={\kkbrow{Style}{ivory-sans}\kkbrow{Layout}{left}}}}]{記事の題とメタ情報}
\begin{frame}[kkb={heading/style=lede}]{\lead{見出しと箱は型として持ち} 1枚ずつ差し替えられる}
\begin{frame}[kkb={color/scheme=dark,
    heading={style=statement, eyebrow={\kkbcaps{Question}}}}]{飾りはどこまで\\レイアウトはどこから}
```

![見出しの型（ivory・ivory-sans・lede・statement）](figures/headings.png)

見出しが1行に収まらないときは、字が一段小さくなります。和文の見出しは文節の切れ目でだけ折り返します。

### 箱

箱は tcolorbox の型です。`kkbgrid` に入れると、本文の幅に等しく並びます。

```latex
\begin{kkbgrid}
  \begin{step}[icon=images/icon-layout, title=レイアウト]部品の置き場所を決める\end{step}
  \begin{step}[icon=images/icon-ornament, title=飾り]名前を並べて重ねる\end{step}
  \begin{step}[icon=images/icon-override, title=上書き]1枚だけ替える\end{step}
\end{kkbgrid}
```

ほかに `card`・`tile`・`callout`・`quotebox`・`blockquote`・`window`（アプリの窓）・`bubble`・`reply`（会話）があります。

![箱の型（step・quotebox と blockquote・window と会話）](figures/boxes.png)

### 表とグラフ

表は、Anthropic の発表画像のベンチマーク表に寄せた `kkbbench` です。主役の列を細い線で囲み、勝ったセル（`\win`）だけを塗ります。グラフは pgfplots の `kkb chart` で、線の端に名前を置きます。

```latex
\begin{kkbbench}[hero=2]
  方法 & 段落ごと & ページごと & 全部 \\
  1文字の修正 & \win 34 ms & 240 ms & 1.3 s \\
  段落の追加 & \win 41 ms & 260 ms & 1.3 s \\
  図の差し替え & 120 ms & \rival 95 ms & 1.4 s \\
\end{kkbbench}
```

```latex
\begin{axis}[kkb chart, width=659\kkbunit, height=180\kkbunit,
    xmin=0, xmax=80, ymin=0, ymax=1400, xtick={10,20,40,80}, ytick={0,700,1400},
    xlabel={ページ数}, ylabel={ms}]
  \addplot[kkb series=chartgray] coordinates {(10,180) (20,340) (40,690) (80,1300)}
    \kkbendlabel{全部};
  \addplot[kkb series=clay] coordinates {(10,30) (20,32) (40,34) (80,36)}
    \kkbendlabel{段落ごと};
\end{axis}
```

![ベンチマーク表とグラフ（値は見本のための仮のもの）](figures/table-chart.png)

### コード

`codeblock` と `terminal` は、中身を KKluaverb で書いたとおりに組みます。`highlight=tex` で色が付き、`numbers` で行番号、`mark lines={1-3/accent}` で行の印を付けられます。

```latex
\begin{codeblock}[title=deck.tex, highlight=tex]
\begin{frame}[kkb={
  heading/style=lede}]
  % 1枚だけ替える
\end{frame}
\end{codeblock}
```

![コードの枠とターミナル](figures/code.png)

### 表紙と章の扉

表紙は `\setbeamertemplate{title page}[talk]` と `\titlegraphic` の絵で組みます。章の扉は `\section` の前に色と絵を決めて、`\sectionpage` を置きます。

```latex
\kkbsectionart[cactus]{images/door-boxes}
\section{箱の型}
\begin{frame}[plain]\sectionpage\end{frame}
```

![表紙と章の扉](figures/door.png)

見本の表紙・扉・アイコンの絵は、画像生成で描きました。

## 好きな見た目に変える

ivory は kkbeamer の設定を並べただけの型なので、後から何でも上書きできます。色は役割の名前（`accent`・`surface`・`ink` など）で持っているので、1枚だけ、または文書全体で差し替えられます。

```latex
\begin{frame}[kkb={color/scheme=dark}]{黒地でも同じ型}                        % 1枚だけ黒地
\begin{frame}[kkb={color={accent=29AEA7, accentstrong=10706B,
    accentsoft=C7F1EF, clay=29AEA7}}]{アクセントだけティールに替える}             % 1枚だけティール
\kkbeamersetup{font={text=sans}}                                              % 文書全体をゴシック主体に
```

![黒地と、アクセントをティールに替えたページ](figures/accent.png)

fontspec や xcolor の命令を直接書けば、そちらが勝ちます。

## AI に頼む

組んだ PDF は `tools/layout-check.py` で検査できます。本文の左右が余白にそろっているか、塊の間が 24 単位の刻みか、上下の空きが釣り合っているかを調べます。

```sh
python3 kkbeamer/tools/layout-check.py kkbeamer/build/deck.pdf --skip 1,3   # 表紙と章の扉は除く
```

AI には、型の名前と検査の仕方を渡します。たとえば次のように頼みます。

```text
kkbeamer（kkbeamer/README.md）で、下の原稿からスライドを作ってください。

- \kkbeamersetup{look=ivory} の型だけで組み、kkbeamer の sty は書き換えないでください。使える命令は kkbeamer/README.md と kkbeamer/examples/ivory-demo.tex で確かめてください
- 1 枚に言うことは 1 つにしてください。見出しは短く 1 行、本文の字は 24 単位以上にしてください
- 組んだら kkbeamer/tools/layout-check.py で検査し、FAIL がなくなるまで直してください（表紙と章の扉は --skip で除く）
- ページの画像も見て、字のはみ出しや不自然な改行がないことを確かめてください

原稿：
（ここに原稿）
```

実際に、TeXConf 2026 で話した「リアルタイム TeX プレビュー」の発表（[元の PowerPoint](https://github.com/KKTeX/TeXConf2026-talk)）を、Claude Code に ivory で組み直させました。頼んだのは「中身は同じで見た目を ivory にする」「sty は触らず、用意された命令と画像生成のアイコンだけで組む」の2点です。表紙の絵や細部は、仕上がりを見て何度か直させました。

![TeXConf 2026 の発表を ivory で組み直した 64 枚](figures/texconf2026.png)

この 64 枚のソースも `kkbeamer/examples/texconf2026/` にあります。組んでいて足りなかった命令は、kkbeamer の側に足しました。

過去の記事：[チャッピーと東大国語の用紙を再現して採点](https://qiita.com/KKTeX/items/5f1bedbeadd540352c3d)
