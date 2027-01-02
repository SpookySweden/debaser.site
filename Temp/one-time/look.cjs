/* eslint-disable */
// ONE TIME IN THE REAL PAGE: a copy built by Temp/gas-way/built.cjs, opened in Chromium without and with `?onetime=1`, filmed as it runs (the browser's own pictures, each at the moment it came).
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/one-time/look.cjs <copy> <folder> ride     one world: its orbit, the wheel down to the ground, standing there, the wheel back up
//   node -r ./Temp/worlds-let-go/chrome.cjs Temp/one-time/look.cjs <copy> <folder> gas      a world with no ground, looked at from orbit: how much of it changes from one picture to the next
// Says what the page's own state was all the while (how far the sun went, whether time is slowed, the corner's words) and every error.
'use strict';
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), { execFileSync } = require('node:child_process'), { open } = require('../gas-way/page-open.cjs');
const [folder, to, what = 'ride', key = 'onetime'] = process.argv.slice(2), nap = (ms) => new Promise((r) => setTimeout(r, ms)), [WIDE, TALL] = [1280, 720];
// (`pace`: THE SHARED PACE lets go half a minute after one has gone up again, over twenty seconds: to be waited for.)
const SEC = what === 'gas' ? { orbit: 14 } : key === 'pace' ? { orbit: 10, ground: 16, after: 62 } : { orbit: 10, ground: 16, after: 6 };
fs.mkdirSync(to, { recursive: true });

/** A minute of this hour, a galaxy and a world in it that both pages go to. */
async function choose() {
  const K = require('../worlds-let-go/kit.cjs');
  for (const m of [24, 30, 18]) for (const from of [0.4, 0.5, 0.3, 0.7, 0.2]) {
    const s = await K.open({ at: Date.now() + (m - (Date.now() / 60_000) % 60) * 60_000, from }).catch(() => null);
    if (s === null) continue;
    let list;
    if (what === 'gas') { const bodies = s.L('starfieldplus/layers.ts').bodiesOf(s.g.systems); list = s.g.systems.flatMap((sun, k) => (s.lit(k) && !(sun.companions?.length > 0) ? sun.planets.flatMap((w, p) => (bodies[k]?.bodies.find((b) => b.planet === p && b.moon === -1)?.kind === 'gas' && !w.gone ? [[k, p]] : [])) : [])); } else list = K.worldsOf(s, 60, true);
    s.later(300_000);
    list = list.filter(([k]) => s.lit(k));
    // (The one whose day is nearest the middling one: 0.09 radians a second of its own, ten minutes with the switch on.)
    // (A warm one with sea and air, where there is one.)
    if (what === 'ride' && key === 'pace') { const { terrainWorld } = s.L('starfieldplus/terrain/index.ts'); list = list.filter(([k, p]) => ['temperate', 'ocean'].includes(terrainWorld(s.g.terrain, s.g.systems, k, p)?.kind)); }
    const spin = ([k, p]) => { const b = s.L('starfieldplus/turns.ts').turnBody(s.g.systems, k, p); return b.locked ? 99 : Math.abs(Math.log(Math.abs(b.spin) / 0.09)); };
    if (what === 'ride') { list.sort((a, b) => spin(a) - spin(b)); if (list.length > 0 && spin(list[0]) > (key === 'pace' ? 0.5 : 0.15)) list = []; }
    if (list.length > 0) return { minute: m, dot: s.dot, world: list[0] };
  }
  throw new Error('no world in the light');
}

