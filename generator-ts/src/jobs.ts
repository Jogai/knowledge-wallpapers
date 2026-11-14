// Every wallpaper is a job with a stable output name; main.ts fans them out to workers.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CONTENT, DATA, folderFor, slug } from "./config.ts";
import type { CardSpec } from "./cards.ts";
import type { Options } from "./output.ts";
import type { Draw } from "./draw.ts";

export type Job =
  | { type: "card"; index: number; subject: string; name: string }
  | { type: "map"; key: string; subject: string; name: string }
  | { type: "element"; number: number; subject: string; name: string }
  | { type: "country"; cca2: string; subject: string; name: string };

export const loadJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

export function listJobs(): Job[] {
  const jobs: Job[] = [];
  // content cards, numbered per folder in file order (as the Python generator did)
  const cards = loadJson<CardSpec[]>(join(CONTENT, "cards.json"));
  const count = new Map<string, number>();
  cards.forEach((c, index) => {
    const folder = folderFor(c.category);
    const n = (count.get(folder) ?? 0) + 1;
    count.set(folder, n);
    jobs.push({ type: "card", index, subject: slug(folder), name: `${slug(c.category)} - ${String(n).padStart(2, "0")} ${slug(c.title)}` });
  });
  for (const [key, title] of [["continents", "Continents and oceans"], ["lines", "Lines on the map"]])
    jobs.push({ type: "map", key, subject: folderFor("Geography"), name: `Geography - Map - ${title}` });
  // elements
  const el = loadJson<{ elements: { number: number; name: string; symbol: string }[] }>(join(DATA, "pt.json")).elements.filter((e) => e.number <= 118);
  const names = loadJson<{ names: Record<string, string> }>(join(CONTENT, "elements.json")).names;
  for (const e of el)
    jobs.push({ type: "element", number: e.number, subject: folderFor("Elements"),
      name: `Elements - ${slug(`${String(e.number).padStart(3, "0")} ${names[e.number] ?? e.name} (${e.symbol})`)}` });
  // countries: UN members plus Vatican City and Palestine
  const countries = loadJson<{ cca2: string; unMember?: boolean; name: { common: string } }[]>(join(DATA, "countries.json"));
  const fixes = loadJson<{ names: Record<string, string> }>(join(CONTENT, "country-fixes.json")).names;
  for (const x of countries)
    if (x.unMember || x.cca2 === "VA" || x.cca2 === "PS")
      jobs.push({ type: "country", cca2: x.cca2, subject: folderFor("Countries"), name: `Country - ${fixes[x.cca2] ?? x.name.common}`.replace(/\//g, "-") });
  return jobs;
}

let cardSpecs: CardSpec[] | null = null;

/** Build the drawing for a job (no rendering yet). */
export async function drawJob(job: Job): Promise<Draw> {
  if (job.type === "card") {
    cardSpecs ??= loadJson<CardSpec[]>(join(CONTENT, "cards.json"));
    const { renderCard } = await import("./cards.ts");
    return renderCard(cardSpecs[job.index]);
  }
  if (job.type === "map") return (await import("./maps.ts")).renderMap(job.key);
  if (job.type === "element") return (await import("./elements.ts")).renderElement(job.number);
  return (await import("./countries.ts")).renderCountry(job.cca2);
}

export async function runJob(job: Job, o: Options) {
  const d = await drawJob(job);
  const { finish } = await import("./output.ts");
  return finish(d, job.subject, job.name, o);
}
