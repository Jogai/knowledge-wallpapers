// One wallpaper per element (from elements.py: elem_card).
import { join } from "node:path";
import { ACCENTS, CARD, CARD_LINE, CONTENT, MUTED, TEXT, type RGB } from "./config.ts";
import { Draw, para, rrect, tag, text, tw } from "./draw.ts";
import { font } from "./fonts.ts";
import { loadJson } from "./jobs.ts";
import { CC, category, elements, mini_table } from "./periodic.ts";

let extra: { names: Record<string, string>; notes: Record<string, string> } | null = null;
const fmtInt = (v: number) => Math.round(v).toLocaleString("en-US");

export function renderElement(n: number): Draw {
  const ex = (extra ??= loadJson<{ names: Record<string, string>; notes: Record<string, string> }>(join(CONTENT, "elements.json")));
  const e = elements().find((x) => x.number === n)!;
  const name = ex.names[n] ?? e.name, c = category(e), col = CC[c];
  const d = new Draw();
  const acc = ACCENTS["Elements"];
  tag(d, `ELEMENTS · ${n} OF 118`, acc);
  // big tile
  const tx = 320, ty = 200, ts = 640, dark: RGB = [18, 22, 38];
  rrect(d, [tx, ty, tx + ts, ty + ts], 40, col);
  text(d, [tx + 44, ty + 34], String(n), font(84, "Bold", true), dark);
  text(d, [tx + ts / 2, ty + ts * 0.52], e.symbol, font(300, "Bold", true), dark, "mm");
  text(d, [tx + ts / 2, ty + ts - 70], e.atomic_mass.toFixed(3).replace(/0+$/, "").replace(/\.$/, ""), font(40, "SemiBold"), dark, "mm");
  // name and facts
  const rx = 1060;
  text(d, [rx, 196], name, font(120, "Bold", true), TEXT);
  text(d, [rx, 346], c, font(46, "SemiBold"), col);
  const facts: [string, string][] = [["State at room temperature", e.phase || "—"]];
  if (e.melt) facts.push(["Melts at", `${fmtInt(e.melt - 273.15)} °C`]);
  if (e.boil) facts.push(["Boils at", `${fmtInt(e.boil - 273.15)} °C`]);
  if (e.discovered_by) facts.push(["Discovered by", e.discovered_by.length < 40 ? e.discovered_by : e.discovered_by.slice(0, 38) + "…"]);
  facts.slice(0, 4).forEach(([k, v], i) => {
    const fx = rx + (i % 2) * 700, fy = 440 + Math.floor(i / 2) * 165;
    text(d, [fx, fy], k.toUpperCase(), font(28, "SemiBold"), MUTED);
    const vf = tw(d, v, font(56, "SemiBold")) > 650 ? font(40, "SemiBold") : font(56, "SemiBold");
    text(d, [fx, fy + 38], v, vf, TEXT);
  });
  const note = ex.notes[n];
  if (note) {
    rrect(d, [320, 900, 1360, 1300], 28, CARD, CARD_LINE, 2);
    text(d, [360, 940], "WORTH KNOWING", font(26, "SemiBold"), acc);
    para(d, [360, 990], note, font(46, "Regular"), 960, TEXT);
  }
  const cell = 56;
  mini_table(d, 2440 - 18 * cell, 800, cell, n);
  return d;
}
