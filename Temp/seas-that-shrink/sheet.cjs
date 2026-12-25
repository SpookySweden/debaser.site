// Many worlds from orbit, the seas shrunk, each over its largest dried floor.   node Temp/seas-that-shrink/sheet.cjs out.png [--kind desert] [--from 0 --many 12] [--away 2.2] [--old] [--sort salt]
const sharp = require('sharp'); const S = require('./look.cjs'); const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
(async () => {
  const L = S.both(); L.FIN.READ.on = opt('read', '1') === '1'; const kind = opt('kind', 'desert'), parts = [], W = 480, H = 270; let n = 0; const many = +opt('many', 12);
  for (let k = +opt('from', 0); k < +opt('from', 0) + many; k += 1) { let w; try { w = S.made(L, kind, k, true); } catch { break; } const s = S.fallen(L, w, opt('sort', '') === 'salt')[0]; if (s === undefined) { console.log(`${kind} ${k}: none`); continue; } const over = S.onFloor(L, w, s, 0.6);
    for (const who of args.includes('--old') ? ['old', 'new'] : ['new']) { L.SEAS.GROWN.seas = who === 'new'; const v = S.made(L, kind, k, who === 'new'); L.SEAS.GROWN.seas = who === 'new'; const land = S.landOf(L, v), away = +opt('away', 2.2); S.growAll(L, land, over.g, away - 1); S.readBy(L, land); let last = null; S.bench.fly(L, { kind, id: S.idOf(L, kind, k), path: 'still', frames: 1, away, over, clouds: false }, (f) => { last = f; });
      parts.push({ input: await sharp(S.rgb(last.px, W, H, 1), { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), left: (n % 4) * (W + 6), top: Math.floor(n / 4) * (H + 6) }); n += 1; }
    console.log(`${kind} ${k}: ${s.AREA.toFixed(3)} to ${s.LEFT.toFixed(3)}, ${s.GONE ? 'gone' : s.LESS.toFixed(1) + ' times less'}`); }
  await sharp({ create: { width: 4 * (W + 6) - 6, height: Math.ceil(n / 4) * (H + 6) - 6, channels: 3, background: '#000' } }).composite(parts).png().toFile(args[0]);
})();
