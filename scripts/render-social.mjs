import sharp from "sharp";

const width = 1280;
const height = 640;
const icon = await sharp("media/icon.png").resize(104).toBuffer();
const windows = await sharp("media/preview.png").extract({ left: 0, top: 0, width: 772, height: 560 }).toBuffer();
const title = Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <g font-family="Segoe UI, sans-serif">
    <text fill="white" font-size="62" font-weight="700" letter-spacing="-2">
      <tspan x="56" y="266">Know which</tspan>
      <tspan x="56" y="330">window</tspan>
      <tspan x="56" y="394">you are in</tspan>
    </text>
    <text x="56" y="444" font-size="22" fill="#aaa">Color My Workspaces for VS Code</text>
  </g>
</svg>`);

await sharp({ create: { width, height, channels: 4, background: "#111" } })
  .composite([
    { input: title },
    { input: icon, left: 56, top: 64 },
    { input: windows, left: 508, top: 40 },
  ])
  .png()
  .toFile("media/social-preview.png");
