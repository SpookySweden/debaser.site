/**
 * WHAT GROWS, SEEN FROM ABOVE, TOLD ONCE FOR A SQUARE (docs/lanes/the-line/FEEDBACK.md, 25 December, 15:22Z): the table a helper makes against the sums the card did itself before, which stand below word for word. In the bench's browser. Its files:
 * app/lib/backdrops/starfieldplus/terrain/round/calm-kinds.ts, round/calm-words.ts (`meadowKind`, `waveIn`), round/ground-words.ts (`noise`), round/land-helper.ts, round/hand.ts.
 *   TABLE   in sixteen squares of levels 7 to 10, those with most straw and sedge among some hundred: at most one sample in 2,000 another kind (a border falls a millionth to one side: the card reckons in shorter numbers), none by a lost patch
 *   BOTH    the land's helper and the hand's write the very same bytes; and what `paper` wrote on levels 0 to 3 stands
 *   TIME    what it costs a helper, said and not held (this machine is no small laptop)
 *   node Temp/check-calm-table.cjs [--plants]        (half a minute; needs the land in Temp/round-ground/out/, as check-calm-meadow.cjs does)
 */
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), W = require('./round-ground/world.cjs');
const PLANTS = [
  { red: 'TABLE', what: "a wave's seed one off", at: ['round/calm-kinds.ts', 'SEED + 456', 'SEED + 457'] },
  { red: 'TABLE', what: 'no smallest patch', at: ['round/calm-kinds.ts', 'let kind = own[k]; if (!whole)', 'let kind = own[k]; if (false)'] },
  { red: 'TABLE', what: 'the short wave left out', at: ['round/calm-kinds.ts', 'if (in_ > 0) wave(', 'if (in_ > 9) wave('] },
  { red: 'BOTH', what: "the hand's squares without it", at: ['round/hand.ts', 'calmKinds(S, kind);', ''] },
  { red: 'BOTH', what: "over the map's byte", at: ['round/calm-kinds.ts', 'if (px >= 20 || px <= 0.03) return;', ''] },
];
function load(plant) {
  const had = new Map(), get = (file) => { if (had.has(file)) return had.get(file).exports; let text = fs.readFileSync(file, 'utf8'); if (plant && file.endsWith(plant[0])) { if (text.split(plant[1]).length !== 2) throw new Error(`plant not there once: ${plant[1]}`); text = text.replace(plant[1], () => plant[2]); }
    const m = { exports: {} }; had.set(file, m); new Function('module', 'exports', 'require', ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(m, m.exports, (s) => get(path.join(path.dirname(file), `${s}.ts`))); return m.exports; };
  return (n) => get(path.join(W.T, 'round', `${n}.ts`));
}
/** The card's own sums as they were. */
const old = (of, close) => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uKind, uLay1; uniform vec4 uPlaceIn; uniform float uStep; out vec4 oC;
${of('calm-words').CALM_RULE}
const float SURE = 0.04;
${close ? of('ground-words').GROUND_WORDS.split('struct Matter')[0] : ''}
int patchKind(int kind, int straw[9], int wet[9]) {
  int own[9], a = 0, b = 0; for (int j = 0; j < 9; j += 1) { own[j] = kind == 6 ? straw[j] : kind >= 8 ? wet[j] : 511 & ~(straw[j] | wet[j]); for (int i = 0; i < 9; i += 1) { a += (straw[j] >> i) & 1; b += (wet[j] >> i) & 1; } }
  for (int j = 0; j < 5; j += 1) { int row = own[j] & own[j + 1] & own[j + 2] & own[j + 3] & own[j + 4]; for (int i = 0; i < 5; i += 1) if (((row >> i) & 31) == 31) return kind; }
  return a > 60 ? 6 : b > 60 ? 8 : 5;
}
int calmPatch(ivec2 s, vec2 p, float px) { int straw[9], wet[9], own = 5; for (int j = 0; j < 9; j += 1) { straw[j] = wet[j] = 0; for (int i = 0; i < 9; i += 1) { ivec2 o = ivec2(i, j) - 4, q = clamp(s + o + 4, ivec2(0), ivec2(135));
  ${close ? 'vec2 at_ = p + vec2(o) * uPlaceIn.zw; float w = texelFetch(uLay1, q, 0).y + 0.06 * waveIn(6.1, px) * noise(at_ / 6.1, SEED + 231) + 0.16 * noise(at_ / 15.0, SEED + 456);' : 'float w = texelFetch(uKind, q, 0).g;'}
  int kind = meadowKind(w, SURE); if (i == 4 && j == 4) own = kind; if (kind == 6) straw[j] |= 1 << i; else if (kind >= 8) wet[j] |= 1 << i; } } return patchKind(own, straw, wet); }
void main() { ivec2 s = ivec2(gl_FragCoord.xy) - 4; oC = vec4(float(calmPatch(s, uPlaceIn.xy + vec2(s) * uPlaceIn.zw, uStep)) / 255.0, 0, 0, 1); }`;
let page = null, browser = null;
async function card(of, S, side) { // The kinds as the card finds them, all 136 by 136.
  if (page === null) { browser = await require('./round-ground/player.cjs').chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); page = await browser.newPage(); await page.setContent('<canvas id="c" width="136" height="136"></canvas>'); }
  const close = side.lay1 !== null, step = ((2 / 4 ** S.l) * W_R) / 128, L = S.layers, a = close ? L.along * L.per : 0, b = close ? L.over * L.per : 0;
  return page.evaluate(({ f, kind, lay, place, step: st }) => {
    const gl = document.getElementById('c').getContext('webgl2'), raw = (t) => Uint8Array.from(atob(t), (x) => x.charCodeAt(0)), p = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0, 1); }'], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); gl.useProgram(p);
    const tex = (u, name, inner, type, d) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, 136, 136, 0, gl.RGBA, type, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.uniform1i(gl.getUniformLocation(p, name), u); };
    tex(0, 'uKind', gl.RGBA8, gl.UNSIGNED_BYTE, raw(kind)); if (lay) tex(1, 'uLay1', gl.RGBA32F, gl.FLOAT, new Float32Array(raw(lay).buffer)); gl.uniform4f(gl.getUniformLocation(p, 'uPlaceIn'), ...place); gl.uniform1f(gl.getUniformLocation(p, 'uStep'), st);
    const t = gl.createTexture(), fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 136, 136); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, 136, 136); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const o = new Uint8Array(136 * 136 * 4); gl.readPixels(0, 0, 136, 136, gl.RGBA, gl.UNSIGNED_BYTE, o); return Array.from({ length: 136 * 136 }, (_, k) => o[k * 4]);
  }, { f: old(of, close), kind: Buffer.from(side.both).toString('base64'), lay: close ? Buffer.from(side.lay1.buffer).toString('base64') : null, place: close ? [(S.i * 128 * a) % 8192, (S.j * 128 * b) % 8192, a, b] : [0, 0, 0, 0], step: close ? step * 0.9 : step });
}
const W_R = 6_371_000;
/** Among the squares over a meadow of both looks from the bench's land: the ones of each level with most that isn't grass. */
let picked = null; function squares(of) {
  if (picked) return picked; const C = W.code(), all = JSON.parse(fs.readFileSync(path.join(W.OUT, 'calm-squares.json'))).concat(JSON.parse(fs.readFileSync(path.join(W.OUT, 'fall-squares.json')))), names = [...new Set(all)], by = (l) => names.filter((n) => n.startsWith(`${l}/`)).map((n) => W.one(n));
  const rich = (list) => list.map((S) => { const b = of('land-helper').sideOf(S).both; let n = 0; for (let k = 3; k < b.length; k += 4) if (b[k] !== 5) n += 1; return [n, S]; }).sort((x, y) => y[0] - x[0]).slice(0, 4).map((v) => v[1]), under = (list) => list.flatMap((S) => [0, 5, 10, 15].map((k) => C.finerOf(S, S.i * 4 + (k & 3), S.j * 4 + (k >> 2))));
  const L7 = rich(by(7)), L8 = rich(by(8)), L9 = rich(under(L8)), L10 = rich(under(L9)); picked = [...L7, ...L8, ...L9, ...L10]; return picked;
}
const CLAIMS = {
  async TABLE(of) {
    let all = 0, off = 0, other = 0, worst = 0; const by = {}; for (const S of squares(of)) { const side = of('land-helper').sideOf(S), was = await card(of, S, side); let n = 0; for (let y = 3; y <= 134; y += 1) for (let x = 3; x <= 134; x += 1) { const k = y * 136 + x, now = side.both[k * 4 + 3]; all += 1; if (was[k] !== 5) other += 1; if (now !== was[k]) n += 1; } off += n; worst = Math.max(worst, n); by[S.l] = (by[S.l] ?? 0) + n; }
    const say = `${off} of ${all} samples differ, ${worst} in one square at the most (by level ${JSON.stringify(by)}); ${((100 * other) / all).toFixed(1)} in 100 are not grass`; if (off * 2000 > all || other * 50 < all) throw new Error(say); return say;
  },
  async BOTH(of) {
    for (const S of squares(of)) { const a = of('land-helper').sideOf(S), b = of('hand').numbersOf(S); if (Buffer.compare(Buffer.from(a.both), Buffer.from(b.kind)) !== 0) throw new Error(`${S.l}/${S.f}/${S.i}/${S.j}: the hand's bytes are others`); }
    const n = 136 * 136, paper = Uint8Array.from({ length: n }, (_, k) => k % 251); for (const l of [0, 1, 2, 3]) { const a = of('land-helper').sideOf({ l, f: 0, i: 0, j: 0, h: new Float32Array(n), kind: new Uint8Array(n), wet: new Uint8Array(n), cover: new Uint8Array(n), lines: new Float32Array(0), paper }); for (let k = 0; k < n; k += 1) if (a.both[k * 4 + 3] !== paper[k]) throw new Error(`level ${l}: the map's byte is written over`); }
    return "the same bytes from both; the map's stand on levels 0 to 3";
  },
  async TIME(of) { const list = squares(of), buf = new Uint8Array(136 * 136 * 4), f = of('calm-kinds').calmKinds, t = []; for (let r = 0; r < 12; r += 1) for (const S of list) { const a = performance.now(); f(S, buf); if (r > 1) t.push(performance.now() - a); } t.sort((a, b) => a - b); return `${t[t.length >> 1].toFixed(2)} ms a square in the middle, ${t[(t.length * 0.95) | 0].toFixed(2)} one in twenty`; },
};
/** (In a clean copy the lists of squares aren't there yet: check-calm-meadow.cjs makes them, and the land under them.) */
const land = () => { if (!['fall-squares.json', 'calm-squares.json'].every((f) => fs.existsSync(path.join(__dirname, 'round-ground/out', f)))) require('node:child_process').execFileSync(process.execPath, [path.join(__dirname, 'check-calm-meadow.cjs'), '--land'], { stdio: 'ignore' }); };
if (require.main === module) (async () => {
  land(); { const names = ['calm-squares.json', 'fall-squares.json'].flatMap((f) => JSON.parse(fs.readFileSync(path.join(W.OUT, f)))).filter((n) => /^[78]\//.test(n)); await W.many([...new Set(names)]); }
  let bad = 0; if (process.argv.includes('--plants')) { squares(load()); for (const p of PLANTS) { let said = null; try { said = await CLAIMS[p.red](load(p.at)); } catch (e) { console.log(`caught   ${p.red}  ${p.what}: ${e.message}`); if (/ERROR|there once/.test(e.message)) bad += 1; continue; } console.log(`NOT CAUGHT  ${p.red}  ${p.what}: ${said}`); bad += 1; } }
  else for (const n of Object.keys(CLAIMS)) try { console.log(`holds    ${n}  ${await CLAIMS[n](load())}`); } catch (e) { console.log(`FAILS    ${n}  ${e.message}`); bad += 1; }
  await browser?.close(); W.rest(); if (bad) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
module.exports = { CLAIMS };
