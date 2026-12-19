// kkbeamer canvas player. All times are seconds. Each click group owns a
// local clock. Seeking or going backwards never depends on a previous draw.
const PI = Math.PI,
  TAU = 2 * PI;
const clamp = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const rand = (n) => (((Math.sin(n * 157.35 + 34.7) * 18543.8) % 1) + 1) % 1;
function ease(t, kind) {
  if (t <= 0 || t >= 1) return clamp(t);
  switch (kind) {
    case "linear":
      return t;
    case "in":
      return t ** 3;
    case "out":
      return 1 - (1 - t) ** 3;
    case "spring":
      return 1 - Math.cos(t * 10) * Math.exp(-6 * t);
    default:
      return smooth(t);
  }
}
function vector(direction) {
  return [
    Number(direction.includes("right")) - Number(direction.includes("left")),
    Number(direction.includes("down")) - Number(direction.includes("up")),
  ];
}

export function timeline(page, previous) {
  const seen = new Set(previous?.layers.map((l) => l.fx?.key));
  const oldIds = new Set(previous?.layers.map((l) => l.fx?.id));
  const groups = [0],
    triggers = new Map(),
    ids = new Map(),
    warnings = [],
    events = [];
  const items = page.layers.map((layer) => ({ layer, tracks: [] }));
  for (const item of items) {
    const id = item.layer.fx?.id;
    if (!id) continue;
    if (ids.has(id)) warnings.push("ID が重複しています　" + id);
    else ids.set(id, item);
  }
  let base = 0,
    firstPart;
  function record(item, f, cue) {
    const rest = !cue && seen.has(f.key);
    const match = !cue && f.id && page.transition?.type === "morph" && oldIds.has(f.id);
    const animated = f.count || f.camera || f.emphasis !== "none" || f.path !== "none" || f.home;
    const track = { f, target: ids.get(f.to)?.layer };
    if (f.to && !track.target) warnings.push("移動先が見つかりません　" + f.to);
    let trigger = f.trigger;
    if (trigger && !ids.has(trigger)) {
      warnings.push("クリック対象が見つかりません　" + trigger);
      trigger = null;
    }
    if (trigger && !triggers.has(trigger))
      triggers.set(trigger, { duration: 0, base: 0, toggle: false, layer: ids.get(trigger).layer });
    const channel = triggers.get(trigger);
    if (channel && (f.enter !== "none" || f.exit !== "none")) channel.toggle = true;
    function add(kind, e) {
      if (f.loop && !e.trigger && e.duration && (kind === "action" || (!animated && kind === "enter")))
        e.loop = true;
      track[kind] = e;
      if (e.group === -1) return;
      const end = e.at + e.duration;
      if (channel) channel.duration = Math.max(channel.duration, end);
      else groups[e.group] = Math.max(groups[e.group], end);
      events.push({
        ...e,
        id: item.layer.fx.id || item.layer.fx.key,
        kind,
        effect:
          kind === "enter"
            ? f.enter
            : kind === "exit"
              ? f.exit
              : f.home
                ? "home"
                : f.count
                  ? "count"
                  : f.camera
                    ? "camera " + f.camera
                    : [f.emphasis, f.path].filter((v) => v !== "none").join(" + "),
      });
    }
    function schedule(kind, start, delay, duration) {
      if (rest && !trigger) {
        add(kind, { group: -1 });
        return;
      }
      if (channel) {
        if (start === "after") channel.base = channel.duration;
        add(kind, { trigger, at: channel.base + delay, duration });
      } else {
        if (start === "click") {
          groups.push(0);
          base = 0;
        }
        if (start === "after") base = groups.at(-1);
        add(kind, { group: groups.length - 1, at: base + delay, duration });
      }
    }
    if (f.part && firstPart && firstPart.f.trigger === f.trigger && !rest) {
      for (const k of ["enter", "action", "exit"]) {
        const e = firstPart[k];
        if (e && e.group !== -1) add(k, { ...e, at: e.at + f.delay - firstPart.f.delay });
      }
    } else {
      if (!match && f.enter !== "none" && (!rest || trigger))
        schedule(
          "enter",
          f.start,
          f.delay,
          f.enter === "appear" ? 0 : f.duration * (animated ? 1 : f.repeat),
        );
      if (animated)
        schedule(
          "action",
          track.enter ? "after" : f.start,
          track.enter ? 0 : f.delay,
          f.duration * f.repeat * (f.reverse ? 2 : 1),
        );
      if (f.exit !== "none") {
        const onlyExit = cue && !animated && !track.enter;
        schedule(
          "exit",
          onlyExit ? f.start : f.exitStart,
          f.hold + (onlyExit ? f.delay : 0),
          f.exit === "disappear" ? 0 : f.duration * (animated || track.enter ? 1 : f.repeat),
        );
      }
      firstPart = track;
    }
    if (!cue) Object.assign(item, track);
    if (track.enter || track.action || track.exit) item.tracks.push(track);
  }
  // Tables can be typeset row-first and presented column-first.
  const batches = new Map(),
    focuses = new Map();
  for (const item of items) {
    const fx = item.layer.fx;
    if (!fx?.batch) continue;
    if (!batches.has(fx.batch)) batches.set(fx.batch, []);
    batches.get(fx.batch).push(item);
  }
  for (const item of items) {
    const f = item.layer.fx;
    if (!f) continue;
    if (f.code) {
      if (f.focus) {
        if (!focuses.has(f.code)) {
          const stages = f.focus.map((range) => {
            const [a, b = a] = range.split("-").map(Number);
            groups.push(f.duration);
            base = 0;
            const event = {
              group: groups.length - 1,
              at: 0,
              duration: f.duration,
              id: "code",
              effect: "行 " + range,
              kind: "focus",
            };
            events.push(event);
            return { event, a, b };
          });
          focuses.set(f.code, stages);
        }
        item.focus = focuses.get(f.code);
      }
      continue;
    }
    if (f.link) {
      const ends = f.link.map((id) => ids.get(id));
      if (ends.every(Boolean)) item.ends = ends;
      else warnings.push("接続先が見つかりません　" + f.link.join("/"));
    }
    if (!f.batch) {
      record(item, f, false);
      continue;
    }
    const batch = batches.get(f.batch);
    if (!batch) continue;
    batches.delete(f.batch);
    let rank = 0,
      previous;
    for (const child of batch.sort((a, b) => a.layer.fx.rank - b.layer.fx.rank)) {
      const fx = child.layer.fx;
      record(
        child,
        {
          ...fx,
          part: 0,
          start: rank === fx.rank ? "with" : fx.start,
          delay: fx.delay + (fx.start === "with" ? (fx.rank - 1) * fx.stagger : 0),
        },
        false,
      );
      if (previous?.layer.fx.dim) previous.dim = child.enter;
      previous = child;
      rank = fx.rank;
    }
  }
  firstPart = null;
  const cameras = [];
  for (const cue of page.cues || []) {
    if (cue.camera) {
      const target = ids.get(cue.id);
      if (!target && cue.camera !== "home") {
        warnings.push("カメラの対象が見つかりません　" + cue.id);
        continue;
      }
      const control = { layer: { fx: cue }, tracks: [], target };
      record(control, cue, true);
      cameras.push(control);
      continue;
    }
    const item = ids.get(cue.id);
    if (item) record(item, cue, true);
    else {
      warnings.push("操作対象が見つかりません　" + cue.id);
      firstPart = null;
    }
  }
  return {
    page,
    items,
    groups,
    events,
    triggers,
    cameras,
    warnings,
    triggerTimes: new Map(),
    hits: new Map(),
  };
}

function progress(event, group, time, clocks) {
  if (event.trigger) {
    if (!clocks.has(event.trigger)) return -1;
    time = clocks.get(event.trigger);
  } else {
    if (group < event.group) return -1;
    if (group > event.group) return 1;
  }
  if (time < event.at) return -1;
  if (event.loop && clocks?.live && Number.isFinite(time)) return ((time - event.at) / event.duration) % 1;
  return event.duration ? clamp((time - event.at) / event.duration) : 1;
}

// Offset from the typeset position. Polyline segments have constant speed
// before easing, even if the user supplied unevenly spaced waypoints.
function polyline(points, t) {
  if (t <= 0) return points[0];
  if (t >= 1) return points.at(-1);
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let d = clamp(t) * lengths.reduce((s, x) => s + x, 0);
  for (let i = 0; i < lengths.length; ++i) {
    if (d <= lengths[i]) return points[i].map((x, k) => mix(x, points[i + 1][k], d / (lengths[i] || 1)));
    d -= lengths[i];
  }
  return points.at(-1);
}
// Catmull-Rom through the supplied waypoints, sampled once per path.
const smoothRoutes = new WeakMap();
function curveSamples(route) {
  if (smoothRoutes.has(route)) return smoothRoutes.get(route);
  const pts = [[0, 0], ...route],
    line = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] || pts[i],
      b = pts[i],
      c = pts[i + 1],
      d = pts[i + 2] || c;
    for (let j = 1; j <= 24; j++) {
      const t = j / 24;
      line.push(
        [0, 1].map(
          (k) =>
            b[k] +
            0.5 *
              t *
              (c[k] -
                a[k] +
                t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k]))),
        ),
      );
    }
  }
  smoothRoutes.set(route, line);
  return line;
}
export function offset(f, t) {
  const theta = TAU * t,
    s = Math.sin(theta),
    c = Math.cos(theta);
  const x = f.dx,
    y = f.dy;
  // Rotate normalized paths into the vector (dx,dy).
  const xy = (a, b) => [a * x - b * y, a * y + b * x];
  switch (f.path) {
    case "custom":
      return polyline(f.smooth ? curveSamples(f.route) : [[0, 0], ...f.route], t);
    case "line":
      return xy(t, 0);
    // Two revolutions of a rolling disk. The trochoid's point lies outside it.
    case "cycloid":
    case "trochoid": {
      const r = f.path === "cycloid" ? 1 : 1.8;
      return xy(t - (r * Math.sin(2 * theta)) / (2 * TAU), (r * (Math.cos(2 * theta) - 1)) / (2 * TAU));
    }
    case "cardioid":
      return xy(((1 - c) * -c) / 2, ((1 - c) * s) / 2);
    case "astroid":
      return xy((1 - c ** 3) / 2, s ** 3 / 2);
    case "deltoid":
      return xy((3 - 2 * c - Math.cos(2 * theta)) / 5, (2 * s - Math.sin(2 * theta)) / 5);
    case "rose":
      return xy(0.5 * c * Math.sin(4 * theta), 0.5 * s * Math.sin(4 * theta));
    case "lissajous":
      return xy(0.5 * Math.sin(3 * theta), 0.45 * Math.sin(2 * theta));
    case "spirograph":
      return xy(
        (12 - 5 * Math.cos(3 * theta) - 7 * Math.cos(5 * theta)) / 24,
        (5 * Math.sin(3 * theta) - 7 * Math.sin(5 * theta)) / 24,
      );
    case "arc":
      return xy(t, -1.6 * t * (1 - t));
    case "curve":
      return xy(1 - Math.cos((t * PI) / 2), Math.sin((t * PI) / 2) - t);
    case "s-curve":
      return xy(t, -0.25 * s);
    case "wave":
      return xy(t, -0.055 * Math.sin(2 * theta));
    case "decaying-wave":
      return xy(t, -0.3 * (1 - t) * Math.sin(3 * theta));
    case "zigzag":
      return xy(t, 0.18 * Math.asin(Math.sin(3 * theta)));
    case "bounce":
      return xy(t, -0.5 * Math.abs(Math.sin(2 * theta)) * (1 - t));
    case "loop":
      return xy(t - 0.32 * s, 0.32 * (c - 1));
    case "circle":
      return xy(s / 2, (1 - c) / 2);
    case "figure-eight":
      return xy(0.5 * s, 0.24 * Math.sin(2 * theta));
    case "vertical-eight":
      return xy(0.24 * Math.sin(2 * theta), 0.5 * s);
    case "loop-de-loop":
      return xy(t - 0.23 * Math.sin(2 * theta), 0.24 * (Math.cos(2 * theta) - 1));
    case "football":
      return xy((1 - c) / 2, 0.36 * s * Math.abs(s));
    case "peanut":
      return xy(s / 2, 0.22 * c * (1 + 1.9 * s * s) - 0.22);
    case "teardrop":
      return xy((1 - c) / 2, 0.32 * s * (1 - c));
    case "crescent":
      return xy((1 - c) / 2, 0.45 * Math.abs(s) - 0.14 * s);
    case "trapezoid":
      return xy(
        ...polyline(
          [
            [0, 0],
            [0.25, -0.6],
            [0.75, -0.6],
            [1, 0],
            [0, 0],
          ],
          t,
        ),
      );
    case "plus":
      return xy(
        ...polyline(
          [
            [0, 0],
            [0.35, 0],
            [0.35, -0.35],
            [0.65, -0.35],
            [0.65, 0],
            [1, 0],
            [1, 0.3],
            [0.65, 0.3],
            [0.65, 0.65],
            [0.35, 0.65],
            [0.35, 0.3],
            [0, 0.3],
            [0, 0],
          ],
          t,
        ),
      );
    case "spiral":
      return xy(t * Math.cos(2 * theta), t * Math.sin(2 * theta));
    case "spring":
      return xy(t - 0.09 * Math.sin(5 * theta), 0.12 * (Math.cos(5 * theta) - 1));
    case "heart":
      return xy(
        s ** 3 / 2,
        (5 - 13 * c + 5 * Math.cos(2 * theta) + 2 * Math.cos(3 * theta) + Math.cos(4 * theta)) / 32,
      );
    case "turn":
      return polyline(
        [
          [0, 0],
          [x, 0],
          [x, y || x / 2],
        ],
        t,
      );
    case "stairs":
      return xy(
        ...polyline(
          [
            [0, 0],
            [0.33, 0],
            [0.33, 0.25],
            [0.66, 0.25],
            [0.66, 0.5],
            [1, 0.5],
          ],
          t,
        ),
      );
    case "heartbeat":
      return xy(
        ...polyline(
          [
            [0, 0],
            [0.3, 0],
            [0.4, 0.1],
            [0.5, -0.4],
            [0.6, 0.2],
            [0.7, 0],
            [1, 0],
          ],
          t,
        ),
      );
    case "triangle":
    case "square":
    case "diamond":
    case "pentagon":
    case "hexagon":
    case "octagon":
    case "star":
    case "star-4":
    case "star-6":
    case "star-8": {
      const n = {
        triangle: 3,
        square: 4,
        diamond: 4,
        pentagon: 5,
        hexagon: 6,
        octagon: 8,
        star: 10,
        "star-4": 8,
        "star-6": 12,
        "star-8": 16,
      }[f.path];
      const a = f.path === "square" ? -PI * 0.75 : -PI * 0.5;
      return xy(
        ...polyline(
          Array.from({ length: n + 1 }, (_, i) => {
            const r = f.path.startsWith("star") && i % 2 ? 0.21 : 0.5;
            return [
              r * Math.cos(a + (TAU * i) / n) - 0.5 * Math.cos(a),
              r * Math.sin(a + (TAU * i) / n) - 0.5 * Math.sin(a),
            ];
          }),
          t,
        ),
      );
    }
    default:
      return [0, 0];
  }
}

