#!/usr/bin/env python3
"""組版後のページ画像で、余白・揃え・上下の釣り合いを測る。

    python3 tools/layout-check.py build/ivory-demo.pdf [--pages 3-9] [--dpi 96]
            [--margin 72] [--gap 24] [--tol 3] [--skip 1,2,13]

ページを灰色の画像にし、地の色と違う画素（面・罫線・文字）を「墨」とみなす。
墨のある行を縦に並べて「ブロック」（行間より広い空きで区切られたまとまり）に分け、
寸法を単位（用紙幅 / 960）で出す。

確かめること（--tol 単位までの差は同じとみなす）
  揃え     左揃えのブロックの左端が本文の左余白（--margin）にそろっているか。
           ブロックの中心が用紙の中心にあれば中央揃えとみなす
  はみ出し ブロックが本文の左右の余白（用紙の端から margin の帯）に入り込んでいないか
  余白     見出しより下のブロックの間の空きが、決まった刻み（--gap の倍数）か
  釣り合い 見出しの下端から本文の上端までと、本文の下端から用紙の下端までが等しいか
フッター（用紙の下端から foot 以内の小さなブロック）は数えない。ブロックはフッターの帯の上端で切り、
本文がフッターの帯に入り込んだら失敗にする。

PDF と同じ名前の .log に kkbeamer が書く KKLAYOUT 行（タイトル箱の下端の位置と、
そのページの左右余白・foot・title-gap）があれば、それで見出しと本文を分け、余白もその値を使う。
無いページは --title-blocks 個の先頭ブロックを見出しとみなし、余白は --margin を使う。

見かけの扱い
  影      箱の外へ広がるぼかしの影（地より暗く、内へ向かって濃くなる縁）は物の端に数えない。
          影の最も濃いところ（= 箱の縁）を端とみなす
  字の肩  1行ほどの高さのブロックは、字の左の余白（和文で字送りの 1〜2 割）があるので、
          左端が余白線より内側へ「ブロックの高さ × 0.22」まで寄っていても揃っているとみなす

出力の FAIL は目で見て直すべき候補。図の中の細かい空きなどは誤検出もありうる。
"""
import argparse
import os
import subprocess
import sys
import tempfile


def read_pgm(path):
    with open(path, 'rb') as f:
        data = f.read()
    # P5 <w> <h> <maxval>\n<bytes>
    parts = []
    i = 0
    while len(parts) < 4:
        while data[i:i + 1].isspace():
            i += 1
        if data[i:i + 1] == b'#':
            while data[i:i + 1] != b'\n':
                i += 1
            continue
        j = i
        while not data[j:j + 1].isspace():
            j += 1
        parts.append(data[i:j])
        i = j
    i += 1
    assert parts[0] == b'P5', 'not a binary PGM'
    w, h = int(parts[1]), int(parts[2])
    return w, h, data[i:i + w * h]


def mode(values):
    counts = {}
    for v in values:
        counts[v] = counts.get(v, 0) + 1
    return max(counts, key=counts.get)


def trim_shadow(b, w, px, bg):
    """ブロックの縁がぼかしの影なら、影の最も濃いところまで縁を内へ寄せる。寄せたら True"""
    # 影は縁に沿ってほぼ全体に一様にかかる（字や罫線は縁の一部にしかかからない）
    def stats(vals):
        return sum(vals) / len(vals), sum(1 for v in vals if v > 0) / len(vals)

    def dark_col(x):
        return stats([bg - px[y * w + x] for y in range(b['top'], b['bottom'] + 1)])

    def dark_row(y):
        return stats([bg - px[y * w + x] for x in range(b['left'], b['right'] + 1)])

    def walk(start, end, step, f):
        x = start
        while x != end:
            m0, c0 = f(x)
            m1, _ = f(x + step)
            if not (c0 >= 0.6 and 0 < m0 < 20 and m1 > m0 + 0.15):
                break
            x += step
        return x

    moved = False
    if b['right'] - b['left'] > 20 and b['bottom'] - b['top'] > 20:
        for key, end, step, f in (('left', b['right'], 1, dark_col), ('right', b['left'], -1, dark_col),
                                  ('bottom', b['top'], -1, dark_row), ('top', b['bottom'], 1, dark_row)):
            x = walk(b[key], end, step, f)
            if abs(x - b[key]) >= 3:
                b[key] = x
                moved = True
    return moved


