// Periodic table data helpers + the "The periodic table" overview diagram (from elements.py).
import { join } from "node:path";
import { BG1, DATA, TEXT, X0, X1, type RGB } from "./config.ts";
import { type Draw, mix, rect, rrect, text } from "./draw.ts";
import { font } from "./fonts.ts";
import { loadJson } from "./jobs.ts";
import type { Diagram } from "./diagrams/types.ts";

export interface Element {
  number: number; name: string; symbol: string; xpos: number; ypos: number;
  atomic_mass: number; melt?: number | null; boil?: number | null; phase?: string | null; discovered_by?: string | null;
}

let els: Element[] | null = null;
export const elements = () => (els ??= loadJson<{ elements: Element[] }>(join(DATA, "pt.json")).elements.filter((e) => e.number <= 118));

export function category(e: Element): string {
  const n = e.number, x = e.xpos;
  if ([9, 17, 35, 53, 85, 117].includes(n)) return "Halogen";
  if (x === 18) return "Noble gas";
  if (n >= 57 && n <= 71) return "Lanthanide";
  if (n >= 89 && n <= 103) return "Actinide";
  if (x === 1 && n !== 1) return "Alkali metal";
  if (x === 2) return "Alkaline earth metal";
  if ([5, 14, 32, 33, 51, 52].includes(n)) return "Metalloid";
  if ([1, 6, 7, 8, 15, 16, 34].includes(n)) return "Non-metal";
  if (x >= 3 && x <= 12) return "Transition metal";
  return "Post-transition metal";
}

export const CC: Record<string, RGB> = {
  "Alkali metal": [255, 120, 110], "Alkaline earth metal": [255, 180, 100], "Transition metal": [240, 210, 110],
  "Post-transition metal": [150, 200, 170], "Metalloid": [110, 200, 200], "Non-metal": [120, 180, 255], "Halogen": [170, 150, 255],
  "Noble gas": [230, 140, 230], "Lanthanide": [255, 160, 190], "Actinide": [240, 130, 160],
};

export function mini_table(d: Draw, x0: number, y0: number, cell: number, hi: number | null = null, labels = false) {
  for (const e of elements()) {
    const gy = e.ypos <= 7 ? e.ypos : e.ypos - 0.6; // lanthanides at ypos 9, actinides 10 in this dataset
    const bx = x0 + (e.xpos - 1) * cell, by = y0 + (gy - 1) * cell;
    let col = CC[category(e)];
    if (hi !== null && e.number !== hi) col = mix(col, BG1, 0.72);
    rrect(d, [bx + 2, by + 2, bx + cell - 2, by + cell - 2], Math.max(cell * 0.12, 3), col);
    if (labels || (hi !== null && e.number === hi))
      text(d, [bx + cell / 2, by + cell / 2 + 2], e.symbol, font(cell * 0.42, "Bold"), [20, 24, 40], "mm");
    if (hi !== null && e.number === hi) rrect(d, [bx - 4, by - 4, bx + cell + 4, by + cell + 4], 8, null, TEXT, 4);
  }
}

export const overview: Diagram = (d, y) => {
  const cell = 106;
  const x0 = X0 + (X1 - X0 - 18 * cell) / 2;
  mini_table(d, x0, y, cell, null, true);
  const lx = x0 + 2.2 * cell, ly = y + 0.15 * cell; // legend in the gap above the transition metals
  Object.entries(CC).forEach(([k, c], i) => {
    const cx = lx + (i % 2) * 470, cy = ly + Math.floor(i / 2) * 50;
    rect(d, [cx, cy + 6, cx + 28, cy + 34], c);
    text(d, [cx + 40, cy], k, font(30, "SemiBold"), TEXT);
  });
};
