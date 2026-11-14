import type { RGB } from "../config.ts";
import type { Draw } from "../draw.ts";

/** A hand-drawn card body: draws below the header, starting at y, in the category accent colour. */
export type Diagram = (d: Draw, y: number, acc: RGB, data: Record<string, any>) => void;
