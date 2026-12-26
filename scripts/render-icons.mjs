import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const source = "media/source/color-my-workspaces.svg";
const original = await readFile(source, "utf8");
const palette = process.argv[2] ?? original.match(/fill="url\(#(\w+)-site\)"/)?.[1];
if (!["sunset", "reef", "pop"].includes(palette) || process.argv.length > 3) {
  throw new Error("Usage: pnpm run icons [sunset|reef|pop]");
}

// The standalone SVG selects the palette for every subsequent render.
const svg = original.replaceAll(/url\(#\w+-(site|docs|api)\)/g, `url(#${palette}-$1)`);
const mark = Buffer.from(svg);
const captures = `media/source/${palette}`;
const windows = await readFile(`${captures}/windows.png`);
const settings = await readFile(`${captures}/settings.png`);
const picker = await readFile("media/source/picker.png");

function icon(size) {
  return sharp(mark).resize(size).png().toBuffer();
}

function roundedMask(width, height, radius) {
  return Buffer.from(`<svg width="${width}" height="${height}">
    <rect width="100%" height="100%" rx="${radius}" fill="white"/>
  </svg>`);
}

async function artwork(file, width, height, title, layers, radius = 20) {
  const type = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <g font-family="Segoe UI, sans-serif" font-weight="700" letter-spacing="-1.8" fill="#fafafa">
      ${title}
    </g>
  </svg>`);
  const canvas = sharp({ create: { width, height, channels: 4, background: "#111" } });
  await canvas.composite([
    { input: type },
    ...layers,
    { input: roundedMask(width, height, radius), blend: "dest-in" },
  ]).png().toFile(`media/${file}.png`);
}

// Reuse the three title-bar gradients as the edges behind each real screenshot.
async function framed(image, width, left, top) {
  const { data, info } = await sharp(image).resize(width).png().toBuffer({ resolveWithObject: true });
  const defs = svg.match(/<defs>[\s\S]*?<\/defs>/)[0];
  const frame = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
      width="${width + 48}" height="${info.height + 48}">
    ${defs}
    ${["site", "docs", "api"].map((name, i) =>
      `<rect x="${48 - i * 16}" y="${i * 16}" width="${width}" height="${info.height}" rx="14" fill="url(#${palette}-${name})"/>`
    ).join("")}
  </svg>`);
  const screen = await sharp(data)
    .composite([{ input: roundedMask(width, info.height, 14), blend: "dest-in" }])
    .png().toBuffer();
  return [
    { input: frame, left, top },
    { input: screen, left, top: top + 48 },
  ];
}

await writeFile("media/icon.png", await icon(256));
await writeFile("media/icon-512.png", await icon(512));

await artwork("cover", 1200, 500, `
  <text x="46" y="323" font-size="53">Color My</text>
  <text x="46" y="379" font-size="53">Workspaces</text>`, [
  { input: await icon(142), left: 43, top: 106 },
  { input: await sharp(windows).resize(770).toBuffer(), left: 390, top: 54 },
]);

const badge = await readFile(`${captures}/status.png`);
const pointer = Buffer.from(`<svg width="52" height="65">
  <path d="M6 5v44l11-10 9 19 8-4-9-19h16Z" fill="white" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
</svg>`);
await artwork("preview", 1200, 668, `
  <text x="56" y="332" font-size="49">Click the</text>
  <text x="56" y="386" font-size="49">project name</text>`, [
  { input: await icon(102), left: 53, top: 132 },
  { input: badge, left: 58, top: 438 },
  { input: pointer, left: 260, top: 478 },
  ...await framed(picker, 648, 444, 49),
]);

await artwork("preview-settings", 1200, 800, `
  <text x="56" y="476" font-size="54">One bar</text>
  <text x="56" y="536" font-size="54">or all four</text>`, [
  { input: await icon(126), left: 52, top: 248 },
  ...await framed(settings, 660, 422, 35),
]);

await artwork("social-preview", 1280, 640, `
  <text x="56" y="316" font-size="62">Know which</text>
  <text x="56" y="381" font-size="62">window</text>
  <text x="56" y="446" font-size="62">you are in</text>
  <text x="57" y="514" font-size="23" font-weight="400" fill="#bcbcbc" letter-spacing="0">Color My Workspaces for VS Code</text>`, [
  { input: await icon(120), left: 53, top: 114 },
  { input: await sharp(windows).resize(944).extract({ left: 0, top: 0, width: 790, height: 480 }).toBuffer(), left: 490, top: 80 },
], 0);

if (svg !== original) await writeFile(source, svg);
console.log(`Rendered the ${palette} icon, cover, previews and social image.`);
