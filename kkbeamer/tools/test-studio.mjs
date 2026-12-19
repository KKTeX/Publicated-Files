#!/usr/bin/env node
// Compile a real deck, then check both the static output and the frame clock.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { browserForPreview, convert, pdfContext } from "./animation-preview.mjs";
import { gallery } from "./animation-gallery.mjs";
import { timeline, matchTerms } from "../viewer/animation.mjs";
const dir = path.resolve("build/tests/studio");
fs.mkdirSync(dir, { recursive: true });
const env = {
  ...process.env,
  TEXINPUTS: [path.resolve("tex"), path.resolve("examples"), ""].join(path.delimiter),
};
function compile(name, setup = "", file = "studio-demo.tex") {
  execFileSync(
    "lualatex",
    ["-interaction=batchmode", "-halt-on-error", "-jobname=" + name, setup + "\\input{" + file + "}"],
    { cwd: dir, env },
  );
  return path.join(dir, name + ".pdf");
}
const normal = compile("normal"),
  off = compile("off", "\\AtBeginDocument{\\kkbeamersetup{animation/enabled=false}}"),
  handout = compile("handout", "\\PassOptionsToClass{handout}{beamer}"),
  trans = compile("trans", "\\PassOptionsToClass{trans}{beamer}");
const raster = (file) => execFileSync("pdftoppm", ["-r", "62", file], { maxBuffer: 48 << 20 });
assert.ok(raster(normal).equals(raster(off)), "static PDF changed");
for (const file of [off, handout, trans])
  assert.ok(
    !execFileSync("mutool", ["show", file, "pages/*/Contents"], { maxBuffer: 32 << 20 }).includes("KKB1:"),
  );