// Sample a traced path once per track, independent of the frame rate.
const traceSamples = new WeakMap();
function trailPoints(path) {
  let line = traceSamples.get(path);
  if (!line) {
    line = Array.from({ length: 241 }, (_, i) => offset(path, i / 240));
    traceSamples.set(path, line);
  }
  return line;
}

// Clip paths are shared by object entrances, reversed exits and whole pages.
function mask(ctx, kind, t, w, h, direction) {
  const [dx, dy] = vector(direction),
    vertical = dx === 0;
  const d = Math.hypot(w, h);
  const rect = (...args) => ctx.rect(...args);
  const line = (...args) => ctx.lineTo(...args);
  function band(i, n, p) {
    if (vertical) rect((i * w) / n, dy < 0 ? h * (1 - p) : 0, w / n + 0.4, h * p);
    else rect(dx < 0 ? w * (1 - p) : 0, (i * h) / n, w * p, h / n + 0.4);
  }
  ctx.beginPath();
  switch (kind) {
    case "ink": {
      // Fixed harmonics keep the leading edge continuous when scrubbing.
      const q = t * 1.1;
      for (let i = 0; i <= 180; i++) {
        const a = (TAU * i) / 180;
        const r =
          q *
          (1 +
            0.09 * Math.sin(5 * a + 3 * t) +
            0.065 * Math.cos(9 * a - 2 * t) +
            0.03 * Math.sin(23 * a) +
            0.02 * Math.cos(43 * a));
        line(w * (0.42 + r * Math.cos(a)), h * (0.56 + r * Math.sin(a)));
      }
      break;
    }
    case "iris": {
      // Rotate the aperture as the blades retract.
      for (let i = 0; i < 7; i++) {
        const a = (TAU * i) / 7 + 1.4 * t;
        line(w / 2 + 0.57 * d * t * Math.cos(a), h / 2 + 0.57 * d * t * Math.sin(a));
      }
      break;
    }
    case "rings":
    case "spiral-wipe": {
      const spiral = kind === "spiral-wipe",
        n = spiral ? 6 : 5;
      const radius = d / (2 * n);
      if (spiral) {
        // A single coil, with a front exactly one revolution wide.
        const end = TAU * (n + 1) * t;
        for (let side = 0; side <= 1; side++) {
          for (let j = 0; j <= 300; j++) {
            const a = end * (side ? 1 - j / 300 : j / 300);
            const r = radius * Math.max(0, a / TAU - side);
            line(w / 2 + r * Math.sin(a), h / 2 - r * Math.cos(a));
          }
        }
      } else
        for (let i = 0; i < n; i++) {
          const r = radius * (i + 0.5);
          const outer = r + (radius * t) / 2,
            inner = r - (radius * t) / 2;
          ctx.moveTo(w / 2 + outer, h / 2);
          ctx.arc(w / 2, h / 2, outer, 0, TAU);
          ctx.moveTo(w / 2 + inner, h / 2);
          ctx.arc(w / 2, h / 2, inner, 0, TAU, true);
        }
      break;
    }
    case "halftone": {
      const step = Math.max(w, h) / 22;
      for (let i = 0; i <= Math.ceil(w / step); i++)
        for (let j = 0; j <= Math.ceil(h / step); j++) {
          const x = step * i,
            y = step * j;
          const p = clamp(1.9 * t - 0.9 * clamp((x + y) / (w + h)));
          if (!p) continue;
          const r = step * 0.73 * p;
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, TAU);
        }
      break;
    }
    case "zipper": {
      const n = 18;
      for (let i = 0; i < n; i++) {
        const p = clamp(t * 1.36 - 0.36 * (dx < 0 || dy < 0 ? 1 - i / (n - 1) : i / (n - 1)));
        const a = (i * w) / n,
          b = (i * h) / n;
        if (vertical) rect(a, i % 2 ? h * (1 - p) : 0, w / n + 0.35, h * p);
        else rect(i % 2 ? w * (1 - p) : 0, b, w * p, h / n + 0.35);
      }
      break;
    }
    case "brushstroke": {
      const n = 95;
      for (let i = 0; i < n; i++) {
        const y = i / n;
        const lead = 0.18 * rand(i) + 0.11 * Math.cos(6 * y) + 0.055 * Math.sin(23 * y);
        band(i, n, clamp(1.55 * t - 0.36 + lead));
      }
      break;
    }
    case "wipe":
      band(0, 1, t);
      break;
    case "split":
    case "split-out":
      if (vertical) rect(0, (h * (1 - t)) / 2, w, h * t);
      else rect((w * (1 - t)) / 2, 0, w * t, h);
      break;
    case "split-in":
      if (vertical) {
        rect(0, 0, w, (h * t) / 2);
        rect(0, h * (1 - t / 2), w, (h * t) / 2);
      } else {
        rect(0, 0, (w * t) / 2, h);
        rect(w * (1 - t / 2), 0, (w * t) / 2, h);
      }
      break;
    case "box":
    case "box-out":
      rect((w * (1 - t)) / 2, (h * (1 - t)) / 2, w * t, h * t);
      break;
    case "box-in":
      rect(0, 0, w, h);
      rect((w * t) / 2, (h * t) / 2, w * (1 - t), h * (1 - t));
      ctx.clip("evenodd");
      return;
    case "shape":
    case "circle":
      ctx.arc(w / 2, h / 2, (d * t) / 2, 0, TAU);
      break;
    case "diamond":
      ctx.moveTo(w / 2 - w * t, h / 2);
      line(w / 2, h / 2 - h * t);
      line(w / 2 + w * t, h / 2);
      line(w / 2, h / 2 + h * t);
      break;
    case "plus":
      rect((w * (1 - t)) / 2, 0, w * t, h);
      rect(0, (h * (1 - t)) / 2, w, h * t);
      break;
    case "wheel":
    case "pinwheel":
    case "wedge": {
      const n = kind === "wedge" ? 1 : kind === "wheel" ? 4 : 8;
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n - PI / 2 - (kind === "wedge" ? PI * t : 0);
        ctx.moveTo(w / 2, h / 2);
        ctx.arc(w / 2, h / 2, d, a, a + (TAU * t) / n);
      }
      break;
    }
    case "blinds":
      for (let i = 0; i < 10; i++) {
        if (vertical) rect(0, ((i + (dy < 0 ? 1 - t : 0)) * h) / 10, w, (h * t) / 10);
        else rect(((i + (dx < 0 ? 1 - t : 0)) * w) / 10, 0, (w * t) / 10, h);
      }
      break;
    case "bars":
    case "strips":
    case "wind": {
      const count = kind === "strips" ? 12 : 60;
      for (let i = 0; i < count; i++) {
        const start = kind === "strips" ? i / count : rand(i);
        band(i, count, clamp((t - start * 0.6) * 2.5));
      }
      break;
    }
    case "checkerboard":
    case "dissolve":
    case "glitter":
    case "honeycomb": {
      const n = kind === "checkerboard" ? 12 : kind === "honeycomb" ? 22 : 48;
      const m = Math.max(4, Math.round((n * h) / w)),
        a = w / n,
        b = h / m;
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= m; j++) {
          const x = i * a,
            y = j * b,
            seed = rand(i + 101 * j);
          if (kind === "checkerboard") rect(x, y, (a + 0.5) * clamp(t * 2 - ((i + j) % 2)), b + 0.5);
          else if (kind === "honeycomb") {
            const r = 0.72 * Math.max(a, b) * clamp(2 * t - seed);
            for (let k = 0; k < 6; k++) {
              const px = x + ((j % 2) * a) / 2 + r * Math.cos((TAU * k) / 6),
                py = y + r * Math.sin((TAU * k) / 6);
              if (!k) ctx.moveTo(px, py);
              else line(px, py);
            }
          } else if (
            t >
            (kind === "glitter"
              ? seed * 0.4 + 0.6 * (vertical ? (dy < 0 ? 1 - j / m : j / m) : dx < 0 ? 1 - i / n : i / n)
              : seed)
          )
            rect(x, y, a + 0.5, b + 0.5);
        }
      break;
    }
    default:
      return;
  }
  ctx.clip();
}

