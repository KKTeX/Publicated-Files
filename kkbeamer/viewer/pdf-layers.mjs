// PDF.js 5.6+ adapter. Keeps the PDF as the source of truth. No PDF script runs.
// Each layer is a tightly cropped transparent PNG in viewport pixel coordinates.
const num = (value, min, max) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max) throw new RangeError("Invalid KKB1 number");
  return n;
};

function readTag(fx, type, a) {
  switch (type) {
    case "id":
      fx.id = a[0];
      fx.frame = a[1];
      fx.key = a[1] + ":" + (a[0] || "@" + a[2]);
      fx.part = num(a[3] ?? 0, 0, 1e6);
      break;
    case "fx":
      [fx.enter, fx.emphasis, fx.path, fx.exit, fx.direction] = a;
      break;
    case "time":
      [fx.start, fx.exitStart] = a;
      fx.duration = num(a[2], 0.001, 3600);
      fx.delay = num(a[3], 0, 1e6);
      fx.hold = num(a[4], 0, 3600);
      fx.repeat = num(a[5], 1, 99);
      fx.reverse = a[6] === "true";
      fx.ease = a[7];
      break;
    case "arg":
      fx.dx = num(a[0], -10000, 10000);
      fx.dy = num(a[1], -10000, 10000);
      fx.scale = num(a[2], 0.01, 100);
      fx.angle = num(a[3], -36000, 36000);
      fx.color = "#" + (/^[a-f0-9]{6}$/i.test(a[4]) ? a[4] : "F29B32");
      fx.units = num(a[5], 0.0001, 1e8);
      break;
    case "pt":
      fx.route.push([num(a[0], -9999, 9999), num(a[1], -9999, 9999)]);
      break;
    case "move":
      fx.to = a[0];
      fx.home = a[1] === "true";
      fx.orient = a[2] === "true";
      fx.smooth = a[3] === "true";
      fx.trace = a[4] === "true";
      break;
    case "loop":
      fx.loop = true;
      break;
    case "dim":
      fx.dim = true;
      break;
    case "link":
      fx.link = a;
      break;
    case "batch":
      fx.batch = a[0];
      fx.rank = num(a[1], 1, 100000);
      fx.stagger = num(a[2], 0, 60);
      break;
    case "count":
      fx.count = { from: num(a[0], -1e9, 1e9), to: num(a[1], -1e9, 1e9), decimals: num(a[2], 0, 5) };
      break;
    case "focus":
      if (!/^\d+(-\d+)?(\.\d+(-\d+)?)*$/.test(a[0])) throw Error("Invalid line range");
      fx.focus = a[0].split(".");
      break;
    case "factor":
      fx.factor = true;
      break;
    case "camera":
      fx.camera = a[0];
      break;
    case "on":
      fx.trigger = a[0];
      break;
  }
}

// PDF.js packs paths as move, line, cubic, quadratic and close commands.
// Record arc length in viewport pixels before PDF.js converts them to Path2D.
function readStroke(fx, data, matrix, width) {
  if (!ArrayBuffer.isView(data)) return;
  const pen = width * Math.max(Math.hypot(matrix.a, matrix.b), Math.hypot(matrix.c, matrix.d));
  const line = (fx.stroke ||= { points: [], length: 0, pen: 0 });
  line.pen = Math.max(line.pen, pen);
  let first,
    last,
    i = 0;
  const point = () => matrix.transformPoint({ x: data[i++], y: data[i++] });
  function add(p, move = false) {
    if (!p || !Number.isFinite(p.x + p.y) || line.points.length >= 60000) throw Error("Invalid vector path");
    if (move) first = p;
    else line.length += Math.hypot(p.x - last.x, p.y - last.y);
    line.points.push([p.x, p.y, line.length]);
    last = p;
  }
  while (i < data.length) {
    const op = data[i++];
    if (op === 0) add(point(), true);
    else if (op === 1) add(point());
    else if (op === 4) add(first);
    else if (op === 2 || op === 3) {
      const a = last,
        b = point(),
        c = point(),
        d = op === 2 ? point() : null;
      const count = Math.max(
        6,
        Math.min(
          96,
          Math.ceil(
            (Math.hypot(a.x - b.x, a.y - b.y) +
              Math.hypot(b.x - c.x, b.y - c.y) +
              (d ? Math.hypot(c.x - d.x, c.y - d.y) : 0)) /
              4,
          ),
        ),
      );
      for (let j = 1; j <= count; j++) {
        const t = j / count,
          z = 1 - t;
        const coord = (k) =>
          d
            ? z ** 3 * a[k] + 3 * z * z * t * b[k] + 3 * z * t * t * c[k] + t ** 3 * d[k]
            : z * z * a[k] + 2 * z * t * b[k] + t * t * c[k];
        add({ x: coord("x"), y: coord("y") });
      }
    } else throw Error("Unsupported vector path");
  }
}

