# 「AIに作らせるスライドはTeX」という新常識

Qiita 記事用の公開ファイルです。beamer のテーマ kkbeamer と、その見た目の一揃え look=ivory の使い方を紹介しています。

**非公式**です。look=ivory は anthropic.com・claude.com の見た目に寄せた作例で、Anthropic とは関係ありません。ロゴやマークは使っていません。

kkbeamer 本体: <https://github.com/KKTeX/Publicated-Files/tree/main/kkbeamer>

- `qiita-ai-slides-tex.md`: 記事の原稿
- `minimal.tex`、`minimal.pdf`: 記事の「いちばん小さいスライド」（3 枚）
- `figures/`: 記事の画像。`minimal.png` のほかは kkbeamer の見本 `examples/ivory-demo.tex` と作例 `examples/texconf2026/` のページ

## 組み方

このフォルダが `Publicated-Files/Qiita/` の下にあるとき、kkbeamer の `tex/` を `TEXINPUTS` に足して組みます。

```sh
TEXINPUTS=../../kkbeamer/tex//: lualatex minimal.tex
```

ivory は TeX Live にない書体（Instrument Sans、Noto Sans JP）を使います。入れ方は kkbeamer の README にあります。
