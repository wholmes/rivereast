// Generates raster brand assets from public/favicon.svg.
// Run: npm run assets
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const svg = await readFile(join(publicDir, 'favicon.svg'));

const outputs = [
  { file: 'logo.png', size: 512 }, // structured-data logo (>= 112px, square)
  { file: 'apple-touch-icon.png', size: 180 },
];

for (const { file, size } of outputs) {
  await sharp(svg, { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toFile(join(publicDir, file));
  console.log(`wrote public/${file} (${size}x${size})`);
}
