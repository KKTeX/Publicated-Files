#!/usr/bin/env node
// Run from the repository root. Compile every published effect, extract the
// resulting PDF, then compare actual canvas frames at several points in time.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { browserForPreview, pdfContext, convert, html } from "./animation-preview.mjs";
import { effects, gallery } from "./animation-gallery.mjs";
const dir = path.resolve("build/tests/motion");
fs.mkdirSync(dir, { recursive: true });
const tex = String.raw;
const frames = [];
for (let i = 0; i < Math.max(...Object.values(effects).map((a) => a.length)); i++) {
  const opts = ["in", "emphasis", "out", "path"].map((k) =>
    effects[k][i] === "custom" ? "route={30/30,120/-20}" : k + "=" + (effects[k][i] || "none"),
  );
  if (effects.path[i] === "cycloid") opts.push("trace");
  frames.push(texString(i, opts));
}

function texString(i, opts) {
  return tex`\begin{frame}[kkb={animation/transition=${effects.transition[i] || "none"}}]
    Before \kkbanimate[${opts.join(",")}]{\textcolor{accent}{Hello $x^2$}} after
  \end{frame}`;
}

const sample =
  String.raw`\documentclass{beamer}
\usepackage{kkbeamer}
\usepackage{tikz}
\setbeamertemplate{navigation symbols}{}
\ifdefined\StaticDeck\kkbeamersetup{animation/enabled=false}\fi
\begin{document}
` +
  frames.join("\n") +
  String.raw`
\begin{frame}
  \kkbanimatetext[by=word,start=click]{One two three}
  \kkbanimate<2->[id=form,in=fly,start=after,emphasis=spin,repeat=2,reverse]{日本語と $1+2=3$}
  \begin{kkbanimation}[in=wipe]{.24\linewidth}A\\B\end{kkbanimation}
\end{frame}
\begin{frame}[kkb={animation/transition=push}]
  \transdissolve
  \kkbanimate[emphasis=shake]{\tikz\fill[red] (0,0) circle (4mm);}
\end{frame}
\begin{frame}[kkb={animation/enabled=false}]
  \kkbanimate[in=fly]{Disabled}
\end{frame}
\end{document}
`;
fs.writeFileSync(dir + "/effects.tex", sample);
function compile(name, setup) {
  execFileSync(
    "lualatex",
    ["-interaction=batchmode", "-halt-on-error", "-jobname=" + name, setup + "\\input{effects.tex}"],
    {
      cwd: dir,
      env: { ...process.env, TEXINPUTS: path.resolve("tex") + "//:" + (process.env.TEXINPUTS || "") },
    },
  );
  return dir + "/" + name + ".pdf";
}
const normal = compile("normal", ""),
  off = compile("off", "\\def\\StaticDeck{}");
