// SVG drawing API that mirrors the Python helpers (common.py / cards.py), so the
// layouts and diagrams port almost line by line. All coordinates are design px in
// the 2560x1440 frame; Draw.svg() wraps them in the output frame.
import { type RGB, TEXT, MUTED, ACCENTS } from "./config.ts";
import { type Font, font, textWidth, metrics, WEIGHT_NUM } from "./fonts.ts";

export type Color = RGB | string | null | undefined;
export type Pt = readonly [number, number];
export type Box = readonly [number, number, number, number];

export class Draw {
  parts: string[] = [];
  defs: string[] = [];
  private n = 0;
  add(svg: string) { this.parts.push(svg); }
  def(svg: string) { this.defs.push(svg); }
  uid(prefix = "d") { return `${prefix}${++this.n}`; }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = (v: number) => (Math.round(v * 100) / 100).toString();

/** fill="..." (+ fill-opacity) for a colour; RGBA tuples use the 4th value as 0-255 alpha. */
export function paint(c: Color, attr = "fill"): string {
  if (c == null) return `${attr}="none"`;
  if (typeof c === "string") return `${attr}="${c}"`;
  const base = `${attr}="rgb(${c[0]},${c[1]},${c[2]})"`;
  return c.length === 4 ? `${base} ${attr}-opacity="${num(c[3] / 255)}"` : base;
}

export function mix(c1: RGB, c2: RGB, t: number): RGB {
  return [0, 1, 2].map((i) => Math.trunc(c1[i] + (c2[i] - c1[i]) * t)) as unknown as RGB;
}

export const tw = (_d: Draw | null, s: string, f: Font) => textWidth(s, f);

function fontAttrs(f: Font) {
  const fam = f.display ? "Inter Display" : "Inter";
  return `font-family="${fam}" font-weight="${WEIGHT_NUM[f.weight]}"${f.italic ? ' font-style="italic"' : ""} font-size="${num(f.size)}"`;
}

/**
 * Pillow-style anchors: first letter l/m/r (horizontal), second a/m/s/b/d (vertical:
 * ascender, middle, baseline, bottom/descender).
 */
export function text(d: Draw, xy: Pt, s: string, f: Font, fill: Color = TEXT, anchor = "la", extra = "") {
  const [x, y] = xy;
  const { asc, desc } = metrics(f);
  const h = anchor[0], v = anchor[1] ?? "a";
  const lines = s.split("\n");
  const lineH = asc - desc + 4; // Pillow's multiline spacing
  let base = v === "a" ? y + asc : v === "m" ? y + (asc + desc) / 2 : v === "s" ? y : y + desc;
  if (lines.length > 1 && v !== "a") base -= ((lines.length - 1) * lineH) / (v === "m" ? 2 : 1);
  const ta = h === "m" ? "middle" : h === "r" ? "end" : "start";
  lines.forEach((ln, i) => {
    d.add(`<text x="${num(x)}" y="${num(base + i * lineH)}" ${fontAttrs(f)} ${paint(fill)} text-anchor="${ta}" xml:space="preserve"${extra}>${esc(ln)}</text>`);
  });
}

export function wrap(_d: Draw | null, s: string, f: Font, maxw: number): string[] {
  const words = s.split(/\s+/).filter(Boolean), lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = (cur + " " + w).trim();
    if (textWidth(t, f) <= maxw || !cur) cur = t;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function para(d: Draw, xy: Pt, s: string, f: Font, maxw: number, fill: Color = TEXT, lh = 1.35): number {
  let [x, y] = xy;
  for (const ln of wrap(d, s, f, maxw)) { text(d, [x, y], ln, f, fill); y += f.size * lh; }
  return y;
}

export type Part = readonly [string, Font, Color];
export function rich_line(d: Draw, xy: Pt, parts: Part[]): number {
  let [x, y] = xy;
  for (const [s, f, c] of parts) { text(d, [x, y], s, f, c); x += textWidth(s, f); }
  return x;
}

export function rich_para(d: Draw, xy: Pt, parts: Part[], maxw: number, lh = 1.38): number {
  const x0 = xy[0];
  let x = x0, y = xy[1];
  const size = Math.max(...parts.map((p) => p[1].size));
  for (const [s, f, c] of parts) {
    const tokens = s.replace(/\n/g, " \n ").split(" ");
    tokens.forEach((tok, i) => {
      if (tok === "\n") { x = x0; y += size * lh; return; }
      const piece = tok + (i < tokens.length - 1 ? " " : "");
      const wpx = textWidth(piece.trimEnd(), f);
      if (x + wpx > x0 + maxw && x > x0) { x = x0; y += size * lh; }
      text(d, [x, y], piece, f, c);
      x += piece.endsWith(" ") ? textWidth(piece, f) : wpx;
    });
  }
  return y + size * lh;
}

const stroke = (c: Color, w: number) => (c == null ? "" : ` ${paint(c, "stroke")} stroke-width="${num(w)}"`);

/** Rounded rectangle; like Pillow, the outline is drawn inside the box. */
export function rrect(d: Draw, box: Box, r: number, fill: Color = null, outline: Color = null, width = 2) {
  const i = outline == null ? 0 : width / 2;
  const [x0, y0, x1, y1] = [box[0] + i, box[1] + i, box[2] - i, box[3] - i];
  d.add(`<rect x="${num(x0)}" y="${num(y0)}" width="${num(Math.max(x1 - x0, 0))}" height="${num(Math.max(y1 - y0, 0))}" rx="${num(Math.max(r - i, 0))}" ${paint(fill)}${stroke(outline, width)}/>`);
}

/** Plain rectangle (Pillow d.rectangle), in design px. */
export function rect(d: Draw, box: Box, fill: Color = null, outline: Color = null, width = 1) {
  rrect(d, box, 0, fill, outline, width);
}

export function line(d: Draw, pts: Pt[], fill: Color, w = 4, extra = "") {
  d.add(`<polyline points="${pts.map(([x, y]) => `${num(x)},${num(y)}`).join(" ")}" fill="none"${stroke(fill, w)} stroke-linejoin="round" stroke-linecap="round"${extra}/>`);
}

export function poly(d: Draw, pts: Pt[], fill: Color = null, outline: Color = null, w = 4) {
  d.add(`<polygon points="${pts.map(([x, y]) => `${num(x)},${num(y)}`).join(" ")}" ${paint(fill)}${stroke(outline, w)} stroke-linejoin="round"/>`);
}

export function circle(d: Draw, c: Pt, r: number, fill: Color = null, outline: Color = null, w = 4) {
  const i = outline == null ? 0 : w / 2;
  d.add(`<circle cx="${num(c[0])}" cy="${num(c[1])}" r="${num(r - i)}" ${paint(fill)}${stroke(outline, w)}/>`);
}

export function ellipse(d: Draw, box: Box, fill: Color = null, outline: Color = null, w = 4) {
  const i = outline == null ? 0 : w / 2;
  const [x0, y0, x1, y1] = box;
  d.add(`<ellipse cx="${num((x0 + x1) / 2)}" cy="${num((y0 + y1) / 2)}" rx="${num((x1 - x0) / 2 - i)}" ry="${num((y1 - y0) / 2 - i)}" ${paint(fill)}${stroke(outline, w)}/>`);
}

/** Pillow d.arc: angles in degrees, clockwise from 3 o'clock. */
export function arc(d: Draw, box: Box, start: number, end: number, fill: Color, width = 1) {
  const [x0, y0, x1, y1] = box;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 - width / 2, ry = (y1 - y0) / 2 - width / 2;
  const p = (a: number) => [cx + rx * Math.cos((a * Math.PI) / 180), cy + ry * Math.sin((a * Math.PI) / 180)];
  const [sx, sy] = p(start), [ex, ey] = p(end);
  const large = ((end - start) % 360 + 360) % 360 > 180 ? 1 : 0;
  d.add(`<path d="M${num(sx)},${num(sy)} A${num(rx)},${num(ry)} 0 ${large} 1 ${num(ex)},${num(ey)}" fill="none"${stroke(fill, width)}/>`);
}

/** Category tag + big title (+ optional subtitle); returns the y where content starts. */
export function header(d: Draw, category: string, title: string, subtitle: string | null = null, x = 320, y = 120): number {
  const acc = ACCENTS[category] ?? TEXT;
  rect(d, [x, y + 6, x + 10, y + 34], acc);
  text(d, [x + 26, y], category.toUpperCase(), font(30, "SemiBold"), acc);
  text(d, [x, y + 62], title, font(92, "Bold", true), TEXT);
  let yy = y + 62 + 118;
  if (subtitle) yy = para(d, [x, yy], subtitle, font(38, "Regular"), 1900, MUTED) + 10;
  return yy + 20;
}

/** Category tag only (country and element cards). */
export function tag(d: Draw, label: string, acc: RGB) {
  rect(d, [320, 126, 330, 154], acc);
  text(d, [346, 120], label, font(30, "SemiBold"), acc);
}
