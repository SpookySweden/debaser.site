/*
 * IT LIVES: the gas run itself, a picture a step, drawn the cheap way. node Temp/GALAXY/lives.cjs <out folder> <settling | grown | meeting> [--steps 420] [--by 1]
 */
'use strict';
const fs = require('node:fs'), { png } = require('../THE-VIEW/load.cjs'), { make } = require('./gas.cjs'), { who } = require('./who.cjs'), { packed, quick, KEYS, S } = require('./fast.cjs'), { VIEWS, cameraOf } = require('./light.cjs'), { paint } = require('./looks.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? or : process.argv[i + 1]; }, [, , out, what] = process.argv, g = who(Number(opt('n', 456)), Number(opt('patch', 5974))), built = g.built(), w = 384, h = 216, steps = Number(opt('steps', 420));
fs.mkdirSync(out, { recursive: true });
const all = { M: 512, dots: 220000, steps, hair: 0, dt: 0.012, births: 0.9, thick: 1.6, arm: 0.03, brake: 12, hidden: 0.09, shine: 0.5, gasy: 0.03, cold: 0.045, blow: 0.18 };
const KINDS = { settling: { young: 0.7, gasy: 0.045, gasTo: 0.03, blow: 0.28, blowTo: 0.18, armsFrom: 0.6, armsBy: 2.4, brake: 14 }, grown: {}, meeting: { discs: 220000, guest: 0.4, at: 3.5, gap: 0.7 } };
const far = Number(process.env.BOX || 2.8) > 3, view = VIEWS.whole(far ? { size: 0.26, turn: 70, lift: 0 } : {}), s = { w, h, cam: cameraOf(view, w, h), through: () => 1, at: () => null }; for (const k of KEYS) s[k] = new Float32Array(w * h);
s.at = (X, Y, Z) => { const c = s.cam, x = X - c.from[0], y = Y - c.from[1], z = Z - c.from[2], d = x * c.f[0] + y * c.f[1] + z * c.f[2]; return d < 0.004 ? null : { x: c.w / 2 + ((x * c.r[0] + y * c.r[1] + z * c.r[2]) * c.focal) / d, y: c.h / 2 - ((x * c.u[0] + y * c.u[1] + z * c.u[2]) * c.focal) / d, d }; };
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, grow = (step) => (what === 'settling' ? ease(0, steps * 0.75, step) : 1);
const skip = Number(opt('skip', 0)), most = (() => { const m = require('./gas.cjs').read(require('node:path').join(__dirname, 'maps', 'o.maps.gz')); return packed(m, S).k.map((v, i) => v * (i === 1 || i === 2 || i === 3 ? 300 / 220 : i === 4 ? 1 : 1) * 1.35); })();
let light = null; const t0 = Date.now(), each = Number(opt('each', 1));
make(g, { ...all, ...KINDS[what], each: (step, maps) => {
  if (step % each || step <= skip) return;
  const m = maps(), fresh = packed(m, S), k = fresh.k.map((v, i) => (i === 0 ? v : Math.min(v, most[i]))); light = light ? light.map((v, i) => v + (k[i] - v) * 0.04) : k;
  const map = packed(m, S, light), q = grow(step); quick(map, view, w, h, s);
  for (const [key, how] of [['old', 0.12 + 0.88 * q], ['oldRaw', 0.12 + 0.88 * q], ['bulge', 0.06 + 0.94 * q]]) for (let i = 0; i < w * h; i += 1) s[key][i] *= how;
  png(`${out}/l-${String((step - skip) / each).padStart(4, '0')}.png`, paint(g, m, s, 'hearth', built, { age: 0.45 * q, dots: what === 'meeting' ? 0 : q }), w, h, Number(opt('by', 1)), 0);
  if (step % 60 === 0) console.log(`${step}: ${Date.now() - t0} ms`);
} });
