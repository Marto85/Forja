import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(path.resolve('package.json'));
const sharp = require('sharp');

const exRoot = path.resolve('public/exercises');
const folders = fs.readdirSync(exRoot);

let converted = 0;

for (const folder of folders) {
  const dir = path.join(exRoot, folder);
  if (!fs.statSync(dir).isDirectory()) continue;

  const jpg0 = path.join(dir, '0.jpg');
  const jpg1 = path.join(dir, '1.jpg');

  if (fs.existsSync(jpg0)) {
    await sharp(jpg0)
      .resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 60 })
      .toFile(path.join(dir, '0.webp'));

    await sharp(jpg0)
      .resize(128, 128, { fit: 'cover' })
      .webp({ quality: 72 })
      .toFile(path.join(dir, 'thumb.webp'));

    fs.unlinkSync(jpg0);
    converted++;
  }

  if (fs.existsSync(jpg1)) {
    await sharp(jpg1)
      .resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 60 })
      .toFile(path.join(dir, '1.webp'));

    fs.unlinkSync(jpg1);
  }
}

console.log(`Optimized ${converted} new exercise folders to WebP + thumb.webp`);

