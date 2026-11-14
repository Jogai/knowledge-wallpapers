import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = join(here, "..");                // knowledge/generator-ts
export const KNOWLEDGE = join(ROOT, "..");           // knowledge/
export const DATA = join(KNOWLEDGE, "data");
export const FONTS = join(KNOWLEDGE, "fonts");
export const CONTENT = join(ROOT, "content");

export type RGB = readonly [number, number, number] | readonly [number, number, number, number];

// Layouts are designed in a 2560x1440 frame (W x H). For other aspect ratios the
// frame is widened/heightened around it: FW is always 2560, FH follows the output
// aspect, and the design frame is centred vertically at OY.
export const W = 2560, H = 1440;
export const X0 = 320, X1 = 2440, Y1 = 1330;

export interface Frame { outW: number; outH: number; FW: number; FH: number; OY: number }
export function frame(outW: number, outH: number): Frame {
  const FW = W, FH = Math.max(H, Math.round(W * outH / outW));
  return { outW, outH, FW, FH, OY: Math.floor((FH - H) / 2) };
}

export const BG1: RGB = [10, 17, 33];
export const TEXT: RGB = [238, 242, 250];
export const MUTED: RGB = [150, 165, 192];
export const FAINT: RGB = [70, 86, 118];
export const CARD: RGB = [24, 36, 62];
export const CARD_LINE: RGB = [42, 58, 92];

export const ACCENTS: Record<string, RGB> = {
  "Phonetic alphabet": [94, 196, 255],
  "Geography": [88, 214, 141],
  "Weather & atmosphere": [120, 180, 255],
  "Science": [255, 196, 87],
  "Maths": [255, 140, 105],
  "Elements": [190, 150, 255],
  "Space": [170, 140, 255],
  "First aid & body": [255, 105, 120],
  "Money & thinking": [110, 220, 200],
  "History": [240, 180, 110],
  "World": [100, 200, 240],
  "People & ideas": [255, 170, 200],
  "Culture": [255, 150, 190],
  "Nature": [130, 210, 110],
  "Language": [230, 200, 120],
  "Everyday": [160, 200, 255],
  "Technology": [100, 230, 230],
  "Countries": [255, 181, 71],
};

// Folder numbers: 01 Countries, then these from 02 on.
export const FOLDERS = ["Phonetic alphabet", "Geography", "Weather & atmosphere", "Science", "Maths", "Elements", "Space",
  "First aid & body", "Money & thinking", "History", "World", "People & ideas", "Culture", "Nature",
  "Language", "Everyday", "Technology"];

export const slug = (s: string) => s.replace(/[\\/:*?"<>|]/g, "-");
export const folderFor = (cat: string) => cat === "Countries" ? "01 Countries" : `${String(FOLDERS.indexOf(cat) + 2).padStart(2, "0")} ${cat}`;
