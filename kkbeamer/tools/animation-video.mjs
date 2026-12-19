#!/usr/bin/env node
// Render the same player at exact frame times. No screen capture, server,
// shell escape, or online renderer. A PDF is the only input.
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { renameSync, rmSync } from "node:fs";
import { browserForPreview, convert, pdfContext } from "./animation-preview.mjs";

const [input, output, width = "1920", rate = "30", wait = "1.25"] = process.argv.slice(2);
const fps = +rate,
  hold = +wait;
if (
  !input ||
  !/\.pdf$/i.test(input) ||
  (output && !/\.mp4$/i.test(output)) ||
  !Number.isInteger(+width) ||
  +width < 320 ||
  +width > 4096 ||
  +width % 2 ||
  !Number.isInteger(fps) ||
  fps < 1 ||
  fps > 120 ||
  !(hold >= 0 && hold <= 60)
)
  throw new Error("Usage: node tools/animation-video.mjs in.pdf [out.mp4] [even width] [fps] [hold seconds]");
if (spawnSync("ffmpeg", ["-version"]).status !== 0) throw new Error("ffmpeg is required");
const dest = output || input.replace(/\.pdf$/i, ".mp4"),
  temp = dest + "." + process.pid + ".mp4";
const browser = await browserForPreview();
let encoder;
try {
  const tab = await pdfContext(browser);
  const pages = await convert(tab, input, +width, true);
  const height = 2 * Math.floor(pages[0].h / 2);
  const steps = await tab.evaluate(
    async ({ pages, width, height, fps, hold }) => {
      const { preparePage, createPlayer, timeline } = await import("/animation.mjs");
      const deck = await Promise.all(pages.map(preparePage));
      // Lay out click groups and interactive branches in their source order.
      const cues = [];
      deck.forEach((page, i) => {
        const plan = timeline(page, deck[i - 1]);
        if (plan.warnings.length) throw new Error("Page " + (i + 1) + ": " + plan.warnings.join(", "));
        const change = i && page.transition?.type !== "cut" ? page.transition?.duration || 0 : 0;
        cues.push({ index: i, kind: "page", duration: change + plan.groups[0] });
        for (const [id, ch] of plan.triggers)
          cues.push({ index: i, kind: "trigger", id, duration: ch.duration });
        for (let j = 1; j < plan.groups.length; j++)
          cues.push({ index: i, kind: "click", duration: plan.groups[j] });
      });
      const canvas = document.createElement("canvas"),
        out = document.createElement("canvas");
      out.width = width;
      out.height = height;
      const ctx = out.getContext("2d");
      let tick;
      window.requestAnimationFrame = (fn) => {
        tick = fn;
        return 1;
      };
      window.cancelAnimationFrame = () => {
        tick = null;
      };
      const player = createPlayer(canvas, deck);
      window.batch = (s, first, n) => {
        const cue = cues[s];
        if (first === 0) {
          if (cue.kind === "page") player.show(cue.index, cue.index > 0);
          if (cue.kind === "click") player.next();
          if (cue.kind === "trigger") player.trigger(cue.id);
        }
        const data = [];
        for (let j = first; j < first + n; j++) {
          if (j === cue.frames - 1) player.finish();
          else if (tick) {
            const fn = tick;
            tick = null;
            fn((j * 1000) / fps);
          }
          // Pad instead of stretching if the aspect ratio changes.
          const scale = Math.min(width / canvas.width, height / canvas.height);
          const w = canvas.width * scale,
            h = canvas.height * scale;
          ctx.fillStyle = "#101917";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(canvas, (width - w) / 2, (height - h) / 2, w, h);
          data.push(out.toDataURL().split(",")[1]);
        }
        return data;
      };
      for (const c of cues) {
        c.frames = Math.ceil(c.duration * fps) + 1;
        c.rest = Math.round(hold * fps);
      }
      return cues;
    },
    { pages, width: +width, height, fps, hold },
  );
  const total = steps.reduce((n, s) => n + s.frames + s.rest, 0);
  console.log(steps.length + " steps, " + (total / fps).toFixed(2) + " seconds");
  encoder = spawn(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      rate,
      "-vcodec",
      "png",
      "-i",
      "pipe:0",
      "-vf",
      "scale=out_color_matrix=bt709,format=yuv420p",
      "-colorspace",
      "bt709",
      "-color_primaries",
      "bt709",
      "-color_trc",
      "bt709",
      "-an",
      "-c:v",
      "libx264",
      "-crf",
      "16",
      "-preset",
      "veryfast",
      "-movflags",
      "+faststart",
      temp,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = once(encoder, "exit");
  let error;
  encoder.stdin.on("error", (err) => {
    error = err;
  });
  async function write(png) {
    if (error) throw error;
    if (!encoder.stdin.write(png)) await once(encoder.stdin, "drain");
  }
  for (const [s, cue] of steps.entries()) {
    let last;
    for (let i = 0; i < cue.frames; i += 6) {
      const batch = await tab.evaluate((args) => window.batch(...args), [s, i, Math.min(6, cue.frames - i)]);
      for (const png of batch) {
        last = Buffer.from(png, "base64");
        await write(last);
      }
    }
    for (let i = 0; i < cue.rest; i++) await write(last);
  }
  encoder.stdin.end();
  if ((await done)[0] !== 0) throw new Error("Video encoding failed");
  renameSync(temp, dest);
  console.log(dest);
} finally {
  if (encoder?.exitCode === null) encoder.kill();
  rmSync(temp, { force: true });
  await browser.close();
}
