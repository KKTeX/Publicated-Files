# TeXConf 2026「リアルタイム TeX プレビュー」を look=ivory で組み直した作例

KKTeX の発表（[KKTeX/TeXConf2026-talk](https://github.com/KKTeX/TeXConf2026-talk)。元は PowerPoint の 65 枚）を、中身はそのままに look=ivory で組み直したものです。元の 1 枚目（会の名前のページ）は省き、表紙を 1 枚目にしたので 64 枚です。
表紙・章の扉・問いと結びのページは写真を使わず、ivory の見本（`examples/ivory-demo.tex`）と同じ型と、画像生成で描いたイラストとアイコンで組んでいます（写真は自己紹介の発表者の写真と、実演の画面だけ）。
kkbeamer をどこまで用意された命令だけで書けるかを確かめるために作りました。一般の利用者が書く前提で、次のものだけを使っています。

- kkbeamer と look=ivory が用意している命令・環境・スタイル
- 文書の側で書く beamer・TikZ・pgfplots・tabularray と、parts の頭で定義した小さな命令
- 画像生成で描いた絵（images/）
kkbeamer の sty には一切手を入れていません。

## 組み方

```bash
bash examples/texconf2026/fetch-images.sh   # 発表者の写真と実演の画面を元の PowerPoint から取り出す（初回だけ。GitHub から取ってくる）
bash tools/build.sh --render examples/texconf2026/texconf2026.tex
```

`talk-assets/`（発表者の写真と実演の画面）は発表の持ち物なので、ここには入れていません。`fetch-images.sh` が発表のリポジトリの PowerPoint から取り出します（手元に PowerPoint があれば `fetch-images.sh <pptx のパス>`）。

## ファイル

| ファイル | 中身 |
|---|---|
| `texconf2026.tex` | 本体。parts を順に読む。31 枚目から黒地 |
| `preamble.tex` | 文書の情報と表紙の型（talk と `\titlegraphic`）、図の部品（`tex box`・`tex glue`）、1枚ぶんの絵のページ（`canvaspage`）、扉と同じ組み方のアイコンのページ（`\artpage`） |
| `parts/01-intro.tex` | 1–11 表紙・自己紹介・問題・箱とグルー |
| `parts/02-lines.tex` | 12–21 行分割 |
| `parts/03-pages.tex` | 22–29 ページ分割・出力ルーチン |
| `parts/03b-statement.tex` | 30 前半のまとめ（step の3列） |
| `parts/04-engine.tex` | 31–46 ページを自前で組む・ブロックとチェックポイント |
| `parts/05-visualise.tex` | 47–63 描き方・安全に退く・これから |
| `parts/05b-thanks.tex` | 64 結び（アイコンのページ） |
| `images/` | 表紙の絵（`cover.png`）、章の扉 8 枚、アイコン。`icon-check`・`icon-question`・`icon-sort` は描いたが今は使っていない |

章の番号は beamer が数えるので、元の 01・03・04・05・08・09・11・12 は 01〜08 になります。

## 表紙と問い・まとめ・結びのページ

| 枚 | 組み方 |
|---|---|
| 1（表紙） | ivory の talk の型と生成のイラスト（`cover.png`）。題の欄が狭く「Pre-view」と切れるので、題を 2 行に分けた |
| 5（問い） | 章の扉と同じ組み方（左に小見出しと大きな題、右に色の正方形に入れたアイコン）。アイコンは虫眼鏡で覗くと紙の中に歯車（`icon-how.png`）、正方形は peach |
| 30（まとめ） | 3 つの要点が statement に収まらないので、普通のページに step の 3 列 |
| 64（結び） | 5 枚目と同じ `\artpage`。リボンで束ねた花束（`icon-thanks.png`）、正方形は orchid。黒地の章なので扉と同じく黒地で組む |

`\artpage` は扉の寸法どおり正方形の上端を用紙の上端から 96 に置くので、章の扉と同じ高さに小見出し・題・正方形が来ます。
