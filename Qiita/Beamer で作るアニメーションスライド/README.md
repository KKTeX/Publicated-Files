# Beamer で作るアニメーションスライド

[作例一式をダウンロード](kkbeamer-animation.zip) ／ [Ivory MV（32 秒）](ivory-mv.mp4) ／ [アニメーションマニュアル](../../kkbeamer/viewer/animation.md)

## 再生

ZIP を展開して、次の HTML ファイルをブラウザで開きます。インターネットに接続していない環境でも使えます。

| ファイル | 内容 |
| --- | --- |
| `first-motion.html` | 表紙と平方完成。クリックまたは → で次の動きに進みます |
| `animation-reference.html` | 文字、数式、TikZ、グラフなどの作例集 |
| `animation-gallery.html` | 効果を選んで動きを確認し、TeX のコードをコピーできます |

## 組版

ZIP には kkbeamer のスタイルファイルと画像も収録しています。[Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) と [Noto Sans JP](https://fonts.google.com/noto/specimen/Noto+Sans+JP) をインストールし、`first-motion.tex`、`animation-reference.tex`、`ivory-mv.tex` のいずれかを LuaLaTeX で組版します。TeX64 のライブプレビューで「スライド」を押すと動きを確認できます。MV の音楽と冒頭の編集は動画にのみ含まれます。

個別にダウンロードする場合は [kkbeamer の tex フォルダ](../../kkbeamer/tex/) の中身を TeX 原稿と同じ場所に置きます。Ivory には [images フォルダ](../../kkbeamer/examples/images/) も必要です。

[kkbeamer 本体](../../kkbeamer/) ／ [README の PDF](../../kkbeamer/README.pdf)
