/**
 * MARK AND GO, as a film for Luke, by the real engine with the site's own colours: a star clicked, marked, the turn, the way there, its system
 * opening, and back; and one still with and without the lifted light. Needs ffmpeg.
 *   node Temp/MARK/film.cjs <folder> [skip]      mark-and-go.mp4, light.png, strip.png (`skip`: another galaxy of the kind)
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { load } = require('../SPARKLE/kit.cjs');
const [folder, skip = '0'] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
const [W, H, PX, FPS] = [480, 270, 4, 30];
const K = load();
const { S, C, D, palette, ground } = K;
const ST = K.at('starfieldplus/sim');
const DL = K.at('starfieldplus/draw-lists');
const G = K.at('cyclical/galaxies');
const M = K.at('cyclical/mark-live');
const { OMEGA_DEFAULT } = K.at('cyclical/looks');
let now = C.CYCLE_EPOCH + (24 * 6 + 0.4) * 600_000;
S.CYCLICAL_CLOCK.now = () => now;
let seed = 11;
const values = { ...OMEGA_DEFAULT, minutes: 10, detail: 'high', cell: PX };
const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random: () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), ground, still: false };
const engine = D.omegaEngine;
const state = engine.init(env, values);
const pixels = new Uint32Array(W * H);
const step = (n = 1) => { for (let k = 0; k < n; k += 1) { now += 1000 / 60; engine.step(state, values, env); } };
const act = (how) => engine.action(state, how, values, env);
const draw = () => engine.render(state, values, pixels, palette, env);
step();
const { cosmos } = state;
const { matter } = cosmos.cycle;
let dot = -1;
for (let i = 0, left = Number(skip); i < matter.n && dot < 0; i += 5) {
  const p = S.dotAt(cosmos, i, env);
  if (cosmos.rails.matterIn[i] === 1 || p.x < 60 || p.x > 420 || p.y < 40 || p.y > 215) continue;
  if (G.specOfDot(cosmos.cycle, matter, i, G.galaxySeed(cosmos.u, cosmos.n, matter, i)).kind === 'spiral' && (left -= 1) < 0) dot = i;
}
for (let n = 0; n < 900 && state.rung !== 'galaxy'; n += 1) {
  if (state.rung === 'cosmos') { const p = S.dotAt(cosmos, dot, env); env.pointer = { x: p.x, y: p.y, down: false }; }
  if (n % 5 === 0) act('wheel-in');
  step();
}
env.pointer = { x: W / 2, y: H / 2, down: false };
for (let n = 0; n < 600 && (state.galaxy.visit.spot !== undefined || state.galaxy.visit.zoom > 1.01); n += 1) { if (n % 5 === 0) act('wheel-in'); step(); }
step(300);
/** The star for the film: on the left (a view turns slowly to the left by itself, as it always has, so what is on the right soon leaves it), with worlds to open on. */
let star = null;
for (let turn = 0; turn < 14 && star === null; turn += 1) {
  draw();
  const s = DL.scratch;
  for (let n = 0; n < DL.drawnLast.is; n += 1) {
    const [k, x, y] = [s.system[n], s.sx[n], s.sy[n]];
    if (s.kind[n] !== 0 || k < 0 || k === state.galaxy.visit.system || x < 70 || x > W / 2 || y < 50 || y > H - 60 || Math.hypot(x - W / 2, y - H / 2) < 80) continue;
    const hit = ST.bodyUnder(state.galaxy, x, y);
    if (hit === null || hit[0] !== k || hit[1] >= 0 || state.galaxy.systems[k].planets.length < 4) continue;
    if (star === null || state.galaxy.systems[k].planets.length > star.worlds) star = { k, x, y, worlds: state.galaxy.systems[k].planets.length };
  }
  if (star === null) { state.galaxy.visit.yaw += 0.45; step(60); }
}
if (star === null) throw new Error('no star fit for the film: another galaxy (skip)');
console.log(`from ${state.galaxy.systems[state.galaxy.visit.system].name} to ${state.galaxy.systems[star.k].name}, ${star.worlds} worlds`);
/** Where that star is drawn now (the view turns a little by itself). */
const starAt = () => { for (let n = 0; n < DL.drawnLast.is; n += 1) if (DL.scratch.kind[n] === 0 && DL.scratch.system[n] === star.k) return [DL.scratch.sx[n], DL.scratch.sy[n]]; return [star.x, star.y]; };

const FONT = 'fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const raw = path.join(folder, 'film.raw');
const out = fs.openSync(raw, 'w');
let frames = 0;
const words = [];
const say = (text) => { if (words.length > 0) words[words.length - 1][1] = frames / FPS; if (text !== null) words.push([frames / FPS, 0, text]); };
const page = (v) => (v === 0 ? ground : v);
const shot = (ink = true) => {
  const picture = Uint32Array.from(pixels, page);
  // The pointer: a plain cross of light, as the arrow is the browser's own and not in the picture.
  if (ink) for (let d = -4; d <= 4; d += 1) for (const [x, y] of [[Math.round(env.pointer.x) + d, Math.round(env.pointer.y)], [Math.round(env.pointer.x), Math.round(env.pointer.y) + d]]) if (Math.abs(d) > 1 && x >= 0 && x < W && y >= 0 && y < H) picture[y * W + x] = 0xff00ffff;
  fs.writeSync(out, Buffer.from(picture.buffer));
  frames += 1;
};
const play = (seconds, each = () => {}) => { for (let n = 0; n < seconds * FPS; n += 1) { each(n); step(2); draw(); shot(); } };