for (const mode of ["handout", "trans"]) {
  const base = path.join(dir, mode);
  assert.match(execFileSync("pdfinfo", [base + ".pdf"], { encoding: "utf8" }), /Pages:\s+12\b/);
  assert.doesNotMatch(fs.readFileSync(base + ".log", "utf8"), /Overfull \\[vh]box/);
  const formula = execFileSync("pdftotext", ["-layout", "-f", "4", "-l", "4", base + ".pdf", "-"], {
    encoding: "utf8",
  });
  assert.equal((formula.match(/\+/g) || []).length, 5);
  assert.match(formula, /=/);
}
console.log("PASS 14 static pages, disabled and 12 handout pages");
fs.writeFileSync(
  path.join(dir, "extra.tex"),
  String.raw`\documentclass{beamer}
\usepackage{kkbeamer}
\setbeamertemplate{navigation symbols}{}
\begin{document}
\begin{frame}
\kkbanimate[emphasis=breathing,repeat=until-click,duration=1]{Hello}
\kkbanimate[start=click,in=fade]{next}
\end{frame}
\begin{frame}
\begin{kkbsteps}[dim]
\item One
\item Two
\end{kkbsteps}
\end{frame}
\begin{frame}
\kkbcount[decimals=2]{-5}{3.10}
\begin{kkbtableanim}[by=column]{cc}
A & B \\ C & D
\end{kkbtableanim}
\end{frame}
\begin{frame}
\begin{kkbtableanim}[by=cell]{cc}
A & B \\ C & D
\end{kkbtableanim}
\end{frame}
\begin{frame}
\kkbanimatetext[in=rise,order=edges-in,stagger=.1]{ABCDE}
\end{frame}
\end{document}`,
);
const extra = compile("extra", "", "extra.tex");
const browser = await browserForPreview();
try {
  const tab = await pdfContext(browser);
  const deck = await convert(tab, normal, 720, true),
    small = await convert(tab, extra, 720, true);
  const plans = deck.map((p, i) => timeline(p, deck[i - 1]));
  assert.deepEqual(
    plans.flatMap((p) => p.warnings),
    [],
  );
  assert.deepEqual(
    plans.map((p) => p.groups.length),
    [1, 1, 4, 1, 1, 1, 1, 4, 4, 1, 1, 1, 1, 1],
  );
  assert.ok(plans[0].items.some((i) => i.layer.fx?.stroke?.length > 700));
  const terms = (i) => deck[i].layers.filter((l) => l.fx?.id?.startsWith("math."));
  const split = matchTerms(terms(3), terms(4)),
    merged = matchTerms(terms(4), terms(5));
  assert.equal(split.filter(([a]) => a === terms(3)[0]).length, 2);
  assert.equal(merged.filter(([, b]) => b === terms(5)[0]).length, 2);
  assert.ok(plans[12].items.some((i) => i.ends?.length === 2));
  assert.deepEqual(
    plans[10].events.slice(-9).map((e) => +e.at.toFixed(2)),
    [3.32, 3.14, 2.96, 2.78, 2.6, 2.78, 2.96, 3.14, 3.32],
  );
  const lineIds = (i) => deck[i].layers.filter((l) => l.fx?.code).map((l) => l.fx.id);
  assert.equal(lineIds(8)[0], lineIds(9)[0]);
  assert.notEqual(lineIds(8)[1], lineIds(9)[1]);
  assert.equal(timeline(small[1]).items.filter((i) => i.dim).length, 1);
  assert.deepEqual(
    small.slice(2, 4).map((p) => timeline(p).groups.length),
    [3, 5],
  );
  assert.deepEqual(
    timeline(small[4]).events.map((e) => e.at),
    [0, 0.1, 0.2, 0.1, 0],
  );
  assert.equal(small[2].layers.find((l) => l.fx?.count).fx.count.decimals, 2);
  console.log("PASS table order, dim, timing, count, code matching and split/merge");
  const checks = await tab.evaluate(
    async ({ deck, small }) => {
      const { preparePage, timeline, paint, createPlayer } = await import("/animation.mjs");
      const pages = await Promise.all(deck.map(preparePage));
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 405;
      const g = c.getContext("2d", { willReadFrequently: true });
      function render(i, group, t) {
        paint(g, timeline(pages[i], pages[i - 1]), group, t);
        return c.toDataURL();
      }
      const check = [];
      function expect(ok, text) {
        if (!ok) check.push(text);
      }
      function pixels(i, t, test) {
        render(i, 0, t);
        const data = g.getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let k = 0; k < data.length; k += 4)
          if (test(data[k], data[k + 1], data[k + 2], (k / 4) % c.width, Math.floor(k / 4 / c.width))) n++;
        return n;
      }
      const blue = (r, g, b) => g > 160 && b > 200 && r < 168;
      const lengths = [0, 1.2, 2.4].map((t) => pixels(0, t, blue));
      expect(lengths[1] > lengths[0] + 250 && lengths[2] > lengths[1] + 250, "line " + lengths);
      const gold = (r, g, b) => r > 220 && g > 150 && b < 150;
      expect(pixels(0, 3.6, gold) > pixels(0, 2.4, gold) + 40, "scan");
      expect(pixels(1, 1, blue) > pixels(1, 3, blue) + 4000, "spotlight");
      const home = render(2, 0, 0),
        left = render(2, 1, 2),
        right = render(2, 2, 2);
      expect(left !== home && right !== left && home === render(2, 3, 2), "camera return");
      expect(render(6, 0, 0.3) !== render(6, 0, 1.5), "chart");
      expect(render(8, 1, 1) !== render(8, 2, 1), "code");
      expect(
        pixels(
          12,
          1.8,
          (r, g, b, x, y) => r < 60 && g > 70 && b > 95 && x > 275 && x < 432 && y > 154 && y < 308,
        ) > 120,
        "arrow moved outside the two cards",
      );
      const demo = await Promise.all(small.map(preparePage));
      const raf = window.requestAnimationFrame,
        cancel = window.cancelAnimationFrame;
      try {
        let tick;
        window.requestAnimationFrame = (f) => ((tick = f), 1);
        window.cancelAnimationFrame = () => (tick = null);
        const p = createPlayer(c, demo);
        tick(0);
        tick(1200);
        expect(p.state().playing && p.state().looping, "loop");
        const a = c.toDataURL();
        tick(1500);
        expect(a !== c.toDataURL(), "loop motion");
        p.next();
        expect(p.state().group === 1 && !p.state().looping, "click ends loop");
        p.destroy();
      } finally {
        window.requestAnimationFrame = raf;
        window.cancelAnimationFrame = cancel;
      }
      return check;
    },
    { deck, small },
  );
  assert.deepEqual(checks, []);
  console.log("PASS stroke and spotlight pixels, camera, code, charts, connectors and loops");
  const page = await browser.newPage();
  page.setDefaultTimeout(3000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setContent(gallery(false, true));
  const snippets = await page.evaluate(() => {
    const all = [];
    for (const button of document.querySelectorAll("nav [data-key]:not([hidden])")) {
      button.click();
      for (const b of document.querySelectorAll("aside button")) {
        b.click();
        all.push(document.querySelector("code").textContent);
      }
    }
    return all;
  });
  assert.equal(snippets.length, 34);
  assert.deepEqual(errors, []);
  fs.writeFileSync(
    path.join(dir, "gallery.tex"),
    "\\documentclass{beamer}\n\\usepackage{kkbeamer}\n\\begin{document}\n" +
      snippets.map((s) => "\\begin{frame}\n" + s + "\n\\end{frame}").join("\n") +
      "\n\\end{document}",
  );
  compile("gallery", "", "gallery.tex");
  console.log("PASS all 34 gallery snippets compile");
} finally {
  await browser.close();
}
