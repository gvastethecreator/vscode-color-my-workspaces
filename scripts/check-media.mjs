import assert from "node:assert/strict";
import { copyFile, cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import sharp from "sharp";

const icons = [
  ["icon.png", 256, 256],
  ["icon-512.png", 512, 512],
];

const outputs = [
  ["cover.png", 1200, 500, true, 0],
  ["preview.png", 1200, 668, true, 0],
  ["preview-settings.png", 1200, 800, true, 0],
  ["social-preview.png", 1200, 630, false, 1_000_000],
  ["social-preview-es.png", 1200, 630, false, 1_000_000],
];

for (const [name, width, height] of icons) {
  const file = `media/${name}`;
  const bytes = await readFile(file);
  const image = sharp(bytes);
  const metadata = await image.metadata();
  assert.equal(metadata.format, "png", `${file} must be PNG.`);
  assert.equal(metadata.width, width, `${file} width`);
  assert.equal(metadata.height, height, `${file} height`);
  assert.ok(metadata.hasAlpha && metadata.channels === 4, `${file} must carry native alpha.`);
  const alpha = await image.extractChannel("alpha").raw().toBuffer();
  const corners = [0, width - 1, width * (height - 1), width * height - 1];
  assert.ok(corners.every((offset) => alpha[offset] === 0), `${file} corners must be transparent.`);
}

// Render in isolation so validation never replaces the committed files.
await mkdir(".scratch", { recursive: true });
const stage = await mkdtemp(".scratch/media-");
try {
  await cp("media/source", `${stage}/media/source`, { recursive: true });
  await mkdir(`${stage}/src`);
  await copyFile("src/palette.ts", `${stage}/src/palette.ts`);
  await mkdir(`${stage}/scripts`);
  await copyFile("scripts/render-media.mjs", `${stage}/scripts/render-media.mjs`);
  execFileSync(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "scripts/render-media.mjs"], { cwd: stage });
  for (const [name, width, height, transparentCorners, maxBytes] of outputs) {
    const file = `media/${name}`;
    const bytes = await readFile(file);
    const image = sharp(bytes);
    const metadata = await image.metadata();
    assert.equal(metadata.format, "png", `${file} must be PNG.`);
    assert.equal(metadata.width, width, `${file} width`);
    assert.equal(metadata.height, height, `${file} height`);
    assert.ok(metadata.hasAlpha && metadata.channels === 4, `${file} must carry native alpha.`);
    if (transparentCorners) {
      const alpha = await image.extractChannel("alpha").raw().toBuffer();
      const corners = [0, width - 1, width * (height - 1), width * height - 1];
      assert.ok(corners.every((offset) => alpha[offset] === 0), `${file} corners must be transparent.`);
    }
    if (maxBytes > 0) {
      assert.ok(bytes.length < maxBytes, `${file} must stay under ${maxBytes} bytes (${bytes.length}).`);
    }
    const rendered = await readFile(`${stage}/${file}`);
    assert.ok(bytes.equals(rendered), `${file} is stale or its rendering is not deterministic`);
  }
  const gif = await readFile("media/cover.gif");
  const motion = await sharp(gif, { animated: true }).metadata();
  assert.ok(motion.format === "gif" && motion.pages > 1 && motion.loop === 0, "Cover must loop.");
  assert.ok(gif.length < 2_000_000, "Animated cover must stay under 2 MB.");
  assert.ok(gif.equals(await readFile(`${stage}/media/cover.gif`)), "Animated cover is stale.");
} finally {
  await rm(stage, { recursive: true, force: true });
}

console.log(`Verified ${icons.length} pre-rendered icons, ${outputs.length} deterministic PNGs and the animated cover.`);