say('YOU ARE AT A STAR. THE POINTER GOES TO ANOTHER');
play(1.6);
const [px, py] = [env.pointer.x, env.pointer.y];
play(1.6, (n) => { const u = Math.min(1, n / (1.4 * FPS)); const e = u * u * (3 - 2 * u); const [x, y] = starAt(); env.pointer = { x: px + (x - px) * e, y: py + (y - py) * e, down: false }; });
const [cx, cy] = starAt();
env.pointer = { x: cx, y: cy, down: true };
engine.press(state, cx, cy, values, env, false);
step(4);
draw();
shot();
env.pointer = { ...env.pointer, down: false };
say('ONE CLICK MARKS IT. YOU STAY WHERE YOU ARE');
play(1);
// The still: the same moment with the light lifted and as it is.
const lit = {};
const own = { ...M.MARK_LIVE };
for (const which of ['lifted', 'plain']) {
  Object.assign(M.MARK_LIVE, which === 'plain' ? { light: 0, longer: 0 } : own);
  draw();
  lit[which] = Uint32Array.from(pixels, page);
}
Object.assign(M.MARK_LIVE, own);
const at = starAt().map(Math.round);
if (M.markNow(state).star !== star.k) throw new Error('the click marked nothing');
env.pointer = { x: cx - 40, y: cy + 34, down: false };
play(3.4);
say('THE WHEEL, ROLLED IN. FIRST THE VIEW TURNS TO IT');
let rolls = 0;
for (let n = 0; n < 40 && !M.markNow(state).arrived; n += 1) {
  const m = M.markNow(state);
  if (rolls === 0 || m.t < m.rolls) { act('wheel-in'); rolls += 1; }
  if (n === 2) say('EVERY ROLL BRINGS IT NEARER');
  play(0.6);
}
say('ITS SYSTEM OPENS');
play(3.4);
say('ROLLED OUT, IT GOES BACK THE SAME WAY');
for (let n = 0; n < 40 && (n === 0 || M.markNow(state).t > 0); n += 1) { act('wheel-out'); play(0.5); }
say('BACK WHERE YOU WERE, THE STAR STILL MARKED');
play(2.4);
act('wide');
say('ESC LETS IT GO');
play(2.2);
say(null);
fs.closeSync(out);
const text = words.map(([a, b, t]) => `drawtext=text='${t}':${FONT}:fontsize=40:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=16:x=(w-tw)/2:y=h-90:enable='gte(t,${a.toFixed(3)})*lt(t,${(b - 0.001).toFixed(3)})'`).join(',');
const film = path.join(folder, 'mark-and-go.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', raw, '-vf', `scale=${W * PX}:${H * PX}:flags=neighbor,${text},format=yuv420p`, '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '23', '-maxrate', '3400k', '-bufsize', '6800k', '-movflags', '+faststart', film]);
fs.rmSync(raw);
// The still: a piece of the sky round the star, 20 times as large, plain on the left.
const [cw, ch] = [48, 48];
const [x0, y0] = [Math.min(W - cw, Math.max(0, at[0] - cw / 2)), Math.min(H - ch, Math.max(0, at[1] - ch / 2))];
for (const which of ['plain', 'lifted']) {
  const piece = new Uint32Array(cw * ch);
  for (let y = 0; y < ch; y += 1) for (let x = 0; x < cw; x += 1) piece[y * cw + x] = lit[which][(y0 + y) * W + x0 + x];
  fs.writeFileSync(path.join(folder, `${which}.raw`), Buffer.from(piece.buffer));
}
const label = (t) => `scale=960:960:flags=neighbor,drawtext=text='${t}':${FONT}:fontsize=40:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=14:x=(w-tw)/2:y=24`;
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...['plain', 'lifted'].flatMap((which) => ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${cw}x${ch}`, '-i', path.join(folder, `${which}.raw`)]), '-filter_complex', `[0:v]${label('ITS OWN LIGHT')}[a];[1:v]${label('LIFTED')}[b];[a][b]hstack`, '-frames:v', '1', path.join(folder, 'light.png')]);
for (const which of ['plain', 'lifted']) fs.rmSync(path.join(folder, `${which}.raw`));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', film, '-vf', 'fps=0.6,scale=640:-1:flags=area,tile=3x7', '-frames:v', '1', path.join(folder, 'strip.png')]);
console.log(`${film}: ${(fs.statSync(film).size / 1e6).toFixed(1)} MB, ${(frames / FPS).toFixed(1)} seconds, ${rolls} rolls`);
