/*
 * WHO KEEPS THE OLD UNIVERSE (THINK DRAWING IN 2 asked, 2026-12-26; measures only). From 55:00 over into the next: a weak hand on the old cycle says whether it is still there after a forced clearing.
 *   node --expose-gc Temp/ending/old-cycle.cjs <holes|one> [keep=NOW,ASIDE,LAST,INKS,RINGS | keep=all]
 * At 64:00 every single place that remembers a cycle is emptied but those named in `keep`: if the old one is still there then, that place holds it by itself. keep=all: nothing is emptied; it is looked at every 2 minutes to 88:00.
 */
'use strict';
const { engine, random } = require('../THE-VIEW/load.cjs'), [kind, ...rest] = process.argv.slice(2), keep = (rest.find((a) => a.startsWith('keep='))?.slice(5) ?? '').split(',');
const put = (t, a, b) => { if (t.split(a).length !== 2) throw new Error(`${t.split(a).length - 1} times: ${a}`); return t.replace(a, () => b); }, G = '(globalThis as any).letGo'; globalThis.letGo = {};
const e = engine((file, t) => {
  if (/one-hole-map\.ts$/.test(file)) { t = put(t, 'const NOW = momentOf();', `const NOW = momentOf();\n${G}.NOW = () => { NOW.cycle = null; NOW.f = -1; };`); t = put(t, 'const ASIDE = momentOf();', `const ASIDE = momentOf();\n${G}.ASIDE = () => { ASIDE.cycle = null; ASIDE.f = -1; };`); return `${t}\n${G}.LAST = () => { LAST.ask = null; LAST.shown = []; };\n${G}.INKS = () => { INKS.of = null; INKS.is.clear(); };\n`; }
  if (/mass-draw\.ts$/.test(file) && /const RINGS = \{ of: null/.test(t)) return `${t}\n${G}.RINGS = () => { RINGS.of = null; };\n`;
  return t;
});
const law = e.lib('cyclical/drawing-in.ts'); law.DRAWN.from = 0; law.MASS.on = kind === 'one'; e.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
(async () => {
  const env = { w: 600, h: 323, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) }, values = e.values({ minutes: 10 }), px = new Uint32Array(600 * 323); e.clock.now = e.moment(456, 28 / 60, 10); const state = e.V.surveyEngine.init(env, values); e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  const rails = e.lib('cyclical/rails.ts'), R = e.lib('cyclical/one-hole-map.ts'); let old = null; const seen = new Set(), find = (o, deep, path) => { if (o === null || typeof o !== 'object' || deep > 4 || seen.has(o) || ArrayBuffer.isView(o)) return null; seen.add(o); if (Array.isArray(o.holes) && o.hx !== undefined && typeof o.n === 'number') return { is: o, path }; for (const [k, v] of Object.entries(o)) { const f = find(v, deep + 1, `${path}.${k}`); if (f) return f; } return null; };
  const go = async (many) => { for (let k = 0; k < many; k += 1) { e.clock.now += 1000 / 60; e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); if (k % 60 === 0) await new Promise((r) => setImmediate(r)); } }, clean = async () => { for (let k = 0; k < 3; k += 1) { global.gc(); await new Promise((r) => setTimeout(r, 5)); } };
  await go(50 * 600 - 28 * 600); let where = ''; { const f = find(state, 0, 'state'); if (f === null) throw new Error('no cycle found'); old = new WeakRef(f.is); where = `${f.path}, n ${f.is.n}`; } seen.clear(); await go(8400);
  const mb = () => (process.memoryUsage().arrayBuffers / 1e6).toFixed(0);
  if (keep[0] === 'all') { const said = []; for (let m = 64; m <= 88; m += 2) { await clean(); said.push(`${m}: ${old.deref() ? 'THERE' : 'gone'} ${mb()}`); if (m < 88) await go(1200); } console.log(`OLD ${kind}, nothing emptied (${where}): ${said.join('  ')}`); }
  else { await clean(); const before = `${old.deref() ? 'THERE' : 'gone'} ${mb()}`; for (const [k, f] of Object.entries(globalThis.letGo)) if (!keep.includes(k)) f(); await clean(); console.log(`OLD ${kind} at 64:00: ${before} MB; all emptied${keep[0] ? ` but ${keep.join('+')}` : ''}: ${old.deref() ? 'THERE' : 'gone'} ${mb()} MB (places: ${Object.keys(globalThis.letGo).join(' ')})`); }
  process.exit(0);
})().catch((x) => { console.log(`OLD ${kind} ${keep} failed: ${x.stack}`); process.exit(1); });
