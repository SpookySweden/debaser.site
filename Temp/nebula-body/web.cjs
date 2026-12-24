/*
 * NEBULA BODY: from the web of galaxies into one, and out again by the wheel: when do its clouds come, are they where they stand, and does the picture jump as the web's own picture gives way?
 *   node Temp/nebula-body/web.cjs <out> name=web [on=0|1] [cure=..] [tree=..] [every=9]
 */
const fs = require('node:fs'), path = require('node:path');
const { CURES, CURES3, ROOT, home, loader } = require('./world.cjs');
const { light, seenFrom } = require('./eye.cjs');
const { png } = require('../NEBULAE/png.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
const [w, h] = [480, 270], on = opt.on === '1', every = Number(opt.every ?? 9);
const L = loader(opt.tree === 'proto' ? require('./proto.cjs')(opt.parts?.split(',')) : ROOT, (opt.cure ?? '').split(',').filter(Boolean).flatMap((k) => (on ? CURES3 : CURES)[k]));
const Y = L.of('starfieldplus/nebula/live.ts'), N = L.of('starfieldplus/nebulae.ts'), H = L.of('starfieldplus/nebula/helper.ts');
let clock = 0, hand = null, now = null;
const line = [];
H.nebulaThread.start = () => {
  const answers = [], helper = H.makeHelper((m) => answers.push(m), () => Number(process.hrtime.bigint()) / 1e6);
  const tell = () => { while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); };
  hand = () => { for (let k = 0; k < 2 && helper.more(); k += 1) helper.goOn(); tell(); };
  const it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => { const free = Math.max(clock, line.at(-1)?.at ?? 0); line.push({ at: free + (m.type === 'look' ? 0.25 : 0.1), go: () => { helper.take(m); tell(); } }); } };
  return it;
};
Y.NEBULAE.on = on;
const only = new Uint32Array(w * h), put = (pixels) => { let lit = 0; for (let i = 0; i < only.length; i += 1) if (only[i] !== 0) { lit += 1; if ((only[i] & 0xffffff) !== 0 || pixels[i] !== 0) pixels[i] = only[i]; } return lit; };
const wrap = (m, name, at) => { const was = m[name]; m[name] = (...a) => { const px = a[at]; only.fill(0); a[at] = only; const r = was(...a); const lit = put(px); if (lit > 0 || now === null) now = { camera: { ...a[at + 3] }, lit, list: name === 'drawClouds' ? a[4].length : Y.NEBULAE_SEEN.drawn }; return r; }; };
if (on) wrap(Y, 'drawNebulae', 1); else wrap(N, 'drawClouds', 0);
const rows = [];
let k = 0;
const watch = (p) => {
  clock += 1 / 60;
  while (line.length > 0 && line[0].at <= clock) line.shift().go();
  hand?.();
  now = null;
  p.draw();
  const px = p.keep(), li = light(px, w, h), was = rows.at(-1);
  let [odd, all] = [0, 0];
  for (let i = 0; i < li.length; i += 3) { all += li[i]; if (was) odd += Math.abs(li[i] - was.li[i]); }
  rows.push({ k: k++, rung: p.state.rung, li, px, all: all / (li.length / 3), jump: was ? odd / Math.max(1, all) : 0, cloudCells: now?.lit ?? 0, clouds: now?.list ?? 0, off: now ? Math.hypot(now.camera.x, now.camera.y, now.camera.z) : 0 });
};
const p = home(L, { w, h, watch, changes: { cell: 4 } });
const g = p.sky();
for (let n = 0; n < 500; n += 1) { if (n % every === 0 && n < 260) p.act('wheel-in'); p.step(1000 / 60); watch(p); }
const inside = rows.length;
for (let n = 0; n < 900 && !(p.state.rung !== 'galaxy' && n > 60 && rows.length - inside > 500); n += 1) { if (n % every === 0) p.act('wheel-out'); p.step(1000 / 60); watch(p); }
fs.mkdirSync(out, { recursive: true });
const said = (r) => `${String(r.k).padStart(4)} ${r.rung.padEnd(7)} light ${r.all.toFixed(1).padStart(5)}  change ${(100 * r.jump).toFixed(1).padStart(5)}%  cloud cells ${String(r.cloudCells).padStart(6)} (${r.clouds})  camera ${r.off.toFixed(0)} off`;
console.log(`${opt.name}: ${rows.length} pictures (rolling out from ${inside})`);
rows.forEach((r, i) => { if (i % 40 === 0 || (i > 0 && r.rung !== rows[i - 1].rung)) console.log(said(r)); });
console.log('the ten largest changes in one picture:');
[...rows].sort((a, b) => b.jump - a.jump).slice(0, 10).forEach((r) => console.log(said(r)));
const at = rows.findIndex((r) => r.cloudCells > 0), cards = Array.from({ length: 12 }, (_, q) => rows[Math.max(0, Math.min(rows.length - 1, at - 24 + q * 16))]);
png(path.join(out, `web-${opt.name}.png`), cards.map((r) => r.px), 4, w, h, 1, 0xff0a0a0a);
process.exit(0);
