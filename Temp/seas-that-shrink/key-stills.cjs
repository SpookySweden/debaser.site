// ?seas=1, looked at: visitors' own ground (the readable one off, no grown land), TODAY beside WITH ?seas=1, over the middle of a world's largest fallen sea. Under each picture where the eye stands and how much lies across it.
//   node Temp/seas-that-shrink/key-stills.cjs <folder> <kind> <nth>
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'); const S = require('./look.cjs');
const [, , out, kind, nth] = process.argv, [W, H, Z] = [480, 270, 2], BAR = 44, /** How high (radii from its middle), and over what: the sea from above, then its dried floor, looking from the last water back to the old shore (`back`). */ VIEWS = [[2.6, 0.6], [1.5, 0.6], [1.12, 0.97, 'back'], [1.045, 0.9, 'back'], [1.015, 0.75, 'back']];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const L = S.both(); L.FIN.READ.on = false; const id = S.idOf(L, kind, +nth), shrunk = S.made(L, kind, +nth, true), list = S.fallen(L, shrunk), s = S.fallen(L, shrunk, true)[0] ?? list[0]; // (One that left salt, where there is one.)
  if (s === undefined) { console.log(`${kind} ${nth} (${id}): no sea of it fell`); return; }
  const overs = VIEWS.map(([, share, back]) => { const o = S.onFloor(L, shrunk, s, share); return back ? { g: o.g, t: o.t.map((v) => -v) } : o; }), all = list.reduce((n, o) => n + o.AREA, 0), left = list.reduce((n, o) => n + o.LEFT, 0), parts = [];
  for (const [c, who] of ['TODAY', 'WITH ?seas=1'].entries()) {
    L.SEAS.GROWN.seas = c === 1; for (const [r, [away]] of VIEWS.entries()) { const over = overs[r];
      S.readBy(L, null); let last = null; S.bench.fly(L, { kind, id, path: 'still', frames: 1, W, H, away, over, clouds: false }, (f) => { last = f; });
      // (The view's half height is atan(H / 2 / (0.55 W)); a radius of the world is 6,371 km, as the land counts.)
      const km = (away - 1) * 6371, wide = away > 1.6 ? 'the whole ball' : `${Math.round((km * 2 * 0.5) / 0.55 / 10) * 10} km wide`, said = `${who}: ${id}, ${kind}, mid-morning sun, ${Math.round(km).toLocaleString('en')} km up, ${wide}`;
      const [x, y] = [c * (W * Z + 8), r * (H * Z + BAR + 8)];
      parts.push({ input: Buffer.from(`<svg width="${W * Z}" height="${BAR}"><rect width="100%" height="100%" fill="black"/><text x="8" y="29" font-family="monospace" font-weight="bold" font-size="18" fill="white">${said}</text></svg>`), left: x, top: y });
      parts.push({ input: S.rgb(last.px, W, H, Z), raw: { width: W * Z, height: H * Z, channels: 3 }, left: x, top: y + BAR });
    }
  }
  L.SEAS.GROWN.seas = false;
  await sharp({ create: { width: 2 * W * Z + 8, height: VIEWS.length * (H * Z + BAR + 8) - 8, channels: 3, background: '#fff' } }).composite(parts).png({ palette: true }).toFile(path.join(out, `seas-${kind}-${nth}.png`));
  console.log(`${kind} ${nth} (${id}): ${list.length} seas fell, ${Math.round(100 * (1 - left / all))} in 100 of their floor is dry; the one looked at ${s.AREA.toFixed(3)} to ${s.LEFT.toFixed(3)}${s.GONE ? ', none left' : ''}`);
})().catch((e) => { console.error(e); process.exit(1); });
