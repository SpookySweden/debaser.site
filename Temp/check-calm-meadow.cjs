/**
 * CALM MEADOW (docs/lanes/calm-meadow/BRIEF.md). First step: which land the four views of the board that matter here are drawn from.
 *   node Temp/check-calm-meadow.cjs --pictures <name> [--plant <n>] [--bare]     four stills into Temp/round-ground/out/
 */
const fs = require('node:fs'), path = require('node:path');
const W = require('./round-ground/world.cjs'), { stage } = require('./round-ground/stage.cjs'), { hour, behind } = require('./round-ground/hour.cjs'), F = require('./round-ground/fall.cjs'), { png } = require('./world-ladder/lib.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : args[i + 1]; };
const D = Math.PI / 180, WIDE = 600, HIGH = 323;
/** Where the river lies from where one stands: to the left of the way up it or to the right. */
const aside = (C, q) => { const l = Math.hypot(q.at[0], q.at[2]), e = [q.at[2] / l, 0, -q.at[0] / l], o = [q.at[1] * e[2], q.at[2] * e[0] - q.at[0] * e[2], -q.at[1] * e[0]], to = q.river.map((v, k) => v - q.at[k]); return -Math.sin(q.yaw) * C.dot(to, e) + Math.cos(q.yaw) * C.dot(to, o) > 0 ? 1 : -1; };
const VIEWS = {
  high: (C, q) => F.eyeAt(C, q, 160), low: (C, q) => F.eyeAt(C, q, 17), bank: (C, q) => F.eyeAt(C, q, 1.7),
  river: (C, q) => C.eyeAt(q.at, q.height, 1.7, q.yaw + aside(C, q) * 40 * D, -30 * D, 74, WIDE, HIGH),
};
/** What `round.ts` must say for the calm to be told: it isn't this lane's file, so its lines are put in here, in memory only (REPORT.md, 2). Without them the drawer draws what it drew before. */
const JOIN = [
  ['round.ts', 'export const grainFrom =', "/** How calm a meadow is drawn: not at all for one who stands in it, wholly from 12 m up. */\nexport const calmFrom = (up: number): number => { const t = Math.min(1, Math.max(0, Math.log(Math.max(1, up) / 4) / Math.log(3))); return t * t * (3 - 2 * t); };\nexport const grainFrom ="],
  ['round.ts', 'sun: Three; name: string };', 'sun: Three; name: string; calm: number };'],
  ['round.ts', 'sun: [...look.sun], name });', 'sun: [...look.sun], name, calm: this.calm });'],
  ['round.ts', 'gl.uniform3fv(at.uInk, look.ink);', 'gl.uniform1f(at.uCalm, this.calm); gl.uniform3fv(at.uInk, look.ink);'],
  ['round.ts', '  /** One picture\'s work before it is drawn:', '  /** How calm the meadow is to be, by the eye\'s height. */\n  private calm = 0;\n  /** One picture\'s work before it is drawn:'],
  ['round.ts', 'this.frame += 1; this.told.made', 'this.calm = calmFrom(eye.up ?? 0); this.frame += 1; this.told.made'],
  ['round.ts', '    // The sun has gone on: the oldest shadows first', '    // The eye has gone up or down: skins as calm as it wants them, those in sight and what they lie on.\n    if (this.told.waiting === 0) for (const { node } of this.drawn) for (const up of [0, 1]) { if (skins <= 0 || node.l < up) break; const l = node.l - up, i = node.si >> (2 * up), j = node.sj >> (2 * up), s = this.skins.get(nameOf(l, node.f, i, j)); if (s === undefined || Math.abs(s.calm - this.calm) < (this.calm === 0 || this.calm === 1 ? 1e-6 : 0.12)) continue; const S = this.source.get(l, node.f, i, j); if (S === null) continue; this.bake(gl, S, s.name, s.layer, true); skins -= 1; }\n    // The sun has gone on: the oldest shadows first'],
];
const PLANTS = { none: [],
  /* Which skins a view is drawn from: every meadow ink of one level made red. */
  l8: [['round/words.ts', 'k_.on >= 5 && k_.on <= 9) ink =', 'k_.on >= 5 && k_.on <= 9 && uStep > 0.7) ink = vec3(1, 0, 0); else if (k_.on >= 5 && k_.on <= 9) ink =']],
  l9: [['round/words.ts', 'k_.on >= 5 && k_.on <= 9) ink =', 'k_.on >= 5 && k_.on <= 9 && uStep > 0.2 && uStep < 0.7) ink = vec3(1, 0, 0); else if (k_.on >= 5 && k_.on <= 9) ink =']],
  l10: [['round/words.ts', 'k_.on >= 5 && k_.on <= 9) ink =', 'k_.on >= 5 && k_.on <= 9 && uStep > 0.05 && uStep < 0.2) ink = vec3(1, 0, 0); else if (k_.on >= 5 && k_.on <= 9) ink =']],
  l11: [['round/words.ts', 'k_.on >= 5 && k_.on <= 9) ink =', 'k_.on >= 5 && k_.on <= 9 && uStep < 0.05) ink = vec3(1, 0, 0); else if (k_.on >= 5 && k_.on <= 9) ink =']],
};
async function draw(plant, { join = true, bare = false, views = Object.keys(VIEWS) } = {}) {
  const C = W.code(), q = W.river(), H = hour(q.at, { yaw: q.yaw, az: 330, high: 38 }), S = await stage({ look: H.look, plants: join ? [...JOIN, ...plant] : plant }), out = {};
  await S.all(JSON.parse(fs.readFileSync(path.join(W.OUT, 'fall-squares.json')))); if (!bare) { await S.things(); await S.page.evaluate(() => { round.near.most = round.near.fine = 1; }); }
  for (const v of views) { const e = VIEWS[v](C, q); out[v] = (await S.picture(e, { whole: true, sky: behind(e, q.at, H) })).px; }
  if (S.wrong.length) throw new Error(S.wrong.slice(0, 3).join(' | ')); await S.close(); return out;
}
const differ = (a, b) => { let n = 0; for (let k = 0; k < a.length; k += 3) if (a[k] !== b[k] || a[k + 1] !== b[k + 1] || a[k + 2] !== b[k + 2]) n += 1; return n; };
if (require.main === module) (async () => {
  if (args.includes('--levels')) { const all = await Promise.all(['none', 'none', 'l8', 'l9', 'l10', 'l11'].map((n) => draw(PLANTS[n], { bare: args.includes('--bare') }))); for (const v of Object.keys(VIEWS)) console.log(v, 'the same twice:', differ(all[0][v], all[1][v]), '| meadow cells of', WIDE * HIGH, 'by level 8, 9, 10, 11:', [2, 3, 4, 5].map((k) => differ(all[0][v], all[k][v])).join(', ')); return; }
  const name = opt('pictures', 'now'), o = await draw(PLANTS[opt('plant', 'none')], { bare: args.includes('--bare'), join: !args.includes('--unjoined') }); for (const v in o) png(path.join(W.OUT, `${name}-${v}.png`), o[v], WIDE, HIGH);
})().catch((e) => { console.error(e); process.exit(1); });
