#!/usr/bin/env node
// Build the offline picker from the same l3keys choices as the TeX package.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const read = (name) => fs.readFileSync(new URL("../" + name, import.meta.url), "utf8");
const sty = read(
  fs.existsSync(new URL("../tex/kkbeamer-animation.sty", import.meta.url))
    ? "tex/kkbeamer-animation.sty"
    : "kkbeamer-animation.sty",
);
function choices(first) {
  const lists = [...sty.matchAll(/\.choices:nn\s*=\s*\{([^{}]+)\}/g)].map((m) =>
    m[1].split(",").map((s) => s.trim()),
  );
  const list = lists.find((l) => l[0] === "none" && l[1] === first);
  if (!list) throw new Error("Missing TeX choices: " + first);
  return list.slice(1);
}
const entrances = choices("appear");
export const effects = {
  in: entrances.filter((k) => k !== "disappear"),
  emphasis: choices("pulse"),
  out: entrances.filter((k) => k !== "appear"),
  path: choices("line"),
  transition: choices("fade"),
};
export function gallery(rare = false, studio = false) {
  return read("viewer/gallery.html")
    .replace("/* STUDIO */ false", () => String(studio))
    .replace("/* RARE */ false", () => String(rare))
    .replace("// PLAYER_SOURCE", () => read("viewer/animation.mjs"))
    .replace("/* EFFECTS */ {}", () => JSON.stringify(effects));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync("build", { recursive: true });
  const rare = process.argv.includes("--rare");
  const studio = process.argv.includes("--studio");
  const output = studio
    ? "build/studio-gallery.html"
    : rare
      ? "build/rare-gallery.html"
      : "build/animation-gallery.html";
  fs.writeFileSync(output, gallery(rare, studio));
  console.log(
    output,
    Object.entries(effects)
      .map(([k, v]) => k + "=" + v.length)
      .join(" "),
  );
}
