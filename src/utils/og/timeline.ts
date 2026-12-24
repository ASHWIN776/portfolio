import { getCollection, type CollectionEntry } from "astro:content";
import sharp from "sharp";
import { fit, fonts, measure, smartQuotes, text, truncate, wrap } from "./text";

type Entry = CollectionEntry<"blog"> | CollectionEntry<"reading">;

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

const MARGIN = 64;
const RIGHT = OG_WIDTH - MARGIN;
const BASELINE = OG_HEIGHT - 92;
const BAR_WIDTH = 5;
const BAR_GAP = 8;
const AUTHOR = "Ashwin Anil";

const color = {
  background: "#ffffff",
  ink: "#0f0f0f",
  subtitle: "#52525b",
  muted: "#6b7280",
  bar: "#c9c9d0",
  tick: "#c4c4cb",
  accent: "#2563eb",
};

const os2 = fonts.sansBold.tables.os2;
const CAP_HEIGHT = os2.sCapHeight / fonts.sansBold.unitsPerEm;

const rect = (x: number, y: number, width: number, height: number, fill: string) =>
  `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${width.toFixed(2)}" height="${height.toFixed(2)}" fill="${fill}"/>`;

const formatDate = (date: Date) => {
  const month = date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  return `${String(date.getUTCDate()).padStart(2, "0")} ${month} ${date.getUTCFullYear()}`;
};

/** Counts the words a reader sees, code included, without the markdown around them. */
export const countWords = (markdown = "") =>
  markdown
    .replace(/^import\s.+$/gm, "")
    .replace(/<Callout[^>]*?title=(['"])(.*?)\1[^>]*>/g, " $2 ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<\/?[A-Za-z][^>]*>/g, " ")
    .replace(/^\s*\d+\.\s/gm, " ")
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

const barHeight = (entry: Entry) =>
  8 + Math.sqrt(Math.min(countWords(entry.body) / 1600, 1)) * 104;

/** Nudges bars apart so that entries published days apart stay distinct. */
function spread(xs: number[]) {
  const gap = Math.min(BAR_GAP, (RIGHT - MARGIN) / xs.length);
  const out = [...xs];
  for (let pass = 0; pass < 200; pass++) {
    for (let i = 1; i < out.length; i++) {
      const overlap = gap - (out[i] - out[i - 1]);
      if (overlap > 0.01) {
        out[i] += overlap / 2;
        out[i - 1] -= overlap / 2;
      }
    }
  }
  // Keep the newest entries inside the axis
  let limit = RIGHT - BAR_WIDTH / 2;
  for (let i = out.length - 1; i >= 0 && out[i] > limit; i--, limit -= gap) out[i] = limit;
  return out;
}

/** Draws the axis with a bar for every entry, and says where each bar landed. */
function drawTimeline(entries: Entry[], isActive: (entry: Entry) => boolean) {
  const sorted = [...entries].sort((a, b) => a.data.date.getTime() - b.data.date.getTime());
  const first = sorted[0].data.date;
  const last = sorted.at(-1)!.data.date;
  const start = Date.UTC(first.getUTCFullYear(), first.getUTCMonth() - 2);
  const end = Date.UTC(last.getUTCFullYear(), last.getUTCMonth() + 1);
  const toX = (time: number) => MARGIN + ((time - start) / (end - start)) * (RIGHT - MARGIN);

  let svg = "";
  for (let month = new Date(start); month.getTime() <= end; month.setUTCMonth(month.getUTCMonth() + 1)) {
    const x = toX(month.getTime());
    const isJanuary = month.getUTCMonth() === 0;
    const height = isJanuary ? 16 : 8;
    svg += rect(x - 0.75, BASELINE - height, 1.5, height, isJanuary ? color.ink : color.tick);
    if (isJanuary) {
      svg += text(String(month.getUTCFullYear()), x, BASELINE + 31, 19, fonts.mono, color.muted, { anchor: "middle" });
    }
  }

  const xs = spread(sorted.map((entry) => toX(entry.data.date.getTime())));
  const bars = sorted.map((entry, i) => ({ entry, x: xs[i], active: isActive(entry) }));
  // Active bars go last so they sit on top
  for (const { entry, x, active } of bars.sort((a, b) => Number(a.active) - Number(b.active))) {
    const height = barHeight(entry);
    svg += rect(x - BAR_WIDTH / 2, BASELINE - height, BAR_WIDTH, height, active ? color.accent : color.bar);
  }
  svg += rect(MARGIN, BASELINE, RIGHT - MARGIN, 1.5, color.ink);

  return { svg, xOf: (entry: Entry) => bars.find((bar) => bar.entry.id === entry.id && bar.entry.collection === entry.collection)!.x };
}

const toPng = (body: string) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}">${rect(0, 0, OG_WIDTH, OG_HEIGHT, color.background)}${body}</svg>`,
    ),
  )
    .png({ compressionLevel: 9 })
    .toBuffer();

