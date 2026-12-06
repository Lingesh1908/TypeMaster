import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter type 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function inRoundedRect(x, y, rx, ry, rw, rh, rad) {
  if (x < rx || x >= rx + rw || y < ry || y >= ry + rh) return false;
  const cx = x < rx + rad ? rx + rad : x > rx + rw - rad ? rx + rw - rad : x;
  const cy = y < ry + rad ? ry + rad : y > ry + rh - rad ? ry + rh - rad : y;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= rad * rad;
}

function renderIcon(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const pad = maskable ? 0.2 : 0.14;
  const kx = size * pad;
  const ky = size * pad;
  const kw = size * (1 - pad * 2);
  const kh = size * (1 - pad * 2);
  const kRad = size * 0.1;

  const innerPad = maskable ? 0.25 : 0.19;
  const ix = size * innerPad;
  const iy = size * innerPad;
  const iw = size * (1 - innerPad * 2);
  const ih = size * (1 - innerPad * 2);
  const iRad = size * 0.07;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const t = (x + y) / (size * 2);
      // Deep navy to indigo background
      let r = Math.round(15 + t * 15);
      let g = Math.round(20 + t * 7);
      let b = Math.round(41 + t * 34);
      let a = 255;

      if (!maskable && !inRoundedRect(x, y, 0, 0, size, size, size * 0.2)) {
        a = 0;
      } else {
        // Outer keycap border (violet-indigo gradient)
        if (inRoundedRect(x, y, kx, ky, kw, kh, kRad)) {
          r = Math.round(99 + t * 40);
          g = Math.round(102 - t * 10);
          b = Math.round(241 + t * 5);
        }
        // Inner keycap face
        if (inRoundedRect(x, y, ix, iy, iw, ih, iRad)) {
          r = 26;
          g = 32;
          b = 64;
        }
        // Crisp geometric "T"
        const nx = (x - ix) / iw;
        const ny = (y - iy) / ih;
        const inTopBar = nx >= 0.22 && nx <= 0.78 && ny >= 0.24 && ny <= 0.38;
        const inStem = nx >= 0.42 && nx <= 0.58 && ny >= 0.35 && ny <= 0.78;
        const inCursor = nx >= 0.64 && nx <= 0.80 && ny >= 0.66 && ny <= 0.78;

        if (inTopBar || inStem) {
          r = 248;
          g = 250;
          b = 252;
        } else if (inCursor) {
          r = 34;
          g = 211;
          b = 238;
        }
      }

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = a;
    }
  }
  return encodePNG(size, size, rgba);
}

fs.writeFileSync(path.join(outDir, 'pwa-192x192.png'), renderIcon(192, false));
fs.writeFileSync(path.join(outDir, 'pwa-512x512.png'), renderIcon(512, false));
fs.writeFileSync(path.join(outDir, 'pwa-maskable-512x512.png'), renderIcon(512, true));
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), renderIcon(180, true));
fs.writeFileSync(path.join(outDir, 'favicon-32x32.png'), renderIcon(32, false));

console.log('Generated TypeMaster PNG icons in public/');
