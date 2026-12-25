/**
 * THE CARD'S PROGRAMS COME BY THEMSELVES (docs/lanes/the-line/FEEDBACK.md, 25 December, 14:08Z and 14:45Z): nobody waits for one, and no long one is translated twice. In the bench's browser. Its files: app/lib/backdrops/starfieldplus/terrain/round/programs.ts, round/round.ts,
 * round/near.ts, round/far.ts, round/far-first.ts, round/words.ts.
 *   ASKED   no program is asked how it came out, where its words are, or drawn with, before it has said that it is done (here each says no five times first; the ground at one's feet eighty times)
 *   MEANWHILE  until the land's are done nothing is drawn and nothing thrown; until the one for one's feet is, the land is there without a hole, plainer, and something waits
 *   SAME    and in the end it is the picture of a page that waited, cell for cell
 *   ONE     no program with more than one output is over 100 lines, or it is translated again at its first use
 *   node Temp/check-programs-come.cjs [--only ONE] [--plants]        (a minute; how long the page stands still can only be said on a real card)
 */
const fs = require('node:fs'), path = require('node:path'), args = process.argv.slice(2), opt = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? undefined : args[i + 1]; };
const PLANTS = [
  { red: 'ASKED', what: 'asked at once how it came out', at: [['round/programs.ts', 'this.out.set(name, linked(gl, v, f));', '{ const p = linked(gl, v, f); gl.getProgramParameter(p, gl.LINK_STATUS); this.out.set(name, p); }']] },
  { red: 'ASKED', what: 'the near things not asked whether they are done', at: [['round/near.ts', '!== true) return false; return true;', '!== true) break; return true;']] },
  { red: 'MEANWHILE', what: "the ground at one's feet made without its program", at: [["round/round.ts", "'skin' : 'close'] !== undefined;", "'skin' : 'close'] !== null;"]] },
  { red: 'ONE', what: 'a second output beside the whole numbers', at: [['round/words.ts', 'layout(location = 0) out highp uvec4 oU;', 'layout(location = 0) out highp uvec4 oU; layout(location = 1) out vec4 oZ;']] },
];
async function open(plants, background) {
  if (background) process.env.BACKGROUND = '1'; else delete process.env.BACKGROUND; for (const k of Object.keys(require.cache)) if (/no-wait\.cjs$/.test(k)) delete require.cache[k];
  const W = require('./round-ground/world.cjs'), { stage } = require('./round-ground/stage.cjs'), { hour, behind } = require('./round-ground/hour.cjs'), F = require('./round-ground/fall.cjs'), C = W.code(), q = W.river(), H = hour(q.at, { yaw: q.yaw, az: 330, high: 38 }), eye = F.eyeAt(C, q, 17), S = await stage({ look: H.look, plants });
  await S.all(JSON.parse(fs.readFileSync(path.join(W.OUT, 'fall-squares.json')))); await S.things(); await S.page.evaluate(() => { round.near.most = round.near.fine = 1; }); return { S, eye, sky: behind(eye, q.at, H) };
}
/** Listens to the card: who asks what of which program before it said yes. */
const LISTEN = () => {
  const g = WebGL2RenderingContext.prototype, DONE = 0x91b1, yes = new Set(), asks = new Map(), long = new Map(), was = {}; window.HEARD = { early: [], asked: 0 }; const can = g.getExtension; g.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: DONE } : can.call(this, n); };
  const source = g.shaderSource; g.shaderSource = function (s, t) { s.text = t; source.call(this, s, t); }; const attach = g.attachShader; g.attachShader = function (p, s) { if (s.text.includes('uLay0')) long.set(p, 80); attach.call(this, p, s); };
  was.getProgramParameter = g.getProgramParameter; g.getProgramParameter = function (p, k) { if (k === DONE) { const n = (asks.get(p) ?? 0) + 1; asks.set(p, n); HEARD.asked += 1; if (n <= (long.get(p) ?? 5)) return false; yes.add(p); return true; } if (!yes.has(p)) HEARD.early.push(`parameter ${k}`); return was.getProgramParameter.call(this, p, k); };
  for (const n of ['getActiveUniform', 'getUniformLocation', 'getProgramInfoLog', 'useProgram', 'getAttribLocation']) { was[n] = g[n]; g[n] = function (p, ...a) { if (p !== null && !yes.has(p)) HEARD.early.push(n); return was[n].call(this, p, ...a); }; }
};
let flown = null; const fly = (plants) => (flown ??= (async () => {
  const { S, eye, sky } = await open(plants, true); try {
    await S.page.evaluate(LISTEN); const r = await S.page.evaluate(async ([y]) => { const o = { empty: 0, plain: 0, holes: 0, waits: 0, threw: '', error: 0, full: -1 }; blank_ = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
      try { for (let k = 0; k < 400; k += 1) { round.prepare(gl, y, 1 / 60, null, 20); blank_(); round.draw(gl, y); await bring(); const near = round.card && round.card.P.close !== undefined, b = pixels(), w = canvas.width; let land = 0, low = 0; for (let i = 0; i < b.length; i += 4) if (b[i] + b[i + 1] + b[i + 2] > 0) land += 1; for (let i = 0; i < w * 40 * 4; i += 4) if (b[i] + b[i + 1] + b[i + 2] === 0) low += 1; if (!round.ready) { o.empty += 1; if (land > 0) o.threw = 'land before its programs'; } else if (!near) { o.plain += 1; if (k > 60) { o.holes = Math.max(o.holes, low); if (round.told.waiting > 0) o.waits += 1; } } else if (o.full < 0) o.full = k; if (near && round.told.waiting === 0 && k > 150) break; } } catch (e) { o.threw = String(e.message ?? e).slice(0, 200); } o.error = gl.getError(); return { ...o, early: HEARD.early.length, first: HEARD.early[0], asked: HEARD.asked }; }, [eye]);
    if (r.threw === '') r.px = (await S.picture(eye, { whole: true, sky })).px; return r; } finally { await S.close(); } })());
