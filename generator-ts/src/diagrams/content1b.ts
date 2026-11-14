// Maths diagrams ported from content1.py: sdt, shapes2d, shapes3d, pyth, soh, stats, bell.
import type { Diagram } from "./types.ts";
import type { RGB } from "../config.ts";
import type { Pt } from "../draw.ts";
import { TEXT, MUTED, CARD, CARD_LINE, X0, X1, Y1 } from "../config.ts";
import { font } from "../fonts.ts";
import { text, para, rich_para, rrect, line, poly, circle, ellipse, arc } from "../draw.ts";

const sdt: Diagram = (d, y, acc) => {
  const cx = 740, top = y + 40, base = Y1 - 60;
  const hw = 470;
  poly(d, [[cx, top], [cx + hw, base], [cx - hw, base]], CARD, acc, 6);
  const mid = top + (base - top) * 0.55;
  line(d, [[cx - hw * 0.45 - 20, mid], [cx + hw * 0.45 + 20, mid]], acc, 5);
  line(d, [[cx, mid], [cx, base]], acc, 5);
  text(d, [cx, top + (mid - top) * 0.62], "D", font(150, "Bold", true), TEXT, "mm");
  text(d, [cx - hw * 0.38, (mid + base) / 2], "S", font(150, "Bold", true), TEXT, "mm");
  text(d, [cx + hw * 0.38, (mid + base) / 2], "T", font(150, "Bold", true), TEXT, "mm");
  const tx = 1400;
  let yy = y + 30;
  for (const [t, f, e] of [["Speed", "S = D ÷ T", "150 km in 2 h → 75 km/h"], ["Distance", "D = S × T", "60 km/h for 2.5 h → 150 km"], ["Time", "T = D ÷ S", "240 km at 80 km/h → 3 h"]]) {
    text(d, [tx, yy], t.toUpperCase(), font(30, "SemiBold"), acc);
    text(d, [tx, yy + 42], f, font(76, "Bold", true), TEXT);
    text(d, [tx, yy + 140], e, font(38, "Regular"), MUTED);
    yy += 270;
  }
};

const shapes2d: Diagram = (d, y, acc) => {
  const cw = (X1 - X0) / 3, ch = (Y1 - y) / 2;
  const items = [["Square", "A = a²", "P = 4a"], ["Rectangle", "A = l × w", "P = 2(l + w)"], ["Triangle", "A = ½ × b × h", "P = sum of sides"],
    ["Circle", "A = πr²", "C = 2πr"], ["Parallelogram", "A = b × h", "P = 2(a + b)"], ["Trapezium", "A = ½(a + b) × h", "P = sum of sides"]];
  items.forEach(([n, a, p], i) => {
    const r = Math.floor(i / 3), c = i % 3;
    const bx = X0 + c * cw, by = y + r * ch;
    rrect(d, [bx + 10, by + 10, bx + cw - 10, by + ch - 20], 22, CARD, CARD_LINE, 2);
    const sx = bx + 60, sy = by + 60;
    const f: RGB = [acc[0], acc[1], acc[2]];
    if (n === "Square") poly(d, [[sx, sy], [sx + 200, sy], [sx + 200, sy + 200], [sx, sy + 200]], null, f, 6);
    if (n === "Rectangle") poly(d, [[sx, sy + 40], [sx + 240, sy + 40], [sx + 240, sy + 180], [sx, sy + 180]], null, f, 6);
    if (n === "Triangle") {
      poly(d, [[sx, sy + 200], [sx + 240, sy + 200], [sx + 90, sy]], null, f, 6);
      line(d, [[sx + 90, sy], [sx + 90, sy + 200]], MUTED, 3); text(d, [sx + 100, sy + 100], "h", font(34, "SemiBold"), MUTED);
    }
    if (n === "Circle") {
      circle(d, [sx + 110, sy + 105], 100, null, f, 6); line(d, [[sx + 110, sy + 105], [sx + 210, sy + 105]], MUTED, 3);
      text(d, [sx + 150, sy + 62], "r", font(34, "SemiBold"), MUTED);
    }
    if (n === "Parallelogram") {
      poly(d, [[sx + 60, sy + 30], [sx + 260, sy + 30], [sx + 200, sy + 190], [sx, sy + 190]], null, f, 6);
      line(d, [[sx + 60, sy + 30], [sx + 60, sy + 190]], MUTED, 3);
    }
    if (n === "Trapezium") {
      poly(d, [[sx + 60, sy + 30], [sx + 180, sy + 30], [sx + 250, sy + 190], [sx, sy + 190]], null, f, 6);
      text(d, [sx + 120, sy - 6], "a", font(32, "SemiBold"), MUTED, "ms"); text(d, [sx + 125, sy + 235], "b", font(32, "SemiBold"), MUTED, "ma");
    }
    const tx = bx + 360;
    text(d, [tx, by + 60], n, font(44, "Bold", true), TEXT);
    text(d, [tx, by + 130], a, font(40, "SemiBold"), acc);
    text(d, [tx, by + 190], p, font(34, "Regular"), MUTED);
  });
};

