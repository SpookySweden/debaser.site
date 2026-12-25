// One part of one round, drawn by the round's OWN code: node Temp/land-board/take.cjs <checkout> <folder> <part>      board.cjs calls it; every part is a program of its own, so parts go side by side.
//   land                 every square the board needs, made (or found kept), and the near things
//   views:0,3,7          those of the ten, as they are shown
//   try:{...}            one view by hand (for choosing a stand)
//   pass:ink             ink, far or told of the eighteen heights (for "how much of the land is the same")
//   time                 milliseconds of the ten by software
//   fall:0,100           pictures of the fall
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), V = require('./views.cjs');
const [ROOT, DIR, PART] = process.argv.slice(2), [what, arg = ''] = [PART.split(':')[0], PART.slice(PART.indexOf(':') + 1)], from = (f) => require(path.join(ROOT, 'Temp', f)); process.env.ROUND_WORLD = V.WORLD;
const W = from('round-ground/world.cjs'), { need } = from('round-ground/need.cjs'), { stage } = from('round-ground/stage.cjs'), { hour, behind } = from('round-ground/hour.cjs'), { png } = from('world-ladder/lib.cjs'), C = W.code(), at = V.LANDING.at, H = hour(at, { yaw: V.LANDING.yaw, ...V.HOUR });
const { FPS } = V, N = FPS * V.SECONDS, HEIGHTS = Array.from({ length: 18 }, (_, k) => V.heightAt((k + 0.5) / 18)), LIST = path.join(DIR, 'squares.json'), RISE = path.join(DIR, 'rise.json');
/** If a round's land is another height at the landing than the one the stands were chosen on, the stands go up or down with it (told in the numbers); nothing else moves them. */
const rise = () => (fs.existsSync(RISE) ? JSON.parse(fs.readFileSync(RISE)).rise : 0), eye = (v) => V.eyeOf(C, v, rise()), fallEye = (k) => eye({ up: V.heightAt(k / (N - 1)) }), say = (...a) => console.log(PART.slice(0, 30), ...a);
const PLACE = "${counts ? 'oC = vec4(1.0 / 255.0, 0, 0, 1);' : ''}", put = (t) => [[path.join('round', 'words.ts'), PLACE, t]];
const PASSES = { // Temp/one-land/passes.cjs' own, letter for letter: the numbers must be the same measure.
  far: put('{ float e = clamp(log2(length(vR) / 0.25) / 28.0, 0.0, 1.0) * 16777215.0, r = floor(e / 65536.0), g_ = floor((e - r * 65536.0) / 256.0); oC = vec4(r / 255.0, g_ / 255.0, floor(e - r * 65536.0 - g_ * 256.0) / 255.0, 1); }'),
  ink: put('oC = vec4(a.rgb, 1);'),
  told: put('oC = vec4((float(vSquare.z) * 16.0 + floor(vHow.x * 15.0 + 0.5)) / 255.0, wetNow, a.a, 1);'),
};
const open = async (o = {}) => { const S = await stage({ look: H.look, ...o }); await S.all(JSON.parse(fs.readFileSync(LIST))); return S; }, shown = async (S, v, file) => { const e = eye(v), r = await S.picture(e, { whole: true, sky: behind(e, at, H) }); png(file, r.px, V.W, V.H); say(v.key ?? '', r.told.faces, 'faces, near', r.told.near?.faces ?? 0, 'error', r.told.error); return r; };
const PARTS = {
  async land() { const t = Date.now(), r = path.join(W.KEPT, 'river.json'); if (!fs.existsSync(r)) W.river(); const q = JSON.parse(fs.readFileSync(r)), off = Math.hypot(...q.at.map((v, k) => v - at[k])) * 6371000;
    fs.writeFileSync(RISE, JSON.stringify({ rise: off < 1 ? q.height - V.LANDING.height : 0, off })); if (off > 1) say(`NOTE: this round's own landing lies ${off.toFixed(0)} m from the board's; the near things stand there, not here`);
    const eyes = [...V.VIEWS.map(eye), ...HEIGHTS.map((up) => eye({ up })), ...Array.from({ length: 90 }, (_, k) => eye({ up: V.heightAt(k / 89) }))], list = await need(C, eyes, { say }); fs.writeFileSync(LIST, JSON.stringify(list)); W.rest(); say(list.length, 'squares', Date.now() - t, 'ms');
    if (!fs.existsSync(path.join(W.OUT, 'things.json'))) require('node:child_process').execFileSync('node', [path.join(ROOT, 'Temp/round-ground/things.cjs')], { cwd: ROOT, stdio: 'inherit' }); say('things there', Date.now() - t, 'ms'); },
  async views() { const S = await open(); await S.things(); for (const k of arg.split(',').map(Number)) await shown(S, V.VIEWS[k], path.join(DIR, `${V.VIEWS[k].key}.png`)); say(S.wrong.slice(0, 3).join(' | ')); await S.close(); },
  async try() { const list = JSON.parse(arg), S = await open(); await S.things(); for (const v of list) await shown(S, v, path.join(DIR, `try-${v.key}.png`)); await S.close(); },
  async pass() { const S = await open({ plants: PASSES[arg], knobs: { looks: 0 } }); for (const [k, up] of HEIGHTS.entries()) { const r = await S.picture(eye({ up }), { whole: true }), n = `${arg}-${String(k).padStart(2, '0')}`; fs.writeFileSync(path.join(DIR, 'passes', `${n}.raw.gz`), zlib.gzipSync(r.px)); if (arg === 'ink') png(path.join(DIR, 'passes', `${n}.png`), r.px, V.W, V.H); } if (S.wrong.length) say(S.wrong.slice(0, 3).join(' | ')); await S.close(); },
  async time() { const S = await open(), out = {}; await S.things(); for (const v of V.VIEWS) { const e = eye(v); await S.picture(e, { whole: true, sky: behind(e, at, H), blind: true }); out[v.key] = await S.page.evaluate((e2) => { const one = new Uint8Array(4), ms = []; for (let k = 0; k < 4; k += 1) { const t = performance.now(); round.prepare(gl, e2, 0, null); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); round.draw(gl, e2); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); ms.push(performance.now() - t); } return ms.slice(1).sort((a, b) => a - b)[1]; }, e); } fs.writeFileSync(path.join(DIR, 'time.json'), JSON.stringify(out)); say(JSON.stringify(out)); await S.close(); },
  async fall() { const [a, b] = arg.split(',').map(Number), S = await open(); await S.things(); fs.mkdirSync(path.join(DIR, 'fall'), { recursive: true }); const first = Math.max(0, a - 20); await S.picture(fallEye(first), { whole: true, blind: true });
    for (let k = first; k < b; k += 1) { const seen = k >= a, e = fallEye(k); await S.page.evaluate((t) => { round.near.time = t; }, k / FPS); const r = await S.picture(e, { dt: 1 / FPS, sky: seen ? behind(e, at, H) : undefined, blind: !seen }); if (seen) png(path.join(DIR, 'fall', `${String(k).padStart(4, '0')}.png`), r.px, V.W, V.H); } await S.close(); },
};
if (what === 'pass') { fs.mkdirSync(path.join(DIR, 'passes'), { recursive: true }); if (arg === 'far') fs.writeFileSync(path.join(DIR, 'passes', 'eyes.json'), JSON.stringify({ up: HEIGHTS, eyes: HEIGHTS.map((up) => eye({ up })) })); }
const t0 = Date.now(); PARTS[what]().then(() => { say('done', Date.now() - t0, 'ms'); W.rest(); process.exit(0); }).catch((e) => { console.error(PART, e); process.exit(1); });