const CLAIMS = {
  async ASKED(p) { const r = await fly(p), t = `${r.asked} times asked whether one is done; ${r.early} other questions before a yes${r.first ? ` (the first: ${r.first})` : ''}`; if (r.early > 0 || r.asked < 100) throw new Error(t); return t; },
  async MEANWHILE(p) { const r = await fly(p), t = `${r.empty} pictures without a drawer, then ${r.plain} without the ground at one's feet: at the most ${r.holes} cells bare in the lowest forty rows, ${r.waits} of them with something waiting; whole from picture ${r.full} on; ${r.threw || 'nothing thrown'}, error ${r.error}`; if (r.threw || r.error || r.empty < 3 || r.plain < 40 || r.holes > 0 || r.waits < 5 || r.full < 0) throw new Error(t); return t; },
  async SAME(p) { const r = await fly(p); if (!r.px) throw new Error(r.threw); const { S, eye, sky } = await open([], false); try { const b = (await S.picture(eye, { whole: true, sky })).px; let n = 0, seen = 0; for (let k = 0; k < b.length; k += 3) { if (b[k] + b[k + 1] + b[k + 2] > 0) seen += 1; if (Math.max(Math.abs(b[k] - r.px[k]), Math.abs(b[k + 1] - r.px[k + 1]), Math.abs(b[k + 2] - r.px[k + 2])) > 8) n += 1; } const t = `${n} cells of ${seen} are otherwise by more than 8 steps`; if (n > 200 || seen < 1e5) throw new Error(t); return t; } finally { await S.close(); } },
  async ONE(p) { const { stage } = require('./round-ground/stage.cjs'), S = await stage({ look: (await import('node:module'), require('./round-ground/hour.cjs')).hour(require('./round-ground/world.cjs').river().at, { yaw: 0, az: 330, high: 38 }).look, plants: p }); try { const all = await S.page.evaluate(() => Object.entries({ ...ROUND.PROGRAMS, ...Object.fromEntries(Object.entries(ROUND.NEAR_PROGRAMS).map(([n, v]) => [`near ${n}`, v])) }).map(([n, [, f]]) => [n, (f.match(/^layout\(location = \d\) out |[ ;]layout\(location = \d\) out /gm) ?? []).length || 1, f.split('\n').length])); const bad = all.filter(([, outs, lines]) => outs > 1 && lines > 100), t = `${all.length} programs, the longest ${all.sort((a, b) => b[2] - a[2]).slice(0, 2).map(([n, o, l]) => `${n} ${l} lines, ${o} output${o > 1 ? 's' : ''}`).join('; ')}`; if (bad.length || all.length < 25) throw new Error(`${bad.map(([n, o, l]) => `${n}: ${o} outputs, ${l} lines`).join(', ')}; ${t}`); return t; } finally { await S.close(); } },
};
/** (In a clean copy the lists of squares aren't there yet: check-calm-meadow.cjs makes them, and the land under them.) */
const land = () => { if (!['fall-squares.json', 'calm-squares.json'].every((f) => fs.existsSync(path.join(__dirname, 'round-ground/out', f)))) require('node:child_process').execFileSync(process.execPath, [path.join(__dirname, 'check-calm-meadow.cjs'), '--land'], { stdio: 'ignore' }); };
(async () => {
  land();
  const only = opt('only')?.split(',') ?? Object.keys(CLAIMS); let bad = 0; const jobs = args.includes('--plants') ? PLANTS.filter((p) => only.includes(p.red)).map((p) => [p.red, p]) : only.map((n) => [n, null]);
  for (const [n, p] of jobs) { if (p) flown = null; let ok = true, t; try { t = await CLAIMS[n](p?.at ?? []); } catch (e) { ok = false; t = String(e.message ?? e).split('\n')[0]; } const lame = !ok && /^not once in/.test(t), good = p ? !ok && !lame : ok; if (!good) bad += 1; console.log(`${p ? (good ? 'caught  ' : lame ? 'NOT PLANTED' : 'NOT SEEN') : ok ? 'ok  ' : 'RED '} ${n.padEnd(10)} ${p ? `${p.what}: ` : ''}${t}`); }
  console.log(bad ? `${bad} do not hold` : 'all hold'); process.exit(bad ? 1 : 0);
})();
