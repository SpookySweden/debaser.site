/*
 * NEBULA LOOK: WHOSE IS IT? In to a giant's great hole by the wheel (cycle 472, SHIPPER's straight-ended stardust, 2026-12-25), and at some of the rolls the top of the picture again and again, each time with one drawer switched off.
 *   node Temp/NEBULA-LOOK/whose.cjs <out folder> [rolls=20,28,36,44,52,60] [size=600x323] [at=200,140] [off=name,name: only these]
 * Writes roll-<n>.png: the whole picture first, then one band for each drawer that changes it, in the order it prints.
 */
const fs = require('node:fs'), path = require('node:path'), K = require('../hole-far/kit.cjs'), { png } = require('../NEBULAE/png.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), [w, h] = (opt.size ?? '600x323').split('x').map(Number), [ax, ay] = (opt.at ?? '200,140').split(',').map(Number), at = (opt.rolls ?? '20,28,36,44,52,60').split(',').map(Number);
fs.mkdirSync(out, { recursive: true });
const L = K.open({ on: true });
// (The clouds' helper, answering at once: as on the page the clouds are the new ones.)
const HP = L.of('starfieldplus/nebula/helper'), line = [], serve = () => { while (line.length > 0) line.shift()(); };
HP.nebulaThread.start = () => { const said = [], helper = HP.makeHelper((m) => said.push(m), () => 0), it = { onmessage: null, onerror: null, onmessageerror: null, terminate() {}, postMessage: (m) => line.push(() => { helper.take(structuredClone(m)); while (helper.more()) helper.goOn(); while (said.length > 0) it.onmessage?.({ data: said.shift() }); }) }; return it; };
const Y = L.of('starfieldplus/nebula/live');
const p = K.into(L, { cycle: Number(opt.cycle ?? 472), kind: 'giant', suns: 172e6, nth: 0, hour: Number(opt.hour ?? 30), w, h });
p.env.pointer = { x: Math.round((ax * w) / 480), y: Math.round((ay * h) / 270), down: false };
const dir = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus'), all = [];
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.ts'))) { let m; try { m = L.of(`starfieldplus/${f.replace('.ts', '')}`); } catch { continue; } for (const name of Object.keys(m)) if (typeof m[name] === 'function' && /^(draw|lay|bloomDraw|put|blit|glow|paint|shine)/.test(name)) all.push([`${f.replace('.ts', '')}.${name}`, m, name]); }
all.push(['THE CLOUDS (nebula/live.drawNebulae)', Y, 'drawNebulae']);
const top = Math.round(h * 0.36);
for (let r = 1; r <= Math.max(...at); r += 1) {
  // (The pointer on the heart, wherever it is now: so the wheel goes there.)
  if (opt.at === undefined && p.sky.visit?.heart === undefined) { const c = K.heartCell(p); if (c.ahead) p.env.pointer = { x: Math.max(1, Math.min(w - 2, Math.round(c.x))), y: Math.max(1, Math.min(h - 2, Math.round(c.y))), down: false }; }
  p.act('wheel-in'); for (let k = 0; k < 6; k += 1) p.step(1);
  if (!at.includes(r)) continue;
  for (let k = 0; k < 400; k += 1) { p.step(1); p.draw(); serve(); }
  const still = p.env.still, take = () => Uint32Array.from(p.draw()), v = p.sky.visit;
  for (let k = 0; k < 12; k += 1) take();
  const whole = take(), again = take(), bands = [whole.slice(0, w * top)], said = []; let own = 0; for (let i = 0; i < w * top; i += 1) own += Number(whole[i] !== again[i]);
  for (const [label, m, name] of all) {
    if (opt.off !== undefined && !opt.off.split(',').includes(label)) continue;
    const was = m[name]; let asked = 0; try { m[name] = (...a) => { asked += 1; void a; return m === Y ? true : undefined; }; } catch { continue; }
    let px = null; try { px = take(); } catch { said.push(`${label}: cannot be left out`); }
    m[name] = was; take(); take(); if (px === null || asked === 0) continue;
    let n = 0; for (let i = 0; i < w * top; i += 1) n += Number(px[i] !== whole[i]);
    if (n > own * 2 + 60) { bands.push(px.slice(0, w * top)); said.push(`${bands.length - 1} ${label} (${n} cells)`); }
  }
  console.log(`WHOSE roll ${r}: ${p.said()}; zoom ${v?.shown?.toFixed(2)}, at the heart ${v?.heart !== undefined}, spot ${v?.spot !== undefined}, clouds ${JSON.stringify({ ...Y.NEBULAE_SEEN, why: undefined })}, by itself ${own} cells change; ${said.join('; ')}`); void still;
  png(path.join(out, `roll-${r}.png`), bands, 1, w, top, 2, 0xffffffff);
}
process.exit(0);
