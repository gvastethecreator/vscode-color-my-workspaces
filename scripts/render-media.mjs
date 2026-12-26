import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { PALETTE } from "../src/palette.ts";

// The extension icons (media/icon.png and media/icon-512.png) are pre-rendered
// from the final Blender artwork and must never be overwritten by this script.
const iconMaster = await readFile("media/source/icon-1024.png");
const captures = "media/source/sunset";
const windows = await readFile(`${captures}/windows.png`);
const settings = await readFile(`${captures}/settings.png`);
const picker = await readFile("media/source/picker.png");

function icon(size) {
  return sharp(iconMaster).resize(size, size, { kernel: "lanczos3" }).png().toBuffer();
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
  const composite = [{ input: type }, ...layers];
  if (radius > 0) {
    composite.push({ input: roundedMask(width, height, radius), blend: "dest-in" });
  }
  await canvas.composite(composite).png().toFile(`media/${file}.png`);
}

// Frame each real screenshot with three stepped window gradients from the nine-window icon palette
// (yellow, pink, violet) matching the Sunset windows.
async function framed(image, width, left, top) {
  const { data, info } = await sharp(image).resize(width).png().toBuffer({ resolveWithObject: true });
  const gradients = [
    ["site", "#FFDF3A", "#FFC414"],
    ["docs", "#FA3F86", "#DE1258"],
    ["api", "#A05CFF", "#6E32EA"],
  ];
  const defs = gradients
    .map(
      ([id, from, to]) =>
        `<linearGradient id="frame-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${from}"/><stop offset="100%" stop-color="${to}"/></linearGradient>`,
    )
    .join("");
  const frame = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width + 48}" height="${info.height + 48}">
    <defs>${defs}</defs>
    ${gradients
      .map(
        ([id], i) =>
          `<rect x="${48 - i * 16}" y="${i * 16}" width="${width}" height="${info.height}" rx="14" fill="url(#frame-${id})"/>`,
      )
      .join("")}
  </svg>`);
  const screen = await sharp(data)
    .composite([{ input: roundedMask(width, info.height, 14), blend: "dest-in" }])
    .png()
    .toBuffer();
  return [
    { input: frame, left, top },
    { input: screen, left, top: top + 48 },
  ];
}

await artwork("cover", 1200, 500, `
  <text x="46" y="320" font-size="52">Color My</text>
  <text x="46" y="376" font-size="52">Workspaces</text>`, [
  { input: await icon(138), left: 46, top: 100 },
  { input: await sharp(windows).resize(770).toBuffer(), left: 390, top: 54 },
]);

// Repaint only the captured bars, before resizing. Use their source colors to
// separate foreground text and icons from the background at antialiased edges.
async function animateCover() {
  const width = 960, height = 400;
  const { data, info } = await sharp(windows).raw().toBuffer({ resolveWithObject: true });
  const rgb = (hex) => [...Buffer.from(hex.slice(1), "hex")];
  const sunset = ["#883aff", "#ff344f", "#ffb413"].map(rgb);
  const still = await readFile("media/cover.png");
  const keyframes = [];
  for (const names of [[], ["Teal", "Ocean", "Indigo"], ["Ochre", "Forest", "Pine"], ["Berry", "Wine", "Copper"]]) {
    const pixels = Buffer.from(data);
    names.forEach((name, k) => {
      const tint = rgb(PALETTE.find((item) => item.label === name).color);
      const [r, g, b] = sunset[k];
      // The 830 × 430 windows overlap with a 146 × 70 offset.
      for (let y = 0; y < 430; y++) {
        for (let x = 0; x < 830; x++) {
          if (k && x < 684 && y >= 70) continue;
          if (y >= 35 && y < 409 && x >= 48) continue;
          const i = ((y + (2 - k) * 70) * info.width + x + k * 146) * 4;
          if (x < 38 && y < 32 && data[i] < r - 12 && data[i + 2] > 115) continue; // VS Code mark
          if (x > 820 && (y < 8 || y > 421) && data[i] < 112) continue; // rounded corners
          const mix = Math.max(0, Math.min(1, (data[i] - data[i + 2]) / (r - b)));
          const ink = k === 0 ? data[i + 1] - g * mix : (1 - mix) * 240;
          for (let c = 0; c < 3; c++) {
            pixels[i + c] = Math.max(0, Math.min(255, Math.round(ink + mix * tint[c])));
          }
        }
      }
    });
    const layer = await sharp(pixels, { raw: info }).resize(770).png().toBuffer();
    const cover = await sharp(still).composite([{ input: layer, left: 390, top: 54 }]).png().toBuffer();
    keyframes.push(await sharp(cover).resize(width).flatten({ background: "#111" }).raw().toBuffer());
  }

  const steps = 18;
  const delay = [];
  const bytes = width * height * 3;
  const frames = Buffer.allocUnsafe(bytes * keyframes.length * steps);
  keyframes.forEach((current, n) => {
    const next = keyframes[(n + 1) % keyframes.length];
    for (let step = 0; step < steps; step++) {
      const t = (1 - Math.cos(Math.PI * step / steps)) / 2;
      const offset = delay.length * bytes;
      delay.push(step ? 60 : 1350);
      for (let i = 0; i < bytes; i++) {
        frames[offset + i] = Math.round(current[i] + (next[i] - current[i]) * t);
      }
    }
  });
  const raw = { width, height: height * delay.length, pageHeight: height, channels: 3 };
  await sharp(frames, { raw }).gif({ loop: 0, delay, dither: 0, effort: 2, interFrameMaxError: 6 })
    .toFile("media/cover.gif");
}

await animateCover();

const badge = await readFile(`${captures}/status.png`);
const pointer = Buffer.from(`<svg width="52" height="65">
  <path d="M6 5v44l11-10 9 19 8-4-9-19h16Z" fill="white" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
