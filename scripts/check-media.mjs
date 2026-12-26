import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import sharp from "sharp";

const deterministicOutputs = [
  ["media/icon.png", 256, 256],
  ["media/icon-512.png", 512, 512],
  ["media/social-preview.png", 1280, 640],
];
const previews = [
  ["media/preview.png", "Workspace preview"],
  ["media/preview-settings.png", "Settings preview"],
];

const before = new Map();
for (const [file, width, height] of deterministicOutputs) {
  const bytes = await readFile(file);
  before.set(file, digest(bytes));
  const metadata = await sharp(bytes).metadata();
  if ((width && metadata.width !== width) || (height && metadata.height !== height)) {
    throw new Error(`${file} has ${metadata.width}x${metadata.height}; expected ${width}x${height}`);
  }
  if (metadata.hasAlpha !== true) {
    throw new Error(`${file} must preserve alpha transparency`);
  }
}

// Render in isolation so validation never replaces the approved files.
await mkdir(".scratch", { recursive: true });
const stage = await mkdtemp(".scratch/media-");
try {
  await mkdir(`${stage}/media/source`, { recursive: true });
  await mkdir(`${stage}/scripts`);
  for (const file of [
    "media/source/color-my-workspaces-approved.png",
    "media/preview.png",
    "scripts/render-icons.mjs",
    "scripts/render-social.mjs",
  ]) {
    await copyFile(file, `${stage}/${file}`);
  }
  for (const script of ["scripts/render-icons.mjs", "scripts/render-social.mjs"]) {
    execFileSync(process.execPath, [script], { cwd: stage });
  }
  for (const [file] of deterministicOutputs) {
    const after = digest(await readFile(`${stage}/${file}`));
    if (after !== before.get(file)) {
      throw new Error(`${file} is stale or its rendering is not deterministic`);
    }
  }
} finally {
  await rm(stage, { recursive: true, force: true });
}

for (const [file, label] of previews) {
  await verifyAlphaPng(file, label);
}

console.log(`Verified ${deterministicOutputs.length} deterministic media files and ${previews.length} installed-extension previews.`);

function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}

async function verifyAlphaPng(filename, label) {
  const image = sharp(filename);
  const metadata = await image.metadata();
  assert.equal(metadata.format, "png", `${label} must be PNG.`);
  assert.ok(metadata.width >= 640 && metadata.width <= 1200, `${label} width must be 640-1200px.`);
  assert.ok(metadata.height >= 200 && metadata.height <= 800, `${label} height must be 200-800px.`);
  assert.equal(metadata.channels, 4, `${label} must carry native alpha.`);
  const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const alpha = info.channels - 1;
  const corners = [
    alpha,
    (info.width - 1) * info.channels + alpha,
    (info.height - 1) * info.width * info.channels + alpha,
    (info.width * info.height - 1) * info.channels + alpha,
  ];
  assert.ok(corners.every((offset) => data[offset] === 0), `${label} corners must be transparent.`);
}
