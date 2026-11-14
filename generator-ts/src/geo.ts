// Natural Earth countries for the globes and maps (replaces globe.py's shapely/cartopy work).
import { geoArea, geoCentroid } from "d3-geo";
import type { Feature, MultiPolygon, Polygon, Position } from "geojson";
import { join } from "node:path";
import { DATA } from "./config.ts";
import { loadJson } from "./jobs.ts";

export const MERGE: Record<string, string> = { SOL: "SOM", CYN: "CYP", PSX: "PSE", SDS: "SSD" };

export interface Country {
  a3: string; continent: string; pop: number;
  full: MultiPolygon;   // full resolution (highlight, close-up)
  simp: MultiPolygon;   // simplified ~0.03° (background countries on globes and maps)
  bounds: [number, number, number, number]; // lon/lat min/max, like shapely .bounds
}

type Ring = Position[];

// d3-geo wants spherical polygons wound so their area is < 2π (the opposite of RFC 7946).
function rewind(poly: Ring[]): Ring[] {
  return geoArea({ type: "Polygon", coordinates: poly }) > 2 * Math.PI ? poly.map((r) => r.slice().reverse()) : poly;
}

function simplifyRing(r: Ring, tol: number): Ring {
  if (r.length <= 4) return r;
  const keep = new Uint8Array(r.length); keep[0] = keep[r.length - 1] = 1;
  const stack: [number, number][] = [[0, r.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = r[a], [bx, by] = r[b];
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    let maxD = -1, idx = -1;
    for (let i = a + 1; i < b; i++) {
      // distance to the segment's line; for the closed ring's first/last (same) point, to that point
      const dd = len === 0 ? Math.hypot(r[i][0] - ax, r[i][1] - ay) : Math.abs(dy * r[i][0] - dx * r[i][1] + bx * ay - by * ax) / len;
      if (dd > maxD) { maxD = dd; idx = i; }
    }
    if (maxD > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  const out = r.filter((_, i) => keep[i]);
  return out.length >= 4 ? out : [];
}

let cache: Map<string, Country> | null = null;

export function countries(): Map<string, Country> {
  if (cache) return cache;
  const g = loadJson<{ features: Feature<Polygon | MultiPolygon, Record<string, any>>[] }>(join(DATA, "ne10.geojson"));
  const acc = new Map<string, { continent: string; pop: number; polys: Ring[][] }>();
  for (const f of g.features) {
    const p = f.properties, a3 = MERGE[p.ADM0_A3] ?? p.ADM0_A3;
    const e = acc.get(a3) ?? { continent: p.CONTINENT as string, pop: 0, polys: [] as Ring[][] };
    e.pop += p.POP_EST || 0;
    const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
    e.polys.push(...polys);
    acc.set(a3, e);
  }
  cache = new Map();
  for (const [a3, e] of acc) {
    const full = e.polys.map(rewind);
    const simp = e.polys
      .map((poly) => poly.map((r) => simplifyRing(r, 0.03)).filter((r) => r.length))
      .filter((poly) => poly.length && poly[0].length).map(rewind);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const poly of e.polys) for (const [x, y] of poly[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    cache.set(a3, { a3, continent: e.continent, pop: e.pop, full: { type: "MultiPolygon", coordinates: full },
      simp: { type: "MultiPolygon", coordinates: simp }, bounds: [x0, y0, x1, y1] });
  }
  return cache;
}

/** Simplify for a given view: tol in degrees (≈ half an output pixel). Tiny rings are kept as-is, so small islands never vanish. */
export function simplified(m: MultiPolygon, tol: number): MultiPolygon {
  return { type: "MultiPolygon", coordinates: m.coordinates.map((poly) => rewind(poly.map((r) => { const s = simplifyRing(r, tol); return s.length ? s : r; }))) };
}

/** Largest polygon of a country (by spherical area). */
export function largestPart(m: MultiPolygon): Polygon {
  let best = m.coordinates[0], ba = -1;
  for (const p of m.coordinates) { const a = geoArea({ type: "Polygon", coordinates: p }); if (a > ba) { ba = a; best = p; } }
  return { type: "Polygon", coordinates: best };
}

/** A point that lies on the country: centroid of its largest part (stands in for shapely's representative_point). */
export const labelPoint = (m: MultiPolygon) => geoCentroid(largestPart(m)) as [number, number];

export function polyBounds(p: Polygon | MultiPolygon): [number, number, number, number] {
  const polys = p.type === "Polygon" ? [p.coordinates] : p.coordinates;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const poly of polys) for (const [x, y] of poly[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return [x0, y0, x1, y1];
}
