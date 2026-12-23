/*
 * NEBULAE 3, LANDING: a cloud on the joined code. The site's own code from the wheel in to the last dot, the helper's answers `lag` seconds late; no browser.
 *   node Temp/NEBULAE/landing.cjs layers <out>    from outside, inside and above the galaxy in NATURAL, GASES and HEAT, one sheet each
 *   node Temp/NEBULAE/landing.cjs turn <out>      inside: turning at several speeds, rolling in and out, at rest, paused; what each picture does to the last, in numbers
 *   node Temp/NEBULAE/landing.cjs flight <out>    flown into: black specks and jumps, picture by picture
 *   node Temp/NEBULAE/landing.cjs film <out>      from outside into it, turning inside, and out again (a .rgb of 30 pictures a second), and four stills
 *   [cell=4] [screen=2400x1290] [seed=1299731543] [from=103] [lag=0.25] [which=0] [on=1] [shells=0: without the shells of dead suns] [speeds=...] [parts=rest,turn,roll,paused]
 */
const fs = require('node:fs'), path = require('node:path');
const { loader } = require('./loader.cjs');
const { png } = require('./png.cjs');
const { home, clouds, lookAt, ROOT } = require('./fly.cjs');
const [scene, out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
const cell = Number(opt.cell ?? 4), [w, h] = (opt.screen ?? '2400x1290').split('x').map((n) => Math.floor(Number(n) / cell)), lag = Number(opt.lag ?? 0.25), minute = Number(opt.minute ?? 24);
const L = loader(opt.tree ?? ROOT), Y = L.of('starfieldplus/nebula/live.ts'), H = L.of('starfieldplus/nebula/helper.ts');
let clock = 0, arrivals = 0;
const line = [];
H.nebulaThread.start = () => {
  const answers = [], helper = H.makeHelper((m) => answers.push(m), () => clock * 1000);
  const it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => { const free = Math.max(clock, line.at(-1)?.at ?? 0); line.push({ at: free + (m.type === 'look' ? lag : 0.1), go: () => { helper.take(m); for (let k = 0; k < 40 && helper.more(); k += 1) helper.goOn(); while (answers.length > 0) { const a = answers.shift(); if (a.type !== 'made') arrivals += 1; it.onmessage?.({ data: a }); } } }); } };
  return it;
};
Y.NEBULAE.on = opt.on !== '0';
if (opt.shells === '0') { const N = L.of('starfieldplus/nebulae.ts'); N.drawClouds = () => undefined; }
let cam = null;
const drawn = Y.drawNebulae;
// (`alone=1`: the clouds and nothing else, on an empty sky: what is seen to change is theirs.)
const ALONE = opt.alone === '1' ? new Uint32Array(w * h) : null;
Y.drawNebulae = (...a) => { cam = { ...a[4] }; if (ALONE !== null) { ALONE.fill(0); a[1] = ALONE; } return drawn(...a); };
fs.mkdirSync(out, { recursive: true });
const p = home(L, { w, h, minute, cycle: Number(opt.cycle ?? 60), which: Number(opt.which ?? 0), changes: { cell } }), g = p.sky();
const all = clouds(p)(minute / 60).filter((n) => n.kind === 'birth').sort((a, b) => b.suns.length - a.suns.length);
const it = all.find((n) => n.seed === Number(opt.seed ?? 1299731543)) ?? all[0];
const offOf = (s, n) => Math.hypot(s.x - n.x, s.y - n.y, s.z - n.z) / n.size;
const lightOf = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
const film = scene === 'film' ? fs.openSync(path.join(out, 'film.rgb'), 'w') : null;
let frames = 0;
const frame = (keep = false, dt = 1000 / 60) => {
  p.step(dt);
  clock += dt / 1000;
  const was = arrivals;
  while (line.length > 0 && line[0].at <= clock) line.shift().go();
  p.draw();
  frames += 1;
  if (ALONE !== null) p.px.set(ALONE);
  if (film !== null && keep && frames % 2 === 0) { const px = p.keep(), b = Buffer.alloc(w * h * 3); for (let i = 0; i < px.length; i += 1) { b[i * 3] = px[i] & 255; b[i * 3 + 1] = (px[i] >>> 8) & 255; b[i * 3 + 2] = (px[i] >>> 16) & 255; } fs.writeSync(film, b); }
  return arrivals - was;
};
const settle = (seconds, keep = false) => { for (let k = 0; k < seconds * 60; k += 1) frame(keep); };
const close = () => { g.visit.zoom = g.visit.shown = 0.05; };
const goTo = (k, keep) => { p.P.goTo(g, k, p.gv()); for (let n = 0; n < 1500 && !(g.visit?.arrive >= 1); n += 1) frame(keep); };
/** From where it is turned to the way of `to`, over some seconds, softly. */
const turnTo = (yaw, pitch, zoom, seconds, keep) => { const a = { ...g.visit }, by = Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw)); for (let k = 1; k <= seconds * 60; k += 1) { const t = k / seconds / 60, e = t * t * (3 - 2 * t); Object.assign(g.visit, { yaw: a.yaw + by * e, pitch: a.pitch + (pitch - a.pitch) * e }); g.visit.zoom = g.visit.shown = a.zoom * (zoom / a.zoom) ** e; frame(keep); } };
const wayTo = () => { const was = { ...g.visit }; lookAt(p, it); const r = [g.visit.yaw, g.visit.pitch]; Object.assign(g.visit, { yaw: was.yaw, pitch: was.pitch }); return r; };
/** Black specks: a cell of the bare page among eight that are all lit, by more than a cloud's first tone (whose own dots leave bare cells between them). */
const ROUND = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1];
const specksOf = (light, at = null) => { const page = lightOf(p.env.ground) + 3; let n = 0; for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) { const i = y * w + x; if (light[i] > page) continue; let [round, least] = [0, 255]; for (const o of ROUND) { round += light[i + o] / 8; least = Math.min(least, light[i + o]); } if (least > 20 && round > 32) { n += 1; at?.push([x, y]); } } return n; };
/** The same for specks of any size up to two cells: a bare cell where most of the five by five about it is well lit. */
const holesOf = (light) => { const page = lightOf(p.env.ground) + 3; let n = 0; for (let y = 2; y < h - 2; y += 1) for (let x = 2; x < w - 2; x += 1) { if (light[y * w + x] > page) continue; let lit = 0; for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) lit += Number(light[(y + j) * w + x + i] > 28); if (lit >= 19) n += 1; } return n; };
const say = (what) => { const light = Float32Array.from(p.keep(), lightOf); console.log(`${what}: ${offOf(cam, it).toFixed(2)} sizes from its middle, mean light ${(light.reduce((a, b) => a + b, 0) / light.length).toFixed(1)}, ${specksOf(light)} dark specks, ${JSON.stringify(Y.NEBULAE_SEEN)}`); };
const from = Number(opt.from ?? 103);
console.log(`cell ${cell}: ${w} x ${h}; birth ${it.seed}, size ${it.size.toFixed(0)}, from sun ${from} (${offOf(g.systems[from], it).toFixed(2)} sizes off) to its own ${it.sun} (${offOf(g.systems[it.sun], it).toFixed(2)})`);
const SCENES = {
  layers() {
    const see = (where) => { const [yaw, pitch] = [g.visit.yaw, g.visit.pitch], px = ['off', 'gases', 'heat'].map((layer) => { p.v.layer = layer === 'off' ? undefined : layer; if (layer === 'off') p.v.colours = opt.colours ?? 'true'; for (let k = 0; k < 240; k += 1) { Object.assign(g.visit, { yaw, pitch }); frame(); } say(`${where}, ${layer === 'off' ? 'natural' : layer}`); const q = p.keep(); png(path.join(out, `${where}-${layer === 'off' ? 'natural' : layer}.png`), [q], 1, w, h, 3, p.env.ground); return q; }); png(path.join(out, `${where}.png`), px, 3, w, h, 2, p.env.ground); };
    goTo(from); close(); lookAt(p, it); settle(3); see('outside');
    goTo(it.sun); close(); lookAt(p, it); settle(3); see('inside');
    g.visit.zoom = g.visit.shown = L.of('starfieldplus/framing.ts').zoomMost(g, g.visit, p.gv()) ** 0.87; Object.assign(g.visit, { pitch: -0.9, yaw: 0.6 }); settle(4); see('galaxy');
  },
  turn() {
    goTo(it.sun); close(); lookAt(p, it); settle(6);
    const P = 5, [pw, ph] = [Math.floor(w / P), Math.floor(h / P)];
    const patches = (light) => { const q = new Float32Array(pw * ph); for (let y = 0; y < ph * P; y += 1) for (let x = 0; x < pw * P; x += 1) q[Math.floor(y / P) * pw + Math.floor(x / P)] += light[y * w + x] / (P * P); return q; };
    /**
     * `drive(k)` moves the view; what each picture is to the two before it: `back`: cells that were one thing, then another, and are the first again (flicker);
     * `jump`: how far the light of patches of five cells changed (mean of 255), when a new picture of a cloud came and when none did; `whole`: the whole screen's light.
     */
    const watch = (what, seconds, drive, dt = 1000 / 60) => {
      let [a, b] = [null, null], pb = null, sum = null, most = { back: 0, specks: 0, whole: 0 }, news = [], none = [], coming = 0, changed = 0, flips = 0, big = null;
      for (let k = 0; k < seconds * 60; k += 1) {
        drive(k);
        if (frame(false, dt) > 0) coming = 45;
        const px = Uint32Array.from(p.px, (c) => ((c & 0xffffff) === 0 ? p.env.ground : c)), light = Float32Array.from(px, lightOf), q = patches(light), all_ = light.reduce((s, c) => s + c, 0) / light.length;
        if (pb !== null) {
          let far = 0;
          for (let i = 0; i < q.length; i += 1) far += Math.abs(q[i] - pb[i]) / q.length;
          (coming > 0 ? news : none).push(far);
          most.whole = Math.max(most.whole, Math.abs(all_ - sum) / sum);
          for (let i = 0; i < px.length; i += 1) changed += Number(px[i] !== b[i]);
        }
        if (a !== null) { let back = 0; for (let i = 0; i < px.length; i += 1) back += Number(Math.abs(light[i] - lightOf(a[i])) < 2 && Math.abs(light[i] - lightOf(b[i])) > 24); most.back = Math.max(most.back, back / px.length); }
        if (k % 6 === 0) most.specks = Math.max(most.specks, specksOf(light));
        [a, b, pb, sum] = [b, px, q, all_];
        coming -= 1;
        { let same = 0, of = 0; for (let y = 0; y + 1 < h; y += 2) for (let x = 0; x < w; x += 7) { of += 1; same += Number(px[y * w + x] === px[(y + 1) * w + x]); } const now = same / of > 0.995; if (big !== null && big !== now && ALONE !== null) flips += 1; big = now; }
        if (opt.strip !== undefined && opt.strip === what && k >= 60 && k < 66) (strip ??= []).push(px);
      }
      const mid = (v) => [...v].sort((x, y) => x - y)[v.length >> 1] ?? 0, top = (v) => (v.length === 0 ? 0 : Math.max(...v));
      console.log(`cell ${cell} | ${what} | flicker at the worst ${(most.back * 100).toFixed(2)}% | specks ${most.specks} | whole screen's light, the most in a picture ${(most.whole * 100).toFixed(2)}% | patches, a new one coming: middle ${mid(news).toFixed(2)} most ${top(news).toFixed(2)} (${news.length}) | none: middle ${mid(none).toFixed(2)} most ${top(none).toFixed(2)} (${none.length}) | big dots on and off ${flips} times | ${(changed / px_() / (seconds * 60) * 100).toFixed(2)}% others a picture`);
    };
    let strip = null;
    const px_ = () => w * h;
    const parts = (opt.parts ?? 'rest,turn,roll,paused').split(',');
    const held = () => { const { yaw, pitch } = g.visit; return () => { Object.assign(g.visit, { yaw, pitch }); }; };
    if (parts.includes('rest')) { watch('left alone (it drifts by itself)', 3, () => {}); watch('held still', 3, held()); }
    if (parts.includes('turn')) for (const speed of (opt.speeds ?? '0.0005,0.002,0.004,0.01,0.03').split(',').map(Number)) { watch(`turning ${speed} a picture`, 2.5, () => { g.visit.yaw += speed; }); watch('...and stopped', 1.5, () => {}); }
    if (parts.includes('roll')) { watch('turning up and down', 3, (k) => { g.visit.pitch += 0.006 * Math.cos(k / 30); }); watch('rolling out', 3, (k) => { if (k % 12 === 0) p.act('zoom-out'); }); watch('rolling in', 3, (k) => { if (k % 12 === 0) p.act('zoom-in'); }); }
    if (parts.includes('paused')) {
      // SANDBOX's own clock, at an hour a second, and then its pause: a cloud ages, and stands.
      const X = L.of('cyclical/sandbox.ts'), box = p.state.cosmos.root.sandbox, S = L.of('cyclical/sim.ts');
      const tick = () => globalThis.__debaserDriveSeen.nebulae?.tick, ink = () => Uint32Array.from(p.px);
      globalThis.__debaserDriveSeen = {};
      const hold = held(), go = (n) => { for (let k = 0; k < n; k += 1) { hold(); frame(); } };
      for (const paused of [false, true]) {
        const was = box.clock;
        box.clock = paused ? X.togglePause(was, S.CYCLICAL_CLOCK.now()) : { ...X.SHARED, own: true, anchorReal: S.CYCLICAL_CLOCK.now(), anchorSim: X.simNow(was, S.CYCLICAL_CLOCK.now()), speed: 1 };
        go(300);
        const [t0, a] = [tick(), ink()];
        go(300);
        const [t1, b] = [tick(), ink()];
        let n = 0; for (let k = 0; k < a.length; k += 1) n += Number(a[k] !== b[k]);
        console.log(`cell ${cell} | ${paused ? 'PAUSED' : 'running'} five seconds, the view held: its age ${t0?.toFixed(4)} to ${t1?.toFixed(4)} ticks, ${n} cells of ${a.length} others, asked ${line.length} waiting, sandbox paused ${box.clock.paused}`);
      }
    }
    settle(3);
    png(path.join(out, `turned-${cell}.png`), [p.keep()], 1, w, h, 3, p.env.ground);
    if (strip !== null) png(path.join(out, `strip-${cell}.png`), strip, 2, w, h, 2, p.env.ground);
  },
  /** Flown into, picture by picture: how full of black specks each is, and how far the clouds' light changes from one to the next. */
  flight() {
    goTo(from); close(); lookAt(p, it); settle(5);
    p.P.goTo(g, it.sun, p.gv());
    let [was, bad, worst, jump, k] = [null, 0, 0, 0, 0]; const said = [];
    const look = () => { const light = Float32Array.from(p.keep(), lightOf), n = holesOf(light), all_ = light.reduce((a, b) => a + b, 0) / light.length; if (was !== null) jump = Math.max(jump, Math.abs(all_ - was) / was); was = all_; bad += Number(n > 100); worst = Math.max(worst, n); if (k % 6 === 0) said.push(`${offOf(cam, it).toFixed(2)}:${n}/${all_.toFixed(1)}`); k += 1; };
    for (let n = 0; n < 1500 && !(g.visit?.arrive >= 1); n += 1) { frame(); look(); }
    for (let n = 0; n < 60; n += 1) { frame(); look(); }
    console.log(`cell ${cell} | flown in, ${k} pictures: ${bad} with more than 100 black specks, ${worst} at the worst; the light changes by ${(jump * 100).toFixed(1)}% in a picture at the most\n${said.join(' ')}`);
  },
  film() {
    const still = (name) => { png(path.join(out, `${name}.png`), [p.keep()], 1, w, h, cell, p.env.ground); say(name); };
    goTo(from); close(); lookAt(p, it); settle(6); lookAt(p, it);
    settle(2.5, true); still('1-outside');
    p.P.goTo(g, it.sun, p.gv());
    let half = false;
    for (let k = 0; k < 1500 && !(g.visit?.arrive >= 1); k += 1) { frame(true); if (!half && offOf(cam, it) <= 0.9) { half = true; still('2-coming-in'); } }
    settle(0.7, true);
    const [yaw, pitch] = wayTo();
    turnTo(yaw, pitch, 0.05, 4, true); settle(1.5, true); still('3-inside');
    turnTo(yaw + 1.3, pitch * 0.6, 0.05, 5, true); settle(0.7, true);
    turnTo(yaw - 0.9, pitch * 1.3, 0.05, 6, true); settle(1.5, true); still('4-turned-inside');
    p.P.goTo(g, from, p.gv());
    for (let k = 0; k < 1500 && !(g.visit?.arrive >= 1); k += 1) frame(true);
    settle(0.5, true);
    const back = wayTo(); turnTo(back[0], back[1], 0.05, 4, true); settle(3, true); say('out again');
    fs.closeSync(film); console.log(`film.rgb: ${w}x${h}, 30 a second`);
  },
};
SCENES[scene]();
process.exit(0);
