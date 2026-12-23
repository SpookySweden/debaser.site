/*
 * The films in a real browser, on LOOK AT IT's own tools (its server, clock, hands and camera): run in a copy whose `OPENING_INSIDE.on` is true.
 *   node Temp/OPENING-INSIDE/film-page.cjs --part a|map|b|c|out --out <folder> [--soup]     (LOOK_BASE=http://... a server already up)
 * Every part begins with one real stay: into a galaxy by the wheel, its end, the dark, the map, and no hand on it since (`map`: one roll out and in, there).
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { open, film, sleep } = require('../look-at-it/omega.cjs');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const part = arg('--part', 'a');
const out = arg('--out', path.join(__dirname, 'out'));
fs.mkdirSync(out, { recursive: true });
(async () => {
  const sky = await open({ at: 0.8, cell: 4, theme: 'signal', detail: 'high', minutes: 10 });
  const see = () => sky.see();
  const till = async (f, turned) => { for (;;) { const h = await sky.hour(); if (turned ? h >= f && h < 0.6 : h >= f || h < 0.5) return; await sleep(50); } };
  try {
    const list = (await sky.galaxies({ stage: 'burning', takenBy: 0.845 })).concat(await sky.galaxies({}));
    for (const one of list.slice(0, 5)) { try { await sky.into(one.i); break; } catch { for (let k = 0; k < 30; k += 1) await sky.act('wheel-out'); await sleep(1500); } }
    await sky.setHour(0.853);
    for (let n = 0; n < 60 && (await see()).rung !== 'cosmos'; n += 1) await sleep(500);
    await sleep(3500);
    console.log('put out:', JSON.stringify(await see()).slice(0, 120));
    if (part === 'map') { await sky.act('wheel-in'); await sleep(300); await sky.act('wheel-out'); await sleep(1500); }
    await sky.page.mouse.move(1900, 1060);
    await sky.setHour(0.955);
    const shots = [];
    const shot = async (name) => { fs.writeFileSync(path.join(out, `page-${part}-${name}.png`), await sky.page.screenshot()); shots.push([name, await sky.hour(), (await sky.words()).galaxy, (await see()).rung]); };
    const reel = async (name, act) => { const told = await film(sky, path.join(out, `${name}.mp4`), act, { width: 1920, crf: 24 }); console.log(name, JSON.stringify(told), (fs.statSync(path.join(out, `${name}.mp4`)).size / 1e6).toFixed(1), 'MB'); };
    const frames = () => sky.ask(() => globalThis.__look.frames);
    if (part === 'a' || part === 'map') {
      await till(0.9666, false);
      const [n, t] = [await frames(), Date.now()];
      await reel(part === 'a' ? 'a-inside' : 'a-map', async () => { await till(0.0583, true); });
      console.log('pictures a second drawn:', (((await frames()) - n) / ((Date.now() - t) / 1000)).toFixed(1));
    } else {
      await till(0.0022, true);
      await shot('rush');
      if (part === 'out') {
        await reel('out-in-the-rush', async () => { await sky.act('wheel-out'); await sleep(4000); });
        await shot('after');
      }
      if (part === 'b') { await sky.setHour(0.07); await till(0.075, true); await reel('b-clearing', async () => { await till(0.1, true); }); await shot('dark'); }
      if (part === 'c') { await sky.setHour(0.19); await shot('waiting'); const s = await sky.ask(() => globalThis.__look.state.phase.life.fate[0]); console.log('lights at', s); await sky.setHour(s - 0.052); await till(s - 0.05, true); await reel('c-lights', async () => { await till(s + 0.03, true); }); await shot('lit'); }
    }
    console.log(JSON.stringify(shots), JSON.stringify(await see()).slice(0, 200), 'errors', JSON.stringify(sky.errors));
  } finally {
    await sky.close();
  }
  process.exit(0);
})().catch((error) => { console.error(error); process.exit(1); });
