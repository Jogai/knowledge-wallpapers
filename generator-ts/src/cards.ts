// Card layouts (ported from cards.py). Content comes from content/cards.json.
import { ACCENTS, CARD, CARD_LINE, MUTED, TEXT, X0, X1, Y1, type RGB } from "./config.ts";
import { Draw, header, para, rect, rrect, text, tw, wrap } from "./draw.ts";
import { font } from "./fonts.ts";
import { DIAGRAMS } from "./diagrams/index.ts";

export interface CardSpec {
  kind: "list" | "table" | "grid" | "custom";
  category: string; title: string; sub?: string; note?: string;
  items?: [string, string][]; cols?: number; tsize?: number; dsize?: number;
  headers?: string[]; rows?: (string | number)[][]; colw?: number[]; size?: number; first_bold?: boolean;
  big?: number; small?: number;
  draw?: string; data?: Record<string, unknown>;
}

export function start(cat: string, title: string, sub?: string | null) {
  const d = new Draw();
  const y = header(d, cat, title, sub ?? null);
  return { d, y };
}

export function item_block(d: Draw, x: number, y: number, w: number, term: string, desc: string | null, acc: RGB, tsize = 44, dsize = 34): number {
  const tf = font(tsize, "Bold", true);
  for (const ln of wrap(d, term, tf, w)) { text(d, [x, y], ln, tf, acc); y += tsize * 1.2; }
  y += 6;
  if (desc) y = para(d, [x, y], desc, font(dsize, "Regular"), w, TEXT, 1.36);
  return y;
}

export function measure(d: Draw, w: number, term: string, desc: string | null, tsize: number, dsize: number): number {
  let h = wrap(d, term, font(tsize, "Bold", true), w).length * tsize * 1.2 + 6;
  if (desc) h += wrap(d, desc, font(dsize, "Regular"), w).length * dsize * 1.36;
  return h;
}

function listCard(c: CardSpec): Draw {
  const { d, y } = start(c.category, c.title, c.sub);
  const acc = ACCENTS[c.category], items = c.items!, n = items.length;
  const cols = c.cols ?? (n <= 3 ? 1 : 2), gap = 60;
  const cw = (X1 - X0 - gap * (cols - 1)) / cols, rows = Math.ceil(n / cols);
  const avail = Y1 - y - (c.note ? 70 : 0);
  let ts = c.tsize ?? 70, ds = c.dsize ?? 54, rowh: number[];
  for (;;) { // shrink until it fits
    const hs = items.map(([t, s]) => measure(d, cw - 70, t, s, ts, ds) + 64);
    rowh = Array.from({ length: rows }, (_, r) => Math.max(...hs.slice(r * cols, (r + 1) * cols)));
    if (rowh.reduce((a, b) => a + b, 0) + 24 * (rows - 1) <= avail || ds <= 24) break;
    ts -= 2; ds -= 2;
  }
  let yy = y;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const i = r * cols + col;
      if (i >= n) break;
      const bx = X0 + col * (cw + gap);
      rrect(d, [bx, yy, bx + cw, yy + rowh[r]], 22, CARD, CARD_LINE, 2);
      rect(d, [bx, yy + 26, bx + 6, yy + 26 + ts * 1.1], acc);
      item_block(d, bx + 38, yy + 30, cw - 70, items[i][0], items[i][1], acc, ts, ds);
    }
    yy += rowh[r] + 24;
  }
  if (c.note) para(d, [X0, Math.max(yy + 6, Y1 - 50)], c.note, font(38, "Regular"), X1 - X0, MUTED);
  return d;
}

function tableCard(c: CardSpec): Draw {
  const { d, y } = start(c.category, c.title, c.sub);
  const acc = ACCENTS[c.category], headers = c.headers!, rows = c.rows!;
  const total = X1 - X0;
  let colw = c.colw ?? headers.map(() => total / headers.length);
  const scale = total / colw.reduce((a, b) => a + b, 0); colw = colw.map((v) => v * scale);
  const avail = Y1 - y - (c.note ? 70 : 0) - 70;
  const firstBold = c.first_bold ?? true;
  let fs = c.size ?? 60, rh: number[];
  for (;;) {
    rh = rows.map((r) => Math.max(...r.map((cell, j) => wrap(d, String(cell), font(fs, "Regular"), colw[j] - 40).length)) * fs * 1.3 + 30);
    if (rh.reduce((a, b) => a + b, 0) <= avail || fs <= 24) break;
    fs -= 2;
  }
  let x = X0;
  headers.forEach((h, j) => { text(d, [x + 20, y], h.toUpperCase(), font(26, "SemiBold"), acc); x += colw[j]; });
  let yy = y + 52;
  rect(d, [X0, yy - 1, X1, yy + 1], acc);
  rows.forEach((r, i) => {
    if (i % 2 === 0) rrect(d, [X0, yy + 4, X1, yy + rh[i] - 2], 12, CARD);
    let cx = X0;
    r.forEach((cell, j) => {
      const f = font(fs, j === 0 && firstBold ? "SemiBold" : "Regular");
      para(d, [cx + 20, yy + 16], String(cell), f, colw[j] - 40, j === 0 ? TEXT : [225, 230, 240], 1.3);
      cx += colw[j];
    });
    yy += rh[i];
  });
  if (c.note) para(d, [X0, Math.max(yy + 24, Y1 - 50)], c.note, font(38, "Regular"), X1 - X0, MUTED);
  return d;
}

function bigGrid(c: CardSpec): Draw {
  const { d, y } = start(c.category, c.title, c.sub);
  const acc = ACCENTS[c.category], items = c.items!, cols = c.cols!;
  const big = c.big ?? 120, small = c.small ?? 44;
  const n = items.length, rows = Math.ceil(n / cols), gap = 28;
  const cw = (X1 - X0 - gap * (cols - 1)) / cols;
  const ch = Math.min((Y1 - y - (c.note ? 60 : 0) - gap * (rows - 1)) / rows, 420);
  items.forEach(([b, s], i) => {
    const r = Math.floor(i / cols), col = i % cols;
    const bx = X0 + col * (cw + gap), by = y + r * (ch + gap);
    rrect(d, [bx, by, bx + cw, by + ch], 26, CARD, CARD_LINE, 2);
    let bf = font(big, "Bold", true);
    while (tw(d, b, bf) > cw - 40) bf = font(bf.size - 8, "Bold", true);
    text(d, [bx + cw / 2, by + ch * 0.44], b, bf, acc, "mm");
    let sf = font(small, "SemiBold");
    while (tw(d, s, sf) > cw - 30 && sf.size > 22) sf = font(sf.size - 2, "SemiBold");
    text(d, [bx + cw / 2, by + ch * 0.8], s, sf, TEXT, "mm");
  });
  if (c.note) para(d, [X0, Y1 - 46], c.note, font(38, "Regular"), X1 - X0, MUTED);
  return d;
}

function customCard(c: CardSpec): Draw {
  const { d, y } = start(c.category, c.title, c.sub);
  const fn = DIAGRAMS[c.draw!];
  if (!fn) throw new Error(`no diagram "${c.draw}" for "${c.title}"`);
  fn(d, y, ACCENTS[c.category], c.data ?? {});
  return d;
}

export function renderCard(c: CardSpec): Draw {
  switch (c.kind) {
    case "list": return listCard(c);
    case "table": return tableCard(c);
    case "grid": return bigGrid(c);
    case "custom": return customCard(c);
  }
}
