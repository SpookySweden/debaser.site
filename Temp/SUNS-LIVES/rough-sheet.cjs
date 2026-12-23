/** The rough first look: six moments of two suns' ends, the first film's above, the new drawings below. node Temp/SUNS-LIVES/rough-sheet.cjs <lab.png> <suns.mp4> <out.png> */
const { execFileSync } = require('node:child_process');
const sharp = require('sharp');
const [lab, film, out] = process.argv.slice(2);
const FF = 'C:/DEBASER-TOOLS/ffmpeg/bin/ffmpeg.exe';
const [W, H, HEAD] = [480, 400, 64];
const old = (t) => execFileSync(FF, ['-v', 'error', '-ss', String(t), '-i', film, '-frames:v', '1', '-vf', 'crop=960:800:961:180,scale=480:400:flags=area', '-f', 'image2pipe', '-c:v', 'png', '-'], { maxBuffer: 1 << 26 });
const fresh = (col, row) => sharp(lab).extract({ left: col * 726, top: row * 606, width: 720, height: 600 }).resize(W, H, { kernel: 'lanczos3' }).png().toBuffer();
const words = (text, colour) => Buffer.from(`<svg width="${6 * W + 30}" height="${HEAD}"><text x="14" y="46" font-family="Consolas, monospace" font-weight="bold" font-size="40" fill="${colour}">${text}</text></svg>`);
(async () => {
  const rows = [
    ['A SUN LIKE OURS: WHAT WE HAD', '#fff', [3, 7.2, 8.6, 9.6, 10.6, 13].map(old)],
    ['A SUN LIKE OURS: NEW (rough)', '#ff0', [0, 1, 2, 3, 4, 5].map((c) => fresh(c, 0))],
    ['A HEAVY SUN: WHAT WE HAD', '#fff', [18, 21.2, 22.2, 22.6, 23.4, 25].map(old)],
    ['A HEAVY SUN: NEW (rough)', '#ff0', [0, 1, 2, 3, 4, 5].map((c) => fresh(c, 1))],
  ];
  const tiles = [];
  for (let r = 0; r < rows.length; r += 1) {
    const top = r * (H + HEAD);
    tiles.push({ input: words(rows[r][0], rows[r][1]), left: 0, top });
    for (let c = 0; c < 6; c += 1) tiles.push({ input: await rows[r][2][c], left: c * (W + 6), top: top + HEAD });
  }
  await sharp({ create: { width: 6 * (W + 6), height: rows.length * (H + HEAD), channels: 3, background: '#000' } }).composite(tiles).png().toFile(out);
})();
