// SVG -> pixels (resvg) -> composited over the float background -> 16-bit -> cjxl.
import { Resvg } from "@resvg/resvg-js";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Frame } from "./config.ts";
import { fontFiles } from "./fonts.ts";
import { background } from "./background.ts";
import { Draw } from "./draw.ts";

export interface Options { out: string; frame: Frame; jxlQuality: number; jxlEffort: number; cjxlThreads?: number }

let fonts: string[] | null = null;

/** Wrap a card's drawing in an SVG document for the full output frame. */
export function toSvg(d: Draw, fr: Frame): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${fr.FW}" height="${fr.FH}" viewBox="0 0 ${fr.FW} ${fr.FH}">` +
    (d.defs.length ? `<defs>${d.defs.join("")}</defs>` : "") +
    `<g transform="translate(0,${fr.OY})">${d.parts.join("")}</g></svg>`;
}

function encode(ppm: string, out: string, o: Options): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn("cjxl", [ppm, out, "-q", String(o.jxlQuality), "-e", String(o.jxlEffort), "--quiet", ...(o.cjxlThreads ? ["--num_threads", String(o.cjxlThreads)] : [])], { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (b) => (err += b));
    p.on("error", reject);
    p.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`cjxl exited ${code}: ${err}`))));
  });
}

/** 16-bit RGB image, big-endian samples (PPM layout). */
export interface Pixels { w: number; h: number; buf: Buffer }

/** Render a drawing and composite it over its background. Returns pixels + timings in ms. */
export function compose(d: Draw, name: string, fr: Frame) {
  const t0 = performance.now();
  fonts ??= fontFiles();
  const img = new Resvg(toSvg(d, fr), {
    fitTo: { mode: "width", value: fr.outW },
    font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: "Inter" },
    shapeRendering: 2, textRendering: 1, imageRendering: 0,
  }).render();
  const t1 = performance.now();
  const px = img.pixels; // premultiplied RGBA8
  const w = img.width, h = img.height;
  const bg = background(fr, name);
  const t2 = performance.now();
  // composite (premultiplied over) in float, stored as 16-bit big-endian
  const buf = Buffer.allocUnsafe(w * h * 6);
  for (let p = 0, i = 0, j = 0, q = 0; p < w * h; p++, i += 4, j += 3) {
    const ia = 1 - px[i + 3] / 255;
    for (let c = 0; c < 3; c++, q += 2) {
      let v = ((px[i + c] + bg[j + c] * ia) * 257 + 0.5) | 0;
      if (v > 65535) v = 65535; else if (v < 0) v = 0;
      buf[q] = v >> 8; buf[q + 1] = v & 255;
    }
  }
  const t3 = performance.now();
  return { pixels: { w, h, buf } as Pixels, timing: { render: t1 - t0, background: t2 - t1, composite: t3 - t2 } };
}

/** Encode 16-bit pixels to a .jxl file (via a temporary 16-bit PPM). */
export async function encodePixels(px: Pixels, file: string, o: Options) {
  const ppm = join(tmpdir(), `kw-${process.pid}-${Math.random().toString(36).slice(2)}.ppm`);
  writeFileSync(ppm, Buffer.concat([Buffer.from(`P6\n${px.w} ${px.h}\n65535\n`), px.buf]));
  try { await encode(ppm, file, o); } finally { rmSync(ppm, { force: true }); }
}

/** Render one wallpaper and write <out>/<subject>/<name>.jxl. Returns timings in ms. */
export async function finish(d: Draw, subject: string, name: string, o: Options) {
  const { pixels, timing } = compose(d, name, o.frame);
  const dir = join(o.out, subject);
  mkdirSync(dir, { recursive: true });
  const t3 = performance.now();
  await encodePixels(pixels, join(dir, name + ".jxl"), o);
  return { ...timing, encode: performance.now() - t3 };
}