const ppm = (file) => execFileSync("pdftoppm", ["-r", "48", file], { maxBuffer: 64 << 20 });
assert.ok(ppm(normal).equals(ppm(off)), "Effects changed the static PDF");
for (const file of [off, compile("handout", "\\PassOptionsToClass{handout}{beamer}")]) {
  const content = execFileSync("mutool", ["show", file, "pages/*/Contents"], { maxBuffer: 32 << 20 });
  assert.ok(!content.includes("KKB1:"), "Markers on static page");
}
console.log("PASS static rendering, disabled mode, handout");
const browser = await browserForPreview();
try {
  const tab = await pdfContext(browser);
  const pages = await convert(tab, normal, 480, true);
  assert.equal(pages.length, frames.length + 4);
  for (let i = 0; i < frames.length; i++) {
    const p = pages[i],
      obj = p.layers.filter((l) => l.fx);
    assert.equal(obj.length, 1);
    assert.ok(obj[0].w < 240 && obj[0].h < 100);
    const f = obj[0].fx;
    assert.equal(p.transition?.type, effects.transition[i]);
    assert.equal(f.trace, f.path === "cycloid");
    for (const [key, id] of Object.entries({ in: "enter", emphasis: "emphasis", path: "path", out: "exit" }))
      assert.equal(f[id], effects[key][i] || "none");
  }
  assert.equal(pages.at(-2).transition, null, "beamer override ignored");
  assert.ok(!pages.at(-1).layers.some((l) => l.fx));
  assert.equal(pages.at(-4).layers.filter((l) => l.fx).length, 4);
  assert.equal(pages.at(-3).layers.filter((l) => l.fx).length, 5);
  console.log("PASS metadata for", frames.length, "combinations, overlay, override, minipage, words");
  const errors = [];
  tab.on("pageerror", (e) => errors.push(e.message));
  const failures = await tab.evaluate(
    async ({ effects, pages }) => {
      const { preparePage, paint, timeline, transition, createPlayer, offset } =
        await import("/animation.mjs");
      const c = document.createElement("canvas");
      c.width = 480;
      c.height = 360;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      const image = () => c.toDataURL();
      const failures = [];
      const inputs = await Promise.all(pages.map(preparePage));
      const layer = inputs[0].layers.find((l) => l.fx);
      const f = {
        ...layer.fx,
        enter: "none",
        exit: "none",
        emphasis: "none",
        path: "none",
        duration: 1,
        exitStart: "with",
        dx: 100,
        dy: 10,
        route: [
          [10, 50],
          [100, 5],
        ],
      };
      const page = { w: c.width, h: c.height, layers: [{ ...layer, x: 155, y: 140, fx: f }] };
      for (const [category, prop] of Object.entries({
        in: "enter",
        out: "exit",
        emphasis: "emphasis",
        path: "path",
      })) {
        for (const name of effects[category]) {
          f[prop] = name;
          const plan = timeline(page),
            pixels = new Set();
          const instant = ["appear", "disappear"].includes(name);
          for (const t of instant ? [-0.01, 0] : [0, 0.18, 0.38, 0.56, 0.78, 1]) {
            paint(ctx, plan, 0, t);
            pixels.add(image());
          }
          if (pixels.size < (instant ? 2 : 3)) failures.push([category, name, pixels.size]);
          f[prop] = "none";
        }
      }
      const backgrounds = ["#006c60", "#fe9210"].map((fill) => {
        const x = document.createElement("canvas");
        x.width = c.width;
        x.height = c.height;
        const g = x.getContext("2d");
        g.fillStyle = fill;
        g.fillRect(0, 0, x.width, x.height);
        return x;
      });
      for (const type of effects.transition) {
        if (type === "morph") continue;
        const pixels = new Set();
        for (const t of [0, 0.19, 0.41, 0.6, 0.78, 1]) {
          transition(ctx, ...backgrounds, { type, direction: "right", duration: 1 }, t);
          pixels.add(image());
        }
        if (type === "cut" ? pixels.size !== 2 : pixels.size < 3)
          failures.push(["transition", type, pixels.size]);
      }
      // Trace pixels must follow the timeline, not accumulate on each render.
      const stroke = {
        ...f,
        path: "cycloid",
        trace: true,
        color: "#e02f13",
        dx: 300,
        dy: 0,
        units: 480,
        ease: "linear",
      };
      const point = { ...layer, x: 60, y: 162, fx: stroke };
      const plan = timeline({ ...page, layers: [point] });
      const inkAt = (time) => {
        paint(ctx, plan, 0, time);
        const data = ctx.getImageData(0, 0, 480, 360).data;
        let count = 0;
        for (let i = 0; i < data.length; i += 4)
          if (data[i] > 185 && data[i + 1] < 90 && data[i + 2] < 75) count++;
        return count;
      };
      const start = inkAt(0),
        mid = inkAt(0.5),
        snap = image(),
        end = inkAt(1);
      if (start || mid < 75 || end < mid * 1.6 || inkAt(0.5) !== mid || image() !== snap)
        failures.push(["trace", start, mid, end]);
      const reverse = timeline({ ...page, layers: [{ ...point, fx: { ...stroke, reverse: true } }] });
      paint(ctx, reverse, 0, 1.5);
      if (image() !== snap) failures.push("reverse trace");
      stroke.ease = "spring";
      const beyond = inkAt(0.3);
      if (beyond <= end) failures.push(["spring trace overshoot", beyond, end]);
      for (const path of [
        "cycloid",
        "trochoid",
        "cardioid",
        "astroid",
        "deltoid",
        "rose",
        "lissajous",
        "spirograph",
      ]) {
        const fx = { ...stroke, path, dy: 40 };
        const [x, y] = offset(fx, 1);
        const open = path === "cycloid" || path === "trochoid";
        if (
          Math.hypot(...offset(fx, 0)) > 1e-7 ||
          Math.hypot(x - (open ? 300 : 0), y - (open ? 40 : 0)) > 1e-7
        )
          failures.push(["endpoint", path, x, y]);
      }
      const samples = new Set();
      for (const name of [
        "ink",
        "iris",
        "rings",
        "halftone",
        "zipper",
        "spiral-wipe",
        "brushstroke",
        "accordion",
        "sand",
        "confetti",
      ]) {
        function sample(enter, exit, t) {
          const fx = { ...f, enter, exit, ease: "linear" };
          paint(ctx, timeline({ ...page, layers: [{ ...point, fx }] }), 0, t);
          return image();
        }
        const a = sample(name, "none", 0.5);
        sample(name, "none", 0.94);
        if (sample("none", name, 0.5) !== a || sample(name, "none", 0.5) !== a || samples.has(a))
          failures.push(["repeatable, distinct and reversible", name]);
        samples.add(a);
      }
      const multi = inputs.at(-4),
        follow = inputs.at(-3);
      const seq = timeline(multi);
      const words = seq.items.filter((i) => i.enter).slice(0, 3);
      if (
        seq.groups.length !== 2 ||
        Math.abs(seq.groups[1] - 0.45) > 1e-6 ||
        words.some(
          ({ enter: e }, i) => e.group !== 1 || Math.abs(e.at - i * 0.05) > 1e-6 || e.duration !== 0.35,
        )
      )
        failures.push(["stagger", seq.groups]);
      if (timeline(follow, multi).items.filter((i) => i.enter).length !== 1) failures.push("overlay replay");
      const player = createPlayer(c, [multi, follow], { reducedMotion: true });
      const before = image();
      player.next();
      if (player.state().group !== 1 || image() === before) failures.push("click");
      player.next();
      player.back();
      player.back();
      if (image() !== before) failures.push("back");
      player.destroy();
      // Step the real player clock to the middle of a morph. Both objects
      // have an opaque center, so there should be no background bleed.
      const oldRAF = window.requestAnimationFrame;
      let tick;
      window.requestAnimationFrame = (fn) => {
        tick = fn;
        return 0;
      };
      try {
        const scene = (x, size, color, key) => {
          const tile = document.createElement("canvas");
          tile.width = tile.height = size;
          const g = tile.getContext("2d");
          g.fillStyle = color;
          g.fillRect(0, 0, size, size);
          return {
            w: 480,
            h: 360,
            transition: { type: "morph", duration: 1, direction: "right" },
            layers: [{ x, y: 80, w: size, h: size, src: color, image: tile, fx: { ...f, key, id: "match" } }],
          };
        };
        const m = createPlayer(c, [scene(10, 40, "red", "a"), scene(310, 100, "blue", "b")]);
        m.next();
        tick(0);
        tick(500);
        const sample = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data);
        const mid = sample(190, 100);
        if (
          mid[0] < 125 ||
          mid[2] < 125 ||
          mid[1] > 1 ||
          sample(159, 100)[1] !== 255 ||
          sample(229, 100)[1] > 1 ||
          sample(231, 100)[1] !== 255
        )
          failures.push(["morph", mid]);
        m.finish();
        m.back();
        m.next();
        m.finish();
        m.replay();
        m.finish();
        m.destroy();
      } finally {
        window.requestAnimationFrame = oldRAF;
      }
      return failures;
    },
    { effects, pages },
  );
  assert.deepEqual(failures, []);
  console.log("PASS distinct intermediate pixels for continuous effects, timeline and navigation");
  const standalone = await browser.newPage({ reducedMotion: "reduce" });
  standalone.on("pageerror", (e) => errors.push(e.message));
  await standalone.setContent(html(pages.slice(-4)));
  await standalone.waitForSelector("#page option", { state: "attached", timeout: 5000 });
  await standalone.click("#next");
  assert.match(await standalone.innerText("#status"), /2 \/ 2/);
  await standalone.setContent(gallery());
  await standalone.waitForSelector("nav button", { timeout: 5000 });
  for (const [k, list] of Object.entries(effects)) {
    await standalone.click('nav button[data-key="' + k + '"]');
    assert.equal(await standalone.locator("aside button").count(), list.length);
    await standalone.locator("aside button").last().click();
    assert.ok(
      (await standalone.innerText("code")).includes(list.at(-1) === "custom" ? "route=" : list.at(-1)),
    );
  }
  await standalone.click("#rare");
  for (const [kind, total] of Object.entries({ in: 10, out: 10, emphasis: 8, transition: 13, path: 8 })) {
    await standalone.click('nav [data-key="' + kind + '"]');
    assert.equal(await standalone.locator("aside button").count(), total);
  }
  await standalone.click("button[data-name=lissajous]");
  assert.match(await standalone.innerText("code"), /path=lissajous,dx=250,trace,color=D84C20/);
  await standalone.click("#trace");
  assert.doesNotMatch(await standalone.innerText("code"), /trace/);
  await standalone.setViewportSize({ width: 390, height: 800 });
  await standalone.selectOption("#mobile", "rose");
  assert.match(await standalone.innerText("code"), /path=rose/);
  assert.ok(await standalone.evaluate(() => document.body.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log("PASS standalone viewer and picker controls");
} finally {
  await browser.close();
}
