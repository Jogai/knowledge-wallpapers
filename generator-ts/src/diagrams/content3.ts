import type { Diagram } from "./types.ts";
import { type RGB, TEXT, MUTED, CARD, CARD_LINE, X0, X1, Y1 } from "../config.ts";
import { font } from "../fonts.ts";
import { text, rrect, circle, para, rich_para, mix } from "../draw.ts";

const DARK: RGB = [20, 24, 40];

const movements: Diagram = (d, y, acc) => {
  const mv: [string, string, string][] = [["Renaissance", "1400–1600", "Realism, perspective"], ["Baroque", "1600–1750", "Drama, light and dark"], ["Romanticism", "1800–1850", "Emotion, wild nature"],
    ["Impressionism", "1870s", "Light, quick brushstrokes"], ["Expressionism", "1905–1930", "Distorted for feeling"], ["Cubism", "1907–1920s", "Many viewpoints at once"],
    ["Surrealism", "1920s–40s", "Dreams, the unconscious"], ["Abstract", "1940s–50s", "No recognisable subject"], ["Pop Art", "1950s–60s", "Ads, comics, celebrity"]];
  const cols = 3, w = (X1 - X0 - 40 * 2) / 3, h = (Y1 - y - 40 * 2) / 3;
  mv.forEach(([n, when, what], i) => {
    const r = Math.floor(i / cols), c = i % cols;
    const bx = X0 + c * (w + 40), by = y + r * (h + 40);
    rrect(d, [bx, by, bx + w, by + h], 22, CARD, CARD_LINE, 2);
    text(d, [bx + 36, by + 30], `${i + 1}`, font(40, "Bold", true), acc);
    text(d, [bx + 100, by + 30], n, font(54, "Bold", true), TEXT);
    text(d, [bx + 100, by + 104], when, font(36, "SemiBold"), acc);
    text(d, [bx + 100, by + 160], what, font(36, "Regular"), MUTED);
  });
};

const ladder: Diagram = (d, y, acc) => {
  const lv: [string, string][] = [["Kingdom", "Animalia"], ["Phylum", "Chordata"], ["Class", "Mammalia"], ["Order", "Primates"], ["Family", "Hominidae"], ["Genus", "Homo"], ["Species", "sapiens"]];
  const h = (Y1 - y) / 7;
  lv.forEach(([k, v], i) => {
    const w = 1500 - i * 120, bx = X0;
    rrect(d, [bx, y + i * h, bx + w, y + (i + 1) * h - 12], 18, mix(CARD, acc, 0.1 + i * 0.09));
    text(d, [bx + 40, y + i * h + h / 2 - 6], k, font(50, "Bold", true), TEXT, "lm");
    text(d, [bx + 520, y + i * h + h / 2 - 6], v, font(46, "Regular"), [230, 240, 225], "lm");
  });
  para(d, [1950, y + 40], "King Philip Came Over For Good Soup", font(56, "Bold", true), 490, acc);
  para(d, [1950, y + 300], "Each level is a smaller group. Humans are Homo sapiens: the genus and species names, always in italics.", font(38, "Regular"), 490, TEXT);
};

const knuckles: Diagram = (d, y, acc) => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pattern = [1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1];
  const w = (X1 - X0) / 12;
  const base = y + 360;
  months.forEach((m, i) => {
    const cx = X0 + w * i + w / 2;
    if (pattern[i]) {
      circle(d, [cx, base - 120], 60, acc);
      text(d, [cx, base - 120], "31", font(44, "Bold", true), DARK, "mm");
    } else {
      circle(d, [cx, base], 40, CARD, CARD_LINE, 3);
      text(d, [cx, base], m === "Feb" ? "28/29" : "30", font(m === "Feb" ? 28 : 36, "Bold"), TEXT, "mm");
    }
    text(d, [cx, base + 80], m, font(38, "SemiBold"), TEXT, "ma");
  });
  let yy = base + 200;
  for (const [t, s] of [["Knuckle trick", "Make fists and count across: every knuckle (bump) month has 31 days; every dip has 30 (or February's 28/29). July and August are both knuckles."],
    ["Leap years", "Every 4 years, except century years not divisible by 400: 2000 was a leap year, 1900 wasn't."]]) {
    yy = rich_para(d, [X0, yy], [[t + ":  ", font(42, "Bold"), acc], [s, font(40, "Regular"), TEXT]], X1 - X0) + 30;
  }
};

const binary: Diagram = (d, y, acc) => {
  const vals = [128, 64, 32, 16, 8, 4, 2, 1];
  const bits = [0, 0, 1, 0, 1, 0, 1, 0];
  const w = (X1 - X0) / 8;
  vals.forEach((v, i) => {
    const b = bits[i], bx = X0 + i * w;
    text(d, [bx + w / 2, y + 30], String(v), font(44, "SemiBold"), MUTED, "ma");
    rrect(d, [bx + 20, y + 100, bx + w - 20, y + 340], 26, b ? acc : CARD, CARD_LINE, 2);
    text(d, [bx + w / 2, y + 220], String(b), font(130, "Bold", true), b ? DARK : MUTED, "mm");
  });
  text(d, [X0, y + 400], "00101010  =  32 + 8 + 2  =  42", font(64, "Bold", true), acc);
  let yy = y + 530;
  for (const [t, s] of [["Bit", "A single 0 or 1. 8 bits = 1 byte, enough for one letter."],
    ["Bigger units", "KB → MB → GB → TB (kilobyte, megabyte, gigabyte, terabyte), each roughly 1,000× bigger."],
    ["Binary", "Base 2: each place is worth double the one to its right. 1, 10, 11, 100 = 1, 2, 3, 4."]]) {
    yy = rich_para(d, [X0, yy], [[t + ":  ", font(40, "Bold"), acc], [s, font(38, "Regular"), TEXT]], X1 - X0) + 20;
  }
};

export const diagrams: Record<string, Diagram> = { movements, ladder, knuckles, binary };
