/* Pictures of cells to a file, side by side, each cell `big` dots; and the site's dyes. */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const ROOT = path.join(__dirname, '..', '..');
const crcOf = new Uint32Array(256).map((_, n) => { let c = n; for (let i = 0; i < 8; i += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcOf[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function png(file, pictures, cols, W, H, big = 2, ground = 0, gap = 8) {
  const rows = Math.ceil(pictures.length / cols);
  const [pw, ph] = [cols * W * big + (cols - 1) * gap, rows * H * big + (rows - 1) * gap];
  const raw = Buffer.alloc((pw * 3 + 1) * ph, 90);
  for (let y = 0; y < ph; y += 1) raw[y * (pw * 3 + 1)] = 0;
  pictures.forEach((px, n) => { const [ox, oy] = [(n % cols) * (W * big + gap), Math.floor(n / cols) * (H * big + gap)]; for (let y = 0; y < H * big; y += 1) for (let x = 0; x < W * big; x += 1) { let c = px[Math.floor(y / big) * W + Math.floor(x / big)]; if ((c & 0xffffff) === 0) c = ground; const o = (oy + y) * (pw * 3 + 1) + 1 + (ox + x) * 3; raw[o] = c & 255; raw[o + 1] = (c >>> 8) & 255; raw[o + 2] = (c >>> 16) & 255; } });
  const chunk = (type, body) => { const len = Buffer.alloc(4); len.writeUInt32BE(body.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([Buffer.from(type), body]))); return Buffer.concat([len, Buffer.from(type), body, c]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(pw, 0); head.writeUInt32BE(ph, 4); head[8] = 8; head[9] = 2;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
/** A dye by name, 0 to 1 by colour. */
const dyes = () => { const text = fs.readFileSync(path.join(ROOT, 'app/lib/ui/themes.ts'), 'utf8'); return (name) => { const camel = name.replace(/-(.)/g, (_, c) => c.toUpperCase()); const h = new RegExp(`\\n\\s*${camel}: '(#[0-9a-f]{6})'`, 'i').exec(text)[1]; return [1, 3, 5].map((n) => parseInt(h.slice(n, n + 2), 16) / 255); }; };
module.exports = { png, dyes };