const shapes3d: Diagram = (d, y, acc) => {
  const cw = (X1 - X0) / 3, ch = (Y1 - y) / 2;
  const items = [["Cube", "V = a³", "SA = 6a²"], ["Cuboid", "V = l × w × h", "SA = 2(lw + lh + wh)"], ["Cylinder", "V = πr²h", "SA = 2πr² + 2πrh"],
    ["Cone", "V = ⅓πr²h", "SA = πr² + πr × slant"], ["Sphere", "V = ⁴⁄₃πr³", "SA = 4πr²"], ["Pyramid", "V = ⅓ × base × h", ""]];
  const f = acc;
  items.forEach(([n, v, sa], i) => {
    const r = Math.floor(i / 3), c = i % 3;
    const bx = X0 + c * cw, by = y + r * ch;
    rrect(d, [bx + 10, by + 10, bx + cw - 10, by + ch - 20], 22, CARD, CARD_LINE, 2);
    const sx = bx + 60, sy = by + 70;
    if (n === "Cube" || n === "Cuboid") {
      const [w_, h_, k] = n === "Cube" ? [150, 150, 60] : [210, 120, 60];
      poly(d, [[sx, sy + k], [sx + w_, sy + k], [sx + w_, sy + k + h_], [sx, sy + k + h_]], null, f, 5);
      line(d, [[sx, sy + k], [sx + k, sy], [sx + k + w_, sy], [sx + w_, sy + k]], f, 5);
      line(d, [[sx + k + w_, sy], [sx + k + w_, sy + h_], [sx + w_, sy + k + h_]], f, 5);
    }
    if (n === "Cylinder") {
      ellipse(d, [sx, sy, sx + 200, sy + 60], null, f, 5); ellipse(d, [sx, sy + 160, sx + 200, sy + 220], null, f, 5);
      line(d, [[sx, sy + 30], [sx, sy + 190]], f, 5); line(d, [[sx + 200, sy + 30], [sx + 200, sy + 190]], f, 5);
    }
    if (n === "Cone") {
      ellipse(d, [sx, sy + 160, sx + 200, sy + 220], null, f, 5);
      line(d, [[sx, sy + 190], [sx + 100, sy - 10], [sx + 200, sy + 190]], f, 5);
    }
    if (n === "Sphere") {
      circle(d, [sx + 110, sy + 105], 105, null, f, 5); ellipse(d, [sx + 5, sy + 80, sx + 215, sy + 130], null, MUTED, 3);
    }
    if (n === "Pyramid") {
      poly(d, [[sx, sy + 170], [sx + 160, sy + 170], [sx + 230, sy + 120], [sx + 70, sy + 120]], null, MUTED, 3);
      for (const p of [[sx, sy + 170], [sx + 160, sy + 170], [sx + 230, sy + 120]] as Pt[]) line(d, [[sx + 115, sy - 20], p], f, 5);
      line(d, [[sx, sy + 170], [sx + 160, sy + 170], [sx + 230, sy + 120]], f, 5);
    }
    const tx = bx + 360;
    text(d, [tx, by + 60], n, font(44, "Bold", true), TEXT);
    text(d, [tx, by + 130], v, font(40, "SemiBold"), acc);
    if (sa) para(d, [tx, by + 190], sa, font(32, "Regular"), cw - 400, MUTED);
  });
};

const pyth: Diagram = (d, y, acc) => {
  const ax_ = 420, ay_ = Y1 - 80;
  const bx_ = 420 + 640, cy_ = Y1 - 80 - 480;
  poly(d, [[ax_, ay_], [bx_, ay_], [ax_, cy_]], CARD, acc, 6);
  poly(d, [[ax_, ay_ - 50], [ax_ + 50, ay_ - 50], [ax_ + 50, ay_]], null, MUTED, 3);
  text(d, [(ax_ + bx_) / 2, ay_ + 20], "a = 4", font(52, "Bold", true), TEXT, "ma");
  text(d, [ax_ - 30, (ay_ + cy_) / 2], "b = 3", font(52, "Bold", true), TEXT, "rm");
  text(d, [(ax_ + bx_) / 2 + 50, (ay_ + cy_) / 2 - 40], "c = 5", font(52, "Bold", true), acc, "lm");
  const tx = 1350;
  text(d, [tx, y + 40], "a² + b² = c²", font(120, "Bold", true), acc);
  para(d, [tx, y + 220], "Works for any right-angled triangle. c is the hypotenuse: the longest side, opposite the right angle.", font(40, "Regular"), 1050, TEXT);
  para(d, [tx, y + 400], "4² + 3² = 16 + 9 = 25 = 5²", font(46, "SemiBold"), 1050, TEXT);
  para(d, [tx, y + 500], "Handy whole-number triangles: 3-4-5, 5-12-13, 8-15-17. Builders use 3-4-5 to check corners are square.", font(38, "Regular"), 1050, MUTED);
};

