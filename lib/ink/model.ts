// Compact CPU inference for training/train_ink.py. A glyph is a centered
// 20 by 20 grayscale square. Weights use PyTorch's channel-first layout.
const alphabet = "0123456789+-x=()/*";
const parameters = 9856;
export type Guess = { symbol: string; score: number; alternate: string };
let cached: Promise<Float32Array> | undefined;
export function loadModel() {
  if (!cached) {
    cached = fetch("/ink-v1.bin", { credentials: "same-origin" })
      .then(async (res) => {
        if (!res.ok) throw Error("Symbol model unavailable");
        const bytes = await res.arrayBuffer();
        if (bytes.byteLength !== parameters * 4)
          throw Error("Unexpected model size");
        const data = new DataView(bytes);
        return Float32Array.from({ length: parameters }, (_, i) =>
          data.getFloat32(i * 4, true),
        );
      })
      .catch((err) => {
        cached = undefined;
        throw err;
      });
  }
  return cached;
}

function convolution(
  x: Float32Array,
  n: number,
  channels: number,
  count: number,
  weights: Float32Array,
  offset: number,
) {
  const half = n / 2,
    out = new Float32Array(half * half * count);
  // ReLU and 2x2 max pooling can be fused by starting each pooled cell at 0.
  for (let f = 0; f < count; f++) {
    const bias = weights[offset + 9 * channels * count + f];
    for (let y = 0; y < n; y++)
      for (let column = 0; column < n; column++) {
        let sum = bias;
        for (let c = 0; c < channels; c++) {
          const k = offset + (f * channels + c) * 9;
          for (let dy = -1; dy <= 1; dy++) {
            if (y + dy < 0 || y + dy >= n) continue;
            const a = (c * n + y + dy) * n + column;
            const b = k + (dy + 1) * 3 + 1;
            if (column) sum += x[a - 1] * weights[b - 1];
            sum += x[a] * weights[b];
            if (column + 1 < n) sum += x[a + 1] * weights[b + 1];
          }
        }
        const dst = (f * half + (y >> 1)) * half + (column >> 1);
        if (sum > out[dst]) out[dst] = sum;
      }
  }
  return out;
}
export function recognize(tile: Float32Array, weights: Float32Array): Guess {
  if (tile.length !== 400 || weights.length !== parameters)
    throw Error("Invalid model input");
  const first = convolution(tile, 20, 1, 10, weights, 0);
  const features = convolution(first, 10, 10, 18, weights, 100);
  const scores = Array.from(alphabet, (symbol, i) => {
    let value = weights[parameters - alphabet.length + i];
    for (let j = 0; j < features.length; j++)
      value += features[j] * weights[1738 + i * 450 + j];
    return { value, symbol };
  }).sort((a, b) => b.value - a.value);
  const top = scores[0];
  // Ambiguity indicator only. This score is not a calibrated probability.
  const score =
    1 /
    scores.reduce((sum, s) => sum + Math.exp((s.value - top.value) / 1.6), 0);
  return { symbol: top.symbol, alternate: scores[1].symbol, score };
}
