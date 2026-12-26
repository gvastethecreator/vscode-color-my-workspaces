import assert from "node:assert/strict";
import { copyFile, cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import sharp from "sharp";

const outputs = [
  ["icon.png", 256, 256],
  ["icon-512.png", 512, 512],
  ["cover.png", 1200, 500],
  ["preview.png", 1200, 668],
  ["preview-settings.png", 1200, 800],
  ["social-preview.png", 1280, 640],
];

// Render in isolation so validation never replaces the committed files.
await mkdir(".scratch", { recursive: true });
const stage = await mkdtemp(".scratch/media-");
try {
  await cp("media/source", `${stage}/media/source`, { recursive: true });
  await mkdir(`${stage}/scripts`);
  await copyFile("scripts/render-icons.mjs", `${stage}/scripts/render-icons.mjs`);
  execFileSync(process.execPath, ["scripts/render-icons.mjs"], { cwd: stage });
  for (const [name, width, height] of outputs) {
    const file = `media/${name}`;
    const bytes = await readFile(file);
    const image = sharp(bytes);
    const metadata = await image.metadata();
    assert.equal(metadata.format, "png", `${file} must be PNG.`);
    assert.equal(metadata.width, width, `${file} width`);
    assert.equal(metadata.height, height, `${file} height`);
    assert.ok(metadata.hasAlpha && metadata.channels === 4, `${file} must carry native alpha.`);
    if (name !== "social-preview.png") {
      const alpha = await image.extractChannel("alpha").raw().toBuffer();
      const corners = [0, width - 1, width * (height - 1), width * height - 1];
      assert.ok(corners.every((offset) => alpha[offset] === 0), `${file} corners must be transparent.`);
    }
    const rendered = await readFile(`${stage}/${file}`);
    assert.ok(bytes.equals(rendered), `${file} is stale or its rendering is not deterministic`);
  }
} finally {
  await rm(stage, { recursive: true, force: true });
}

console.log(`Verified ${outputs.length} deterministic media files.`);