// Keep graphics state, clipping, text matrices, dependencies and marked-content
// stacks intact. Suppress only paint operations from the other layers.
function partition({ fnArray, argsArray }, ops, viewport) {
  const states = [];
  let matrix = new DOMMatrix(viewport.transform),
    width = 1;
  const paint = new Set(
    Object.entries(ops)
      .filter(([k]) =>
        /^(show|nextLineShow|paint(?!Form)|shadingFill|constructPath|stroke|fill|eoFill|closeStroke)/.test(k),
      )
      .map(([, v]) => v),
  );
  const owner = new Int32Array(fnArray.length).fill(-1);
  const layers = [],
    cues = [],
    stack = [];
  let fx = null,
    transition = null;
  for (let i = 0; i < fnArray.length; ++i) {
    const op = fnArray[i],
      args = argsArray[i];
    if (op === ops.save) states.push([matrix, width]);
    else if (op === ops.restore && states.length) [matrix, width] = states.pop();
    else if (op === ops.transform) matrix = matrix.multiply(new DOMMatrix(args));
    else if (op === ops.setLineWidth) width = args[0];
    if (op === ops.beginMarkedContentProps || op === ops.beginMarkedContent) {
      stack.push(fx);
      const tag = args[0];
      if (typeof tag !== "string" || !/^KKB1:[\w:.+-]{1,121}$/.test(tag)) continue;
      const [, type, ...a] = tag.split(":");
      if (type === "obj") fx = { route: [] };
      else if (type === "code")
        fx = {
          code: a[0],
          line: num(a[2], 1, 100000),
          key: "code:" + a[0] + "." + a[1],
          id: a[3],
          duration: 0.28,
          units: 960,
          direction: "right",
          enter: "none",
          exit: "none",
          path: "none",
          emphasis: "none",
        };
      else if (type === "cue") {
        fx = { route: [] };
        cues.push(fx);
      } else if (type === "page")
        transition = { type: a[0], duration: num(a[1], 0.001, 3600), direction: a[2] };
      else if (fx) readTag(fx, type, a);
    } else if (op === ops.endMarkedContent) {
      fx = stack.pop() || null;
    } else if (paint.has(op) && !(op === ops.constructPath && args[0] === ops.endPath)) {
      if (fx && op === ops.constructPath && (args[0] === ops.stroke || args[0] === ops.closeStroke))
        readStroke(fx, args[1]?.[0], matrix, width);
      if (!layers.length || layers.at(-1) !== fx) layers.push(fx);
      owner[i] = layers.length - 1;
    }
  }
  if (
    layers.length > 512 ||
    cues.length > 1024 ||
    [...layers, ...cues].some((f) => f && (!f.key || !f.duration || !f.units || !f.enter || !f.direction))
  ) {
    throw new Error("Invalid or oversized KKB1 layer list");
  }
  return { owner, layers, cues, transition };
}

// The embedded viewer can draw the crop directly. Exported decks still need
// portable PNGs, and never hold a DOM reference.
function crop(canvas, fx, direct) {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext("2d");
  const data = ctx.getImageData(0, 0, w, h).data;
  let x0 = w,
    y0 = h,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w * 4 + 3;
    let l = 0,
      r = w - 1;
    while (l < w && !data[row + l * 4]) l++;
    if (l === w) continue;
    while (!data[row + r * 4]) r--;
    x0 = Math.min(x0, l);
    x1 = Math.max(x1, r);
    y0 = Math.min(y0, y);
    y1 = y;
  }
  if (x1 < 0) return null;
  if (fx?.count) {
    let best = -1;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const k = (y * w + x) * 4;
        if (data[k + 3] > best) {
          fx.count.color = "rgb(" + data.slice(k, k + 3).join(",") + ")";
          best = data[k + 3];
        }
      }
  }
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext("2d").drawImage(canvas, -x0, -y0);
  return { x: x0, y: y0, w: out.width, h: out.height, ...(direct ? { image: out } : { src: out.toDataURL() }), fx };
}

export async function extractPage(page, pdfjs, { width = 1600, signal, direct = false, beforeCrop, onFallback = console.warn } = {}) {
  const unit = page.getViewport({ scale: 1 });
  const scale = Math.min(width / unit.width, 4096 / Math.max(unit.width, unit.height));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  canvas.getContext("2d", { willReadFrequently: true });
  const base = { w: canvas.width, h: canvas.height };
  const annotationMode = pdfjs.AnnotationMode.DISABLE;
  async function render(filter) {
    signal?.throwIfAborted();
    // PDF.js paints a transparent background with source-over, which does
    // not erase the preceding layer when this canvas is reused.
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    let called = false;
    const task = page.render({
      viewport,
      canvas,
      annotationMode,
      background: "rgba(0,0,0,0)",
      operationsFilter: filter
        ? (i) => {
            called = true;
            return filter(i);
          }
        : null,
    });
    const cancel = () => task.cancel();
    signal?.addEventListener("abort", cancel, { once: true });
    try {
      await task.promise;
    } finally {
      signal?.removeEventListener("abort", cancel);
    }
    if (filter && !called) throw new Error("This PDF.js does not support operationsFilter");
  }
  try {
    const list = await page.getOperatorList({ annotationMode });
    const { layers, owner, cues, transition } = partition(list, pdfjs.OPS, viewport);
    const result = { ...base, transition, cues, layers: [] };
    for (let n = 0; n < layers.length; n++) {
      await render(layers.length === 1 ? null : (i) => owner[i] === -1 || owner[i] === n);
      // Readback scans a full page. While prefetching, let the host submit
      // the current animation frame before spending idle time on the scan.
      if (beforeCrop) await beforeCrop();
      signal?.throwIfAborted();
      const layer = crop(canvas, layers[n], direct);
      if (layer) result.layers.push(layer);
    }
    // A completely blank slide is a valid page, including in a live draft.
    if (!layers.length) {
      await render(null);
      result.layers.push({ x: 0, y: 0, ...base, src: canvas.toDataURL(), fx: null });
    }
    return result;
  } catch (err) {
    signal?.throwIfAborted();
    onFallback(err);
    await render(null);
    return {
      ...base,
      transition: null,
      layers: [{ x: 0, y: 0, ...base, src: canvas.toDataURL(), fx: null }],
    };
  } finally {
    canvas.width = canvas.height = 0;
  }
}
