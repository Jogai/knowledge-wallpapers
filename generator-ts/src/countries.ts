// One wallpaper per country (from countries.py + globe.py): flag, facts, globe, close-up.
import { geoCentroid, geoGraticule, geoOrthographic, geoPath, type GeoProjection } from "d3-geo";
import type { MultiPolygon, Polygon } from "geojson";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ACCENTS, CARD, CARD_LINE, CONTENT, DATA, MUTED, TEXT } from "./config.ts";
import { Draw, para, rich_line, rrect, tag, text, tw } from "./draw.ts";
import { font } from "./fonts.ts";
import { loadJson } from "./jobs.ts";
import { countries as geo, labelPoint, largestPart, polyBounds, simplified } from "./geo.ts";

const OCEAN = "#0e2140", LAND = "#4d6796", EDGE = "#1a2c4c", HI = "#ffb547";

interface CountryInfo {
  cca2: string; cca3: string; name: { common: string }; capital?: string[]; region: string; subregion?: string;
  languages?: Record<string, string>; currencies?: Record<string, { name: string }>; area: number; latlng: [number, number];
}
let info: CountryInfo[] | null = null;
let facts: Record<string, string> | null = null;
let fixes: { names: Record<string, string>; capitals: Record<string, string> } | null = null;

// Python-style number formatting
const fixed = (v: number, n: number) => v.toFixed(n);
const grouped = (v: number) => Math.round(v).toLocaleString("en-US");
function fmtPop(n: number) {
  if (n >= 1e9) return `${fixed(n / 1e9, 2)} billion`;
  if (n >= 1e6) return n < 1e8 ? `${fixed(n / 1e6, 1)} million` : `${fixed(n / 1e6, 0)} million`;
  if (n >= 1e3) return `${fixed(n / 1e3, 0)} thousand`;
  return grouped(n);
}
function fmtArea(a: number) {
  if (a >= 1e6) return `${fixed(a / 1e6, 2)} million km²`;
  return a >= 10 ? `${grouped(a)} km²` : `${a} km²`;
}

function flagSize(svg: string, maxw: number, maxh: number): [number, number] {
  const vb = svg.match(/viewBox="([^"]+)"/)?.[1].split(/[\s,]+/).map(Number);
  let w = vb ? vb[2] : Number(svg.match(/width="([\d.]+)/)?.[1] ?? 3), h = vb ? vb[3] : Number(svg.match(/height="([\d.]+)/)?.[1] ?? 2);
  const ar = w / h;
  w = maxw; h = maxw / ar;
  if (h > maxh) { h = maxh; w = maxh * ar; }
  return [w, h];
}

const pathD = (proj: GeoProjection) => { const p = geoPath(proj); return (g: Polygon | MultiPolygon | object) => p(g as any) ?? ""; };

function globe(d: Draw, a3: string, lat: number, lon: number, cx: number, cy: number, radius: number, area: number) {
  const all = geo(), tgt = all.get(a3);
  lat = Math.max(Math.min(lat, 60), -60);
  const proj = geoOrthographic().rotate([-lon, -lat]).scale(radius).translate([cx, cy]).clipAngle(90).precision(0.3);
  const path = pathD(proj);
  // glow behind the globe
  const gid = d.uid("glow");
  d.def(`<radialGradient id="${gid}"><stop offset="0.82" stop-color="rgb(80,140,255)" stop-opacity="0.35"/><stop offset="1" stop-color="rgb(80,140,255)" stop-opacity="0"/></radialGradient>`);
  d.add(`<circle cx="${cx}" cy="${cy}" r="${radius + 70}" fill="url(#${gid})"/>`);
  d.add(`<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${OCEAN}"/>`);
  const grat = geoGraticule().stepMinor([30, 30]).extentMinor([[-180, -60.001], [180, 60.001]]).stepMajor([30, 30]).extentMajor([[-180, -90], [180, 90]]);
  d.add(`<path d="${path(grat())}" fill="none" stroke="#2a4570" stroke-opacity="0.8" stroke-width="0.45"/>`);
  let others = "";
  for (const [k, c] of all) if (k !== a3) others += path(c.simp);
  d.add(`<path d="${others}" fill="${LAND}" stroke="${EDGE}" stroke-width="0.45" stroke-linejoin="round"/>`);
  const pxDeg = 180 / Math.PI / radius; // degrees per design px at the globe centre
  if (tgt) d.add(`<path d="${path(simplified(tgt.full, pxDeg * 0.25))}" fill="${HI}" stroke="#fff3d6" stroke-width="0.7" stroke-linejoin="round"/>`);
  d.add(`<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#4f74b3" stroke-width="1.8"/>`);
  if (area < 60000) { // small countries: a ring so they can be found
    const p = proj(tgt ? labelPoint(tgt.full) : [lon, lat]);
    if (p) {
      d.add(`<circle cx="${p[0]}" cy="${p[1]}" r="24" fill="none" stroke="${HI}" stroke-width="3.5"/>`);
      d.add(`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${HI}"/>`);
    }
  }
}

