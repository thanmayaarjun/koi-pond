// Splits the Higgsfield sheets in art/ into trimmed, compressed .webp files in public/pond.
// Usage: node scripts/cut-sheets.mjs [sheetDir] [outDir]
import sharp from 'sharp';
import { existsSync, mkdirSync } from 'node:fs';
const [src = 'art', out = 'public/pond'] = process.argv.slice(2);
const SHEETS = {
  'koi-a': { rows: [1, 1, 1, 1, 1], names: ['koi-kohaku', 'koi-sanke', 'koi-showa', 'koi-tancho', 'koi-gold'], width: 900 },
  'koi-b': { rows: [1, 1, 1, 1, 1], names: ['koi-platinum', 'koi-pink', 'koi-sky', 'koi-lemon', 'koi-lilac'], width: 900 },
  flora: { rows: [3, 3, 3], names: ['pad-1', 'pad-2', 'pad-3', 'lotus-1', 'lotus-2', 'petal-1', 'petal-2', 'petal-3', 'petal-4'], width: 640 },
};
mkdirSync(out, { recursive: true });

// Connected shapes on a 1/4-size alpha mask; stray specks join the nearest large shape or are dropped.
async function pieces(file, count) {
  const meta = await sharp(file).metadata(), w = Math.round(meta.width / 4), h = Math.round(meta.height / 4);
  const a = await sharp(file).ensureAlpha().extractChannel(3).resize(w, h, { fit: 'fill' }).raw().toBuffer();
  const id = new Int32Array(w * h), found = [];
  for (let s = 0; s < a.length; s++) if (a[s] > 14 && !id[s]) {
    const n = found.length + 1, q = [s], b = { n, area: 0, x0: w, y0: h, x1: 0, y1: 0 }; id[s] = n;
    while (q.length) {
      const p = q.pop(), x = p % w, y = (p / w) | 0; b.area++;
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j, k = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && a[k] > 14 && !id[k]) { id[k] = n; q.push(k); } }
    }
    found.push(b);
  }
  const big = found.sort((p, q) => q.area - p.area).slice(0, count);
  if (big.length < count || big[count - 1].area < 60) throw new Error(`${file}: found ${found.filter((f) => f.area > 60).length} separate pieces, expected ${count}. Pieces may touch; delete the sheet and make it again.`);
  return { big, id, w, h, meta };
}

for (const [sheet, { rows, names, width }] of Object.entries(SHEETS)) {
  const file = `${src}/${sheet}.png`;
  if (!existsSync(file)) { console.log(`skip ${sheet}: no ${file}`); continue; }
  const { big, id, w, h, meta } = await pieces(file, names.length);
  big.sort((p, q) => p.y0 + p.y1 - q.y0 - q.y1);
  let k = 0; const order = rows.flatMap((n) => big.slice(k, (k += n)).sort((p, q) => p.x0 - q.x0));
  for (const [i, b] of order.entries()) {
    const m = Buffer.alloc(w * h); // keep only this piece, with a small margin for soft edges
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (id[y * w + x] === b.n) for (let j = -2; j < 3; j++) for (let l = -2; l < 3; l++) { const X = x + l, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h) m[Y * w + X] = 255; }
    const mask = await sharp(m, { raw: { width: w, height: h, channels: 1 } }).resize(meta.width, meta.height, { fit: 'fill' }).toColourspace('b-w').raw().toBuffer();
    const px = await sharp(file).ensureAlpha().raw().toBuffer();
    for (let p = 0; p < mask.length; p++) px[p * 4 + 3] = (px[p * 4 + 3] * mask[p]) / 255;
    const cut = await sharp(px, { raw: { width: meta.width, height: meta.height, channels: 4 } }).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 6 }).png().toBuffer();
    const name = names[i], max = name.startsWith('petal') ? 256 : width;
    const r = await sharp(cut).resize({ width: max, withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 85, effort: 5 }).toFile(`${out}/${name}.webp`);
    console.log(`${name}: ${r.width}x${r.height}, ${Math.round(r.size / 1024)} KB`);
  }
}
if (existsSync(`${src}/floor.png`)) { const r = await sharp(`${src}/floor.png`).removeAlpha().resize(1024, 1024).webp({ quality: 72, effort: 5 }).toFile(`${out}/floor.webp`); console.log(`floor: ${Math.round(r.size / 1024)} KB`); }
