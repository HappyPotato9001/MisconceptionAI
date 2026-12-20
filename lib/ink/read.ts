import { recognize, loadModel } from "./model";

export type Box = [number, number, number, number];
export type Reading = { latex: string; box: Box; unclear: number[] };
type Rect = { left: number; top: number; right: number; bottom: number };
type Pixels = Pick<ImageData, "width" | "height" | "data">;
const width = (r: Rect) => r.right - r.left + 1;
const height = (r: Rect) => r.bottom - r.top + 1;
const center = (r: Rect) => (r.bottom + r.top) / 2;
const join = (a: Rect, b: Rect) => ({
  left: Math.min(a.left, b.left),
  right: Math.max(a.right, b.right),
  top: Math.min(a.top, b.top),
  bottom: Math.max(a.bottom, b.bottom),
});

// A local threshold accommodates uneven illumination without sending the
// page anywhere. Components and boxes are always indexed in original pixels.
function mask({ width: w, height: h, data }: Pixels) {
  const stride = w + 1;
  const gray = new Uint8Array(w * h),
    integral = new Uint32Array(stride * (h + 1));
  const ink = new Uint8Array(gray.length);
  const r = Math.max(10, Math.round(Math.min(w, h) * 0.045));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const lum =
        (data[i * 4] * 77 + data[i * 4 + 1] * 150 + data[i * 4 + 2] * 29) >> 8;
      gray[i] = 255 - Math.round(((255 - lum) * data[4 * i + 3]) / 255);
      row += gray[i];
      integral[(y + 1) * stride + x + 1] = row + integral[y * stride + x + 1];
    }
  }
  for (let y = 0; y < h; y++) {
    const a = Math.max(0, y - r),
      b = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (gray[i] > 210) continue;
      const l = Math.max(0, x - r),
        u = Math.min(w, x + r + 1);
      const mean =
        (integral[b * stride + u] -
          integral[b * stride + l] -
          integral[a * stride + u] +
          integral[a * stride + l]) /
        ((u - l) * (b - a));
      if (gray[i] < mean - 24) ink[i] = 1;
    }
  }
  return ink;
}

function components(ink: Uint8Array, w: number, h: number) {
  const boxes: Rect[] = [];
  const queue = new Int32Array(ink.length);
  const small = Math.max(3, Math.round(Math.max(w, h) / 280));
  for (let pos = 0; pos < ink.length; pos++) {
    if (ink[pos] !== 1) continue;
    let next = 1;
    queue[0] = pos;
    ink[pos] = 2;
    const box = { top: h, bottom: 0, left: w, right: 0 };
    for (let head = 0; head < next; head++) {
      const i = queue[head],
        x = i % w,
        y = Math.floor(i / w);
      box.top = Math.min(y, box.top);
      box.bottom = Math.max(y, box.bottom);
      box.left = Math.min(x, box.left);
      box.right = Math.max(x, box.right);
      for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++)
        for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) {
          const j = yy * w + xx;
          if (ink[j] === 1) {
            queue[next++] = j;
            ink[j] = 2;
          }
        }
    }
    const size = Math.max(height(box), width(box));
    if (
      size < small ||
      next < 6 ||
      width(box) > 0.85 * w ||
      height(box) > 0.97 * h
    ) {
      for (let j = 0; j < next; j++) ink[queue[j]] = 0;
      continue;
    }
    boxes.push(box);
    if (boxes.length > 480) return [];
  }
  return boxes;
}

function group(boxes: Rect[]) {
  // Build baselines from tall glyphs before assigning shorter operators.
  const sorted = boxes.sort((a, b) => height(b) - height(a));
  if (!sorted.length) return [];
  const em = height(sorted[Math.floor(sorted.length * 0.3)]);
  if (em < 6) return [];
  const rows: { bounds: Rect; chars: Rect[]; axis: number }[] = [];
  for (const box of sorted) {
    if (Math.max(width(box), height(box)) < 0.13 * em) continue;
    const axis = center(box);
    const closest = rows.reduce<(typeof rows)[number] | undefined>(
      (best, r) =>
        !best || Math.abs(r.axis - axis) < Math.abs(best.axis - axis)
          ? r
          : best,
      undefined,
    );
    if (
      !closest ||
      Math.abs(closest.axis - axis) >
        0.57 * Math.max(em, height(closest.bounds), height(box))
    ) {
      rows.push({ bounds: box, chars: [box], axis });
      continue;
    }
    closest.chars.push(box);
    closest.bounds = join(closest.bounds, box);
  }
  return rows
    .sort((a, b) => a.axis - b.axis)
    .map((row) => {
      const chars: Rect[] = [];
      for (const part of row.chars.sort((a, b) => a.left - b.left)) {
        const last = chars.at(-1);
        // The two bars of "=" and any disconnected strokes share a column.
        if (
          last &&
          last.right - part.left + 1 > 0.42 * Math.min(width(part), width(last))
        ) {
          chars[chars.length - 1] = join(last, part);
        } else chars.push(part);
      }
      return { bounds: row.bounds, chars };
    });
}

function tile(ink: Uint8Array, stride: number, r: Rect) {
  const result = new Float32Array(400);
  const scale = 16 / Math.max(width(r), height(r));
  const w = Math.max(1, Math.round(width(r) * scale)),
    h = Math.max(1, Math.round(height(r) * scale));
  const dx = Math.floor((20 - w) / 2),
    dy = Math.floor((20 - h) / 2);
  for (let y = 0; y < h; y++) {
    const y0 = Math.round((y * height(r)) / h),
      y1 = Math.max(y0 + 1, Math.round(((y + 1) * height(r)) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.round((x * width(r)) / w),
        x1 = Math.max(x0 + 1, Math.round(((x + 1) * width(r)) / w));
      let sum = 0;
      for (let yy = y0; yy < y1; yy++)
        for (let xx = x0; xx < x1; xx++) {
          if (
            ink[
              (r.top + Math.min(yy, height(r) - 1)) * stride +
                r.left +
                Math.min(xx, width(r) - 1)
            ]
          )
            sum++;
        }
      result[(dy + y) * 20 + dx + x] = sum / ((x1 - x0) * (y1 - y0));
    }
  }
  return result;
}
export function recognizePage(
  pixels: Pixels,
  weights: Float32Array,
): Reading[] {
  const { width: w, height: h } = pixels;
  if (!w || !h || w > 1500 || h > 1500 || pixels.data.length !== w * h * 4)
    return [];
  const ink = mask(pixels);
  const rows = group(components(ink, w, h));
  if (
    !rows.length ||
    rows.length > 20 ||
    rows.some((row) => row.chars.length > 80) ||
    rows.reduce((sum, row) => sum + row.chars.length, 0) > 200
  )
    return [];
  return rows.map(({ bounds: r, chars }) => {
    const unclear: number[] = [];
    const latex = chars
      .map((box, i) => {
        const { symbol, score } = recognize(tile(ink, w, box), weights);
        const oddShape =
          width(box) > height(r) * 1.5 ||
          (height(box) < 0.3 * height(r) && width(box) < 0.3 * height(r));
        if (score < 0.8 || oddShape) unclear.push(i);
        return oddShape || score < 0.52 ? "?" : symbol;
      })
      .join("");
    return {
      latex,
      unclear,
      box: [r.left / w, r.top / h, width(r) / w, height(r) / h],
    };
  });
}

export async function readImage(src: string) {
  const image = new Image();
  image.src = src;
  const [weights] = await Promise.all([loadModel(), image.decode()]);
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(image, 0, 0);
  return recognizePage(
    ctx.getImageData(0, 0, canvas.width, canvas.height),
    weights,
  );
}