// Sample each piece from the original local rectangle. Resting pieces use
// integer boundaries to avoid seams. No frame-to-frame particle state.
const pieces = new Set(["confetti", "sand", "accordion"]);
function assemble(ctx, image, kind, t, w, h) {
  if (t <= 0) return;
  if (t >= 1) {
    ctx.drawImage(image, 0, 0, w, h);
    return;
  }
  const folded = kind === "accordion",
    dust = kind === "sand";
  const side = Math.max(w, h) / (dust ? 38 : 14);
  const cols = folded ? 12 : Math.max(1, Math.round(w / side)),
    rows = folded ? 1 : Math.max(1, Math.round(h / side));
  const pitch = Math.max(w, h);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = Math.round((w * i) / cols),
        y = Math.round((h * j) / rows);
      const a = Math.round((w * (i + 1)) / cols) - x,
        b = Math.round((h * (j + 1)) / rows) - y;
      if (!a || !b) continue;
      const key = i + 67 * j,
        seed = rand(key + 100),
        phase = rand(key + 200);
      const delay = dust ? (0.47 * i) / cols + 0.24 * seed : 0.42 * seed;
      const u = folded ? t : clamp((t - delay) / (1 - delay));
      if (!u) continue;
      if (u === 1) {
        ctx.drawImage(image, x, y, a, b, x, y, a, b);
        continue;
      }
      ctx.save();
      const z = 1 - u;
      if (folded) {
        const slope = (i % 2 ? -1 : 1) * Math.sin((z * PI) / 2) * 0.55;
        ctx.translate(w / 2 + (x - w / 2) * t, (-slope * a) / 2);
        ctx.transform(t, slope, 0, 1, 0, 0);
        ctx.globalAlpha *= 1 - z * (i % 2 ? 0.46 : 0.12);
      } else {
        const q = z * z;
        const sx = dust ? q * (0.18 + 0.37 * phase) : q * (phase - 0.5) * 1.15;
        const sy = dust
          ? z * (seed - 0.5) * 0.46 - 0.08 * Math.sin(5 * z + phase * 6) * z
          : -q * (0.28 + 0.46 * rand(key + 350));
        ctx.translate(x + a / 2 + sx * pitch, y + b / 2 + sy * pitch);
        ctx.rotate((phase - 0.5) * z * (dust ? 4 : 10));
        if (dust) ctx.scale(u, u);
        else ctx.scale(Math.cos(z * TAU * (0.6 + seed)), 1);
        ctx.globalAlpha *= clamp(3 * u);
        ctx.translate(-a / 2, -b / 2);
      }
      ctx.drawImage(image, x, y, a, b, 0, 0, a, b);
      ctx.restore();
    }
}

function applyEntrance(ctx, kind, t, layer, page, dir, exiting) {
  const { x, y, w, h } = layer,
    z = 1 - t;
  let [dx, dy] = vector(dir);
  if (exiting) {
    dx = -dx;
    dy = -dy;
  }
  const tx = dx * (dx > 0 ? -x - w : x - page.w),
    ty = dy * (dy > 0 ? -y - h : y - page.h);
  const fade = (n = t) => {
    ctx.globalAlpha *= clamp(n);
  };
  const scale = (s) => ctx.scale(s, s);
  const peak = Math.sin(PI * t);
  if (kind === "random") kind = ["zoom", "fly", "wipe", "spin", "bounce"][Math.floor(rand(x + y) * 5)];
  switch (kind) {
    case "appear":
    case "disappear":
      break;
    case "fade":
      fade();
      break;
    case "magnet":
      ctx.translate((page.w / 2 - x - w / 2) * z, (page.h / 2 - y - h / 2) * z);
      scale(t + 0.18 * peak);
      fade(clamp(t * 4));
      break;
    case "domino":
      ctx.translate(-w / 2, h / 2);
      ctx.rotate(z * PI * 0.48);
      ctx.translate(w / 2, -h / 2);
      fade(clamp(t * 5));
      break;
    case "elastic": {
      const s = Math.sin(4 * PI * t) * Math.exp(-4 * t);
      ctx.scale(1 - 0.43 * s, t + 1.25 * s);
      fade(clamp(t * 4));
      break;
    }
    case "stamp":
      scale(1 + 2 * z ** 5 - 0.12 * Math.sin(PI * t) * Math.exp(-((t - 0.48) ** 2) / 0.018));
      ctx.rotate(-0.25 * z);
      fade(clamp(t * 2));
      break;
    case "bar":
      ctx.translate(0, (h * (1 - t)) / 2);
      ctx.scale(1, t);
      break;
    case "crawl":
    case "fly":
      ctx.translate(tx * z, ty * z);
      break;
    case "float":
      fade();
      ctx.translate(-dx * page.w * 0.06 * z, -dy * page.h * 0.1 * z);
      break;
    case "rise":
    case "sink":
      fade();
      ctx.translate(0, (kind === "rise" ? 1 : -1) * page.h * 0.16 * z);
      break;
    case "drift":
      fade();
      scale(1 + 0.35 * z);
      ctx.translate(w * 0.12 * z, -h * 0.25 * z);
      break;
    case "glide":
      fade();
      ctx.translate(tx * 0.36 * z, ty * 0.36 * z);
      scale(0.6 + 0.4 * t);
      break;
    case "arc":
      ctx.translate(tx * z, ty * z - peak * page.h * 0.32);
      ctx.rotate(-z * 0.5);
      break;
    case "zoom":
      scale(t);
      fade(3 * t);
      break;
    case "grow-turn":
      scale(t);
      ctx.rotate(-z * PI * 0.7);
      break;
    case "spin":
      fade(2 * t);
      ctx.rotate(-TAU * z);
      break;
    case "spiral":
      scale(t);
      ctx.rotate(-TAU * z);
      ctx.translate(z * page.w * 0.35, 0);
      break;
    case "faded-zoom":
      scale(0.45 + 0.55 * t);
      fade();
      break;
    case "faded-swivel":
      fade();
      ctx.scale(Math.cos(TAU * z), 1);
      break;
    case "swivel":
      ctx.scale(Math.cos(PI * 1.5 * z), 1);
      break;
    case "flip":
      ctx.scale(1, Math.cos(1.5 * PI * z));
      fade(2 * t);
      break;
    case "fold":
    case "unfold": {
      const a = kind === "fold" ? 1 : -1;
      ctx.translate((a * w * z) / 2, 0);
      ctx.transform(t, a * 0.45 * z, 0, 1, 0, 0);
      break;
    }
    case "bounce":
    case "drop": {
      const b =
        t < 1 / 2.75
          ? 7.5625 * t * t
          : t < 2 / 2.75
            ? 7.5625 * (t - 1.5 / 2.75) ** 2 + 0.75
            : t < 2.5 / 2.75
              ? 7.5625 * (t - 2.25 / 2.75) ** 2 + 0.9375
              : 7.5625 * (t - 2.625 / 2.75) ** 2 + 0.984375;
      ctx.translate(0, -(y + h) * (1 - b));
      if (kind === "bounce") ctx.rotate(0.3 * (1 - b));
      break;
    }
    case "boomerang":
      ctx.translate(tx * z, ty * z + peak * page.h * 0.32);
      ctx.rotate(-TAU * z);
      scale(1 - 0.55 * peak);
      break;
    case "swing":
      ctx.translate(0, -h / 2);
      ctx.rotate(z * 2.4 * Math.sin(9 * t + 1));
      ctx.translate(0, h / 2);
      fade(4 * t);
      break;
    case "slingshot":
      ctx.translate(tx * z * Math.cos(PI * t), ty * z * Math.cos(PI * t));
      ctx.scale(1 + 0.45 * peak, 1 - 0.3 * peak);
      break;
    case "light-speed":
      ctx.translate(tx * z, ty * z);
      ctx.transform(1, 0, 0.8 * z, 1, 0, 0);
      fade(4 * t);
      break;
    case "whip":
      ctx.translate(tx * z, ty * z);
      ctx.rotate(-z * PI);
      ctx.scale(1 + z * 2, 1);
      break;
    case "credits":
      ctx.translate(0, z * (page.h - y));
      break;
    case "compress":
      ctx.scale(1 + z * 1.5, 1);
      fade();
      break;
    case "expand":
      ctx.scale(t, 1);
      fade();
      break;
    case "stretch":
      ctx.scale(1, t);
      break;
    case "contract":
      scale(1 + 1.5 * z);
      fade();
      break;
    case "shimmer":
      fade(t + 0.24 * Math.sin(t * PI * 5));
      break;
    case "flash":
      fade(Math.min(1, t * 4));
      ctx.filter = "brightness(" + (1 + z * 4) + ")";
      break;
    default:
      ctx.translate(-w / 2, -h / 2);
      mask(ctx, kind === "peek" ? "wipe" : kind, t, w, h, dir);
      if (kind === "peek") ctx.translate(-w * dx * z, -h * dy * z);
      ctx.translate(w / 2, h / 2);
  }
}

const tinted = new WeakMap();
function tint(layer, color) {
  if (tinted.get(layer)?.color !== color) {
    const c = document.createElement("canvas");
    c.width = layer.w;
    c.height = layer.h;
    const ctx = c.getContext("2d");
    ctx.drawImage(layer.image, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, c.width, c.height);
    tinted.set(layer, { color, canvas: c });
  }
  return tinted.get(layer).canvas;
}

// Draw classroom annotations in the object's local coordinates.
function annotate(ctx, k, w, h, t, color) {
  if (t <= 0) return;
  const pen = Math.max(1, Math.min(w, h) * 0.054),
    pad = 3 * pen;
  ctx.save();
  ctx.lineWidth = pen;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  ctx.beginPath();
  if (k === "encircle") {
    for (let i = 0; i <= 120; i++) {
      const u = (t * i) / 120,
        a = -PI * 0.36 + u * TAU * 1.09;
      ctx.lineTo(
        (w * 0.64 + pad) * Math.cos(a) * (1 + 0.025 * Math.sin(3 * a)),
        (h * 0.64 + pad) * Math.sin(a) - h * 0.065 * Math.cos(a) + pad * (u - 0.5),
      );
    }
  } else if (k === "brackets") {
    for (const side of [-1, 1]) {
      const x = side * (w / 2 + pad),
        y = h / 2 + pad;
      ctx.moveTo(x - side * pad, -y);
      ctx.lineTo(x - side * pad * (1 - clamp(t * 5)), -y);
      if (t > 0.2) ctx.lineTo(x, y * (2 * clamp((t - 0.2) / 0.6) - 1));
      if (t > 0.8) ctx.lineTo(x - side * pad * (t - 0.8) * 5, y);
    }
  } else {
    const n = Math.min(32, Math.max(3, Math.round(w / (pen * 7))));
    for (let i = 0; i <= n * 14; i++) {
      const u = (t * i) / (n * 14);
      ctx.lineTo((u - 0.5) * w, h / 2 + pad * 0.8 + pen * Math.sin(TAU * u * n));
    }
  }
  ctx.stroke();
  ctx.restore();
}

