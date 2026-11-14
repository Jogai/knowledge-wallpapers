import type { Diagram } from "./types.ts";
import type { RGB } from "../config.ts";
import { TEXT, MUTED, CARD, CARD_LINE, X0, X1, Y1 } from "../config.ts";
import { font } from "../fonts.ts";
import type { Pt } from "../draw.ts";
import { text, para, rich_para, rrect, rect, line, poly, circle } from "../draw.ts";
import { item_block } from "../cards.ts";

const rad = (a: number) => (a * Math.PI) / 180;
/** Python's f"{v:g}" for the plain decimals used here. */
const g = (v: number) => String(Number(v.toPrecision(6)));

export const diagrams: Record<string, Diagram> = {
  compass(d, _y, acc) {
    const cx = 760, cy = 830, r = 380;
    circle(d, [cx, cy], r, CARD, CARD_LINE, 4);
    for (let a = 0; a < 360; a += 15) {
      const rr = r - (a % 90 === 0 ? 40 : a % 45 === 0 ? 22 : 12);
      const x1 = cx + r * Math.sin(rad(a)), y1 = cy - r * Math.cos(rad(a));
      const x2 = cx + rr * Math.sin(rad(a)), y2 = cy - rr * Math.cos(rad(a));
      line(d, [[x1, y1], [x2, y2]], MUTED, 3);
    }
    poly(d, [[cx, cy - r + 70], [cx + 40, cy], [cx, cy + 20], [cx - 40, cy]], [255, 100, 100], null);
    poly(d, [[cx, cy + r - 70], [cx + 40, cy], [cx, cy - 20], [cx - 40, cy]], [200, 210, 230], null);
    const card: [string, Pt][] = [["N", [0, -1]], ["E", [1, 0]], ["S", [0, 1]], ["W", [-1, 0]]];
    for (const [lab, [dx, dy]] of card)
      text(d, [cx + dx * (r + 70), cy + dy * (r + 70)], lab, font(76, "Bold", true), acc, "mm");
    const inter: [string, number][] = [["NE", 45], ["SE", 135], ["SW", 225], ["NW", 315]];
    for (const [lab, a] of inter)
      text(d, [cx + (r - 95) * Math.sin(rad(a)), cy - (r - 95) * Math.cos(rad(a))], lab, font(38, "SemiBold"), MUTED, "mm");
    const tx = 1400;
    let yy = 420;
    for (const [t, s] of [
      ["Never Eat Soggy Waffles", "North, East, South, West: clockwise round the compass."],
      ["Sunrise and sunset", "The sun rises roughly in the east and sets roughly in the west."],
      ["Midday sun", "In the Northern Hemisphere the sun is due south at midday, so your shadow points north."],
      ["Bearings", "Measured clockwise from north: east = 90°, south = 180°, west = 270°."],
    ]) yy = item_block(d, tx, yy, 1000, t, s, acc, 46, 36) + 46;
  },

  air(d, y) {
    const parts: [string, number, RGB][] = [["Nitrogen", 78.08, [100, 160, 255]], ["Oxygen", 20.95, [88, 214, 141]], ["Argon", 0.93, [255, 196, 87]], ["CO₂ + others", 0.04, [255, 120, 120]]];
    const bx = X0, by = y + 60, bw = X1 - X0, bh = 140;
    let x = bx;
    for (const [name, pct, col] of parts) {
      let w = Math.max((bw * pct) / 100, 12);
      if (name === "CO₂ + others") w = 12;
      rect(d, [x, by, x + w, by + bh], col);
      x += w;
    }
    const yy = by + bh + 80;
    parts.forEach(([name, pct, col], i) => {
      const cx = X0 + i * 540;
      rect(d, [cx, yy + 8, cx + 30, yy + 38], col);
      text(d, [cx + 48, yy], name, font(42, "SemiBold"), TEXT);
      text(d, [cx + 48, yy + 58], `${g(pct)}%`, font(84, "Bold", true), col);
    });
    para(d, [X0, yy + 220], "Plus variable water vapour (0–4%). CO₂ (carbon dioxide) is only about 0.04% of air, yet it is the main gas driving climate change because it traps heat.", font(38, "Regular"), 2000, TEXT);
  },

  layers(d, y) {
    const L: [string, string, string, RGB][] = [
      ["Exosphere", "600 km +", "Air thins out into space", [40, 30, 80]],
      ["Thermosphere", "85 – 600 km", "Auroras · Space Station orbits at ~400 km", [45, 45, 110]],
      ["Mesosphere", "50 – 85 km", "Coldest layer (down to −90 °C) · meteors burn up", [40, 70, 140]],
      ["Stratosphere", "12 – 50 km", "Ozone layer blocks UV (ultraviolet) light · jets cruise at its base", [40, 100, 170]],
      ["Troposphere", "0 – 12 km", "All weather and clouds · ~6.5 °C colder per km up", [50, 135, 200]],
    ];
    const top = y, bot = Y1;
    const h = (bot - top) / L.length;
    L.forEach(([n, ht, desc, col], i) => {
      const yy = top + i * h;
      rrect(d, [X0, yy, X1, yy + h - 10], 18, col);
      text(d, [X0 + 40, yy + h / 2 - 34], n, font(50, "Bold", true), TEXT, "lm");
      text(d, [X0 + 40, yy + h / 2 + 22], ht, font(34, "SemiBold"), [210, 225, 255], "lm");
      text(d, [X0 + 760, yy + h / 2 - 5], desc, font(36, "Regular"), TEXT, "lm");
    });
  },

  clouds(d, y, acc) {
    const bands: [string, string[], string][] = [
      ["HIGH  6–13 km", ["Cirrus", "Cirrostratus", "Cirrocumulus"], "Thin, wispy ice crystals. Cirrus often means a front is coming."],
      ["MIDDLE  2–6 km", ["Altostratus", "Altocumulus"], "Grey sheets or rows of puffy patches; rain may follow."],
      ["LOW  0–2 km", ["Stratus", "Stratocumulus", "Nimbostratus"], "Flat grey layers; drizzle or steady rain from nimbostratus."],
      ["TALL  0–13 km", ["Cumulus", "Cumulonimbus"], "Puffy heaps. When they tower into an anvil: thunder, hail, gusts."],
    ];
    const h = (Y1 - y) / 4;
    bands.forEach(([lab, names, desc], i) => {
      const yy = y + i * h;
      rrect(d, [X0, yy, X1, yy + h - 18], 20, CARD, CARD_LINE, 2);
      text(d, [X0 + 36, yy + 30], lab, font(28, "SemiBold"), acc);
      text(d, [X0 + 36, yy + 74], names.join(" · "), font(48, "Bold", true), TEXT);
      text(d, [X0 + 36, yy + 140], desc, font(34, "Regular"), [215, 222, 238]);
    });
  },

  spectrum(d, y, acc) {
    const cols: [string, RGB][] = [["Red", [230, 50, 50]], ["Orange", [245, 140, 40]], ["Yellow", [245, 220, 60]], ["Green", [70, 190, 90]], ["Blue", [60, 120, 230]], ["Indigo", [75, 60, 170]], ["Violet", [150, 80, 200]]];
    const w = (X1 - X0) / 7;
    cols.forEach(([n, c], i) => {
      rect(d, [X0 + i * w, y + 20, X0 + (i + 1) * w, y + 240], c);
      text(d, [X0 + i * w + w / 2, y + 290], n, font(40, "SemiBold"), TEXT, "mm");
    });
    text(d, [X0, y + 340], "Richard Of York Gave Battle In Vain", font(54, "Bold", true), acc);
    let yy = y + 450;
    for (const [t, s] of [
      ["Why the sky is blue", "Air scatters short blue wavelengths much more than red ones (Rayleigh scattering)."],
      ["Why sunsets are red", "Low sunlight crosses far more air, so the blue is scattered away before it reaches you."],
      ["Seeing a rainbow", "Sun behind you, rain in front, and the sun lower than 42° in the sky."],
    ]) {
      rich_para(d, [X0, yy], [[t + ":  ", font(38, "Bold"), acc], [s, font(38, "Regular"), TEXT]], X1 - X0);
      yy += 72;
    }
  },

  ph(d, y) {
    const cols: RGB[] = [[230, 40, 40], [240, 80, 40], [245, 120, 40], [245, 160, 40], [240, 200, 40], [200, 220, 50], [140, 210, 70], [70, 190, 90], [50, 170, 140], [50, 150, 190], [50, 120, 220], [70, 90, 220], [100, 70, 200], [120, 50, 180], [140, 40, 160]];
    const w = (X1 - X0) / 15;
    const ex: Record<number, string> = { 0: "Battery acid", 2: "Lemon juice", 3: "Cola", 5: "Coffee", 7: "Pure water", 8: "Sea water", 10: "Soap", 12: "Bleach", 14: "Drain cleaner" };
    for (let i = 0; i < 15; i++) {
      const x = X0 + i * w;
      rect(d, [x, y + 120, x + w - 4, y + 340], cols[i]);
      text(d, [x + w / 2, y + 230], String(i), font(64, "Bold", true), [255, 255, 255], "mm");
      if (i in ex) {
        const yy = y + 380 + (i % 2) * 60;
        text(d, [x + w / 2, yy], ex[i], font(30, "SemiBold"), TEXT, "ma");
      }
    }
    text(d, [X0, y + 40], "◀  ACIDIC", font(40, "Bold"), [255, 120, 100]);
    text(d, [(X0 + X1) / 2, y + 40], "NEUTRAL", font(40, "Bold"), [120, 220, 120], "ma");
    text(d, [X1, y + 40], "ALKALINE  ▶", font(40, "Bold"), [150, 140, 255], "ra");
    para(d, [X0, y + 560], "pH (potential of hydrogen) runs from 0 to 14. Each step is 10× stronger: lemon juice (pH 2) is about 100,000 times more acidic than pure water (pH 7). Blood is slightly alkaline, ~7.4.", font(38, "Regular"), X1 - X0, TEXT);
  },
};
