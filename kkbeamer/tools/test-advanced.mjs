#!/usr/bin/env node
// The example doubles as an end-to-end fixture for real equations, paths,
// triggers and the presenter controls. Run from the repository root.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { browserForPreview, convert, pdfContext, html } from "./animation-preview.mjs";
import { gallery } from "./animation-gallery.mjs";
import { timeline, matchTerms, offset } from "../viewer/animation.mjs";
const dir = path.resolve("build/tests/advanced");
fs.mkdirSync(dir, { recursive: true });
function compile(name, setup = "") {
  execFileSync(
    "lualatex",
    ["-interaction=batchmode", "-halt-on-error", "-jobname=" + name, setup + "\\input{advanced-demo.tex}"],
    {
      cwd: dir,
      env: {
        ...process.env,
        TEXINPUTS: [path.resolve("tex"), path.resolve("examples"), process.env.TEXINPUTS || ""].join(
          path.delimiter,
        ),
      },
    },
  );
  return path.join(dir, name + ".pdf");
}
const contents = (file) =>
  execFileSync("mutool", ["show", file, "pages/*/Contents"], { maxBuffer: 12 << 20 });
const pdf = compile("normal"),
  handout = compile("handout", "\\PassOptionsToClass{handout}{beamer}"),
  off = compile("disabled", "\\AtBeginDocument{\\kkbeamersetup{animation/enabled=false}}");
