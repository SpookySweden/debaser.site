/* THE SHAPE of a cycle at some minutes, as `?journey=1` has it, and what a moment costs. On a checkout of before 25 December, 09:00 (growth 2, three lattices) it makes the pictures to hold it against.
   node --expose-gc --max-old-space-size=8000 Temp/ONE-MORE-ROLL/shape.cjs <out> [--from <a checkout>] [--n 480] [--minutes 15,27,35] [--name now] [--like <its .json: as light as that one>] [--ways a,b] [--undrawn: not drawn together] */
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), v8 = require('node:v8'), crypto = require('node:crypto');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, REPO = path.resolve(opt('from', path.join(__dirname, '../..'))), out = path.resolve(process.argv[2]), N = Number(opt('n', 480)), name = opt('name', 'now');
fs.mkdirSync(out, { recursive: true });
const view = require(path.join(REPO, 'Temp/THE-VIEW/load.cjs')), e = view.engine(), lib = (n) => e.lib(`cyclical/${n}`), W = lib('web-ripples.ts'), Q = lib('web-cloth.ts'), F = lib('web-points-fast.ts'), P = lib('web-paint.ts'), E = lib('web-eye.ts'), M = lib('web-moment.ts');
const mark = crypto.createHash('sha1').update(['rails.ts', 'block-fields.ts', 'web-ripples.ts', 'web-hull.ts', 'web-cloth.ts', ...(fs.existsSync(path.join(REPO, 'app/lib/backdrops/cyclical/web-gather.ts')) ? ['web-gather.ts', 'web-gather-kernel.ts'] : [])].map((f) => fs.readFileSync(path.join(REPO, 'app/lib/backdrops/cyclical', f))).join()).digest('hex').slice(0, 10);
const mb = () => { const m = process.memoryUsage(); return `${((m.rss) / 1048576).toFixed(0)} MB in all, ${((m.arrayBuffers) / 1048576).toFixed(0)} in lists`; };
const kept = (what, make) => { const f = path.join(os.tmpdir(), `roll-${mark}-${N}-${what}`); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const t = performance.now(), got = make(); console.log(`${name} ${N}: ${what} made in ${((performance.now() - t) / 1000).toFixed(1)} s (${mb()})`); fs.writeFileSync(f, v8.serialize(got)); return got; };
const r = kept('ripples', () => W.makeRipples(lib('rails.ts').makeCycle(0, N, { detail: 'low' }))), c = kept('centre', () => W.within === undefined ? Q.chooseCentre(r) : W.within(() => Q.chooseCentre(W.beginRipples(lib('rails.ts').makeCycle(0, N, { detail: 'low' }), false).coarse)));
const [w, h] = [600, 323], px = new Uint32Array(w * h), GROUND = 0xff050703, like = opt('like') === undefined ? null : JSON.parse(fs.readFileSync(opt('like'), 'utf8')), said = {};
const middle = opt('about') === undefined ? c.middle : JSON.parse(fs.readFileSync(opt('about'), 'utf8')).middle; said.middle = middle;
if (process.argv.includes('--undrawn')) lib('web-gather.ts').TOGETHER.reach.length = 0;
for (const minute of opt('minutes', '15,27,35').split(',').map(Number)) {
  const t0 = performance.now(), cloth = Q.clothAt(r, minute, c), t1 = performance.now(), grains = F.pointsAll(cloth), t2 = performance.now();
  const caster = lib('web-cast.ts').newCaster(); caster.hold(grains.map((g, level) => ({ grains: g, level, falling: P.fallingOf(g, middle, (N * 2.39996) % 6.28318), late: false })));
  const scale = M.scaleOf(r.amp).light, draw = (turn, tip, light) => { const s = E.atShape(middle, turn, tip); caster.paint(px, w, h, 0, E.eyeOf(s, w, h), E.lookOf(s, null, middle), { light: light * scale }, e.palette, GROUND, minute); let sum = 0; for (const v of px) sum += (v & 255) + ((v >>> 8) & 255) + ((v >>> 16) & 255) - 15; return sum / px.length; }, WAYS = { a: [0.35, 0.21], b: [1.9, -0.2] }, mean = (light) => (draw(...WAYS.a, light) + draw(...WAYS.b, light)) / 2;
  const plain = mean(1); let light = 1; if (like !== null) { let [lo, hi] = [0.2, 8]; for (let q = 0; q < 10; q += 1) { light = Math.sqrt(lo * hi); if (mean(light) > like[minute]) hi = light; else lo = light; } }
  said[minute] = plain;
  for (const v of opt('ways', 'a,b').split(',')) { draw(...WAYS[v], light); view.png(`${out}/${N}-${minute}-${name}-${v}.png`, px, w, h, 2, GROUND); }
  console.log(`${name} ${N} at ${minute}:00: gathered ${(t1 - t0).toFixed(0)} ms, read ${(t2 - t1).toFixed(0)} ms, ${grains.map((g) => (g.count / 1e6).toFixed(2)).join(' + ')} million points, farthest ${cloth.at.map((g) => g.far.toFixed(0)).join(', ')} squares; light ${plain.toFixed(1)}${like === null ? '' : `, times ${light.toFixed(2)} to be as light`} (${mb()})`);
}
fs.writeFileSync(`${out}/${N}-${name}.json`, JSON.stringify(said));