function emphasize(ctx, layer, t, f, drawSource) {
  const { w, h } = layer,
    k = f.emphasis,
    wave = Math.sin(TAU * t),
    pulse = Math.sin(PI * t);
  const scale = (s) => ctx.scale(s, s);
  const color = f.color,
    opacity = clamp(t);
  const filter = (type, n) => {
    ctx.filter = type + "(" + n + ")";
  };
  switch (k) {
    case "encircle":
    case "brackets":
    case "squiggle":
      annotate(ctx, k, w, h, opacity, color);
      break;
    case "sparkles":
    case "sonar":
    case "echo":
    case "crosshair":
    case "magnify": {
      if (!opacity || opacity === 1) break;
      const m = Math.min(w, h);
      ctx.save();
      ctx.strokeStyle = ctx.fillStyle = color;
      ctx.lineWidth = Math.max(1, 0.035 * m);
      if (k === "sparkles") {
        for (let i = 0; i < 9; i++) {
          const u = clamp(t * 1.6 - 0.6 * rand(i));
          if (!u || u === 1) continue;
          const a = (TAU * i) / 9 + 0.3,
            r = m * (0.07 + 0.1 * rand(i + 12)) * Math.sin(PI * u);
          ctx.save();
          ctx.translate(
            (w / 2 + m * (0.15 + 0.34 * u)) * Math.cos(a),
            (h / 2 + m * (0.15 + 0.34 * u)) * Math.sin(a),
          );
          ctx.rotate(0.4 * u);
          ctx.beginPath();
          ctx.moveTo(0, -r);
          for (let j = 0; j < 4; j++) {
            ctx.quadraticCurveTo(0, 0, r, 0);
            ctx.rotate(PI / 2);
          }
          ctx.fill();
          ctx.restore();
        }
      } else if (k === "sonar") {
        const alpha = ctx.globalAlpha;
        for (let i = 0; i < 3; i++) {
          const u = clamp(1.6 * t - 0.3 * i);
          ctx.globalAlpha = alpha * Math.sin(PI * u) * (1 - u * 0.35);
          ctx.beginPath();
          ctx.ellipse(0, 0, w / 2 + m * u, h / 2 + m * u, 0, 0, TAU);
          ctx.stroke();
        }
      } else if (k === "echo") {
        const alpha = ctx.globalAlpha;
        for (let i = 3; i >= 1; i--) {
          ctx.globalAlpha = alpha * 0.22 * pulse * (4 - i);
          ctx.drawImage(tint(layer, color), -w / 2 - i * m * 0.29 * t, -h / 2 - i * m * 0.06 * t);
        }
      } else if (k === "crosshair") {
        ctx.globalAlpha *= clamp((1 - t) * 6);
        const dist = m * (0.08 + 0.8 * (1 - t) ** 3);
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const x = a * (w / 2 + dist),
              y = b * (h / 2 + dist);
            ctx.beginPath();
            ctx.moveTo(x - a * m * 0.24, y);
            ctx.lineTo(x, y);
            ctx.lineTo(x, y - b * m * 0.24);
            ctx.stroke();
          }
      } else {
        const radius = 0.38 * m * clamp(6 * Math.min(t, 1 - t)),
          x = (t - 0.5) * w,
          y = -0.08 * h;
        ctx.drawImage(layer.image, -w / 2, -h / 2);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, TAU);
        ctx.stroke();
        ctx.save();
        ctx.clip();
        ctx.translate(x, y);
        ctx.scale(1.65, 1.65);
        ctx.drawImage(layer.image, -w / 2 - x, -h / 2 - y);
        ctx.restore();
        const d = radius / Math.SQRT2;
        ctx.beginPath();
        ctx.moveTo(x + d, y + d);
        ctx.lineTo(x + 1.7 * d, y + 1.7 * d);
        ctx.lineWidth *= 2;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.restore();
        return true;
      }
      ctx.restore();
      break;
    }
    case "none":
      break;
    case "breathing":
      scale(1 + 0.09 * pulse * pulse);
      ctx.globalAlpha *= 1 - 0.16 * pulse * pulse;
      break;
    case "pendulum":
      ctx.translate(0, -h);
      ctx.rotate(0.85 * Math.exp(-2.8 * t) * Math.sin(3 * TAU * t));
      ctx.translate(0, h);
      break;
    case "pulse":
      scale(1 + 0.14 * pulse);
      break;
    case "spin":
      ctx.rotate((t * f.angle * PI) / 180);
      break;
    case "grow":
      scale(mix(1, f.scale, t));
      break;
    case "shrink":
      scale(mix(1, 1 / f.scale, t));
      break;
    case "grow-shrink":
      scale(mix(1, f.scale, pulse));
      break;
    case "vertical-grow":
      ctx.scale(1, mix(1, f.scale, t));
      break;
    case "wave":
      ctx.translate(0, -h * 0.22 * wave);
      ctx.rotate(0.13 * wave);
      break;
    case "shake":
      ctx.translate(Math.sin(t * TAU * 4) * pulse * w * 0.08, 0);
      break;
    case "teeter":
      ctx.rotate(0.16 * pulse * Math.sin(TAU * 3 * t));
      break;
    case "swing":
      ctx.translate(0, -h / 2);
      ctx.rotate(wave * 0.4);
      ctx.translate(0, h / 2);
      break;
    case "wobble":
      ctx.transform(1, 0.1 * wave, 0.26 * wave, 1, 0, 0);
      break;
    case "bounce":
      ctx.translate(0, -h * 0.65 * Math.abs(Math.sin(t * 3 * PI)) * (1 - t));
      break;
    case "heartbeat":
      scale(1 + 0.22 * Math.max(0, Math.sin(t * TAU * 2)) ** 3);
      break;
    case "pop":
      scale(1 + 0.32 * Math.sin(3 * PI * t) * (1 - t));
      break;
    case "blast":
      scale(1 + 0.4 * pulse);
      filter("brightness", 1 + 2 * pulse);
      break;
    case "blink":
      ctx.globalAlpha *= Math.cos(t * TAU) ** 2;
      break;
    case "flash":
      ctx.globalAlpha *= 1 - pulse ** 6;
      break;
    case "flicker":
      ctx.globalAlpha *= 0.6 + 0.4 * Math.cos(10 * PI * t);
      break;
    case "transparency":
      ctx.globalAlpha *= 1 - 0.65 * opacity;
      break;
    case "darken":
      filter("brightness", 1 - 0.55 * opacity);
      break;
    case "lighten":
      filter("brightness", 1 + opacity);
      break;
    case "desaturate":
      filter("grayscale", opacity);
      break;
    case "contrast":
      filter("contrast", 1 + 2 * opacity);
      break;
    case "complement":
      filter("hue-rotate", opacity * 180 + "deg");
      break;
    case "glow":
      ctx.shadowColor = color;
      ctx.shadowBlur = pulse * h * 0.3;
      break;
    case "bold":
      ctx.drawImage(layer.image, -w / 2 + Math.max(1, h * 0.025) * opacity, -h / 2);
      break;
    case "underline":
    case "highlight":
      ctx.save();
      ctx.fillStyle = color;
      if (k === "highlight") {
        ctx.globalAlpha *= 0.44;
        ctx.fillRect(-w / 2, -h * 0.55, w * opacity, h * 1.1);
      } else ctx.fillRect(-w / 2, h * 0.6, w * opacity, Math.max(1, h * 0.055));
      ctx.restore();
      break;
    case "brush":
    case "color-wave":
    case "shimmer":
    case "color":
    case "color-pulse": {
      drawSource(layer.image);
      ctx.save();
      if (k === "color-wave" || k === "shimmer" || k === "brush") {
        ctx.beginPath();
        const len = k === "brush" ? w : w * 0.28;
        ctx.rect(-w / 2 + (w + len) * opacity - len, -h / 2, len, h);
        if (k === "brush") {
          ctx.beginPath();
          ctx.rect(-w / 2, -h / 2, w * opacity, h);
        }
        ctx.clip();
      } else ctx.globalAlpha *= k === "color" ? opacity : pulse;
      drawSource(tint(layer, k === "shimmer" ? "#ffffff" : color));
      ctx.restore();
      return true;
    }
  }
  return false;
}

function poseOf(page, item, group, time, clocks) {
  const pose = { x: 0, y: 0, sx: 1, sy: 1, rotation: 0, visible: true, styles: [], traces: [] };
  const l = item.layer;
  let initial = true;
  for (const track of item.tracks) {
    const { f, enter, exit, action, target } = track;
    if (enter) {
      const p = progress(enter, group, time, clocks);
      if (p < 0) {
        if (initial) pose.visible = false;
      } else {
        pose.visible = true;
        if (p < 1) pose.entry = { f, p: action ? p : (p * f.repeat) % 1 };
        else pose.entry = null;
        pose.exit = null;
      }
    }
    initial = false;
    if (action) {
      const p = progress(action, group, time, clocks);
      if (f.count) pose.number = 0;
      if (p >= 0) {
        const cycle = p === 1 ? 1 : (p * f.repeat) % 1;
        const u = ease(f.reverse ? 1 - Math.abs(2 * cycle - 1) : cycle, f.ease);
        if (f.count) pose.number = clamp(u);
        if (f.home) {
          for (const trail of pose.traces) trail.alpha *= 1 - u;
          pose.x *= 1 - u;
          pose.y *= 1 - u;
          pose.rotation *= 1 - u;
          pose.sx = mix(pose.sx, 1, u);
          pose.sy = mix(pose.sy, 1, u);
          for (const style of pose.styles) style.t *= 1 - u;
          if (p === 1 && !f.reverse) pose.styles.length = 0;
        }
        if (f.path !== "none" && (!f.to || target)) {
          const unit = page.w / f.units;
          // Targets are stable typeset anchors, unaffected by playback order.
          const path = target
            ? {
                ...f,
                dx: (target.x + target.w / 2 - l.x - l.w / 2 - pose.x) / unit,
                dy: (target.y + target.h / 2 - l.y - l.h / 2 - pose.y) / unit,
              }
            : f;
          // Keep only the parameters. Rebuild the stroke from the same clock
          // as the object so a seek or a reverse never leaves stale pixels.
          if (f.trace && u > 0) pose.traces.push({ path, unit, u, x: pose.x, y: pose.y, alpha: 1 });
          const [x, y] = offset(path, u);
          pose.x += x * unit;
          pose.y += y * unit;
          if (f.orient) {
            const [ax, ay] = offset(path, Math.max(0, u - 0.002)),
              [bx, by] = offset(path, Math.min(1, u + 0.002));
            pose.rotation = Math.atan2(by - ay, bx - ax) + (f.reverse && cycle > 0.5 && cycle < 1 ? PI : 0);
          }
        }
        switch (f.emphasis) {
          case "none":
            break;
          case "spin":
            pose.rotation += ((f.angle * PI) / 180) * u;
            break;
          case "grow":
          case "shrink": {
            const s = mix(1, f.emphasis === "grow" ? f.scale : 1 / f.scale, u);
            pose.sx *= s;
            pose.sy *= s;
            break;
          }
          case "vertical-grow":
            pose.sy *= mix(1, f.scale, u);
            break;
          default:
            pose.styles.push({ f, t: u });
        }
      }
    }
    if (exit) {
      const p = progress(exit, group, time, clocks);
      if (p >= 1) pose.visible = false;
      else if (p >= 0) pose.exit = { f, p: action || enter ? p : (p * f.repeat) % 1 };
    }
  }
  return pose;
}

