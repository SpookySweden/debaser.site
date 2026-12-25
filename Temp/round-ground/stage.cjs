// A stage for the drawer in the bench's browser: squares are served as they are asked for (and made if they aren't there), an eye is handed in, a picture comes back. The browser draws without a graphics card, slowly and rightly.
const http = require('node:http'), fs = require('node:fs'), { chromium } = require('playwright'), W = require('./world.cjs'), { bundle, lookText } = require('./build.cjs');
const PAGE = `<!doctype html><canvas id=c></canvas><script>${'/*CODE*/'}</script><script>
const kept = new Map(), asked = new Set(); let waiting = 0, list = []; const none = new Set();
const source = { get(l, f, i, j) { const n = ROUND.nameOf(l, f, i, j), s = kept.get(n); if (s) return s; if (l > 8) { const p = source.get(l - 1, f, i >> 2, j >> 2); if (!p) return null; const q = ROUND.finerOf(p, i, j); kept.set(n, q); return q; } return null; },
  ask(names) { for (let n of names) { let [l, f, i, j] = n.split('/').map(Number); while (l > 8) { l -= 1; i >>= 2; j >>= 2; } n = [l, f, i, j].join('/'); if (!kept.has(n) && !asked.has(n)) { asked.add(n); list.push(n); } } } };
async function bring() { const names = list; list = []; if (names.length === 0) return 0; await fetch('/make', { method: 'POST', body: JSON.stringify(names) }); await Promise.all(names.map(async (n) => { const a = await (await fetch('/s/' + n)).arrayBuffer(), N = 136 * 136, [l, f, i, j] = n.split('/').map(Number); kept.set(n, { l, f, i, j, h: new Float32Array(a, 0, N), kind: new Uint8Array(a, N * 4, N), wet: new Uint8Array(a, N * 5, N), cover: new Uint8Array(a, N * 6, N), lines: new Float32Array(a, N * 7) }); })); return names.length; }
const canvas = document.getElementById('c'); let gl = null, round = null;
function open(w, h, look, knobs = {}) { canvas.width = w; canvas.height = h; gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true, preserveDrawingBuffer: true }); const L = { ...look, ink: Float32Array.from(look.ink), grown: Float32Array.from(look.grown), matters: Float32Array.from(look.matters) }; if (!round) { round = new ROUND.Round(source, L); Object.assign(round.knobs, knobs); } else round.look = L; return gl.getError(); }
let skyT = null, skyP = null;
function sky(px, w, h) { if (!skyP) { skyP = gl.createProgram(); for (const [k, t] of [[gl.VERTEX_SHADER, '#version 300 es\\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }'], [gl.FRAGMENT_SHADER, '#version 300 es\\nprecision highp float; uniform sampler2D u; uniform float h; out vec4 o; void main() { o = texelFetch(u, ivec2(gl_FragCoord.x, h - gl_FragCoord.y), 0); }']]) { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(skyP, s); } gl.linkProgram(skyP); skyT = gl.createTexture(); }
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, skyT); if (px) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); } gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(skyP); gl.uniform1f(gl.getUniformLocation(skyP, 'h'), h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
const sky2 = (px, w, h) => { skyP = null; sky(px, w, h); };
/** Every square of a list, brought at once: a flight then finds its land there. */
async function all(names) { source.ask(names); return bring(); }
async function things() { const j = await (await fetch('/things.json')).json(), body = await (await fetch('/things.bin')).arrayBuffer(); round.near = new ROUND.Near({ ...j, body }); return j.parts.length; }
/** One picture. whole: everything there first, all of it risen. */
async function picture(eye, { px = null, whole = false, dt = 0, count = false, most } = {}) {
  let turns = 0; if (whole) for (; turns < 200; turns += 1) { round.prepare(gl, eye, 9, null, 400); const n = await bring(); if (n === 0 && round.missing.length === 0 && round.drawn.every((d) => d.node.risen >= 1)) break; }
  if (whole) for (let k = 0; k < 90; k += 1) { round.prepare(gl, eye, 9, null, 400); if (await bring()) k = 0; }
  round.prepare(gl, eye, dt, null, most); if (!whole) await bring(); gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (px && !count) sky(px, eye.w, eye.h); else if (!count && skyP && window.keepSky) sky(null, eye.w, eye.h); if (count) round.land(gl, eye, true); else round.draw(gl, eye);
  return { ...round.told, near: round.near ? { ...round.near.told } : null, turns, missing: round.missing.length, error: gl.getError() };
}
const pixels = () => { const b = new Uint8Array(canvas.width * canvas.height * 4); gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
const packed = (b) => { let s = ''; for (let k = 0; k < b.length; k += 32768) s += String.fromCharCode(...b.subarray(k, k + 32768)); return btoa(s); };
const unpacked = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
</script>`;
async function stage({ w = 600, h = 323, look, knobs = {}, plants = [], alpha = false } = {}) {
  const html = PAGE.replace('alpha: false', () => (alpha ? 'alpha: true, premultipliedAlpha: true' : 'alpha: false')).replace('/*CODE*/', () => bundle(plants).replace(/<\/script/gi, '<\\/script')); const server = http.createServer((q, a) => { if (q.url === '/make') { let t = ''; q.on('data', (d) => { t += d; }); q.on('end', async () => { try { await W.many(JSON.parse(t)); a.end('ok'); } catch (e) { a.statusCode = 500; a.end(String(e)); } }); return; } if (q.url.startsWith('/things')) { a.end(fs.readFileSync(require('node:path').join(W.OUT, q.url.slice(1)))); return; } if (q.url.startsWith('/s/')) { a.end(fs.readFileSync(W.fileOf(q.url.slice(3)))); return; } a.setHeader('content-type', 'text/html'); a.end(q.url === '/' ? html : ''); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage(); const wrong = []; page.on('pageerror', (e) => wrong.push(String(e))); page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('ReadPixels')) wrong.push(m.text()); }); await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.evaluate(([w2, h2, l, k]) => open(w2, h2, l, k), [w, h, JSON.parse(lookText(look)), knobs]);
  const S = { page, wrong, look: (l) => page.evaluate(([w2, h2, x]) => open(w2, h2, x), [w, h, JSON.parse(lookText(l))]), /** Its cells, RGB, top row first. */
    async picture(eye, o = {}) { const sky = o.sky ? Buffer.from(o.sky.buffer).toString('base64') : null; const r = await page.evaluate(async ([e, o2, s]) => { const t = await picture(e, { ...o2, px: s ? unpacked(s) : null }); return { told: t, px: o2.blind ? null : packed(pixels()) }; }, [eye, { ...o, sky: undefined }, sky]); if (r.px) { const b = Buffer.from(r.px, 'base64'), out = new Uint8Array(w * h * 3); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) for (let c = 0; c < 3; c += 1) out[(y * w + x) * 3 + c] = b[((h - 1 - y) * w + x) * 4 + c]; r.px = out; } return r; },
    things: () => page.evaluate(() => things()),
    all: (names) => page.evaluate((n) => all(n), names),
    async close() { await browser.close(); server.close(); W.rest(); } }; return S;
}
module.exports = { stage };
