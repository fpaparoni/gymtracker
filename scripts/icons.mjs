import sharp from 'sharp';
import fs from 'node:fs';
const svg = fs.readFileSync('public/icon.svg');
const mk = (size, out, pad = 0) =>
  sharp(svg).resize(size - pad * 2).extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#4f46e5' }).png().toFile(out);
await mk(192, 'public/icon-192.png');
await mk(512, 'public/icon-512.png');
await mk(512, 'public/icon-maskable-512.png', 60);
await mk(180, 'public/apple-touch-icon.png');