// Turn any interval of a stroke into a canvas path, including disjoint strokes.
function strokePart(ctx, l, lo, hi) {
  const { points, length } = l.fx.stroke;
  ctx.beginPath();
  for (let i = 1; i < points.length; i++) {
    const [x, y, a] = points[i - 1],
      [u, v, b] = points[i];
    if (b <= a || b < lo * length || a > hi * length) continue;
    const at = (t) => [mix(x, u, t) - l.x - l.w / 2, mix(y, v, t) - l.y - l.h / 2];
    ctx.moveTo(...at(clamp((lo * length - a) / (b - a))));
    ctx.lineTo(...at(clamp((hi * length - a) / (b - a))));
  }
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.stroke();
}
const inkBuffers = new WeakMap();
function drawInk(ctx, l, image, p) {
  if (p <= 0) return;
  const { w, h } = l;
  let surface = inkBuffers.get(l);
  if (!surface) {
    surface = document.createElement("canvas");
    surface.width = w;
    surface.height = h;
    inkBuffers.set(l, surface);
  }
  const g = surface.getContext("2d");
  g.clearRect(0, 0, w, h);
  g.save();
  g.translate(w / 2, h / 2);
  g.lineWidth = l.fx.stroke.pen + 3;
  strokePart(g, l, 0, p);
  g.globalCompositeOperation = "source-in";
  g.drawImage(image, -w / 2, -h / 2);
  g.restore();
  ctx.drawImage(surface, -w / 2, -h / 2);
}
function scan(ctx, l, t, color) {
  if (t <= 0 || t >= 1) return;
  ctx.save();
  const p = t * 1.25;
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 9;
  if (l.fx.stroke?.length) {
    ctx.lineWidth = l.fx.stroke.pen + 2;
    strokePart(ctx, l, p - 0.25, p);
    ctx.strokeStyle = "white";
    ctx.lineWidth *= 0.43;
    strokePart(ctx, l, p - 0.16, p - 0.035);
  } else {
    const x = l.w * (p - 0.625);
    ctx.beginPath();
    ctx.rect(-l.w / 2, -l.h / 2, l.w, l.h);
    ctx.clip();
    ctx.fillStyle = color;
    ctx.globalAlpha *= 0.55;
    ctx.fillRect(x - l.w * 0.06, -l.h / 2, l.w * 0.12, l.h);
  }
  ctx.restore();
}
function countLabel(ctx, l, t) {
  const { from, to, decimals, color } = l.fx.count;
  const s = mix(from, to, t).toFixed(decimals);
  ctx.fillStyle = color;
  ctx.font = "600 " + l.h + "px sans-serif";
  ctx.textAlign = "center";
  const m = ctx.measureText(s);
  const sy = l.h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || l.h);
  const sx = l.w / ctx.measureText(to.toFixed(decimals)).width;
  ctx.save();
  ctx.scale(sx, sy);
  ctx.fillText(s, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  ctx.restore();
}
// Local image effects. All randomness depends on an index or the playback time.
const filters = new Set([
  "pixelate",
  "glitch",
  "chromatic",
  "liquid",
  "smoke",
  "burn",
  "origami",
  "typewriter",
  "scramble",
]);
const pixelBuffers = new WeakMap();
function filterImage(ctx, l, image, kind, t, color) {
  const { w, h } = l,
    z = 1 - t;
  ctx.save();
  ctx.translate(-w / 2, -h / 2);
  if (kind === "pixelate") {
    let tiny = pixelBuffers.get(l);
    if (!tiny) {
      tiny = document.createElement("canvas");
      pixelBuffers.set(l, tiny);
    }
    const step = 1 + z * z * Math.max(w, h) * 0.22;
    tiny.width = Math.max(1, Math.round(w / step));
    tiny.height = Math.max(1, Math.round(h / step));
    tiny.getContext("2d").drawImage(image, 0, 0, tiny.width, tiny.height);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha *= clamp(t * 4);
    ctx.drawImage(tiny, 0, 0, w, h);
  } else if (kind === "glitch" || kind === "liquid") {
    const wave = kind === "liquid",
      count = Math.min(h, wave ? 100 : 17);
    ctx.globalAlpha *= clamp(3 * t);
    for (let i = 0; i < count; i++) {
      const y = Math.round((h * i) / count),
        dh = Math.round((h * (i + 1)) / count) - y;
      const d = wave
        ? Math.sin((i / count) * 10 - t * 12) * z * 0.3
        : (rand(i + 37 * Math.floor(t * 17)) - 0.5) * z * 0.9;
      if (!wave && rand(i + Math.floor(t * 20)) < 0.25 * z) continue;
      ctx.drawImage(image, 0, y, w, dh, d * w, y, w, dh);
    }
  } else if (kind === "chromatic") {
    const alpha = ctx.globalAlpha;
    for (const [dir, c] of [
      [1, "#F3265B"],
      [-1, "#09D8EE"],
    ]) {
      ctx.globalAlpha = alpha * 0.8 * Math.sin(PI * t);
      ctx.drawImage(tint(l, c), dir * w * z * 0.22, 0);
    }
    ctx.globalAlpha = alpha * t;
    ctx.drawImage(image, 0, 0);
  } else if (kind === "smoke") {
    const alpha = ctx.globalAlpha;
    for (let i = 0; i < 6; i++) {
      ctx.globalAlpha = alpha * t * (i === 5 ? 1 : 0.35);
      ctx.filter = "blur(" + Math.min(32, z * Math.min(w, h) * 0.14) + "px)";
      ctx.drawImage(image, w * z * 0.2 * Math.sin(2 * i + 4 * t), -h * z * (i / 6));
    }
  } else if (kind === "burn") {
    const edge = [];
    for (let i = 0; i <= 100; i++) {
      const x =
        w *
        (1.32 * t - 0.16 + 0.085 * Math.cos(i * 0.23) + 0.04 * Math.sin(i * 0.85) + 0.045 * (rand(i) - 0.5));
      edge.push([x, (h * i) / 100]);
    }
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (const p of edge) ctx.lineTo(...p);
    ctx.lineTo(0, h);
    ctx.clip();
    ctx.drawImage(image, 0, 0);
    ctx.beginPath();
    for (const p of edge) ctx.lineTo(...p);
    ctx.shadowColor = "#ff6700";
    ctx.shadowBlur = 10;
    ctx.strokeStyle = "#ff9c29";
    ctx.lineWidth = Math.max(2, w * 0.035);
    ctx.stroke();
    ctx.strokeStyle = "#fff9ba";
    ctx.lineWidth *= 0.36;
    ctx.stroke();
  } else if (kind === "origami") {
    const alpha = ctx.globalAlpha;
    // Four triangular sheets hinge away from the middle.
    for (let i = 0; i < 4; i++) {
      const u = clamp(t * 1.55 - 0.18 * i),
        r = Math.sin((PI * u) / 2);
      if (!u) continue;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(w, h);
      ctx.rotate((i * PI) / 2);
      ctx.scale(1, r);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-0.504, -0.5);
      ctx.lineTo(0.504, -0.5);
      ctx.closePath();
      ctx.clip();
      ctx.rotate((-i * PI) / 2);
      ctx.globalAlpha = alpha * (0.4 + 0.6 * u);
      ctx.drawImage(image, -0.5, -0.5, 1, 1);
      ctx.restore();
    }
  } else {
    const n = Math.max(1, Math.min(100, Math.round((1.45 * w) / h))),
      part = w / n;
    const count = Math.floor(t * n);
    if (count) ctx.drawImage(image, 0, 0, count * part, h, 0, 0, count * part, h);
    ctx.fillStyle = color;
    if (kind === "typewriter") {
      const x = (n === 1 ? t : count) * part;
      if (n === 1 && t > 0) ctx.drawImage(image, 0, 0, x, h, 0, 0, x, h);
      ctx.fillRect(x, 0, Math.max(2, h * 0.065), h);
    } else {
      ctx.font = "bold " + 0.94 * h + "px monospace";
      ctx.textBaseline = "middle";
      const chars = "0123456789ABCDEFG?#+%";
      for (let i = count; i < n; i++) {
        const c = chars[Math.floor(rand(i + Math.floor(t * 24) + l.x) * chars.length)];
        ctx.fillText(c, i * part, h * 0.5, part);
      }
    }
  }
  ctx.restore();
}

function linkTransform(ctx, item, plan, group, time) {
  const [a, b] = item.ends.map((other) => {
    const pose = poseOf(plan.page, other, group, time, plan.triggerTimes);
    const { x, y, w, h } = other.layer;
    return { x: x + w / 2, y: y + h / 2, w, h, pose };
  });

  if (!a.pose.visible || !b.pose.visible) return false;
  const x = b.x - a.x,
    y = b.y - a.y,
    d = Math.hypot(x, y);
  if (d < 1) return true;
  const u = x + b.pose.x - a.pose.x,
    v = y + b.pose.y - a.pose.y;
  // Align the shaft with the moving rectangles, preserving the edge offsets.
  const distance = Math.hypot(u, v);
  const radius = (p, x, y, length, sx = 1, sy = 1) =>
    0.5 * length * Math.min((p.w * sx) / Math.abs(x), (p.h * sy) / Math.abs(y));
  if (distance < 1) return false;
  const left = radius(a, x, y, d),
    right = radius(b, x, y, d);
  const start = radius(a, u, v, distance, a.pose.sx, a.pose.sy),
    end = radius(b, u, v, distance, b.pose.sx, b.pose.sy);
  if (distance <= start + end || d <= left + right) return false;
  ctx.translate(a.x + a.pose.x, a.y + a.pose.y);
  ctx.rotate(Math.atan2(v, u));
  ctx.translate(start, 0);
  ctx.scale((distance - start - end) / (d - left - right), 1);
  ctx.translate(-left, 0);
  ctx.rotate(-Math.atan2(y, x));
  ctx.translate(-a.x, -a.y);
  return true;
}