async function film(name, address, pick) {
  const it = await open(folder, { wide: WIDE, tall: TALL, minute: pick.minute, address }), { page, sky } = it, shots = [], marks = [], said = [];
  const dir = path.join(to, `raw-${name}`); fs.mkdirSync(dir, { recursive: true });
  await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on')); await page.mouse.move(WIDE / 2, TALL * 0.42);
  for (let n = 0; n < 60; n += 1) { const rung = await sky(() => globalThis.__gas.state.rung); if (rung === 'galaxy') break; if (rung === 'cosmos' && n % 10 === 0) await sky((d) => globalThis.__gas.dive(d), pick.dot); await nap(500); }
  await nap(2000); await sky(([k, p]) => globalThis.__gas.go(k, p), pick.world);
  for (let n = 0; n < 80 && !(await sky(() => (globalThis.__gas.state.galaxy.visit?.arrive ?? 0) >= 1)); n += 1) await nap(250);
  await nap(2500);
  const now = () => sky(() => { const g = globalThis.__gas.state.galaxy, v = g.visit, t = v?.terrain; return { ground: !!t, lh: t?.c?.lh ?? null, sun: t?.sun ? [...t.sun] : null, slowed: g.ease, at: Date.now(), drawn: 0 }; });
  const corner = () => page.evaluate(() => document.querySelector('.cyclical-readout')?.innerText.replace(/\s*\n\s*/g, ' | ').slice(0, 500) ?? null);
  const cdp = await page.context().newCDPSession(page);
  cdp.on('Page.screencastFrame', (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); shots.push({ at: f.metadata.timestamp, data: f.data }); });
  const mark = async (word) => { marks.push({ word, at: Date.now() / 1000 }); const s = await now(); said.push({ word, ...s, corner: await corner() }); await page.screenshot({ path: path.join(to, `${name}-${word}.png`) }); };
  const drawn0 = await page.evaluate(() => window.__drawn), t0 = Date.now();
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 });
  await mark('orbit'); await nap(SEC.orbit * 1000); await mark('orbit-end');
  if (what === 'ride') {
    for (const [leg, by, done] of [['ground', -100, (s) => s.ground && s.lh < -9], ['up', 100, (s) => !s.ground]]) {
      for (let i = 0, had = null, still = 0; i < 70; i += 1) { await page.mouse.wheel(0, by); await nap(140); const s = await now(); if (by > 0 && done(s)) break; if (by < 0) { still = had !== null && s.ground && Math.abs(s.lh - had) < 1e-3 ? still + 1 : 0; had = s.lh; if (still >= 4) break; } }
      await mark(leg); await nap((leg === 'ground' ? SEC.ground : SEC.after) * 1000); await mark(`${leg}-end`);
    }
  }
  await cdp.send('Page.stopScreencast').catch(() => {});
  const rate = ((await page.evaluate(() => window.__drawn)) - drawn0) / ((Date.now() - t0) / 1000), switched = await sky(() => globalThis.__onetime ?? null).catch(() => null), errors = await it.end();
  console.log(`\n${name} (${address}): world ${pick.world.join(':')}, minute ${pick.minute}; ${rate.toFixed(1)} pictures drawn a second, ${shots.length} filmed in ${((Date.now() - t0) / 1000).toFixed(0)} s${switched === null ? '' : `, switch ${switched}`}`);
  for (const s of said) console.log(`  ${s.word}: ${s.ground ? `ground, height ${Math.exp(s.lh).toExponential(2)} radii` : 'orbit'}, time there at ${(100 * (s.slowed ?? 1)).toFixed(2)} in 100; ${s.corner}`);
  const g = said.filter((s) => s.word.startsWith('ground') && s.sun !== null);
  if (g.length === 2) { const [a, b] = g, lon = (v) => Math.atan2(v[2], v[0]), round = lon(b.sun) - lon(a.sun), /* (Round the axis: over a leaning world the sun stands far from the equator, and its way through the sky is shorter than the turn.) */ deg = Math.abs(Math.atan2(Math.sin(round), Math.cos(round))) * 180 / Math.PI, s = (b.at - a.at) / 1000; console.log(`  ON THE GROUND the sun went ${deg.toFixed(2)} degrees round the axis in ${s.toFixed(1)} s: a day of ${(360 / deg * s / 60).toFixed(1)} minutes`); }
  for (const e of errors) console.log(`  RED ${e}`);
  shots.forEach((s, i) => fs.writeFileSync(path.join(dir, `${String(i).padStart(5, '0')}.jpg`), Buffer.from(s.data, 'base64')));
  return { name, dir, shots: shots.map((s) => s.at), marks, errors };
}

