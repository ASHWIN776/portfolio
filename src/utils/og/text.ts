import fs from "node:fs";
import path from "node:path";
import opentype, { type Font } from "opentype.js";

// Text is drawn as outlines, so images look the same on any build machine
// whatever fonts it has installed.
const load = (file: string): Font => {
  const buf = fs.readFileSync(path.resolve(file));
  return opentype.parse(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
  );
};

export const fonts = {
  sans: load("public/fonts/Inter-Regular.woff"),
  sansBold: load("public/fonts/Inter-SemiBold.woff"),
  mono: load("src/assets/fonts/JetBrainsMono-Regular.woff"),
};

interface TextOptions {
  /** Letter spacing in em */
  tracking?: number;
  anchor?: "start" | "middle" | "end";
}

const layout = (s: string, font: Font, size: number, tracking: number) => {
  const scale = size / font.unitsPerEm;
  const glyphs = [...s].map((c) => font.charToGlyph(c));
  let x = 0;
  const placed = glyphs.map((glyph, i) => {
    const at = x;
    x += (glyph.advanceWidth ?? 0) * scale;
    if (i < glyphs.length - 1) {
      x += font.getKerningValue(glyph, glyphs[i + 1]) * scale + tracking * size;
    }
    return { glyph, at };
  });
  return { placed, width: x };
};

export const measure = (s: string, font: Font, size: number, tracking = 0) =>
  layout(s, font, size, tracking).width;

export function text(
  s: string,
  x: number,
  y: number,
  size: number,
  font: Font,
  fill: string,
  { tracking = 0, anchor = "start" }: TextOptions = {},
) {
  const { placed, width } = layout(s, font, size, tracking);
  const left = x - { start: 0, middle: width / 2, end: width }[anchor];
  const d = placed
    .map(({ glyph, at }) => glyph.getPath(left + at, y, size).toPathData(2))
    .join("");
  return `<path d="${d}" fill="${fill}"/>`;
}

export function wrap(s: string, font: Font, size: number, width: number, tracking = 0) {
  const lines: string[] = [];
  let line = "";
  for (const word of s.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, font, size, tracking) > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return [...lines, line];
}

export function truncate(s: string, font: Font, size: number, width: number, tracking = 0) {
  if (measure(s, font, size, tracking) <= width) return s;
  let cut = s;
  while (cut && measure(`${cut}…`, font, size, tracking) > width) {
    cut = cut.slice(0, -1);
  }
  // Prefer ending on a whole word
  return `${cut.replace(/[\s,–]+\S*$/, "")}…`;
}

/** Breaks text into `count` lines of similar length, avoiding a lone last word. */
function balance(s: string, font: Font, size: number, width: number, tracking: number, count: number) {
  const words = s.split(" ");
  let bestCost = Infinity;
  let best: string[] | undefined;

  const visit = (start: number, lines: string[], cost: number) => {
    if (cost >= bestCost) return;
    if (lines.length === count) {
      bestCost = cost;
      best = lines;
      return;
    }
    const isLast = lines.length === count - 1;
    const maxEnd = words.length - (count - lines.length - 1);
    for (let end = start + 1; end <= maxEnd; end++) {
      const line = words.slice(start, end).join(" ");
      const lineWidth = measure(line, font, size, tracking);
      if (lineWidth > width) break;
      if (isLast && end < words.length) continue;

      let penalty = ((width - lineWidth) / width) ** 2 * (isLast ? 0.6 : 1);
      if (isLast) {
        if (count > 1 && end - start === 1) penalty += 0.35;
      } else {
        // Keep small words with what follows, and names in one piece
        if (/^(the|a|an|to|of|and|my)$/i.test(words[end - 1])) penalty += 0.08;
        if (/^[A-Z]\w*$/.test(words[end - 1]) && /^[A-Z]/.test(words[end])) penalty += 0.15;
      }
      visit(end, [...lines, line], cost + penalty);
    }
  };
  visit(0, [], 0);
  return best ?? wrap(s, font, size, width, tracking);
}

interface FitOptions {
  width: number;
  height: number;
  max: number;
  min: number;
  lineHeight: number;
  tracking: number;
}

/** Finds the largest size that fits the box, dropping a line if that costs little size. */
export function fit(s: string, font: Font, o: FitOptions) {
  const attempt = (min: number, maxLines: number) => {
    const fits = (size: number) => {
      const lines = wrap(s, font, size, o.width, o.tracking);
      return (
        lines.length <= maxLines &&
        (lines.length - 1) * size * o.lineHeight + size <= o.height &&
        lines.every((l) => measure(l, font, size, o.tracking) <= o.width)
      );
    };
    let size = o.max;
    while (size > min && !fits(size)) size--;
    const count = wrap(s, font, size, o.width, o.tracking).length;
    return {
      size,
      ok: fits(size),
      lines: balance(s, font, size, o.width, o.tracking, count),
    };
  };

  const full = attempt(o.min, Infinity);
  if (full.lines.length === 1) return full;

  const shorter = attempt(Math.max(o.min, full.size * 0.84), full.lines.length - 1);
  const loneWord = (lines: string[]) => lines.length > 1 && !lines.at(-1)!.includes(" ");
  return shorter.ok && (!loneWord(shorter.lines) || loneWord(full.lines)) ? shorter : full;
}

export const smartQuotes = (s: string) =>
  s
    .replace(/(^|[\s(])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|\s)'/g, "$1‘")
    .replace(/'/g, "’")
    .replace(/ - /g, "\u00a0– ");