function drawItem(ctx, plan, item, group, time) {
  const l = item.layer,
    { fx, w, h, x, y } = l;
  if (!fx) {
    ctx.drawImage(l.image, x, y);
    return;
  }
  const pose = poseOf(plan.page, item, group, time, plan.triggerTimes);
  if (!pose.visible) return;
  ctx.save();
  if (pose.traces.length) {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = "round";
    for (const { path, unit, u, x: ox, y: oy, alpha } of pose.traces) {
      if (alpha <= 0) continue;
      ctx.strokeStyle = path.color;
      ctx.lineWidth = 2.4 * unit;
      ctx.globalAlpha = clamp(alpha);
      ctx.beginPath();
      const n = Math.ceil(240 * u),
        samples = trailPoints(path);
      for (let i = 0; i <= n; i++) {
        // Spring easing can travel past the end of the sampled interval.
        const [a, b] = i === n ? offset(path, u) : (samples[i] ?? offset(path, i / 240));
        ctx.lineTo(x + w / 2 + ox + a * unit, y + h / 2 + oy + b * unit);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  if (item.ends && !linkTransform(ctx, item, plan, group, time)) {
    ctx.restore();
    return;
  }
  ctx.translate(x + w / 2 + pose.x, y + h / 2 + pose.y);
  if (item.dim) ctx.globalAlpha *= 1 - 0.69 * clamp(progress(item.dim, group, time, plan.triggerTimes));
  if (item.focus) {
    let light = 1;
    for (const { event, a, b } of item.focus) {
      const u = progress(event, group, time);
      if (u < 0) break;
      light = mix(light, fx.line >= a && fx.line <= b ? 1 : 0.27, smooth(u));
    }
    ctx.globalAlpha *= light;
  }
  ctx.rotate(pose.rotation);
  ctx.scale(pose.sx, pose.sy);
  let assembly, ink, filterFx;
  for (const [stage, exiting] of [
    [pose.entry, false],
    [pose.exit, true],
  ]) {
    if (!stage) continue;
    const { f, p } = stage,
      kind = exiting ? f.exit : f.enter;
    const v = ["bounce", "drop", "crawl", "credits"].includes(kind) ? p : clamp(ease(p, f.ease));
    const visibility = exiting ? 1 - v : v;
    if (filters.has(kind)) filterFx = { kind, visibility, color: f.color };
    else if (kind === "draw") {
      if (l.fx.stroke?.length) ink = visibility;
      else applyEntrance(ctx, "wipe", visibility, l, plan.page, f.direction, exiting);
    } else if (pieces.has(kind)) assembly = { kind, visibility };
    else applyEntrance(ctx, kind, visibility, l, plan.page, f.direction, exiting);
  }
  if (plan.triggers.has(fx.id)) plan.hits.set(fx.id, { inverse: ctx.getTransform().inverse(), w, h });
  const drawSource = (image) => {
    if (filterFx) return filterImage(ctx, l, image, filterFx.kind, filterFx.visibility, filterFx.color);
    if (ink != null) return drawInk(ctx, l, image, ink);
    if (!assembly) return ctx.drawImage(image, -w / 2, -h / 2);
    ctx.save();
    ctx.translate(-w / 2, -h / 2);
    assemble(ctx, image, assembly.kind, assembly.visibility, w, h);
    ctx.restore();
  };
  let painted = false;
  for (const { f, t } of pose.styles) {
    // Keep the cached image and select each cue's own parameters.
    if (emphasize(ctx, l, t, f, drawSource)) painted = true;
  }
  if (!painted && pose.number < 1) countLabel(ctx, l, pose.number);
  else if (!painted) drawSource(l.image);
  for (const { f, t } of pose.styles) if (f.emphasis === "scan") scan(ctx, l, t, f.color);
  ctx.restore();
}

const litCopies = new WeakMap();
function frameCamera(ctx, plan, group, time) {
  const { w, h } = plan.page;
  let zoom = 1,
    x = 0,
    y = 0;
  for (const { tracks, target } of plan.cameras) {
    const { action, f } = tracks[0];
    const p = progress(action, group, time, plan.triggerTimes);
    if (p < 0) continue;
    const t = clamp(ease(p, f.ease));
    let scale = 1,
      tx = 0,
      ty = 0;
    if (f.camera === "focus") {
      const l = target.layer,
        pose = poseOf(plan.page, target, group, time, plan.triggerTimes);
      scale = Math.max(1, Math.min(f.scale, w / (l.w * pose.sx * 1.1), h / (l.h * pose.sy * 1.1)));
      tx = Math.max(w * (1 - scale), Math.min(0, w / 2 - scale * (l.x + l.w / 2 + pose.x)));
      ty = Math.max(h * (1 - scale), Math.min(0, h / 2 - scale * (l.y + l.h / 2 + pose.y)));
    }
    x = mix(x, tx, t);
    y = mix(y, ty, t);
    zoom = mix(zoom, scale, t);
  }
  ctx.translate(x, y);
  ctx.scale(zoom, zoom);
}
export function paint(ctx, plan, group, time, omit = null) {
  ctx.save();
  ctx.scale(ctx.canvas.width / plan.page.w, ctx.canvas.height / plan.page.h);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, plan.page.w, plan.page.h);
  plan.hits.clear();
  if (plan.cameras.length) frameCamera(ctx, plan, group, time);
  const lights = [];
  for (const item of plan.items)
    if (!omit?.has(item.layer)) {
      drawItem(ctx, plan, item, group, time);
      if (item.tracks.some((track) => track.f.emphasis === "spotlight")) {
        const { x, y, w, h } = item.layer;
        const p = poseOf(plan.page, item, group, time, plan.triggerTimes);
        for (const { f, t } of p.styles)
          if (p.visible && f.emphasis === "spotlight" && t > 0 && t < 1) {
            lights.push({
              x: x + w / 2 + p.x,
              y: y + h / 2 + p.y,
              w: w * p.sx,
              h: h * p.sy,
              angle: p.rotation,
              strength: smooth(clamp(Math.min(t, 1 - t) * 5)),
            });
          }
      }
    }
  if (lights.length) {
    ctx.beginPath();
    for (const light of lights) {
      ctx.save();
      ctx.translate(light.x, light.y);
      ctx.rotate(light.angle);
      const pad = plan.page.w * 0.014;
      ctx.roundRect(-light.w / 2 - pad, -light.h / 2 - pad, light.w + 2 * pad, light.h + 2 * pad, pad * 0.7);
      ctx.restore();
    }
    // Repaint the lit region from an unshaded copy. Overlapping lights stay lit.
    let copy = litCopies.get(ctx.canvas);
    if (!copy || copy.width !== ctx.canvas.width || copy.height !== ctx.canvas.height) {
      copy = document.createElement("canvas");
      copy.width = ctx.canvas.width;
      copy.height = ctx.canvas.height;
      litCopies.set(ctx.canvas, copy);
    }
    copy.getContext("2d").drawImage(ctx.canvas, 0, 0);
    ctx.fillStyle = "rgba(3,12,20," + 0.68 * Math.max(...lights.map((l) => l.strength)) + ")";
    ctx.fillRect(0, 0, plan.page.w, plan.page.h);
    ctx.clip();
    ctx.resetTransform();
    ctx.drawImage(copy, 0, 0);
  }
  ctx.restore();
}

// Morph matches explicit user IDs. Unmatched content dissolves, each matched
// pair translates and scales independently, with its own cross-fade.
// Repeated operators are matched by neighbor context, then by distance.
// The labels are opaque TeX identities, not parsed mathematical semantics.
function mathKey(l) {
  const id = l?.fx?.id;
  return id?.startsWith("math.") ? id.slice(0, id.lastIndexOf(".")) : null;
}
export function matchTerms(oldTerms, newTerms) {
  const edges = [];
  for (const [i, l] of oldTerms.entries())
    for (const [j, r] of newTerms.entries()) {
      if (mathKey(l) !== mathKey(r)) continue;
      let score = 0;
      for (const delta of [-1, 1, -2, 2]) {
        const k = mathKey(oldTerms[i + delta]);
        if (k && k === mathKey(newTerms[j + delta])) score += 3 - Math.abs(delta);
      }
      const distance = Math.abs((i + 0.5) / oldTerms.length - (j + 0.5) / newTerms.length);
      edges.push({ i, j, rank: score - distance });
    }
  const pairs = [],
    usedOld = new Set(),
    usedNew = new Set();
  for (const { i, j } of edges.sort((a, b) => b.rank - a.rank)) {
    if (usedOld.has(i) || usedNew.has(j)) continue;
    usedOld.add(i);
    usedNew.add(j);
    pairs.push([oldTerms[i], newTerms[j]]);
  }
  // A repeated factor may fan out from, or collapse into, a single copy.
  // Never clone an operator merely because it occurs more than once.
  for (const { i, j } of edges) {
    if (!oldTerms[i].fx.factor || !newTerms[j].fx.factor || (usedOld.has(i) && usedNew.has(j))) continue;
    usedOld.add(i);
    usedNew.add(j);
    pairs.push([oldTerms[i], newTerms[j]]);
  }
  return pairs;
}
function makeMorph(oldPlan, nextPlan, w, h) {
  const oldById = new Map(),
    pairs = [],
    omit = new Set();
  const math = (plan) => plan.items.map((i) => i.layer).filter(mathKey);
  const before = math(oldPlan),
    after = math(nextPlan);
  for (const item of oldPlan.items) {
    const l = item.layer;
    if (!l.fx?.id || mathKey(l)) continue;
    const pose = poseOf(oldPlan.page, item, oldPlan.groups.length - 1, Infinity, oldPlan.triggerTimes);
    if (pose.visible) oldById.set(l.fx.id, { l, pose });
  }
  for (const { layer: l } of nextPlan.items) {
    const prev = oldById.get(l.fx?.id);
    if (!prev) continue;
    const { l: src, pose } = prev;
    // A morph starts at the final position of the preceding cue.
    const from = {
      ...src,
      x: src.x + pose.x + ((1 - pose.sx) * src.w) / 2,
      y: src.y + pose.y + ((1 - pose.sy) * src.h) / 2,
      w: src.w * pose.sx,
      h: src.h * pose.sy,
      rotation: pose.rotation % TAU,
    };
    pairs.push([from, l]);
    omit.add(src);
    omit.add(l);
    oldById.delete(l.fx.id);
  }
  const terms = matchTerms(before, after);
  for (const [l, r] of terms) {
    const dx = r.x + r.w / 2 - l.x - l.w / 2;
    const crosses = terms.some(([a, b]) => (a.x - l.x) * (b.x - r.x) < 0);
    pairs.push([l, r, crosses ? -Math.sign(dx) * Math.min(h * 0.16, Math.abs(dx) * 0.52) : 0]);
  }
  for (const l of [...before, ...after]) omit.add(l);
  const lost = before.filter((l) => !terms.some(([a]) => l === a));
  const added = after.filter((l) => !terms.some(([, b]) => l === b));

  const a = snapshot(oldPlan, w, h, true, omit),
    b = snapshot(nextPlan, w, h, false, omit);
  const buffer = document.createElement("canvas");
  buffer.width = w;
  buffer.height = h;
  const blend = buffer.getContext("2d");
  return (ctx, t) => {
    ctx.drawImage(a, 0, 0);
    ctx.globalAlpha = t;
    ctx.drawImage(b, 0, 0);
    ctx.globalAlpha = 1;
    function fadeTerms(layers, page, alpha) {
      if (!alpha) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.scale(w / page.w, h / page.h);
      for (const l of layers) ctx.drawImage(l.image, l.x, l.y);
      ctx.restore();
    }
    fadeTerms(lost, oldPlan.page, clamp(1 - 2.5 * t));
    fadeTerms(added, nextPlan.page, clamp(2.5 * t - 1.5));
    for (const [from, to, lift = 0] of pairs) {
      const box = ["x", "y", "w", "h"].map((k) => {
        const horizontal = k === "x" || k === "w";
        const dim = horizontal ? "w" : "h";
        return mix(from[k] / oldPlan.page[dim], to[k] / nextPlan.page[dim], t) * (horizontal ? w : h);
      });
      box[1] += lift * Math.sin(Math.PI * t);
      ctx.save();
      if (from.rotation) {
        const x = box[0] + box[2] / 2,
          y = box[1] + box[3] / 2;
        ctx.translate(x, y);
        ctx.rotate(from.rotation * (1 - t));
        ctx.translate(-x, -y);
      }
      if (from.image === to.image || (from.src && from.src === to.src)) ctx.drawImage(from.image, ...box);
      else {
        // Add premultiplied colors on a transparent surface. Two source-over
        // passes on the slide itself would leak the background at mid-morph.
        const left = Math.floor(box[0]) - 1,
          top = Math.floor(box[1]) - 1;
        const bw = Math.ceil(box[2]) + 3,
          bh = Math.ceil(box[3]) + 3;
        blend.clearRect(left, top, bw, bh);
        blend.globalCompositeOperation = "lighter";
        blend.globalAlpha = 1 - t;
        blend.drawImage(from.image, ...box);
        blend.globalAlpha = t;
        blend.drawImage(to.image, ...box);
        ctx.drawImage(buffer, left, top, bw, bh, left, top, bw, bh);
      }
      ctx.restore();
    }
  };
}

function snapshot(plan, w, h, end = false, omit = null) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), plan, end ? plan.groups.length - 1 : 0, end ? Infinity : 0, omit);
  return c;
}

// Perspective projection of narrow strips along a rotating page. The same
// projected shared edge drives both faces, so the cube never opens a gap.
function cube(ctx, a, b, t, w, h, dx, dy) {
  const vertical = dy !== 0,
    span = vertical ? h : w,
    cross = vertical ? w : h;
  const theta = (t * PI) / 2,
    sign = dx || dy;
  const project = (u, z) => {
    const depth = u * Math.sin(theta) + z * Math.cos(theta);
    const scale = 3.5 / (3.5 + (Math.sin(theta) + Math.cos(theta)) / 2 - depth);
    return [span * (0.5 + sign * (z * Math.sin(theta) - u * Math.cos(theta)) * scale), scale];
  };
  function face(img, fn) {
    for (let i = 0; i < 120; i++) {
      const l = i / 120,
        r = (i + 1) / 120;
      const [start, k] = fn(l),
        [end] = fn(r);
      const d = Math.min(start, end),
        len = Math.abs(end - start) + 1,
        pad = (cross * (1 - k)) / 2;
      if (vertical) ctx.drawImage(img, 0, l * h, w, h / 120, pad, d, w * k, len);
      else ctx.drawImage(img, l * w, 0, w / 120, h, d, pad, len, h * k);
    }
  }
  face(a, (u) => project(sign * (0.5 - u), 0.5));
  face(b, (u) => project(0.5, sign * (u - 0.5)));
}

