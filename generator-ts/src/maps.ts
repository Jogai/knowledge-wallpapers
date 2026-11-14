// The two world maps (from maps.py), Robinson projection.
import { geoPath, geoGraticule } from "d3-geo";
import { geoRobinson } from "d3-geo-projection";
import { X0 } from "./config.ts";
import { Draw, header } from "./draw.ts";
import { countries } from "./geo.ts";

const OCEAN = "#0e2140", LAND = "#4d6796";
const CCOL: Record<string, string> = {
  "Asia": "#f2a65a", "Africa": "#e8d26a", "North America": "#6fc3e8", "South America": "#7ad48e", "Antarctica": "#d9e2ef",
  "Europe": "#b49cf0", "Oceania": "#f08aa8", "Seven seas (open ocean)": "#4d6796",
};
// matplotlib font sizes were in points on a 2x supersampled 100-dpi figure: px = pt * 100/72 / 2
const pt = (p: number) => (p * 100) / 72 / 2;

function baseMap(d: Draw, x: number, y: number, w: number, h: number, byContinent: boolean) {
  const proj = geoRobinson().fitExtent([[x, y], [x + w, y + h]], { type: "Sphere" });
  const path = geoPath(proj);
  const sphere = path({ type: "Sphere" }) ?? "";
  d.add(`<path d="${sphere}" fill="${OCEAN}"/>`);
  const groups = new Map<string, string>();
  for (const c of countries().values()) {
    const col = byContinent ? CCOL[c.continent] ?? "#4d6796" : LAND;
    groups.set(col, (groups.get(col) ?? "") + (path(c.simp) ?? ""));
  }
  for (const [col, p] of groups) d.add(`<path d="${p}" fill="${col}" stroke="#1a2c4c" stroke-width="0.3" stroke-linejoin="round"/>`);
  d.add(`<path d="${sphere}" fill="none" stroke="#4f74b3" stroke-width="0.6"/>`);
  return proj;
}

function label(d: Draw, xy: [number, number] | null, s: string, size: number, fill: string, opts: { bold?: boolean; italic?: boolean; ha?: "start" | "middle" | "end"; va?: "center" | "baseline" } = {}) {
  if (!xy) return;
  const lines = s.split("\n"), lh = size * 1.2;
  const y0 = opts.va === "baseline" ? xy[1] : xy[1] - ((lines.length - 1) * lh) / 2 + size * 0.36;
  lines.forEach((ln, i) =>
    d.add(`<text x="${xy[0]}" y="${y0 + i * lh}" font-family="Inter" font-weight="${opts.bold ? 700 : 400}"${opts.italic ? ' font-style="italic"' : ""} font-size="${size}" fill="${fill}" text-anchor="${opts.ha ?? "middle"}">${ln}</text>`));
}

export function renderMap(key: string): Draw {
  const d = new Draw();
  if (key === "continents") {
    const y = header(d, "Geography", "Continents and oceans");
    const proj = baseMap(d, X0, y - 10, 2120, 1076, true);
    for (const [name, lon, lat] of [["NORTH\nAMERICA", -100, 45], ["SOUTH\nAMERICA", -59, -8], ["EUROPE", 20, 52], ["AFRICA", 20, 5],
      ["ASIA", 95, 48], ["OCEANIA", 135, -25], ["ANTARCTICA", 0, -80]] as const)
      label(d, proj([lon, lat]), name, pt(56), "#141c30", { bold: true });
    for (const [name, lon, lat] of [["PACIFIC\nOCEAN", -150, 5], ["PACIFIC\nOCEAN", 160, 15], ["ATLANTIC\nOCEAN", -35, 20], ["INDIAN\nOCEAN", 78, -22],
      ["SOUTHERN OCEAN", 60, -60], ["ARCTIC OCEAN", 0, 84]] as const)
      label(d, proj([lon, lat]), name, pt(44), "#9fb6e0", { italic: true });
  } else {
    const y = header(d, "Geography", "Lines on the map");
    const proj = baseMap(d, X0, y - 10, 2120, 1076, false);
    const path = geoPath(proj);
    const lines: [number, string, string][] = [[0, "Equator 0°", "#ffd166"], [23.44, "Tropic of Cancer 23.4°N", "#ff9f6b"], [-23.44, "Tropic of Capricorn 23.4°S", "#ff9f6b"],
      [66.56, "Arctic Circle 66.6°N", "#8fd3ff"], [-66.56, "Antarctic Circle 66.6°S", "#8fd3ff"]];
    const lw = pt(3);
    for (const [lat, lab, col] of lines) {
      const p = path({ type: "LineString", coordinates: Array.from({ length: 361 }, (_, i) => [-180 + i, lat]) }) ?? "";
      d.add(`<path d="${p}" fill="none" stroke="${col}" stroke-width="${lw}"${lat ? ` stroke-dasharray="${lw * 3.7} ${lw * 1.6}"` : ""}/>`);
      label(d, proj([-176, lat + 2.2]), lab, pt(40), col, { bold: true, ha: "start", va: "baseline" });
    }
    const meridian = (lon: number) => path({ type: "LineString", coordinates: Array.from({ length: 181 }, (_, i) => [lon, -90 + i]) }) ?? "";
    d.add(`<path d="${meridian(0)}" fill="none" stroke="#7ae0a0" stroke-width="${lw}"/>`);
    label(d, proj([3, -40]), "Prime Meridian 0°\n(Greenwich)", pt(40), "#7ae0a0", { bold: true, ha: "start", va: "baseline" });
    d.add(`<path d="${meridian(179.999)}${meridian(-179.9)}" fill="none" stroke="#ff7aa8" stroke-width="${lw}"/>`);
    label(d, proj([172, 10]), "Date Line\n~180°", pt(40), "#ff7aa8", { bold: true, ha: "end", va: "baseline" });
    void geoGraticule;
  }
  return d;
}