function closeUp(d: Draw, a3: string, cx: number, cy: number, radius: number): boolean {
  const all = geo(), tgt = all.get(a3)!;
  const R = 6378137;
  const multi = tgt.full.coordinates.length > 1;
  const focus: Polygon | MultiPolygon = ["CHL", "FRA", "NLD", "NOR", "PRT", "FJI"].includes(a3) && multi ? largestPart(tgt.full) : tgt.full;
  const fb = polyBounds(focus);
  if (fb[2] - fb[0] > 180) return false;
  const [lon, lat] = geoCentroid(focus as any);
  const meters = geoOrthographic().rotate([-lon, -lat]).scale(R).translate([0, 0]).clipAngle(90);
  const [[bx0, by0], [bx1, by1]] = geoPath(meters).bounds(focus as any);
  const half = Math.max(Math.abs(bx0), Math.abs(bx1), Math.abs(by0), Math.abs(by1));
  const r = Math.max(half * 1.35, 160000);
  const proj = geoOrthographic().rotate([-lon, -lat]).scale((radius * R) / r).translate([cx, cy]).clipAngle(90).precision(0.2);
  const path = pathD(proj);
  const clip = d.uid("zoom");
  d.def(`<clipPath id="${clip}"><circle cx="${cx}" cy="${cy}" r="${radius}"/></clipPath>`);
  const deg = (r / 111000) * 2.5 + 2;
  const tol = ((r / R) * 180) / Math.PI / radius * 0.25; // a quarter of a design px
  let near = "";
  for (const [k, c] of all) {
    const b = c.bounds;
    if (k !== a3 && b[0] < lon + deg * 2 && b[2] > lon - deg * 2 && b[1] < lat + deg && b[3] > lat - deg) near += path(simplified(c.full, tol));
  }
  d.add(`<g clip-path="url(#${clip})"><circle cx="${cx}" cy="${cy}" r="${radius}" fill="${OCEAN}"/>` +
    `<path d="${near}" fill="${LAND}" stroke="#22375c" stroke-width="1" stroke-linejoin="round"/>` +
    `<path d="${path(simplified(tgt.full, tol))}" fill="${HI}" stroke="#fff3d6" stroke-width="1.1" stroke-linejoin="round"/>` +
    (half < r * 0.12 ? `<circle cx="${cx}" cy="${cy}" r="16" fill="none" stroke="${HI}" stroke-width="3.5"/><circle cx="${cx}" cy="${cy}" r="3" fill="${HI}"/>` : "") +
    `</g>`);
  return true;
}