// Project each slat separately. The folding face changes at edge-on.
function panels(ctx, a, b, kind, t, w, h) {
  const flap = kind === "split-flap";
  const count = flap ? 5 : 9;
  for (let i = 0; i < count; i++) {
    const x = Math.round((i * w) / count),
      width = Math.round(((i + 1) * w) / count) - x;
    const u = clamp(t * 1.32 - (0.32 * i) / (count - 1));
    if (u === 0 || u === 1) {
      ctx.drawImage(u ? b : a, x, 0, width, h, x, 0, width, h);
      continue;
    }
    if (flap) {
      const mid = Math.floor(h / 2);
      ctx.drawImage(b, x, 0, width, mid, x, 0, width, mid);
      ctx.drawImage(a, x, mid, width, h - mid, x, mid, width, h - mid);
      const top = u < 0.5,
        r = Math.abs(Math.cos(PI * u)),
        len = r * (top ? mid : h - mid);
      const y = top ? mid - len : mid;
      if (len > 0) {
        ctx.drawImage(top ? a : b, x, top ? 0 : mid, width, top ? mid : h - mid, x, y, width, len);
        ctx.fillStyle = "rgba(0,0,0," + 0.55 * (1 - r) + ")";
        ctx.fillRect(x, y, width, len);
      }
      ctx.fillStyle = "rgba(0,0,0," + 0.65 * Math.sin(PI * u) + ")";
      ctx.fillRect(x, mid - h * 0.003, width, h * 0.006);
    } else {
      // Two faces share a traveling ridge, with opposing light falloff.
      const p = (1 - Math.cos(PI * u)) / 2,
        edge = width * p;
      const shade = 0.58 * Math.sin(PI * u);
      ctx.drawImage(b, x, 0, width, h, x, 0, edge, h);
      ctx.drawImage(a, x, 0, width, h, x + edge, 0, width - edge, h);
      ctx.fillStyle = "rgba(0,0,0," + shade * (1 - p) + ")";
      ctx.fillRect(x, 0, edge, h);
      ctx.fillStyle = "rgba(0,0,0," + shade * p + ")";
      ctx.fillRect(x + edge, 0, width - edge, h);
    }
  }
}

// Integrate a half-frame shutter without redrawing 32 full-size snapshots.
// A wipe exposes each pixel for a fraction of the shutter. A push moves
// both pages as one strip. Its mip levels shrink along the travel axis only.
function liveSweep(a, b, fx) {
  const [dx, dy] = vector(fx.direction);
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null;
  const w = a.width, h = a.height, span = dx ? w : h;
  if (fx.type === "wipe") {
    return (ctx, t, width) => {
      const x = (dx < 0 ? 1 - t : t) * w, y = (dy < 0 ? 1 - t : t) * h;
      const u = dx * width / 2, v = dy * width / 2;
      const edge = ctx.createLinearGradient(x - u, y - v, x + u, y + v);
      edge.addColorStop(0, "#000");
      edge.addColorStop(1, "#0000");
      ctx.save();
      ctx.drawImage(a, 0, 0);
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "destination-over";
      ctx.drawImage(b, 0, 0);
      ctx.restore();
    };
  }
  if (fx.type !== "push" || span > 4096) return null;
  const levels = [];
  const sw = dx ? 2 * w : w, sh = dy ? 2 * h : h;
  function level(n) {
    if (levels[n]) return levels[n];
    const c = document.createElement("canvas");
    c.width = Math.ceil(sw / (dx ? 2 ** n : 1));
    c.height = Math.ceil(sh / (dy ? 2 ** n : 1));
    const g = c.getContext("2d");
    if (n) g.drawImage(level(n - 1), 0, 0, c.width, c.height);
    else {
      g.drawImage(a, dx > 0 ? w : 0, dy > 0 ? h : 0);
      g.drawImage(b, dx < 0 ? w : 0, dy < 0 ? h : 0);
    }
    return levels[n] = c;
  }
  return (ctx, t, width) => {
    const pos = (dx + dy > 0 ? 1 - t : t) * span;
    const lod = Math.min(5, Math.max(0, Math.log2(width / 3)));
    const lo = Math.floor(lod), f = lod - lo;
    // Three overlapping samples approximate the box exposure. Interpolate
    // adjacent resolutions so changing velocity never snaps between them.
    ctx.save();
    let weight = 0;
    for (const n of [lo, lo + 1]) {
      const add = n === lo ? 1 - f : f;
      if (!add) continue;
      const image = level(n);
      for (const offset of [-1, 0, 1]) {
        const at = Math.min(span, Math.max(0, pos + offset * width / 3));
        weight += add;
        ctx.globalAlpha = add / weight;
        ctx.drawImage(image, dx ? -at : 0, dy ? -at : 0, sw, sh);
      }
    }
    ctx.restore();
  };
}

export function transition(ctx, a, b, fx, progress, morph) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height;
  const t = smooth(clamp(progress)),
    z = 1 - t;
  if (t <= 0 || t >= 1) {
    ctx.drawImage(t <= 0 ? a : b, 0, 0);
    return;
  }
  const [dx, dy] = vector(fx.direction);
  const tx = dx * w,
    ty = dy * h;
  let kind = fx.type;
  if (kind === "random")
    kind = ["wipe", "push", "flip", "circle", "dissolve"][Math.floor(rand(b.width + fx.duration) * 5)];
  ctx.save();
  ctx.fillStyle = "#111519";
  ctx.fillRect(0, 0, w, h);
  const center = (img, x, y, sx, sy = sx, angle = 0) => {
    ctx.save();
    ctx.translate(w / 2 + x, h / 2 + y);
    ctx.rotate(angle);
    ctx.scale(sx, sy);
    ctx.drawImage(img, -w / 2, -h / 2);
    ctx.restore();
  };
  const fade = () => {
    ctx.drawImage(a, 0, 0);
    ctx.globalAlpha = t;
    ctx.drawImage(b, 0, 0);
  };
  switch (kind) {
    case "confetti":
    case "sand":
    case "accordion":
      ctx.drawImage(a, 0, 0);
      assemble(ctx, b, kind, t, w, h);
      break;
    case "split-flap":
    case "prism":
      panels(ctx, a, b, kind, t, w, h);
      break;
    case "filmstrip": {
      const zoom = 1 - 0.21 * Math.sin(PI * t),
        gap = h * 0.06;
      const shift = (h + gap) * smooth(clamp((progress - 0.12) / 0.76));
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2, -h / 2 + shift);
      ctx.drawImage(a, 0, 0);
      ctx.drawImage(b, 0, -h - gap);
      ctx.fillStyle = "#f2eddf";
      for (let j = -24; j < 16; j++)
        for (const x of [-0.035 * w, 1.014 * w]) {
          ctx.beginPath();
          ctx.roundRect(x, (j * h) / 12, 0.021 * w, 0.048 * h, w * 0.004);
          ctx.fill();
        }
      break;
    }
    case "cut":
      ctx.drawImage(b, 0, 0);
      break;
    case "fade":
      fade();
      break;
    case "morph":
      if (morph) morph(ctx, t);
      else fade();
      break;
    case "fade-black":
    case "flash":
      ctx.fillStyle = kind === "flash" ? "white" : "black";
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = Math.abs(1 - 2 * t);
      ctx.drawImage(t < 0.5 ? a : b, 0, 0);
      break;
    case "push":
    case "pan":
      ctx.drawImage(a, tx * t, ty * t);
      ctx.drawImage(b, -tx * z, -ty * z);
      if (kind === "pan") {
        ctx.fillStyle = "rgba(10,23,30," + 0.3 * Math.sin(PI * t) + ")";
        ctx.fillRect(0, 0, w, h);
      }
      break;
    case "cover":
    case "fly":
      ctx.drawImage(a, 0, 0);
      center(b, -tx * z, -ty * z, kind === "fly" ? 0.7 + 0.3 * t : 1);
      break;
    case "uncover":
    case "reveal":
      center(b, 0, 0, kind === "reveal" ? 0.8 + 0.2 * t : 1);
      ctx.drawImage(a, tx * t, ty * t);
      break;
    case "zoom":
    case "fall":
    case "rotate":
    case "vortex":
      if (kind === "fall") {
        ctx.drawImage(b, 0, 0);
        center(a, 0, h * t * 1.4, 1, 1, t * 0.45);
        break;
      }
      center(a, 0, 0, 1 + 0.5 * t);
      ctx.globalAlpha = t;
      center(
        b,
        0,
        0,
        0.35 + 0.65 * t,
        0.35 + 0.65 * t,
        kind === "zoom" ? 0 : kind === "rotate" ? (-z * PI) / 2 : -z * TAU,
      );
      break;
    case "flip": {
      const v = Math.abs(Math.cos(t * PI));
      center(t < 0.5 ? a : b, 0, 0, dx ? v : 1, dy ? v : 1);
      break;
    }
    case "cube":
      cube(ctx, a, b, t, w, h, dx, dy);
      break;
    case "switch":
    case "gallery": {
      const s = Math.sin(PI * t),
        d = kind === "switch" ? 0.58 * s : t;
      const old = () => center(a, tx * d, ty * d, 1 - s * 0.28);
      const dest = () =>
        center(b, -tx * (kind === "switch" ? d : z), -ty * (kind === "switch" ? d : z), 1 - s * 0.28);
      if (t < 0.5) {
        dest();
        old();
      } else {
        old();
        dest();
      }
      break;
    }
    case "curtain":
    case "doors":
      ctx.drawImage(b, 0, 0);
      for (let i = 0; i < 2; i++) {
        const x = i ? w - (w * z) / 2 : 0;
        ctx.drawImage(a, (i * w) / 2, 0, w / 2, h, x, 0, (w * z) / 2, h);
        if (kind === "curtain") {
          for (let k = 0; k < 15; k++) {
            const g = ctx.createLinearGradient(x + (k * w * z) / 30, 0, x + ((k + 1) * w * z) / 30, 0);
            g.addColorStop(0, "rgba(0,0,0,0)");
            g.addColorStop(0.5, "rgba(0,0,0," + t * 0.65 + ")");
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g;
            ctx.fillRect(x + (k * w * z) / 30, 0, (w * z) / 30, h);
          }
        }
      }
      break;
    case "shred":
    case "fracture": {
      ctx.drawImage(b, 0, 0);
      const n = kind === "shred" ? 46 : 12,
        m = kind === "shred" ? 1 : 7;
      for (let i = 0; i < n * m; i++) {
        const x = ((i % n) * w) / n,
          y = (Math.floor(i / n) * h) / m,
          p = clamp(t * 1.6 - rand(i) * 0.6);
        ctx.save();
        ctx.translate(x + w / (2 * n), y + h / (2 * m) + p * p * h * 1.2);
        ctx.rotate((rand(i + 1) - 0.5) * p * 2);
        ctx.globalAlpha = 1 - p;
        ctx.drawImage(a, x, y, w / n, h / m, -w / (2 * n), -h / (2 * m), w / n + 1, h / m + 1);
        ctx.restore();
      }
      break;
    }
    case "ripple": {
      ctx.drawImage(a, 0, 0);
      ctx.globalAlpha = t;
      for (let y = 0; y < h; y += 3) {
        const delta = Math.sin((y / h) * 10 * PI - TAU * t) * w * 0.025 * Math.sin(PI * t);
        ctx.drawImage(b, 0, y, w, 3, delta, y, w, 3);
      }
      break;
    }
    case "page-curl": {
      ctx.drawImage(b, 0, 0);
      const x = w * z;
      ctx.drawImage(a, 0, 0, x, h, 0, 0, x, h);
      const d = w * 0.14 * Math.sin(PI * t);
      const g = ctx.createLinearGradient(x - d, 0, x + d * 0.5, 0);
      g.addColorStop(0, "#8880");
      g.addColorStop(0.46, "#ddd");
      g.addColorStop(0.65, "#fff");
      g.addColorStop(0.68, "#1117");
      g.addColorStop(1, "#1110");
      ctx.fillStyle = g;
      ctx.fillRect(x - d, 0, d * 1.5, h);
      break;
    }
    default:
      ctx.drawImage(a, 0, 0);
      mask(ctx, kind, t, w, h, fx.direction);
      ctx.drawImage(b, 0, 0);
  }
  ctx.restore();
}

