// Runs in the check's worker (Temp/check-last-hand.cjs): the site's own thread file, played the page's messages, and what
// lies on its canvas read back after every picture. Served beside the real modules, so './backdrops/...' are those.
const job = await new Promise((yes) => { self.onmessage = (e) => yes(e.data); });
const out = { hashes: [], differ: 0, firstBad: null, pictures: 0, byCard: 0, oldWay: 0, partial: 0, empty: 0, photos: [], failed: [], notes: {} };
self.process = { env: { NODE_ENV: 'production' } }; // (the site's build writes these in)
const tell = self.postMessage.bind(self);
const later = (() => { const c = new MessageChannel(), list = []; c.port1.onmessage = () => list.shift()(); return () => new Promise((r) => { list.push(r); c.port2.postMessage(0); }); })();

// The same chance and the same time in every run, so two runs can be held against each other.
let seed = 7, clock = 0, day = 1.7e12;
Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
performance.now = () => (clock += 0.01);
Date.now = () => (day += 1);

// The card of this machine is the software one. 'real': it is let through as if it were a card, by both of the tests that
// last-hand.ts makes; 'unflagged': it does not own up to being slow, only its name says so; 'none': no WebGL2 at all.
const cards = [];
const get = OffscreenCanvas.prototype.getContext;
OffscreenCanvas.prototype.getContext = function (kind, wish) {
  if (kind !== 'webgl2') return get.call(this, kind, wish);
  if (job.card === 'none') return null;
  const gl = get.call(this, kind, job.card === 'honest' ? wish : { ...wish, failIfMajorPerformanceCaveat: false });
  if (gl === null) return null;
  if (job.card === 'real') { const ask = gl.getParameter.bind(gl); gl.getParameter = (p) => (p === 0x9246 || p === 0x1f01 ? 'A card' : ask(p)); }
  cards.push(gl);
  return gl;
};
const lose = () => cards.at(-1)?.getExtension('WEBGL_lose_context').loseContext();

const { canvas } = job;
const context = canvas.getContext('2d');
let image = null, loseInside = false;
const make = context.createImageData.bind(context), lay = context.drawImage.bind(context), put = context.putImageData.bind(context);
context.createImageData = (...a) => (image = make(...a));
context.drawImage = (from, ...a) => {
  if (cards.some((gl) => gl.canvas === from)) { out.byCard += 1; if (loseInside) { loseInside = false; lose(); } }
  lay(from, ...a);
};
context.putImageData = (...a) => { out.oldWay += 1; put(...a); };

