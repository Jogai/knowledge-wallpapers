import type { Diagram } from "./types.ts";
import { diagrams as c1 } from "./content1.ts";
import { diagrams as c1b } from "./content1b.ts";
import { diagrams as c2 } from "./content2.ts";
import { diagrams as c3 } from "./content3.ts";
import { overview } from "../periodic.ts";

export const DIAGRAMS: Record<string, Diagram> = { ...c1, ...c1b, ...c2, ...c3, overview };
