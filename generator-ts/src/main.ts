// Usage: node src/main.ts [--out DIR] [--size 2496x1664] [--jobs N] [--only card,map,element,country]
//                         [--match TEXT[,TEXT]] [--countries NL,BR] [--list] [--quality 92] [--effort 7]
import { availableParallelism } from "node:os";
import { join, resolve } from "node:path";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath } from "node:url";
import { KNOWLEDGE, frame } from "./config.ts";
import { listJobs, runJob, type Job } from "./jobs.ts";
import type { Options } from "./output.ts";

type Timing = Awaited<ReturnType<typeof runJob>>;

function parseArgs(argv: string[]) {
  const a: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith("--")) continue;
    const k = argv[i].slice(2);
    a[k] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
  }
  return a;
}

if (isMainThread) {
  const a = parseArgs(process.argv.slice(2));
  const [outW, outH] = (a.size ?? "2496x1664").split("x").map(Number);
  const opts: Options = {
    out: resolve(a.out ?? join(KNOWLEDGE, "output")), frame: frame(outW, outH),
    jxlQuality: Number(a.quality ?? 92), jxlEffort: Number(a.effort ?? 7),
  };
  let jobs = listJobs();
  if (a.only) { const only = new Set(a.only.split(",")); jobs = jobs.filter((j) => only.has(j.type)); }
  if (a.countries) { // exact ISO alpha-2 codes, e.g. --countries NL,BR
    const cc = new Set(a.countries.toUpperCase().split(","));
    jobs = jobs.filter((j) => j.type === "country" && cc.has(j.cca2));
  }
  if (a.match) {
    const ms = a.match.toLowerCase().split(",");
    jobs = jobs.filter((j) => ms.some((m) => j.name.toLowerCase().includes(m)));
  }
  if (a.list) { for (const j of jobs) console.log(`${j.subject}/${j.name}`); process.exit(0); }
  const nWorkers = Math.max(1, Math.min(Number(a.jobs ?? availableParallelism()), jobs.length));
  // share the cores: each worker's cjxl gets cores / workers threads (otherwise 12 workers x 12 threads fight)
  opts.cjxlThreads = Math.max(1, Math.floor(availableParallelism() / nWorkers));
  const t0 = performance.now();
  const sum: Timing = { render: 0, background: 0, composite: 0, encode: 0 };
  let done = 0, failed = 0;
  const report = (j: Job, t: Timing | null, err?: string) => {
    done++;
    if (t) for (const k of Object.keys(sum) as (keyof Timing)[]) sum[k] += t[k];
    else failed++;
    console.log(`[${done}/${jobs.length}] ${j.name}${t ? ` (${Math.round(t.render + t.background + t.composite + t.encode)} ms)` : `  FAILED: ${err}`}`);
  };
  let next = 0;
  await Promise.all(Array.from({ length: nWorkers }, () => new Promise<void>((res, rej) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: opts });
    let cur: Job | null = null;
    const feed = () => { if (next < jobs.length) { cur = jobs[next++]; w.postMessage(cur); } else { w.terminate(); res(); } };
    w.on("message", (m: { t: Timing | null; err?: string }) => { report(cur!, m.t, m.err); feed(); });
    w.on("error", rej);
    feed();
  })));
  const secs = (performance.now() - t0) / 1000;
  const fmt = (ms: number) => `${(ms / Math.max(done - failed, 1)).toFixed(0)} ms`;
  console.log(`\n${done - failed} written, ${failed} failed, ${secs.toFixed(1)} s wall with ${nWorkers} worker(s)`);
  console.log(`per image: render ${fmt(sum.render)}, background ${fmt(sum.background)}, composite ${fmt(sum.composite)}, encode ${fmt(sum.encode)}`);
  if (failed) process.exitCode = 1;
} else {
  const opts = workerData as Options;
  parentPort!.on("message", async (job: Job) => {
    try { parentPort!.postMessage({ t: await runJob(job, opts) }); }
    catch (e) { parentPort!.postMessage({ t: null, err: (e as Error).stack ?? String(e) }); }
  });
}