def analyse(w, h, px, args, foot):
    u = w / 960.0
    cut = h - foot * u  # フッターの帯の上端。ここをまたいでブロックをつながない
    border = [px[x] for x in range(w)] + [px[(h - 1) * w + x] for x in range(w)]
    bg = mode(border)
    thr = args.threshold
    rows = []
    for y in range(h):
        row = px[y * w:(y + 1) * w]
        xs = [x for x in range(w) if abs(row[x] - bg) > thr]
        rows.append((xs[0], xs[-1]) if len(xs) >= 2 else None)
    # 行をブロックにまとめる（--merge 単位以下の空きはつなぐ）
    merge = args.merge * u
    blocks = []
    cur = None
    gap = 0
    for y, r in enumerate(rows):
        if r is None:
            gap += 1
            continue
        if cur is not None and gap <= merge and not (cur['bottom'] < cut <= y):
            cur['bottom'] = y
            cur['left'] = min(cur['left'], r[0])
            cur['right'] = max(cur['right'], r[1])
        else:
            if cur is not None:
                blocks.append(cur)
            cur = {'top': y, 'bottom': y, 'left': r[0], 'right': r[1]}
        gap = 0
    if cur is not None:
        blocks.append(cur)
    for b in blocks:
        b['shadow'] = trim_shadow(b, w, px, bg)
    to_u = lambda v: v / u
    out = []
    for b in blocks:
        out.append({k: (to_u(v) if k != 'shadow' else v) for k, v in b.items()})
    # 用紙の上端・下端に接する全面の地（黒地の扉など）は解析しない
    full = [b for b in out if b['top'] < 2 and b['bottom'] > 960 * h / w - 3]
    return out, h / u, bool(full)


def read_layout(pdf):
    """KKLAYOUT 行 → {ページ: dict（単位）}"""
    log = os.path.splitext(pdf)[0] + '.log'
    out = {}
    if not os.path.exists(log):
        return out
    for line in open(log, encoding='utf-8', errors='replace'):
        if not line.startswith('KKLAYOUT '):
            continue
        f = line.split()
        page, y, pw, ph, lm, rm, foot, tgap = (int(v) for v in f[1:9])
        u = pw / 960.0
        out[page] = {'title_bottom': (ph - y) / u, 'left': lm / u, 'right': rm / u,
                     'foot': foot / u, 'title_gap': tgap / u}
    return out


def check_page(page, blocks, height, args, layout=None):
    fails, notes = [], []
    tol = args.tol
    foot = layout['foot'] if layout else args.foot
    margin_l = layout['left'] if layout else args.margin
    margin_r = layout['right'] if layout else args.margin
    body = [b for b in blocks if not (b['top'] > height - foot and (b['bottom'] - b['top']) < 30)]
    for b in body:
        if b['bottom'] > height - foot + tol:
            fails.append(f"footer: body reaches y={b['bottom']:.1f}, into the footer band (from {height - foot:.1f})")
    if len(body) < 2:
        return fails, ['blocks < 2: skipped']
    if layout:
        tb = layout['title_bottom']
        head = [b for b in body if b['top'] < tb - 1]
        content = [b for b in body if b['top'] >= tb - 1]
        if not head or not content:
            return fails, ['no heading or no body: skipped']
    else:
        # 見出しのブロック: 先頭から、--title-blocks 個（章ナビの罫線 + 見出し）
        nhead = min(args.title_blocks, len(body) - 1)
        head, content = body[:nhead], body[nhead:]
    # 揃え
    for b in body:
        center = (b['left'] + b['right']) / 2
        bearing = 0.22 * (b['bottom'] - b['top']) if b['bottom'] - b['top'] < 70 else 0
        if margin_l - tol <= b['left'] <= margin_l + max(tol, bearing):
            kind = 'left'
        elif abs(center - 480) <= tol * 2:
            kind = 'center'
        elif abs(b['right'] - (960 - margin_r)) <= tol:
            kind = 'right'
        else:
            kind = 'other'
        b['align'] = kind
        if kind == 'other':
            fails.append(f"align: block y={b['top']:.0f}-{b['bottom']:.0f} left={b['left']:.1f} right={b['right']:.1f} "
                         f"(margins {margin_l:.0f} / {margin_r:.0f})")
    # はみ出し（左は揃えの検査が 'other' として拾うので、中央・右揃えのブロックだけ見る）
    for b in body:
        over_r = b['right'] > 960 - margin_r + tol
        over_l = b['left'] < margin_l - tol and b['align'] != 'other'
        if over_r or over_l:
            fails.append(f"margin: block y={b['top']:.0f}-{b['bottom']:.0f} spans x={b['left']:.1f}-{b['right']:.1f}, "
                         f"past the text area ({margin_l:.0f} to {960 - margin_r:.0f})")
    kinds = {b['align'] for b in content if b['align'] != 'other'}
    if len(kinds) > 1:
        fails.append(f"align: mixed {sorted(kinds)} in the body")
    # 余白（本文のブロックの間）
    for a, b in zip(content, content[1:]):
        g = b['top'] - a['bottom']
        k = round(g / args.gap) if args.gap else 0
        if args.gap and (k == 0 or abs(g - k * args.gap) > tol):
            fails.append(f"gap: {g:.1f} between y={a['bottom']:.0f} and y={b['top']:.0f} (step {args.gap})")
        else:
            notes.append(f"gap {g:.1f}")
    # 釣り合い
    top_gap = content[0]['top'] - (layout['title_bottom'] if layout else head[-1]['bottom'])
    bottom_gap = height - content[-1]['bottom']
    notes.append(f"title->body {top_gap:.1f}, body->paper bottom {bottom_gap:.1f}")
    if abs(top_gap - bottom_gap) > max(tol * 2, 0.08 * max(top_gap, bottom_gap)):
        fails.append(f"balance: title->body {top_gap:.1f} vs body->bottom {bottom_gap:.1f}")
    return fails, notes