const soh: Diagram = (d, y, acc) => {
  const ax_ = 380, ay_ = Y1 - 120;
  const bx_ = 1180, cy_ = Y1 - 120 - 520;
  poly(d, [[ax_, ay_], [bx_, ay_], [bx_, cy_]], CARD, acc, 6);
  poly(d, [[bx_ - 50, ay_], [bx_ - 50, ay_ - 50], [bx_, ay_ - 50]], null, MUTED, 3);
  arc(d, [ax_ - 120, ay_ - 120, ax_ + 120, ay_ + 120], -33, 0, acc, 4);
  text(d, [ax_ + 150, ay_ - 45], "θ", font(54, "Bold"), acc);
  text(d, [(ax_ + bx_) / 2, ay_ + 20], "Adjacent", font(46, "SemiBold"), TEXT, "ma");
  text(d, [bx_ + 30, (ay_ + cy_) / 2], "Opposite", font(46, "SemiBold"), TEXT, "lm");
  text(d, [(ax_ + bx_) / 2 - 60, (ay_ + cy_) / 2 - 60], "Hypotenuse", font(46, "SemiBold"), acc, "rm");
  const tx = 1620;
  let yy = y + 20;
  for (const [big, f] of [["SOH", "sin θ = Opposite ÷ Hypotenuse"], ["CAH", "cos θ = Adjacent ÷ Hypotenuse"], ["TOA", "tan θ = Opposite ÷ Adjacent"]]) {
    text(d, [tx, yy], big, font(110, "Bold", true), acc);
    text(d, [tx, yy + 135], f, font(38, "SemiBold"), TEXT);
    yy += 280;
  }
};

const stats: Diagram = (d, y, acc) => {
  const data = [2, 3, 3, 5, 7, 8, 14];
  const bw = 200;
  data.forEach((v, i) => {
    const x = X0 + 40 + i * (bw + 20);
    rrect(d, [x, y + 30, x + bw, y + 190], 18, CARD, v === 5 ? acc : CARD_LINE, v === 5 ? 4 : 2);
    text(d, [x + bw / 2, y + 110], String(v), font(84, "Bold", true), v === 5 ? acc : TEXT, "mm");
  });
  text(d, [X0 + 40, y + 230], "Example data: 2, 3, 3, 5, 7, 8, 14", font(36, "Regular"), MUTED);
  let yy = y + 320;
  for (const [t, s] of [["Mean = 6", "Sum ÷ count: 42 ÷ 7. Pulled up by the 14."], ["Median = 5", "The middle value once sorted. Ignores extremes, so it's better for things like house prices and salaries."],
    ["Mode = 3", "The most common value."], ["Range = 12", "Largest − smallest: 14 − 2."]]) {
    yy = rich_para(d, [X0 + 40, yy], [[t + "   ", font(50, "Bold", true), acc], [s, font(42, "Regular"), TEXT]], X1 - X0 - 80) + 34;
  }
};

const bell: Diagram = (d, y, acc) => {
  const cx = (X0 + X1) / 2, base = Y1 - 160, sd = 300, hgt = 640;
  const pts: Pt[] = [];
  for (let i = -400; i <= 400; i++) {
    const z = i / 100;
    pts.push([cx + z * sd, base - hgt * Math.exp(-z * z / 2)]);
  }
  const bands: [number, RGB][] = [[3, [60, 70, 110]], [2, [80, 110, 170]], [1, acc]];
  for (const [k, col] of bands) {
    poly(d, [[cx - k * sd, base], ...pts.filter((p) => Math.abs(p[0] - cx) <= k * sd), [cx + k * sd, base]], col);
  }
  line(d, pts, TEXT, 4);
  line(d, [[X0, base], [X1, base]], MUTED, 3);
  for (let k = -3; k <= 3; k++) {
    const lab = k === 0 ? "mean" : `${k > 0 ? "+" : ""}${k} SD`;
    text(d, [cx + k * sd, base + 20], lab, font(32, "SemiBold"), MUTED, "ma");
  }
  text(d, [cx, base - 180], "68%", font(64, "Bold", true), [20, 20, 40], "mm");
  text(d, [cx - 1.5 * sd, base - 60], "95%", font(44, "Bold", true), TEXT, "mm");
  text(d, [cx + 1.5 * sd, base - 60], "95%", font(44, "Bold", true), TEXT, "mm");
  text(d, [cx + 2.6 * sd, base - 120], "99.7%", font(40, "Bold", true), TEXT, "mm");
  para(d, [X0, base + 80], "Within 1 SD (standard deviation) of the mean: ~68% of values. Within 2: ~95%. Within 3: ~99.7%. Heights, test scores and measurement errors roughly follow this bell curve.", font(34, "Regular"), X1 - X0, TEXT);
};

export const diagrams: Record<string, Diagram> = { sdt, shapes2d, shapes3d, pyth, soh, stats, bell };