const getEntries = async (): Promise<Entry[]> => [
  ...(await getCollection("blog")),
  ...(await getCollection("reading")),
];

export async function renderPostImage(post: CollectionEntry<"blog">) {
  const timeline = drawTimeline(
    await getEntries(),
    (entry) => entry.collection === "blog" && entry.id === post.id,
  );
  let svg = timeline.svg;

  // Flag on the post's own bar, flipped to the left near the right edge
  const x = timeline.xOf(post);
  const label = `${formatDate(post.data.date)}, ${countWords(post.body).toLocaleString("en-US")} words`;
  const authorWidth = measure(AUTHOR, fonts.sansBold, 21);
  const flagWidth = authorWidth + 14 + measure(label, fonts.mono, 20);
  const flagX = x + 16 + flagWidth > RIGHT ? x - 16 - flagWidth : x + 16;
  const flagY = BASELINE - 136;
  svg += rect(x - 0.75, BASELINE - 150, 1.5, 150, color.accent);
  svg += text(AUTHOR, flagX, flagY, 21, fonts.sansBold, color.ink);
  svg += text(label, flagX + authorWidth + 14, flagY, 20, fonts.mono, color.accent);

  const title = smartQuotes(post.data.title);
  const tracking = -0.04;
  const lineHeight = 1.1;
  const { size, lines } = fit(title, fonts.sansBold, {
    width: 1010,
    height: 176,
    max: title.length > 45 ? 62 : 88,
    min: 44,
    lineHeight,
    tracking,
  });
  const titleY = MARGIN + CAP_HEIGHT * size;
  lines.forEach((line, i) => {
    // Large type has side bearing, so pull it left to line up with the subtitle
    svg += text(line, MARGIN - size * 0.04, titleY + i * size * lineHeight, size, fonts.sansBold, color.ink, { tracking });
  });

  const subtitleY = titleY + (lines.length - 1) * size * lineHeight + 40 + size * 0.27;
  const subtitle = wrap(smartQuotes(post.data.oneLiner), fonts.sans, 26, 1010);
  const shown = subtitle.length > 2
    ? [subtitle[0], truncate(subtitle.slice(1).join(" "), fonts.sans, 26, 1010)]
    : subtitle;
  shown.forEach((line, i) => {
    svg += text(line, MARGIN, subtitleY + i * 36, 26, fonts.sans, color.subtitle);
  });

  return toPng(svg);
}

export async function renderReadingImage() {
  const entries = await getEntries();
  let { svg } = drawTimeline(entries, (entry) => entry.collection === "reading");

  const titleY = MARGIN + CAP_HEIGHT * 70;
  svg += text("Reading", 61, titleY, 70, fonts.sansBold, color.ink, { tracking: -0.04 });
  svg += text(AUTHOR, RIGHT, titleY, 21, fonts.sansBold, color.ink, { anchor: "end" });

  entries
    .filter((entry) => entry.collection === "reading")
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
    .slice(0, 4)
    .forEach((entry, i) => {
      const y = 186 + i * 48;
      const title = truncate(smartQuotes(entry.data.title), fonts.sans, 27, 930, -0.01);
      svg += text(title, MARGIN, y, 27, fonts.sans, color.ink, { tracking: -0.01 });
      svg += text(formatDate(entry.data.date).slice(0, 6), RIGHT, y, 20, fonts.mono, color.muted, { anchor: "end" });
    });

  return toPng(svg);
}
