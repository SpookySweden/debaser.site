/**
 * The sheet and the film for the coordinator, from what real.cjs drew (light: no engine).
 * node Temp/SUN-FACES/board.cjs <stills folder> <film folder> <his sheet.png> <out folder>
 */
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), { spawnSync, spawn } = require('node:child_process'), sharp = require('sharp');
const [stills, films, his, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const NAMES = { 'small-young': 'SMALL AND YOUNG', 'orange-young': 'ORANGE, YOUNG', 'orange-old': 'THE SAME KIND, OLD', 'ours-young': 'LIKE OURS, YOUNG', 'ours-middle': 'LIKE OURS, MIDDLE-AGED', 'yellow-white': 'A LITTLE HEAVIER', white: 'WHITE, SPINS FAST', patches: 'WHITE, A FIELD FROM BIRTH', thrown: 'THREW A RING OF GAS', blue: 'HEAVY AND BLUE', giant: 'RED GIANT, NEAR ITS END', ember: 'EMBER OF A DEAD SUN' };
const esc = (t) => t.replace(/&/g, '&amp;');
const said = (j) => `born as ${j.weight.toFixed(1)} of our Sun · cycle ${j.cycle}, minute ${j.minute.toFixed(0)}`;
const eye = (j) => `eye ${j.away.toFixed(1)} of its radii off · window ${j.across.toFixed(1)} suns wide`;
const words = (lines, w, h) => Buffer.from(`<svg width="${w}" height="${h}">${lines.map(([t, y, size, fill]) => `<text x="14" y="${y}" font-family="Consolas" font-weight="bold" font-size="${size}" fill="${fill}">${esc(t)}</text>`).join('')}</svg>`);
const CW = 680, CH = 540, TEXT = 92;
(async () => {
  const put = [], rows = 3, top = 70, left = 940;
  for (const [n, name] of Object.keys(NAMES).entries()) {
    const j = JSON.parse(fs.readFileSync(path.join(stills, `${name}-new.json`), 'utf8')), x = left + (n % 4) * (CW + 8), y = top + Math.floor(n / 4) * (CH + TEXT + 8);
    put.push({ input: await sharp(path.join(stills, `${name}-new.png`)).extract({ left: 70, top: 0, width: 340, height: 270 }).resize(CW, CH, { kernel: 'nearest' }).png().toBuffer(), left: x, top: y });
    put.push({ input: words([[NAMES[name], 30, 30, '#ffe14d'], [said(j), 58, 22, '#ffffff'], [eye(j), 84, 20, '#b8b4c4']], CW, TEXT), left: x, top: y + CH });
    // Today's, small, in the corner.
    put.push({ input: await sharp(path.join(stills, `${name}-today.png`)).extract({ left: 105, top: 0, width: 270, height: 270 }).resize(150, 150).extend({ top: 2, bottom: 2, left: 2, right: 2, background: '#888888' }).png().toBuffer(), left: x + CW - 158, top: y + CH - 158 });
  }
  const hisH = Math.round((900 * 2880) / 3840);
  put.push({ input: await sharp(his).resize(900, hisH).png().toBuffer(), left: 20, top });
  put.push({ input: words([['HIS SHEET OF 11 DECEMBER', 34, 32, '#ffe14d'], ['what he said he likes', 64, 24, '#ffffff']], 900, 80), left: 20, top: top + hisH });
  put.push({ input: words([['RIGHT: REAL SUNS OF OMEGA, EACH WITH A FACE', 34, 32, '#ffe14d'], ['OF ITS OWN. Nothing is painted on: colour by', 74, 26, '#ffffff'], ['heat, cells where the gas boils, spots and loops', 108, 26, '#ffffff'], ['where there is spin and a field, the ring where', 142, 26, '#ffffff'], ['there is thin hot gas, flat where it spins fast.', 176, 26, '#ffffff'], ['Small in each corner: the same sun today.', 226, 26, '#b8b4c4'], ['His green, magenta and violet ones have no', 276, 26, '#b8b4c4'], ['cause in heat: proposed for the rare rainbow', 310, 26, '#b8b4c4'], ['systems (one in fifty).', 344, 26, '#b8b4c4']], 910, 380), left: 20, top: top + hisH + 110 });
  put.push({ input: words([['SUNS UP CLOSE: TWELVE KINDS, BY THEIR OWN CAUSES', 46, 42, '#ffffff']], 2400, 64), left: 6, top: 0 });
  const [W, H] = [left + 4 * (CW + 8), top + rows * (CH + TEXT + 8)];
  await sharp({ create: { width: W, height: H, channels: 3, background: '#08080c' } }).composite(put).png().toFile(path.join(out, 'suns-up-close-sheet.png'));
  // The film: each five seconds, its words on it.
  const FF = process.env.FFMPEG || 'C:/DEBASER-TOOLS/ffmpeg/bin/ffmpeg.exe', parts = [];
  for (const name of ['ours-young', 'ours-middle', 'giant']) {
    const j = JSON.parse(fs.readFileSync(path.join(films, `${name}-new.json`), 'utf8')), raw = zlib.gunzipSync(fs.readFileSync(path.join(films, `${name}-new.gz`)));
    const label = path.join(out, `.${name}.png`);
    await sharp({ create: { width: 1920, height: 1080, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: words([[NAMES[name], 56, 54, '#ffe14d'], [said(j), 104, 36, '#ffffff'], [eye(j), 148, 30, '#d0ccd8']], 1100, 160), left: 20, top: 16 }]).png().toFile(label);
    const part = path.join(out, `.${name}.mp4`);
    const ran = spawnSync(FF, ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '480x270', '-r', '30', '-i', '-', '-i', label, '-filter_complex', '[0]scale=1920:1080:flags=neighbor[a];[a][1]overlay,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-threads', '2', '-crf', '19', part], { input: raw, maxBuffer: 1 << 28 });
    if (ran.status !== 0) throw new Error(String(ran.stderr));
    parts.push(part);
    // Six moments of it, a second apart, to look at.
    const tiles = [];
    for (let n = 0; n < 6; n += 1) tiles.push({ input: await sharp(raw.subarray(Math.min(5, n) * 29 * 480 * 270 * 3, (Math.min(5, n) * 29 + 1) * 480 * 270 * 3), { raw: { width: 480, height: 270, channels: 3 } }).extract({ left: 120, top: 15, width: 240, height: 240 }).resize(480, 480, { kernel: 'nearest' }).png().toBuffer(), left: n * 484, top: 0 });
    await sharp({ create: { width: 6 * 484, height: 480, channels: 3, background: '#888888' } }).composite(tiles).png().toFile(path.join(films, `strip-${name}.png`));
  }
  const list = path.join(out, '.list.txt');
  fs.writeFileSync(list, parts.map((p) => `file '${path.resolve(p).replace(/\\/g, '/')}'`).join('\n'));
  const ran = spawnSync(FF, ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', path.join(out, 'suns-up-close.mp4')]);
  if (ran.status !== 0) throw new Error(String(ran.stderr));
  for (const f of fs.readdirSync(out)) if (f.startsWith('.')) fs.rmSync(path.join(out, f));
  console.log(fs.readdirSync(out).map((f) => `${f} ${(fs.statSync(path.join(out, f)).size / 1e6).toFixed(1)} MB`).join(', '));
})();
void spawn;
