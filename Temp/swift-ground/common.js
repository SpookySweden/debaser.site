const $ = (id) => document.getElementById(id), canvas = $('c'), rad = Math.PI / 180, W = 600, H = 323, lines = [], put = (t) => { lines.push(t); $('out').value = lines.join('\n'); }, say = (t) => { $('say').textContent = t; };
const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true, powerPreference: 'low-power', preserveDrawingBuffer: true });
const clock = gl.getExtension('EXT_disjoint_timer_query_webgl2'), dbg = gl.getExtension('WEBGL_debug_renderer_info'), cardName = gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
const at_ = (a, f = 0.5) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * f))] : NaN; }, n2 = (v) => Number.isFinite(v) ? v.toFixed(2) : '-', next = () => new Promise(requestAnimationFrame);
const one = new Uint8Array(4), wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one);
let round, near, spent = 0;
async function ground() {
  const land = await unpack(HEADS, $('land').textContent), finer = new Map();
  const source = { get(l, f, i, j) { const n = ROUND.nameOf(l, f, i, j); if (l <= 8) return land(n); const had = finer.get(n); if (had) return had; if (spent >= 2) return null; const p = source.get(l - 1, f, i >> 2, j >> 2); if (!p) return null; const s = ROUND.finerOf(p, i, j); spent += 1; finer.set(n, s); if (finer.size > 900) finer.delete(finer.keys().next().value); return s; }, ask() {} };
  near = new ROUND.Near(await unthings(THINGS.head, THINGS.n, $('things').textContent)); round = new ROUND.Round(source, { ...LOOK, ink: Float32Array.from(LOOK.ink), grown: Float32Array.from(LOOK.grown), matters: Float32Array.from(LOOK.matters) }); round.near = near;
}
/** Where one stands: `t` turns the head as the ground's own measuring page does; `walk` metres on. */
const eyeAt = (v, t, walk = 0) => ROUND.eyeAt(PLACE.at, PLACE.height, v.up, PLACE.yaw + v.turn * rad * Math.sin(t * 2 * Math.PI / 15), v.pitch * rad, 74, W, H, v.back ?? (v.up > 1000 ? v.up / Math.tan(-v.pitch * rad) : -walk));
async function settle(eye, most = 600) { let still = 0, k = 0; const t0 = performance.now(); for (; k < most; k += 1) { await next(); spent = 0; round.prepare(gl, eye, 0.2, null, 2); round.draw(gl, eye); still = round.told.waiting === 0 && round.drawn.every((d) => d.node.risen >= 1) ? still + 1 : 0; if (still >= 12 || (k > 60 && performance.now() - t0 > 20000)) break; } return k; }
/** A program out of two texts, its uniforms by name. */
function program(v, f, feed) { const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); } if (feed) gl.transformFeedbackVaryings(p, feed, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join(' ')); const at = {}; for (let k = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); k < n; k += 1) { const u = gl.getActiveUniform(p, k); at[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name); } return { p, at }; }
/** Something to draw into, `looks` a cell. */
function target(looks, format = gl.RGBA8) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); for (const [kind, where] of [[format, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (looks > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, looks, kind, W, H); else gl.renderbufferStorage(gl.RENDERBUFFER, kind, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, where, gl.RENDERBUFFER, r); } return f; }
const open = (f, w = W, h = H, color = [0, 0, 0, 0]) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.clearColor(...color); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
/** IN TURNS: every way of drawing once a round, in a new order each round, the same eye for all of a round, each by the card's own clock. ways: {name: (eye) => void}. */
async function inTurns(ways, seconds, eyeOf, each = null, perPicture = 3) {
  const names = Object.keys(ways), ms = Object.fromEntries(names.map((n) => [n, []])), queries = [], t0 = performance.now(); let rounds = 0, bad = 0;
  const gather = () => { while (queries.length && gl.getQueryParameter(queries[0].q, gl.QUERY_RESULT_AVAILABLE)) { const { q, n } = queries.shift(); if (gl.getParameter(clock.GPU_DISJOINT_EXT)) bad += 1; else ms[n].push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); } };
  while (performance.now() - t0 < seconds * 1000) {
    const eye = eyeOf((performance.now() - t0) / 1000), order = names.map((n) => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map((v) => v[1]); await next(); if (each) each(eye); let k = 0;
    for (const n of order) { const slow = clock === null; let q = null; if (slow) { wait(); } const a = performance.now(); if (!slow) { q = gl.createQuery(); gl.beginQuery(clock.TIME_ELAPSED_EXT, q); } ways[n](eye); if (q) { gl.endQuery(clock.TIME_ELAPSED_EXT); queries.push({ q, n }); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); wait(); ms[n].push(performance.now() - a); } k += 1; if (k % perPicture === 0) { await next(); gather(); } }
    rounds += 1; gather();
  }
  for (let k = 0; k < 200 && queries.length; k += 1) { await next(); gather(); } return { ms, rounds, bad };
}
const table = (r, base) => { const b = at_(r.ms[base]); put(`   (${r.rounds} rounds, ${r.bad} thrown out)`); for (const [n, a] of Object.entries(r.ms)) put(`   ${n.padEnd(46)} ${n2(at_(a)).padStart(7)} ms   1 in 20 over ${n2(at_(a, 0.95)).padStart(7)}   ${(100 * at_(a) / b).toFixed(0).padStart(4)} %`); };