</svg>`);
await artwork("preview", 1200, 668, `
  <text x="56" y="330" font-size="49">Click the</text>
  <text x="56" y="384" font-size="49">project name</text>`, [
  { input: await icon(104), left: 56, top: 124 },
  { input: badge, left: 58, top: 438 },
  { input: pointer, left: 260, top: 478 },
  ...await framed(picker, 648, 444, 49),
]);

await artwork("preview-settings", 1200, 800, `
  <text x="56" y="476" font-size="54">One bar</text>
  <text x="56" y="536" font-size="54">or all four</text>`, [
  { input: await icon(120), left: 56, top: 244 },
  ...await framed(settings, 660, 422, 35),
]);

const socialStack = await sharp(windows)
  .resize(900)
  .extract({ left: 0, top: 0, width: 716, height: 457 })
  .png()
  .toBuffer();

await artwork("social-preview", 1200, 630, `
  <text x="56" y="314" font-size="58">Know which</text>
  <text x="56" y="376" font-size="58">window</text>
  <text x="56" y="438" font-size="58">you are in</text>
  <text x="57" y="506" font-size="22" font-weight="400" fill="#bcbcbc" letter-spacing="0">Color My Workspaces for VS Code</text>`, [
  { input: await icon(112), left: 56, top: 106 },
  { input: socialStack, left: 484, top: 86 },
], 0);

await artwork("social-preview-es", 1200, 630, `
  <text x="56" y="314" font-size="58">Sabé en qué</text>
  <text x="56" y="376" font-size="58">ventana</text>
  <text x="56" y="438" font-size="58">estás</text>
  <text x="57" y="506" font-size="22" font-weight="400" fill="#bcbcbc" letter-spacing="0">Color My Workspaces para VS Code</text>`, [
  { input: await icon(112), left: 56, top: 106 },
  { input: socialStack, left: 484, top: 86 },
], 0);

console.log("Rendered covers, previews and social images from media/source.");