export function renderCountry(cca2: string): Draw {
  const infoL = (info ??= loadJson<CountryInfo[]>(join(DATA, "countries.json")));
  const factsL = (facts ??= loadJson<Record<string, string>>(join(CONTENT, "country-facts.json")));
  const fixesL = (fixes ??= loadJson<{ names: Record<string, string>; capitals: Record<string, string> }>(join(CONTENT, "country-fixes.json")));
  const x = infoL.find((c) => c.cca2 === cca2)!;
  const a3 = x.cca3, name = fixesL.names[cca2] ?? x.name.common;
  const d = new Draw();
  const acc = ACCENTS["Countries"];
  tag(d, `COUNTRIES · ${(x.subregion || x.region).toUpperCase()}`, acc);
  // flag with a soft shadow
  const svg = readFileSync(join(DATA, "flags", `${cca2.toLowerCase()}.svg`), "utf8");
  const [fw, fh] = flagSize(svg, 760, 470), fx = 320, fy = 200;
  const sh = d.uid("shadow");
  d.def(`<filter id="${sh}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>`);
  d.add(`<rect x="${fx}" y="${fy + 8}" width="${fw}" height="${fh}" fill="black" fill-opacity="0.59" filter="url(#${sh})"/>`);
  d.add(`<image x="${fx}" y="${fy}" width="${fw}" height="${fh}" preserveAspectRatio="none" href="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}"/>`);
  d.add(`<rect x="${fx + 0.5}" y="${fy + 0.5}" width="${fw - 1}" height="${fh - 1}" fill="none" stroke="white" stroke-opacity="0.24" stroke-width="1"/>`);
  let y = fy + fh + 50;
  // name, capital
  let nf = font(112, "Bold", true);
  if (tw(d, name, nf) > 1180) nf = font(84, "Bold", true);
  if (tw(d, name, nf) > 1180) nf = font(64, "Bold", true);
  text(d, [316, y], name, nf);
  y += nf.size * 1.18;
  const cap = fixesL.capitals[cca2] ?? ((x.capital ?? []).join(", ") || "—");
  rich_line(d, [320, y], [["Capital  ", font(40, "Regular"), MUTED], [cap, font(40, "SemiBold"), TEXT]]);
  y += 86;
  // fact tiles
  const langs = Object.values(x.languages ?? {}).slice(0, 3);
  const curr = Object.values(x.currencies ?? {}).map((c) => c.name).slice(0, 2);
  const g = geo().get(a3);
  const tiles: [string, string][] = [["Population", fmtPop(g?.pop ?? 0)], ["Area", fmtArea(x.area)],
    ["Language" + (langs.length > 1 ? "s" : ""), langs.join(", ") || "—"], ["Currency", curr.join(" / ") || "—"]];
  const tws = 540, th = 128;
  tiles.forEach(([k, v0], i) => {
    const bx = 320 + (i % 2) * (tws + 24), by = y + Math.floor(i / 2) * (th + 22);
    rrect(d, [bx, by, bx + tws, by + th], 18, CARD, CARD_LINE, 2);
    text(d, [bx + 28, by + 20], k.toUpperCase(), font(24, "SemiBold"), MUTED);
    let v = v0, vf = font(38, "SemiBold");
    const max = tws - 56;
    if (tw(d, v, vf) > max) vf = font(30, "SemiBold");
    if (tw(d, v, vf) > max) vf = font(25, "SemiBold");
    while (tw(d, v, vf) > max && (v.includes(", ") || v.includes(" / "))) v = v.slice(0, v.lastIndexOf(v.includes(", ") ? ", " : " / "));
    if (tw(d, v, vf) > max) { while (tw(d, v + "…", vf) > max) v = v.slice(0, -1); v += "…"; }
    text(d, [bx + 28, by + 64], v, vf, TEXT);
  });
  y += 2 * (th + 22) + 16;
  const fact = factsL[cca2];
  if (fact) {
    text(d, [320, y], "DID YOU KNOW?", font(24, "SemiBold"), acc);
    para(d, [320, y + 40], fact, font(36, "Regular"), 1180, TEXT);
  }
  // globe, centred on the country
  let [lat, lon] = x.latlng;
  if (g) {
    [lon, lat] = x.area > 2e6 ? (geoCentroid(g.full) as [number, number]) : labelPoint(g.full);
    const fix: Record<string, [number, number]> = { USA: [-100, 40], RUS: [95, 58], FRA: [2.5, 46.5], NOR: [12, 62], NZL: [172, -41], KIR: [-170, 0], FJI: [178.5, -17.8] };
    if (fix[a3]) [lon, lat] = fix[a3];
  }
  globe(d, a3, lat, lon, 1900, 700, 498, x.area);
  const [la, lo] = x.latlng;
  text(d, [1900, 1270], `${Math.abs(la).toFixed(0)}°${la >= 0 ? "N" : "S"}  ·  ${Math.abs(lo).toFixed(0)}°${lo >= 0 ? "E" : "W"}`, font(28, "Medium"), MUTED, "ma");
  if (g && x.area < 2.5e6) {
    const zx = 2290, zy = 1140, zr = 180;
    const ring = `<circle cx="${zx}" cy="${zy}" r="${zr + 5.5}" fill="rgb(14,22,40)" stroke="rgb(${acc.slice(0, 3).join(",")})" stroke-width="5"/>`;
    const at = d.parts.length;
    if (closeUp(d, a3, zx, zy, zr)) {
      d.parts.splice(at, 0, ring);
      text(d, [2290, 1338], "CLOSE-UP", font(22, "SemiBold"), MUTED, "ma");
    }
  }
  return d;
}
