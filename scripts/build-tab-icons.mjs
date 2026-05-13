import { readFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const SIZE = 81;
const ICON_BOX = 54;
const UNSELECTED = "#6B7280";
const SELECTED = "#0A0A0A";
const ACTIVE_FG = "#FFFFFF";

const PRIMARY_SHAPE = {
  calculator: /<rect\b[^>]*width="16"[^>]*height="20"/,
  history: /<path\b[^>]*d="M3 12a9 9 0 1 0 9-9/,
  info: /<circle\b[^>]*cx="12"[^>]*cy="12"[^>]*r="10"/,
};

const VARIANTS = [
  { out: "calc", src: "calculator", active: false },
  { out: "calc-active", src: "calculator", active: true },
  { out: "history", src: "history", active: false },
  { out: "history-active", src: "history", active: true },
  { out: "about", src: "info", active: false },
  { out: "about-active", src: "info", active: true },
];

function loadSvg(name) {
  return readFileSync(join(ROOT, "node_modules/lucide-static/icons", `${name}.svg`), "utf8");
}

function transform(svg, iconName, active) {
  const stroke = active ? SELECTED : UNSELECTED;
  let out = svg.replace(/stroke="currentColor"/, `stroke="${stroke}"`);

  if (!active) return out;

  const primaryRe = PRIMARY_SHAPE[iconName];
  return out.replace(/<(rect|circle|line|path)\b[^>]*\/>/g, (tag) => {
    if (primaryRe.test(tag)) {
      return tag.replace(/\s*\/>$/, ` fill="${stroke}" />`);
    }
    return tag.replace(/\s*\/>$/, ` stroke="${ACTIVE_FG}" />`);
  });
}

function wrapAt81(innerSvg) {
  const rootMatch = innerSvg.match(/<svg([\s\S]*?)>([\s\S]*)<\/svg>/);
  const rootAttrs = rootMatch[1];
  const innerContent = rootMatch[2];

  const inheritAttrs =
    rootAttrs
      .match(/\b(stroke|stroke-width|stroke-linecap|stroke-linejoin|fill)="[^"]*"/g)
      ?.join(" ") ?? "";

  const offset = (SIZE - ICON_BOX) / 2;
  const scale = ICON_BOX / 24;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}"><g transform="translate(${offset} ${offset}) scale(${scale})" ${inheritAttrs}>${innerContent}</g></svg>`;
}

async function rasterize(svg, outPath) {
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(outPath);
}

const OUT_DIR = join(ROOT, "miniprogram/images/tabbar");
mkdirSync(OUT_DIR, { recursive: true });

for (const v of VARIANTS) {
  const raw = loadSvg(v.src);
  const transformed = transform(raw, v.src, v.active);
  const wrapped = wrapAt81(transformed);
  const outPath = join(OUT_DIR, `${v.out}.png`);
  await rasterize(wrapped, outPath);
  console.log(`✓ ${v.out}.png`);
}

console.log(`\nGenerated ${VARIANTS.length} icons in miniprogram/images/tabbar/`);
