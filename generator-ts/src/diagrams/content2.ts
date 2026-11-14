// Hand-drawn diagrams ported from content2.py (Space, Money & thinking, History).
import type { Diagram } from "./types.ts";
import { CARD, CARD_LINE, MUTED, TEXT, X0, X1, Y1, type RGB } from "../config.ts";
import { circle, ellipse, line, paint, para, rect, rich_para, rrect, text, wrap, type Pt } from "../draw.ts";
import { font } from "../fonts.ts";
import { item_block } from "../cards.ts";

const rad = (a: number) => (a * Math.PI) / 180;

/** Python's f"{v:,.0f}": round half to even, thousands separators. */
function fmtThousands(v: number): string {
  let r = Math.round(v);
  if (Math.abs(v % 1) === 0.5 && r % 2 !== 0) r -= 1;
  return r.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

const solar: Diagram = (d, y, acc) => {
  const planets: [string, number, RGB][] = [["Mercury", 4.9, [170, 160, 150]], ["Venus", 12.1, [230, 190, 120]], ["Earth", 12.7, [80, 150, 230]], ["Mars", 6.8, [220, 100, 70]],
    ["Jupiter", 143, [215, 170, 130]], ["Saturn", 120, [225, 200, 150]], ["Uranus", 51, [150, 220, 230]], ["Neptune", 49.5, [80, 110, 230]]];
  const cy = y + 330;
  // Sun: a big disc whose bottom is cut off at cy + 260 (Pillow mask in the original).
  const clip = d.uid("sunclip");
  d.def(`<clipPath id="${clip}"><rect x="-10000" y="${y}" width="20000" height="${cy + 260 - y}"/></clipPath>`);
  d.add(`<g clip-path="url(#${clip})">`);
  ellipse(d, [X0 - 480, cy - 330, X0 + 180, cy + 330], [255, 190, 60]);
  d.add(`</g>`);
  text(d, [X0 + 30, cy], "Sun", font(48, "Bold", true), [60, 40, 10], "lm");
  let x = X0 + 260;
  const gaps = [150, 160, 170, 170, 330, 380, 250, 230];
  planets.forEach(([n, dia, col], i) => {
    const g = gaps[i];
    const r = Math.max(dia ** 0.55 * 6.2, 16);
    x += g / 2;
    if (n === "Saturn") ellipse(d, [x - r * 1.9, cy - r * 0.45, x + r * 1.9, cy + r * 0.45], null, [240, 220, 170], 6);
    circle(d, [x, cy], r, col);
    text(d, [x, cy + 170], n, font(38, "SemiBold"), TEXT, "ma");
    x += g / 2 + 10;
  });
  text(d, [X0, cy + 330], "My Very Easy Method Just Speeds Up Naming", font(62, "Bold", true), acc);
  para(d, [X0, cy + 440], "Planet sizes roughly to scale with each other (distances are not). Pluto was reclassified as a dwarf planet in 2006. The Sun holds 99.8% of the solar system's mass.", font(38, "Regular"), X1 - X0, TEXT);
};

const seasons: Diagram = (d, y, acc) => {
  const cx = 1380, cy = y + 430;
  ellipse(d, [cx - 900, cy - 300, cx + 900, cy + 300], null, CARD_LINE, 4);
  circle(d, [cx, cy], 160, [255, 190, 60]);
  text(d, [cx, cy], "Sun", font(40, "Bold"), [60, 40, 10], "mm");
  for (const [px, lab] of [[cx - 900, "June", "Northern summer: north pole tilted towards the Sun"], [cx + 900, "December", "Northern winter: north pole tilted away"]] as const) {
    circle(d, [px, cy], 130, [70, 140, 230]);
    const dx = 100 * Math.sin(rad(23.4)), dy = 70 * Math.cos(rad(23.4));
    line(d, [[px + dx * 1.9, cy - dy * 1.9], [px - dx * 1.9, cy + dy * 1.9]], TEXT, 5);
    text(d, [px + dx * 2.1, cy - dy * 2.1 - 10], "N", font(34, "Bold"), acc, "mb");
    text(d, [px, cy + 190], lab, font(52, "Bold", true), TEXT, "ma");
  }
  para(d, [X0, Y1 - 210], "Seasons come from Earth's 23.4° tilt, not its distance from the Sun. The axis always points the same way in space, so each hemisphere takes turns leaning towards the Sun. Earth is actually closest to the Sun in early January.", font(38, "Regular"), X1 - X0, TEXT);
};

const moon: Diagram = (d, y, acc) => {
  const names = ["New", "Waxing crescent", "First quarter", "Waxing gibbous", "Full", "Waning gibbous", "Last quarter", "Waning crescent"];
  const w = (X1 - X0) / 8, r = 100;
  const dark: RGB = [40, 52, 80], light: RGB = [240, 236, 220];
  names.forEach((n, i) => {
    const cx = X0 + w * i + w / 2, cy = y + 230;
    const ph = i / 8;
    const k = Math.cos(2 * Math.PI * ph); // 1 new .. -1 full
    // dark disc, then (clipped to the disc) the lit half plus/minus the terminator ellipse
    const clip = d.uid("moon");
    d.def(`<clipPath id="${clip}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`);
    circle(d, [cx, cy], r, dark);
    d.add(`<g clip-path="url(#${clip})">`);
    if (ph <= 0.5) rect(d, [cx, cy - r, cx + r, cy + r], light); // right half lit (waxing)
    else rect(d, [cx - r, cy - r, cx, cy + r], light);
    const ew = Math.abs(k) * r;
    if (ew > 0) d.add(`<ellipse cx="${cx}" cy="${cy}" rx="${ew}" ry="${r}" ${paint(k > 0 ? dark : light)}/>`);
    d.add(`</g>`);
    text(d, [cx, cy + 140], n, font(32, "SemiBold"), TEXT, "ma");
  });
  let yy = y + 480;
  for (const [t, s] of [["Lunar cycle", "~29.5 days from new moon to new moon: the origin of the word \"month\"."],
    ["Waxing / waning", "Waxing = the lit part grows; waning = it shrinks. In the Northern Hemisphere a waxing moon is lit on the right."],
    ["Why phases happen", "Half the Moon is always lit by the Sun; we see different amounts of that half as it orbits us."]]) {
    yy = rich_para(d, [X0, yy], [[t + ":  ", font(42, "Bold"), acc], [s, font(40, "Regular"), TEXT]], X1 - X0) + 24;
  }
};

const polaris: Diagram = (d, _y, acc) => {
  const stars: Pt[] = [[560, 820], [760, 790], [930, 840], [1100, 890], [1130, 1080], [1400, 1100], [1410, 900]];
  const faint: RGB = [90, 110, 160];
  for (let i = 0; i + 1 < stars.length; i++) line(d, [stars[i], stars[i + 1]], faint, 3);
  line(d, [stars[3], stars[6]], faint, 3);
  for (const s of stars) circle(d, s, 14, TEXT);
  const pol: Pt = [1440, 400];
  line(d, [stars[6], stars[5]], acc, 4);
  // dashed pointer line
  const [x1, y1] = stars[5], [x2, y2] = pol;
  for (let t = 0; t < 20; t += 2) {
    const a = t / 20, b = (t + 1) / 20;
    line(d, [[x1 + (x2 - x1) * a, y1 + (y2 - y1) * a], [x1 + (x2 - x1) * b, y1 + (y2 - y1) * b]], acc, 4);
  }
  circle(d, pol, 26, acc);
  text(d, [pol[0] + 50, pol[1]], "Polaris, the North Star", font(48, "Bold", true), acc, "lm");
  text(d, [980, 1170], "The Plough (Big Dipper)", font(40, "SemiBold"), MUTED, "ma");
  para(d, [1720, 640], "Follow the two stars at the end of the Plough's \"pan\" about five times their gap. Polaris sits almost exactly above the North Pole, so it marks north and barely moves all night.", font(40, "Regular"), 720, TEXT);
};

const compound: Diagram = (d, y, acc) => {
  const gx0 = X0 + 140, gx1 = 1650, gy0 = y + 30, gy1 = Y1 - 90;
  const maxv = 80000;
  for (let v = 0; v <= 80000; v += 20000) {
    const yy = gy1 - (gy1 - gy0) * v / maxv;
    line(d, [[gx0, yy], [gx1, yy]], [40, 55, 85], 2);
    text(d, [gx0 - 20, yy], `€${Math.floor(v / 1000)}k`, font(30, "Regular"), MUTED, "rm");
  }
  const bw = (gx1 - gx0) / 31;
  const marks = [0, 10, 20, 30];
  for (let t = 0; t < 31; t++) {
    const v = 10000 * 1.07 ** t;
    const x = gx0 + t * bw;
    const hh = (gy1 - gy0) * v / maxv;
    const col: RGB = marks.includes(t) ? acc : [60, 110, 120];
    rect(d, [x + 4, gy1 - hh, x + bw - 4, gy1], col);
    if (marks.includes(t)) {
      text(d, [x + bw / 2, gy1 - hh - 14], `€${fmtThousands(v / 1000)}k`, font(34, "Bold"), TEXT, "mb");
      text(d, [x + bw / 2, gy1 + 14], `Year ${t}`, font(28, "SemiBold"), MUTED, "ma");
    }
  }
  const tx = 1760;
  let yy = y + 40;
  for (const [t, s] of [["Returns earn returns", "€10,000 growing 7% a year becomes ~€20,000 in 10 years and ~€76,000 in 30."],
    ["Time matters most", "The last 10 years add more than the first 20 combined."],
    ["Works against you too", "Credit-card debt compounds the same way."]]) {
    yy = item_block(d, tx, yy, 680, t, s, acc, 44, 34) + 40;
  }
};

// Python: timeline(events, note) closure factory; the card JSON carries the arguments
// as data.events / data.note. (note is unused by the drawing, as in the original.)
const timeline: Diagram = (d, y, acc, data) => {
  const events = data.events as [string, string][];
  const n = events.length;
  const ly = y + (Y1 - y) / 2;
  line(d, [[X0, ly], [X1, ly]], acc, 6);
  const w = (X1 - X0) / n;
  const wf = font(54, "Bold", true), bf = font(38, "Regular");
  events.forEach(([when, what], i) => {
    const cx = X0 + w * i + w / 2;
    circle(d, [cx, ly], 18, acc);
    const up = i % 2 === 0;
    const ty = up ? ly - 60 : ly + 60;
    line(d, [[cx, ly], [cx, ty]], acc, 3);
    if (up) {
      const lines = wrap(d, what, bf, w * 1.7);
      let yy = ty - 20 - lines.length * 50;
      text(d, [cx, yy - 70], when, wf, acc, "ma");
      for (const ln of lines) { text(d, [cx, yy], ln, bf, TEXT, "ma"); yy += 50; }
    } else {
      text(d, [cx, ty + 20], when, wf, acc, "ma");
      let yy = ty + 84;
      for (const ln of wrap(d, what, bf, w * 1.7)) { text(d, [cx, yy], ln, bf, TEXT, "ma"); yy += 50; }
    }
  });
};

const ukmap: Diagram = (d, y, acc) => {
  // nested boxes
  rrect(d, [X0, y, 1400, Y1], 30, [22, 34, 58], MUTED, 3);
  text(d, [X0 + 30, y + 24], "THE BRITISH ISLES (the islands, incl. all of Ireland)", font(28, "SemiBold"), MUTED);
  rrect(d, [X0 + 40, y + 90, 1360, Y1 - 40], 26, [28, 44, 74], acc, 4);
  text(d, [X0 + 70, y + 112], "UNITED KINGDOM (the country)", font(30, "SemiBold"), acc);
  rrect(d, [X0 + 80, y + 180, 1060, Y1 - 80], 22, [36, 56, 92], [140, 180, 255], 3);
  text(d, [X0 + 110, y + 200], "GREAT BRITAIN (the big island)", font(28, "SemiBold"), [140, 180, 255]);
  ["England", "Scotland", "Wales"].forEach((n, i) => {
    rrect(d, [X0 + 120, y + 270 + i * 175, 1020, y + 420 + i * 175], 18, CARD);
    text(d, [X0 + 160, y + 345 + i * 175], n, font(54, "Bold", true), TEXT, "lm");
  });
  rrect(d, [1090, y + 270, 1320, y + 420], 18, CARD);
  para(d, [1110, y + 290], "Northern Ireland", font(38, "Bold", true), 200, TEXT);
  rrect(d, [1440, y + 90, X1, y + 420], 26, [28, 50, 40], [88, 214, 141], 3);
  text(d, [1480, y + 130], "Republic of Ireland", font(50, "Bold", true), [120, 230, 160]);
  para(d, [1480, y + 210], "An independent country since 1922 (Irish Free State). Part of the British Isles geographically, not of the UK.", font(34, "Regular"), 900, TEXT);
  para(d, [1440, y + 500], "Also in the British Isles: the Isle of Man and the Channel Islands, which are Crown Dependencies, not part of the UK.", font(36, "Regular"), 1000, MUTED);
};

export const diagrams: Record<string, Diagram> = { solar, seasons, moon, polaris, compound, timeline, ukmap };