export async function preparePage(page) {
  const layers = await Promise.all(
    page.layers.map(async (layer) => {
      if (layer.image) return layer;
      if (!layer.src.startsWith("data:image/png;base64,")) throw new Error("Expected PNG layer");
      const image = new Image();
      image.src = layer.src;
      await image.decode();
      return { ...layer, image };
    }),
  );
  return { ...page, layers };
}

// Public interface for an embedded viewer. No keyboard handlers are installed
// here. The host owns shortcuts, page selection, and presenter synchronization.
export function createPlayer(canvas, pages, options = {}) {
  if (!pages.length) throw new Error("Empty slide deck");
  const ctx = canvas.getContext("2d");
  let index = 0,
    group = 0,
    plan,
    elapsed = 0,
    duration = 0,
    change = 0,
    drawTransition = null,
    sample = null;
  let reduced = options.reducedMotion ?? false,
    speed = 1,
    paused = false,
    job = null,
    last = null;
  const active = new Map();
  const running = () => elapsed < duration || active.size > 0 || plan.triggerTimes.live;
  const state = () => ({
    index,
    group,
    groups: plan.groups.length,
    playing: running() && !paused,
    looping: plan.triggerTimes.live && elapsed >= duration,
    paused,
    time: elapsed,
    duration,
    speed,
    transition: plan.page.transition,
    transitionSeconds: change,
    triggers: [...plan.triggers.keys()],
    activated: [...plan.triggerTimes.keys()],
    atEnd: index === pages.length - 1 && group === plan.groups.length - 1,
  });
  const notify = () => options.onChange?.(state());
  function cancel() {
    if (job !== null) cancelAnimationFrame(job);
    job = last = null;
  }
  function draw(dt = 0) {
    // Scrubbing, recording and stopped frames always use the exact pose.
    // Cap exposure even if a frame was missed, so a stall cannot amplify blur.
    const shutter = dt && !reduced && options.liveMotion?.() ? Math.min(dt / 2, speed / 120) : 0;
    const moving = elapsed < change;
    const render = (dest, time) => moving ? drawTransition(dest, time / change, shutter)
      : paint(dest, plan, group, time - change);
    const offset = shutter / 3;
    if (offset && elapsed - offset > (moving ? 0 : change) && elapsed + offset < (moving ? change : duration)
        && (moving ? plan.page.transition.type === "morph" : !active.size)) {
      if (!sample || sample.canvas.width !== canvas.width || sample.canvas.height !== canvas.height) {
        const buffer = document.createElement("canvas");
        buffer.width = canvas.width;
        buffer.height = canvas.height;
        sample = buffer.getContext("2d");
      }
      render(ctx, elapsed - offset);
      render(sample, elapsed + offset);
      ctx.globalAlpha = 0.5;
      ctx.drawImage(sample.canvas, 0, 0);
      ctx.globalAlpha = 1;
      // Sample the displayed time last so the hit boxes use the central pose.
      render(sample, elapsed);
      ctx.globalAlpha = 1 / 3;
      ctx.drawImage(sample.canvas, 0, 0);
      ctx.globalAlpha = 1;
    } else render(ctx, elapsed);
    options.onTime?.(Math.min(elapsed, duration), duration);
  }
  function tick(now) {
    job = null;
    const dt = last === null ? 0 : Math.max(0, (now - last) / 1000) * speed;
    last = now;
    const wasPlaying = elapsed < duration;
    elapsed = plan.triggerTimes.live ? elapsed + dt : Math.min(duration, elapsed + dt);
    let changed = wasPlaying && elapsed >= duration;
    for (const [id, dir] of active) {
      const limit = plan.triggers.get(id).duration,
        t = plan.triggerTimes.get(id) + dir * dt;
      if (dir < 0 && t <= 0) {
        plan.triggerTimes.delete(id);
        active.delete(id);
        changed = true;
      } else if (dir > 0 && t >= limit) {
        plan.triggerTimes.set(id, limit);
        active.delete(id);
        changed = true;
      } else plan.triggerTimes.set(id, t);
    }
    draw(dt);
    if (running()) job = requestAnimationFrame(tick);
    if (changed || !running()) notify();
  }
  function update() {
    cancel();
    draw();
    if (!paused && running()) job = requestAnimationFrame(tick);
    notify();
  }
  function finish() {
    plan.triggerTimes.live = false;
    elapsed = duration;
    paused = false;
    for (const [id, dir] of active) {
      if (dir < 0) plan.triggerTimes.delete(id);
      else plan.triggerTimes.set(id, plan.triggers.get(id).duration);
    }
    active.clear();
    update();
  }
  function begin(g, old = null, end = false, time = null) {
    group = g;
    change = 0;
    drawTransition = null;
    const fx = plan.page.transition;
    if (old && fx && fx.type !== "cut" && !reduced) {
      change = fx.duration;
      const { width: w, height: h } = canvas;
      const a = snapshot(old, w, h, true),
        b = snapshot(plan, w, h);
      const morph = fx.type === "morph" ? makeMorph(old, plan, w, h) : null;
      const sweep = options.liveMotion && liveSweep(a, b, fx);
      drawTransition = (dest, p, shutter) => {
        if (sweep && shutter) {
          const span = vector(fx.direction)[0] ? w : h;
          const width = 6 * p * (1 - p) * span * shutter / change;
          if (width > 1) return sweep(dest, smooth(p), width);
        }
        transition(dest, a, b, fx, p, morph);
      };
    }
    duration = change + plan.groups[g];
    plan.triggerTimes.live =
      !end && !reduced && time === null && plan.events.some((e) => e.group === g && e.loop);
    elapsed = end || reduced ? duration : Math.min(duration, Math.max(0, time ?? 0));
    paused = time !== null && elapsed < duration;
    update();
  }
  function load(i) {
    active.clear();
    index = i;
    plan = timeline(pages[i], pages[i - 1]);
    if (canvas.width !== plan.page.w) canvas.width = plan.page.w;
    if (canvas.height !== plan.page.h) canvas.height = plan.page.h;
  }
  function show(i, animate = false, end = false) {
    if (!Number.isInteger(i) || !pages[i]) return false;
    const old = plan;
    load(i);
    begin(end ? plan.groups.length - 1 : 0, animate && !end ? old : null, end);
    return true;
  }
  function next() {
    if (plan.triggerTimes.live) {
      finish();
      if (group + 1 === plan.groups.length && !pages[index + 1]) return true;
    }
    if (running()) {
      finish();
      return true;
    }
    if (group + 1 < plan.groups.length) {
      begin(group + 1);
      return true;
    }
    return show(index + 1, true);
  }
  function back() {
    if (group > 0) {
      active.clear();
      plan.triggerTimes.clear();
      begin(group - 1, null, true);
      return true;
    }
    if (!index) return false;
    return show(index - 1, false, true);
  }
  function seek(i, g = 0, time = Infinity) {
    if (!Number.isInteger(i) || !pages[i]) return;
    load(i);
    begin(Math.max(0, Math.min(plan.groups.length - 1, Math.trunc(g) || 0)), null, false, time);
  }
  function replay() {
    active.clear();
    plan.triggerTimes.clear();
    begin(group, index > 0 && group === 0 ? timeline(pages[index - 1], pages[index - 2]) : null);
  }
  function trigger(id) {
    const ch = plan.triggers.get(id);
    if (!ch || elapsed < change) return false;
    const reverse = ch.toggle && plan.triggerTimes.has(id) && active.get(id) !== -1;
    if (reduced || !ch.duration) {
      if (reverse) plan.triggerTimes.delete(id);
      else plan.triggerTimes.set(id, ch.duration);
    } else {
      if (!ch.toggle || !plan.triggerTimes.has(id)) plan.triggerTimes.set(id, 0);
      active.set(id, reverse ? -1 : 1);
    }
    paused = false;
    update();
    return true;
  }
  function hitTest(x, y) {
    if (elapsed < change) return null;
    // Coordinates are in canvas backing pixels, including on Retina displays.
    for (const [id, box] of [...plan.hits].reverse()) {
      const p = box.inverse.transformPoint({ x, y });
      if (Math.abs(p.x) <= box.w / 2 + 4 && Math.abs(p.y) <= box.h / 2 + 4) return id;
    }
    return null;
  }
  function scrub(seconds) {
    if (!Number.isFinite(seconds)) return;
    plan.triggerTimes.live = false;
    elapsed = Math.max(0, Math.min(duration, seconds));
    paused = running();
    update();
  }
  function pause() {
    if (running()) {
      paused = true;
      cancel();
      notify();
    }
  }
  function resume() {
    if (paused) {
      paused = false;
      update();
    }
  }
  // A second presentation window may join mid-build. Transfer only clocks
  // and trigger IDs, never canvas pixels or PDF data.
  function capture() {
    return {
      group, elapsed, change, live: !!plan.triggerTimes.live,
      triggers: [...plan.triggerTimes].map(([id, time]) => [id, time, active.get(id) ?? 0]),
    };
  }
  function restore(snapshot, lag = 0) {
    const g = snapshot?.group;
    if (!Number.isInteger(g) || g < 0 || g >= plan.groups.length || !Number.isFinite(snapshot.elapsed)) return;
    active.clear();
    plan.triggerTimes.clear();
    // Keep the receiver's own transition if both screens are entering the same slide.
    if (group !== g || !snapshot.change) {
      group = g;
      change = 0;
      drawTransition = null;
    }
    duration = change + plan.groups[group];
    plan.triggerTimes.live = !reduced && !!snapshot.live;
    const t = Math.max(0, snapshot.elapsed - (snapshot.change || 0) + change + lag);
    elapsed = reduced ? duration : plan.triggerTimes.live ? t : Math.min(duration, t);
    for (const [id, time, dir] of snapshot.triggers) {
      const channel = plan.triggers.get(id);
      if (!channel) continue;
      const limit = channel.duration;
      const at = reduced ? (dir < 0 ? 0 : limit) : Math.max(0, Math.min(limit, time + dir * lag));
      if (dir < 0 && at === 0) continue;
      plan.triggerTimes.set(id, at);
      if ((dir < 0 && at > 0) || (dir > 0 && at < limit)) active.set(id, dir);
    }
    paused = false;
    update();
  }
  show(options.initialIndex ?? 0, false, options.initialEnd ?? false);
  return {
    capture,
    restore,
    next,
    back,
    show,
    replay,
    state,
    seek,
    scrub,
    pause,
    resume,
    trigger,
    hitTest,
    finish,
    destroy: cancel,
    inspect: () => ({
      events: plan.events.map((e) => ({ ...e })),
      groups: [...plan.groups],
      warnings: [...plan.warnings],
    }),
    setSpeed(value) {
      if (Number.isFinite(value)) {
        speed = Math.max(0.1, Math.min(8, value));
        notify();
      }
    },
    reduce(value) {
      reduced = value;
      if (value) finish();
    },
  };
}