const fnv = (cells) => { let h = 2166136261; for (let i = 0; i < cells.length; i += 1) h = Math.imul(h ^ cells[i], 16777619); return h >>> 0; };
const seen = () => new Uint32Array(context.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
let ref = null;
/** What is on the canvas, against today's way: the same picture put on a canvas of its own with putImageData. */
function compare(what) {
  if (ref === null || ref.canvas.width !== canvas.width || ref.canvas.height !== canvas.height) ref = get.call(new OffscreenCanvas(canvas.width, canvas.height), '2d', { willReadFrequently: true });
  ref.putImageData(what, 0, 0);
  const got = seen(), want = new Uint32Array(ref.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
  let bad = 0;
  for (let i = 0; i < got.length; i += 1) {
    const a = want[i] >>> 24;
    if (got[i] !== want[i]) {
      bad += 1;
      // (How far apart as it is SEEN: each colour times how much of it there is. What is read back of a nearly see-through cell says little: the browser divides by that again, and rounds.)
      if (a === 255) out.solidBad = (out.solidBad ?? 0) + 1;
      for (let k = 0; k < 24; k += 8) out.most = Math.max(out.most ?? 0, Math.abs(((got[i] >>> k) & 255) * (got[i] >>> 24) - ((want[i] >>> k) & 255) * a) / 255);
      out.most = Math.max(out.most, Math.abs((got[i] >>> 24) - a));
    }
    if (a === 0) out.empty += 1; else if (a !== 255) out.partial += 1;
  }
  out.pictures += 1;
  if (bad > 0) { out.differ += 1; out.firstBad ??= { picture: out.pictures, cells: bad }; }
  out.hashes.push(fnv(got));
}

const post = [];
self.postMessage = (m) => { if (m.type === 'failed') out.failed.push(m.message); post.push(m); };
await import('./backdrops/backdrop.worker.js');
const send = (m) => self.onmessage({ data: m });
const door = await import('./backdrops/last-hand-switch.js');
door.LAST_HAND.on = job.on;

if (job.on && job.card === 'real') {
  // The card made ready beforehand, so that the count of its pictures is exact. Its clock stands still: this machine's is slow.
  const it = await import('./backdrops/last-hand.js');
  it.CARE.now = () => 0;
  const small = get.call(new OffscreenCanvas(8, 8), '2d'), dots = new ImageData(8, 8);
  let n = 0;
  while (!door.byCard(small, dots)) { if ((n += 1) > 20000) throw new Error('the card never got ready'); await new Promise((r) => setTimeout(r, 1)); }
}

if (job.kind === 'table') {
  // Every colour with every see-throughness, laid down by the card.
  canvas.width = canvas.height = 256;
  const table = new ImageData(256, 256);
  for (let i = 0; i < 65536; i += 1) table.data.set([i & 255, 255 - (i & 255), (i * 7) & 255, i >> 8], i * 4);
  if (!door.byCard(context, table)) throw new Error('not by the card');
  compare(table);
} else {
  const { parseValues } = await import('./backdrops/knobs.js');
  const at = { fluid: ['fluid/def.js', 'FLUID_DEF'], starfieldplus: ['starfieldplus/def.js', 'STARFIELD_PLUS_DEF'], cyclical: ['cyclical/def.js', 'CYCLICAL_DEF'] }[job.engine];
  const values = parseValues((await import(`./backdrops/${at[0]}`))[at[1]], {});
  const { DYES, pixel } = await import('./backdrops/engine.js');
  const dyes = (k) => Object.fromEntries(DYES.map((name, n) => [name, pixel((n * 97 + 20 * k) % 256, (n * 57 + 140) % 256, (n * 151 + 60 * k) % 256)]));
  const init = (w, h) => send({ type: 'init', engine: job.engine, canvas, w, h, values, solids: [], palette: dyes(1), ground: job.ground });
  const step = async (n, more = {}) => {
    send({ type: 'step', steps: 1, pointer: { x: (n * 5) % job.w, y: (n * 3) % job.h, down: n % 40 < 20 }, meters: false, ...more });
    compare(image);
    await later();
  };
  init(job.w, job.h);
  if (job.kind === 'run') {
    for (let n = 1; n <= job.pictures; n += 1) {
      if (n === job.loseAfter + 1) lose();
      if (n === job.loseInside) loseInside = true;
      if (n === job.slowFrom) (await import('./backdrops/last-hand.js')).CARE.slow = -1;
      await step(n);
    }
  }
  if (job.kind === 'changes') {
    const photo = async () => {
      post.length = 0; day += 5000;
      send({ type: 'action', name: 'photo', shot: { cell: 3, width: canvas.width * 3 - 7, height: canvas.height * 3 - 5, black: '#000' } });
      for (let n = 0; n < 150 && !post.some((m) => m.type === 'picture'); n += 1) await new Promise((r) => setTimeout(r, 10));
      const blob = post.find((m) => m.type === 'picture')?.blob;
      if (!blob) { out.photos.push(null); return; }
      const bits = await createImageBitmap(blob), c = get.call(new OffscreenCanvas(bits.width, bits.height), '2d');
      c.drawImage(bits, 0, 0);
      const cells = new Uint32Array(c.getImageData(0, 0, bits.width, bits.height).data.buffer);
      out.photos.push({ hash: fnv(cells), lit: cells.reduce((s, v) => s + (v !== cells[0] ? 1 : 0), 0) });
    };
    for (let n = 1; n <= 12; n += 1) await step(n);
    if (job.photos) await photo();
    await step(13, { palette: dyes(3), ground: 0xff402010 });
    out.notes.theme = out.hashes.at(-1) !== out.hashes.at(-2);
    for (let n = 14; n <= 18; n += 1) await step(n);
    init(job.w2, job.h2);
    const kept = seen();
    out.notes.kept = { hash: fnv(kept), lit: kept.reduce((s, v) => s + (v !== 0 ? 1 : 0), 0) };
    for (let n = 19; n <= 26; n += 1) await step(n);
    if (job.photos) await photo();
  }
  if (job.kind === 'door') {
    for (let n = 1; n <= 40; n += 1) await step(n);
    const { lastHand } = await import('./backdrops/last-hand.js'), { w, h } = job;
    // The stand-ins: land is one flat triangle (and one farther off, drawn after it, that its depth must hide); the cloud a
    // field of soft noise cut at a height, in one flat colour.
    const LAND = 0xff3c6e28, HIDDEN = 0xff0000ff, CLOUD = 0xffe6dcd2;
    const land = (gl) => {
      const p = gl.createProgram();
      for (const [k, t] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec3 a; void main() { gl_Position = vec4(a, 1.0); }'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform vec4 c; out vec4 o; void main() { o = c; }']]) { const s = gl.createShader(k); gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(p, s); }
      gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.93, -0.81, 0, 0.88, -0.67, 0, 0.13, 0.79, 0, -0.5, -0.6, 0.5, 0.5, -0.5, 0.5, 0.1, 0.3, 0.5]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      const colour = (v) => gl.uniform4f(gl.getUniformLocation(p, 'c'), (v & 255) / 255, ((v >> 8) & 255) / 255, ((v >> 16) & 255) / 255, 1);
      colour(LAND); gl.drawArrays(gl.TRIANGLES, 0, 3);
      colour(HIDDEN); gl.drawArrays(gl.TRIANGLES, 3, 3);
      gl.disableVertexAttribArray(0);
      gl.enable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 3, 3); // left behind on purpose
    };
    const lattice = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (lattice(i, j) * (1 - a) + lattice(i + 1, j) * a) * (1 - b) + (lattice(i, j + 1) * (1 - a) + lattice(i + 1, j + 1) * a) * b; };
    const front = new ImageData(w, h), f = new Uint32Array(front.data.buffer), sky = new Uint32Array(image.data.buffer).slice();
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (soft(x / 70, y / 30) * 0.7 + soft(x / 17, y / 9) * 0.3 > 0.55 && y > h * 0.35 && y < h * 0.75) f[y * w + x] = CLOUD;
    const both = lastHand(image, land, front);
    if (both === null) throw new Error('the door is shut');
    lay(both, 0, 0);
    const got = seen(), count = { sky: 0, land: 0, cloud: 0, wrong: 0 };
    for (let i = 0; i < got.length; i += 1) {
      if (f[i] !== 0) count[got[i] === CLOUD ? 'cloud' : 'wrong'] += 1;
      else if (got[i] === LAND) count.land += 1;
      else count[got[i] === sky[i] ? 'sky' : 'wrong'] += 1;
    }
    out.notes.door = count;
    out.notes.cells = got;
    // And the plain way again, after what land left behind.
    await step(41);
  }
}
tell(out);
