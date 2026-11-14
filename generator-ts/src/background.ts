// Deep navy with soft green/purple glows and out-of-focus "bokeh" discs, computed in
// float at output resolution (no 8-bit banding). Seeded from the wallpaper's name, so
// re-rendering one card gives the same background.
import { BG1, type Frame } from "./config.ts";

const GLOW_GREEN = [46, 204, 140], GLOW_PURPLE = [150, 96, 240];

function crc32(s: string): number {
  let c = ~0;
  for (const b of Buffer.from(s)) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

export class Rng {
  private s: number;
  constructor(seed: string) { this.s = crc32(seed) || 1; }
  random() { // mulberry32
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  uniform(a: number, b: number) { return a + (b - a) * this.random(); }
  int(a: number, b: number) { return a + Math.floor(this.random() * (b - a)); } // [a, b)
  normal(mu: number, sigma: number) {
    const u = 1 - this.random(), v = this.random();
    return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
}

/** RGB float32 array (w*h*3, values 0-255) at the output size. */
export function background(fr: Frame, seed: string): Float32Array {
  const { outW: w, outH: h, FW, FH } = fr;
  const k = w / FW; // output px per design unit
  const rng = new Rng(seed);
  const f = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const t = (y + 0.5) / k / FH;
    const r = BG1[0] + 2 * t, g = BG1[1] + 3 * t, b = BG1[2] + 5 * t; // slightly lighter towards the bottom
    for (let x = 0, i = y * w * 3; x < w; x++, i += 3) { f[i] = r; f[i + 1] = g; f[i + 2] = b; }
  }
  // big glows, kept away from the middle of the frame (Gaussian = separable in x and y)
  const glows: [number, number, number][] = [];
  const cols = [GLOW_GREEN, GLOW_PURPLE];
  if (rng.random() < 0.6) cols.push(rng.random() < 0.5 ? GLOW_GREEN : GLOW_PURPLE);
  const ex = new Float32Array(w), ey = new Float32Array(h);
  for (const col of cols) {
    let gx = 0, gy = 0;
    do { gx = rng.uniform(-0.1, 1.1) * FW; gy = rng.uniform(-0.1, 1.1) * FH; }
    while (Math.hypot((gx - FW / 2) / FW, (gy - FH / 2) / FH) <= 0.32);
    const sig = rng.uniform(420, 760), amp = rng.uniform(0.09, 0.14);
    for (let x = 0; x < w; x++) { const dx = (x + 0.5) / k - gx; ex[x] = Math.exp(-(dx * dx) / (2 * sig * sig)); }
    for (let y = 0; y < h; y++) { const dy = (y + 0.5) / k - gy; ey[y] = amp * Math.exp(-(dy * dy) / (2 * sig * sig)); }
    for (let y = 0; y < h; y++) {
      const a = ey[y];
      if (a < 1e-4) continue;
      for (let x = 0, i = y * w * 3; x < w; x++, i += 3) {
        const v = a * ex[x];
        f[i] += col[0] * v; f[i + 1] += col[1] * v; f[i + 2] += col[2] * v;
      }
    }
    glows.push([gx, gy, sig]);
  }
  // bokeh discs, mostly clustered around the glows; soft edge, slightly brighter rim
  const n = rng.int(18, 30);
  for (let j = 0; j < n; j++) {
    let bx: number, by: number;
    if (rng.random() < 0.7) {
      const [gx, gy, sig] = glows[rng.int(0, glows.length)];
      bx = rng.normal(gx, sig * 0.8); by = rng.normal(gy, sig * 0.8);
    } else { bx = rng.uniform(0, FW); by = rng.uniform(0, FH); }
    const r = Math.exp(rng.uniform(Math.log(18), Math.log(120)));
    const t = rng.random();
    const col = rng.random() > 0.1 ? [0, 1, 2].map((c) => GLOW_GREEN[c] * (1 - t) + GLOW_PURPLE[c] * t) : [200, 220, 255];
    const a = rng.uniform(0.03, 0.08) * Math.sqrt(40 / Math.max(r, 40)); // bigger discs are dimmer
    const soft = rng.uniform(0.1, 0.35);
    const x0 = Math.max(Math.floor((bx - r) * k), 0), x1 = Math.min(Math.ceil((bx + r) * k) + 1, w);
    const y0 = Math.max(Math.floor((by - r) * k), 0), y1 = Math.min(Math.ceil((by + r) * k) + 1, h);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const dd = Math.hypot((x + 0.5) / k - bx, (y + 0.5) / k - by) / r;
        if (dd >= 1) continue;
        let e = Math.min((1 - dd) / soft, 1); e = e * e * (3 - 2 * e);
        const v = a * e * (0.7 + 0.3 * dd * dd);
        const i = (y * w + x) * 3;
        f[i] += col[0] * v; f[i + 1] += col[1] * v; f[i + 2] += col[2] * v;
      }
    }
  }
  return f;
}
