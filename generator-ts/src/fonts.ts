import opentype from "opentype.js";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { FONTS } from "./config.ts";

export type Weight = "Regular" | "Medium" | "SemiBold" | "Bold";
export interface Font { size: number; weight: Weight; display: boolean; italic: boolean }

/** Same signature as the Python font(size, weight, display). */
export function font(size: number, weight: Weight = "Regular", display = false, italic = false): Font {
  return { size, weight, display, italic };
}

export const WEIGHT_NUM: Record<Weight, number> = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700 };

const files: Record<string, string> = {
  "Inter-Regular": "Inter-Regular.otf", "Inter-Medium": "Inter-Medium.otf", "Inter-SemiBold": "Inter-SemiBold.otf",
  "Inter-Bold": "Inter-Bold.otf", "Inter-Italic": "Inter-Italic.otf", "InterDisplay-Bold": "InterDisplay-Bold.otf",
};
const cache = new Map<string, opentype.Font>();
function fileKey(f: Font) {
  if (f.italic) return "Inter-Italic";
  if (f.display) return "InterDisplay-Bold"; // the only Display weight the designs use
  return `Inter-${f.weight}`;
}
function otf(f: Font): opentype.Font {
  const k = fileKey(f);
  let o = cache.get(k);
  if (!o) {
    const buf = readFileSync(join(FONTS, files[k]));
    o = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    cache.set(k, o);
  }
  return o;
}

export const fontFiles = () => readdirSync(FONTS).filter((f) => f.endsWith(".otf")).map((f) => join(FONTS, f));

const wcache = new Map<string, number>();
/** Advance width of a single line of text, in design px. */
export function textWidth(s: string, f: Font): number {
  const k = `${fileKey(f)}|${f.size}|${s}`;
  let w = wcache.get(k);
  if (w === undefined) {
    // glyph advances + GPOS pair kerning. (opentype.js's own getAdvanceWidth runs the
    // GSUB contextual-alternates pass, which fails on one of Inter's lookups.)
    const o = otf(f);
    let units = 0, prev: opentype.Glyph | null = null;
    for (const ch of s) {
      const g = o.charToGlyph(ch);
      units += g.advanceWidth ?? 0;
      if (prev) units += o.getKerningValue(prev, g);
      prev = g;
    }
    w = (units / o.unitsPerEm) * f.size;
    if (wcache.size > 50000) wcache.clear();
    wcache.set(k, w);
  }
  return w;
}

/** Ascender / descender (descender negative) in px for this font size. */
export function metrics(f: Font) {
  const o = otf(f);
  return { asc: (o.ascender / o.unitsPerEm) * f.size, desc: (o.descender / o.unitsPerEm) * f.size };
}