for (const file of [off, handout]) assert.ok(!contents(file).includes("KKB1:"));
const raster = (file) => execFileSync("pdftoppm", ["-r", "92", file], { maxBuffer: 32 << 20 });
assert.ok(raster(pdf).equals(raster(off)), "Static rendering changed");
const lines = execFileSync("pdftotext", ["-layout", "-f", "2", "-l", "2", handout, "-"], {
  encoding: "utf8",
});
assert.equal((lines.match(/=/g) || []).length, 4);
console.log("PASS handout contains every equation and enabled/disabled page images agree");
const browser = await browserForPreview();
const errors = [];
try {
  const tab = await pdfContext(browser);
  const pages = await convert(tab, pdf, 960, true);
  assert.equal(pages.length, 8);
  const plans = pages.map((p, i) => timeline(p, pages[i - 1]));
  assert.deepEqual(
    plans.map((p) => p.groups.length),
    [1, 1, 1, 1, 3, 1, 4, 4],
  );
  assert.deepEqual(
    plans.flatMap((p) => p.warnings),
    [],
  );
  const terms = (i) => pages[i].layers.filter((l) => l.fx?.id?.startsWith("math."));
  const pairs = matchTerms(terms(2), terms(3));
  assert.equal(pairs.length, 4);
  assert.ok(
    pairs.some(([l, r]) => l === terms(2).at(-2) && r === terms(3).at(-2)),
    "matched wrong minus sign",
  );
  assert.equal(pages[3].transition.type, "morph");
  assert.equal(pages[3].transition.duration, 0.95);
  assert.equal(plans[6].events.at(-1).at, 1.18);
  assert.deepEqual([...plans[5].triggers.keys()], ["hint", "answer"]);
  assert.equal(pages[0].layers.find((l) => l.fx?.path === "custom").fx.smooth, true);
  console.log("PASS math matching, click groups, independent triggers, style and stagger");
  const tests = await tab.evaluate(async (pages) => {
    const { createPlayer, preparePage } = await import("/animation.mjs");
    const deck = await Promise.all(pages.map(preparePage));
    const c = document.createElement("canvas"),
      ctx = c.getContext("2d", { willReadFrequently: true });
    let callback;
    const request = window.requestAnimationFrame,
      cancel = window.cancelAnimationFrame;
    window.requestAnimationFrame = (fn) => {
      callback = fn;
      return 1;
    };
    window.cancelAnimationFrame = () => (callback = null);
    const player = createPlayer(c, deck);
    const fails = [];
    const expect = (ok, name) => {
      if (!ok) fails.push(name);
    };
    const red = () => {
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      let x = 0,
        y = 0,
        count = 0;
      for (let i = 0; i < data.length; i += 4)
        if (data[i] > 155 && data[i + 1] < 122 && data[i + 2] < 95) {
          x += (i / 4) % c.width;
          y += Math.floor(i / 4 / c.width);
          count++;
        }
      return [x / count, y / count];
    };
    const near = (p, x, y) => Math.abs(p[0] - x) < 1.5 && Math.abs(p[1] - y) < 1.5;
    player.seek(4);
    const [x, y] = red();
    player.next();
    callback(0);
    callback(500);
    expect(near(red(), x + 54, y), "halfway");
    player.pause();
    expect(!callback && player.state().paused, "pause");
    player.setSpeed(2);
    player.resume();
    callback(1000);
    callback(1250);
    expect(near(red(), x + 108, y) && !player.state().playing, "resume 2x");
    player.next();
    player.finish();
    expect(near(red(), x + 108, y + 54), "cumulative motion");
    player.back();
    expect(near(red(), x + 108, y), "back");
    player.scrub(0.5);
    expect(near(red(), x + 54, y), "scrub");
    player.seek(6);
    const [ax, ay] = red();
    player.next();
    player.finish();
    expect(near(red(), ax + 324, ay), "B");
    player.next();
    player.finish();
    expect(near(red(), ax + 648, ay), "C");
    player.next();
    player.finish();
    expect(near(red(), ax, ay), "home");
    player.seek(5);
    const before = c.toDataURL();
    expect(player.hitTest(90, 337) === "hint" && player.hitTest(500, 337) === null, "click area");
    player.trigger("answer");
    callback(1000);
    callback(1500);
    const answer = c.toDataURL();
    expect(before !== answer, "show");
    player.trigger("hint");
    player.finish();
    expect(c.toDataURL() !== answer, "both");
    player.trigger("hint");
    player.finish();
    expect(c.toDataURL() === answer, "independent hide");
    player.trigger("answer");
    player.finish();
    expect(c.toDataURL() === before, "reset");
    expect(!player.trigger("unknown"), "unknown trigger");
    player.destroy();
    // PDF.js needs the real frame clock for subsequent rendering.
    window.requestAnimationFrame = request;
    window.cancelAnimationFrame = cancel;
    return fails;
  }, pages);
  assert.deepEqual(tests, []);
  console.log("PASS pixel positions, pause/speed/resume, seek/back, toggle and hit testing");
  const p = await browser.newPage({ viewport: { width: 1280, height: 790 }, reducedMotion: "reduce" });
  p.setDefaultTimeout(3500);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.setContent(html(pages));
  await p.selectOption("#page", "5");
  await p.click("#panel");
  await p.screenshot({ path: dir + "/timeline.png" });
  await p
    .locator("canvas")
    .click({ position: { x: 80, y: Math.round((await p.locator("canvas").boundingBox()).height * 0.62) } });
  assert.equal(await p.getAttribute("#targets button", "aria-pressed"), "true");
  await p.click("#targets button:nth-child(2)");
  assert.equal(await p.locator("#targets button[aria-pressed=true]").count(), 2);
  await p.selectOption("#page", "4");
  await p.locator("#events button").nth(1).click();
  assert.match(await p.innerText("#status"), /2 \/ 3/);
  await p.selectOption("#speed", "2");
  await p.click("#auto");
  await p.waitForFunction(() => document.getElementById("status").textContent.includes("3 / 3"));
  await p.click("#auto");
  await p.setViewportSize({ width: 390, height: 780 });
  await p.screenshot({ path: dir + "/mobile.png" });
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await p.setContent(gallery());
  await p.click('nav button[data-key="path"]');
  await p.click("#custom");
  await p.click("#orient");
  await p.click("#reverse");
  const rect = await p.locator("canvas").boundingBox();
  await p.mouse.click(rect.x + rect.width * 0.86, rect.y + rect.height * 0.65);
  await p.mouse.move(rect.x + rect.width * 0.86, rect.y + rect.height * 0.65);
  await p.mouse.down();
  await p.mouse.move(rect.x + rect.width * 0.9, rect.y + rect.height * 0.45);
  await p.mouse.up();
  const code = await p.innerText("code");
  assert.match(code, /route=\{60\/-100,160\/80,270\/0,50\d\/-2\d\},smooth,orient,reverse/);
  await p.setViewportSize({ width: 1250, height: 840 });
  await p.screenshot({ path: dir + "/route.png" });
  await p.click("#undo");
  assert.ok(!(await p.innerText("code")).includes("270/0,"));
  fs.writeFileSync(
    path.join(dir, "picker.tex"),
    "\\documentclass{beamer}\n\\usepackage{kkbeamer}\n\\begin{document}\n\\begin{frame}\n" +
      code +
      "\n\\par\\kkbmath{\\left(x-1\\right)^2=x^2-2x+1}" +
      "\n\\end{frame}\n\\end{document}\n",
  );
  execFileSync("lualatex", ["-interaction=batchmode", "-halt-on-error", "picker.tex"], {
    cwd: dir,
    env: { ...process.env, TEXINPUTS: path.resolve("tex") + path.delimiter },
  });
  const [picker] = await convert(tab, path.join(dir, "picker.pdf"), 480, true);
  assert.deepEqual(timeline(picker).warnings, [], "repeated minus across a TeX group");
  const fx = picker.layers.find((l) => l.fx).fx;
  assert.ok(fx.smooth && fx.reverse && fx.orient);
  assert.equal(fx.route.length, 4);
  assert.deepEqual(offset(fx, 1), fx.route.at(-1));
  assert.deepEqual(errors, []);
  console.log("PASS timeline, autoplay, mobile layout, drag and compile path code");
} finally {
  await browser.close();
}