/** How much of the picture's middle changes from each filmed picture to the next: the steps stand out as spikes if an eye could see them. */
async function ticks(r) {
  const row = []; let was = null;
  for (let i = 0; i < r.shots.length; i += 1) { const b = await sharp(path.join(r.dir, `${String(i).padStart(5, '0')}.jpg`)).extract({ left: WIDE / 2 - 150, top: TALL / 2 - 150, width: 300, height: 300 }).greyscale().raw().toBuffer(); if (was !== null) { let d = 0, n = 0; for (let k = 0; k < b.length; k += 1) { const x = Math.abs(b[k] - was[k]); d += x; if (x > 12) n += 1; } row.push({ at: r.shots[i] - r.shots[0], mean: d / b.length, many: 100 * n / b.length }); } was = b; }
  const s = row.map((x) => x.many).sort((a, b) => a - b), q = (f) => s[Math.floor((s.length - 1) * f)];
  console.log(`  ${r.name}: of the middle 300 x 300 dots of the screen, more than 12 of 255 otherwise than a picture before: middle ${q(0.5).toFixed(2)} in 100, one in ten ${q(0.9).toFixed(2)}, most ${q(1).toFixed(2)}; the ten greatest at ${row.slice().sort((a, b) => b.many - a.many).slice(0, 10).map((x) => x.at.toFixed(2)).sort((a, b) => a - b).join(', ')} s`);
  fs.writeFileSync(path.join(to, `ticks-${r.name}.json`), JSON.stringify(row));
}

/** One page's pictures as a film in the time they came in. */
function reel(r, from, until, out) {
  const at = r.shots, lines = []; for (let i = 0; i < at.length; i += 1) { if (at[i] < from || at[i] > until) continue; const next = Math.min(at[i + 1] ?? until, until); lines.push(`file '${path.resolve(r.dir, `${String(i).padStart(5, '0')}.jpg`)}'`, `duration ${Math.max(0.001, next - at[i]).toFixed(4)}`); }
  fs.writeFileSync(`${out}.txt`, lines.join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${out}.txt`, '-vf', `fps=30,scale=960:540`, '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', out]); fs.rmSync(`${out}.txt`);
}

(async () => {
  const pick = await choose(); console.log(`going to ${JSON.stringify(pick)}`);
  const all = []; for (const [name, address] of [['today', '/forum'], ['onetime', `/forum?${key}=1`]]) all.push(await film(name, address, pick));
  if (what === 'gas') for (const r of all) await ticks(r);
  // Each part of the way begins at the same moment in both halves.
  const words = { today: 'TODAY', onetime: key === 'pace' ? 'THE SHARED PACE' : 'ONE TIME' }, parts = what === 'gas' ? [['orbit', 'orbit-end']] : [['orbit', 'orbit-end'], ['orbit-end', 'ground'], ['ground', 'ground-end'], ['ground-end', 'up-end']];
  for (const r of all) await sharp(Buffer.from(`<svg width="960" height="44"><rect width="100%" height="100%" fill="#222"/><text x="12" y="32" font-family="DejaVu Sans Mono,monospace" font-size="26" font-weight="bold" fill="#ffd070">${words[r.name]}</text></svg>`)).png().toFile(path.join(to, `bar-${r.name}.png`));
  const cuts = [];
  for (const [n, [a, b]] of parts.entries()) { const made = all.map((r) => { const m = (w) => r.marks.find((x) => x.word === w).at, out = path.join(to, `part-${n}-${r.name}.mp4`); reel(r, m(a), m(b), out); return { out, long: m(b) - m(a) }; }), long = Math.max(...made.map((x) => x.long)), cut = path.join(to, `part-${n}.mp4`); cuts.push(cut);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', made[0].out, '-i', made[1].out, '-i', path.join(to, 'bar-today.png'), '-i', path.join(to, 'bar-onetime.png'), '-filter_complex', `[0]tpad=stop_mode=clone:stop_duration=${long}[a];[1]tpad=stop_mode=clone:stop_duration=${long}[b];[a][b]hstack[v];[2][3]hstack,format=yuv420p,loop=-1:1,fps=30[w];[w][v]vstack,format=yuv420p`, '-t', long.toFixed(2), '-c:v', 'libx264', '-crf', '25', '-preset', 'slow', cut]); for (const x of made) fs.rmSync(x.out); }
  const list = path.join(to, 'cuts.txt'); fs.writeFileSync(list, cuts.map((c) => `file '${path.resolve(c)}'`).join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', path.join(to, `${key === 'pace' ? 'shared-pace' : 'one-time'}-${what}.mp4`)]);
  for (const f of [...cuts, list]) fs.rmSync(f); for (const r of all) { fs.rmSync(r.dir, { recursive: true }); fs.rmSync(path.join(to, `bar-${r.name}.png`)); }
  const red = all.flatMap((r) => r.errors).length; console.log(red ? `RED ${red} errors` : 'no error on either page'); process.exit(red ? 1 : 0);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
