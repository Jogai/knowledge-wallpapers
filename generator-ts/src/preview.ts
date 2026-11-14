// Preview image: four wallpapers, each at half size, tiled 2x2 into one image of the
// output size. Rendered from the same pipeline as the wallpapers themselves.
// Usage: node src/preview.ts --out preview.jxl [--size 2496x1664] [--pick "Name,Name,Name,Name"] [--effort 7]
import { resolve } from "node:path";
import { frame } from "./config.ts";
import { drawJob, listJobs } from "./jobs.ts";
import { compose, encodePixels, type Options, type Pixels } from "./output.ts";

const DEFAULT_PICKS = [
  "Country - Brazil",
  "Elements - 01 The periodic table",
  "Geography - Map - Continents and oceans",
  "Space - 05 Phases of the Moon",
];

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i].replace(/^--/, ""), process.argv[i + 1]);
const [outW, outH] = (args.get("size") ?? "2496x1664").split("x").map(Number);
const out = resolve(args.get("out") ?? "preview.jxl");
const picks = args.get("pick")?.split(",").map((s) => s.trim()) ?? DEFAULT_PICKS;
if (picks.length !== 4) throw new Error("--pick needs exactly four wallpaper names");

const all = listJobs();
const jobs = picks.map((name) => {
  const j = all.find((x) => x.name === name);
  if (!j) throw new Error(`no wallpaper named "${name}" (see: node src/main.ts --list)`);
  return j;
});

// render each wallpaper at the full output size, then halve it with a 2x2 box filter
const fr = frame(outW, outH);
const tw = Math.floor(outW / 2), th = Math.floor(outH / 2);
const sheet: Pixels = { w: tw * 2, h: th * 2, buf: Buffer.alloc(tw * 2 * th * 2 * 6) };
for (const [k, job] of jobs.entries()) {
  const { pixels: p } = compose(await drawJob(job), job.name, fr);
  const ox = (k % 2) * tw, oy = Math.floor(k / 2) * th;
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const dst = ((oy + y) * sheet.w + ox + x) * 6;
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) sum += p.buf.readUInt16BE(((2 * y + dy) * p.w + 2 * x + dx) * 6 + c * 2);
        sheet.buf.writeUInt16BE((sum + 2) >> 2, dst + c * 2);
      }
    }
  }
  console.log(`${k + 1}/4 ${job.name}`);
}
const opts: Options = { out: "", frame: fr, jxlQuality: 92, jxlEffort: Number(args.get("effort") ?? 7) };
await encodePixels(sheet, out, opts);
console.log(`preview written to ${out}`);