def parse_pages(spec, n):
    if not spec:
        return list(range(1, n + 1))
    pages = set()
    for part in spec.split(','):
        if '-' in part:
            a, b = part.split('-')
            pages.update(range(int(a), int(b) + 1))
        else:
            pages.add(int(part))
    return sorted(p for p in pages if 1 <= p <= n)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('pdf')
    ap.add_argument('--pages', default='')
    ap.add_argument('--skip', default='', help='調べないページ（扉など）')
    ap.add_argument('--dpi', type=int, default=96)
    ap.add_argument('--margin', type=float, default=72)
    ap.add_argument('--gap', type=float, default=24)
    ap.add_argument('--foot', type=float, default=56)
    ap.add_argument('--tol', type=float, default=3)
    ap.add_argument('--merge', type=float, default=20, help='これ以下の空きは同じブロック（単位）')
    ap.add_argument('--threshold', type=int, default=3, help='地との差がこれより大きい画素を墨とみなす')
    ap.add_argument('--title-blocks', type=int, default=2, help='先頭から何ブロックを見出しとみなすか')
    ap.add_argument('--verbose', action='store_true')
    args = ap.parse_args()
    info = subprocess.run(['pdfinfo', args.pdf], capture_output=True, text=True).stdout
    n = int([l for l in info.splitlines() if l.startswith('Pages:')][0].split()[1])
    skip = set(parse_pages(args.skip, n)) if args.skip else set()
    layouts = read_layout(args.pdf)
    total_fail = 0
    with tempfile.TemporaryDirectory() as tmp:
        for p in parse_pages(args.pages, n):
            if p in skip:
                continue
            base = os.path.join(tmp, f'p{p}')
            subprocess.run(['pdftoppm', '-r', str(args.dpi), '-gray', '-f', str(p), '-l', str(p),
                            '-singlefile', args.pdf, base], check=True)
            w, h, px = read_pgm(base + '.pgm')
            lay = layouts.get(p)
            blocks, height, full = analyse(w, h, px, args, lay['foot'] if lay else args.foot)
            if full:
                print(f'page {p}: full-bleed ground, skipped')
                continue
            fails, notes = check_page(p, blocks, height, args, layouts.get(p))
            if any(b.get('shadow') for b in blocks):
                notes.append('shadow trimmed')
            total_fail += len(fails)
            status = 'FAIL' if fails else 'PASS'
            print(f"page {p}: {status}  ({'; '.join(notes)})")
            for f in fails:
                print(f'  - {f}')
            if args.verbose:
                for b in blocks:
                    print(f"    block y={b['top']:.1f}-{b['bottom']:.1f} x={b['left']:.1f}-{b['right']:.1f}")
    print('ALL PASS' if total_fail == 0 else f'{total_fail} issue(s)')
    sys.exit(1 if total_fail else 0)


if __name__ == '__main__':
    main()
