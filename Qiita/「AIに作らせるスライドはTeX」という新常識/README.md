# 「AIに作らせるスライドはTeX」という新常識

Qiita 記事用の公開ファイルです。beamer のテーマ kkbeamer と、その見た目の一揃え look=ivory の使い方を紹介しています。

**非公式**です。look=ivory は anthropic.com・claude.com の見た目に寄せた作例で、Anthropic とは関係ありません。ロゴやマークは使っていません。

kkbeamer 本体: <https://github.com/KKTeX/Publicated-Files/tree/main/kkbeamer>

- `minimal.tex`、`minimal.pdf`: 記事の「いちばん小さいスライド」（3 枚）
- `figures/`: 記事の画像。`minimal.png` のほかは、記事を書いたときの kkbeamer の見本と作例のページ（見本は今は `examples/guide.tex` にまとめた）
- `figures-src/`: 冒頭の図 `hero-en.png`（英語版のガイド `examples/guide-en.tex` から 7 枚）と、表紙・章の扉の絵の置かれ方の図 4 枚を作り直す TeX と手順。`bash figures-src/make-figures.sh` で `figures/` に書き出す（ImageMagick と pdftoppm が要る）

## 組み方

このフォルダが `Publicated-Files/Qiita/` の下にあるとき、kkbeamer の `tex/` を `TEXINPUTS` に足して組みます。

```sh
TEXINPUTS=../../kkbeamer/tex//: lualatex minimal.tex
```

ivory は TeX Live にない書体（Instrument Sans、Noto Sans JP）を使います。入れ方は kkbeamer の README にあります。
