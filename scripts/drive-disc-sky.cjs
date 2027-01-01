/*
 * THE SKY behind the record (docs/disc.md, "The sky"), driven as a phone against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-disc-sky.cjs --part <sky-look|sky-ways|sky-still|sky-speed|sky-film|sky-omega> [--theme dark|default] [--width 390 --height 844] [--gpu] [--built]
 * Pictures: Temp/shots/disc/. Each part is a run of its own, side by side with the others.
 *
 *   sky-look    every sky on the record and up in it, with a song that beats
 *   sky-ways    up, sideways, down, by finger and by key; the record as it was; the sunk edge turns it; off by one touch, and off without ?sky=1
 *   sky-still   nothing moves with reduced motion, out of sight, on an empty battery, and inside a place
 *   sky-speed   pictures a second and how far the record is off the finger, with no sky and with each, four times slowed (a real card: --gpu --built)
 *   sky-film    a walk through it in under half a minute, as frames and a list for ffmpeg
 *   sky-omega   OMEGA at full size, as a still
 */
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const disc = require('./drive-disc.cjs');
const { phone, until, sleep, ok, look, sheetOf, results, errors, SHOTS, PART, THEME, args, findChrome, chromium } = disc;

const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const size = { width: Number(opt('--width', 390)), height: Number(opt('--height', 844)) };
const SKIES = ['starfield', 'mystify', 'fluid', 'omega'];

/** A song with something in it: a drum every half second over a held tone that swells. */
function beating(seconds) {
  const rate = 16000;
  const out = Buffer.alloc(44 + rate * seconds * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + rate * seconds * 2, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(rate * seconds * 2, 40);
  for (let n = 0; n < rate * seconds; n += 1) {
    const t = n / rate;
    const since = t % 0.5;
    const drum = Math.sin(2 * Math.PI * (52 * since + 9 * (1 - Math.exp(-since * 30)) / 3)) * Math.exp(-since * 9);
    const tone = Math.sin(2 * Math.PI * 330 * t) * (0.5 + 0.5 * Math.sin((t * Math.PI) / 4));
    out.writeInt16LE(Math.round((0.72 * drum + 0.14 * tone) * 32000), 44 + n * 2);
  }
  return out;
}
const SONG = beating(60);

async function skyPhone(browser, more = {}) {
  const made = await phone(browser, { ...size, ...more });
  await made.context.route('**/drive-audio/**', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body: SONG }));
  const { page } = made;
  page.on('console', (line) => { if (line.text().startsWith('DBG')) console.log(line.text()); });
  const at = {
    sky: () => page.getAttribute('[data-disc]', 'data-sky'),
    up: () => page.getAttribute('[data-disc]', 'data-sky-look'),
    ring: () => page.evaluate(() => Number(/rotate\((-?[\d.]+)rad/.exec(document.querySelector('.disc-name').style.transform)?.[1] ?? 'NaN')),
    /** What is on the sky's canvas, as one number: another picture is another number. */
    print: () => page.evaluate(() => {
      const canvas = document.querySelector('.disc-sky canvas');
      if (canvas === null) return 'none';
      const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      let sum = 0;
      let lit = 0;
      for (let n = 0; n < data.length; n += 4) { if (data[n + 3] === 0) continue; lit += 1; sum = (sum * 31 + n + data[n] + data[n + 1] * 7 + data[n + 2] * 13) % 2147483647; }
      return `${sum}:${lit}`;
    }),
  };
  const choose = (key, on = true) => page.evaluate(([k, o]) => window.localStorage.setItem('debaser.disc.sky.v1', JSON.stringify({ key: k, on: o })), [key, on]);
  const playing = async () => {
    await made.go('/m/disc/music?tab=files');
    await page.click('button[aria-label="Play DRIVE SONG 1"]');
    await until(() => page.evaluate(() => (window.__sounds ?? []).some((each) => !each.paused && each.currentTime > 0.2)));
    await page.tap('[data-disc-home]');
    await until(async () => (await made.say.near()) === 'deck');
  };
  const raised = () => until(async () => (await at.up()) === 'up', 4000);
  const lowered = () => until(async () => (await at.up()) === 'down', 4000);
  const [w, h] = [size.width, size.height];
  /** Up from the words over the record. */
  const rise = () => made.swipe([w * 0.5, h * 0.2], [w * 0.52, h * 0.02], 150);
  const fall = () => made.swipe([w * 0.5, h * 0.42], [w * 0.5, h * 0.72], 150);
  const beside = (by) => made.swipe([w * (by > 0 ? 0.8 : 0.2), h * 0.5], [w * (by > 0 ? 0.25 : 0.75), h * 0.5], 160);
  return { ...made, at, choose, playing, raised, lowered, rise, fall, beside };
}

const PARTS = {
  async 'sky-debug'(browser) {
    const p = await skyPhone(browser);
    await p.go('/m/disc?sky=1');
    await until(() => p.page.locator('[data-disc-sky] canvas').count());
    await p.page.evaluate(() => {
      const say = (n) => (n instanceof Element ? n.tagName + '.' + n.className + (n.closest('[data-disc-free]') ? ' FREE' : '') : String(n));
      console.log('DBG', JSON.stringify([[30, 30], [195, 169], [195, 30], [360, 30], [195, 420]].map(([x, y]) => [x, y, document.elementsFromPoint(x, y).slice(0, 4).map(say)])));
      window.__log = [];
      for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) window.addEventListener(type, (e) => window.__log.push(type + ' ' + e.isTrusted + ' ' + say(e.target) + ' ' + Math.round(e.clientX) + ',' + Math.round(e.clientY) + ' ' + document.querySelector('[data-disc]').dataset.skyLook), true);
    });
    const rate = () => p.page.evaluate(() => new Promise((done) => { let n = 0; const from = performance.now(); const step = () => { n += 1; if (performance.now() - from > 1500) done((n * 1000) / (performance.now() - from)); else requestAnimationFrame(step); }; step(); }));
    console.log('UP rate with', await rate(), JSON.stringify(await p.page.evaluate(() => ({ ...document.querySelector('[data-disc-sky]').dataset }))));
    await p.page.locator('[data-sky-off]').evaluate((node) => node.click());
    await sleep(300);
    console.log('UP rate without', await rate());
    await p.page.locator('[data-sky-up]').evaluate((node) => node.click());
    await p.raised();
    await p.page.locator('[data-sky-down]').evaluate((node) => node.click());
    await p.lowered();
    await p.rise();
    await sleep(600);
    console.log('LOG', (await p.page.evaluate(() => window.__log)).join('\n'));
    console.log('UP', await p.at.up());
    try { await p.page.tap('[data-sky-up]', { timeout: 4000 }); } catch (error) { console.log('TAP', error.message); }
    console.log('UP', await p.at.up());
  },

  async 'sky-look'(browser) {
    const p = await skyPhone(browser);
    await p.go('/m/disc?sky=1');
    await p.playing();
    for (const key of SKIES) {
      await p.choose(key);
      // (The choice is read when the record is put on; the song goes on being the page's own, so it is turned to by key.)
      for (let n = 0; n < 4 && (await p.at.sky()) !== key; n += 1) {
        await p.page.tap('[data-sky-up]');
        await p.raised();
        await p.page.tap('[data-sky-next]');
        await sleep(700);
        await p.page.tap('[data-sky-down]');
        await p.lowered();
      }
      ok(`${key}: on the record`, (await p.at.sky()) === key);
      await sleep(2600);
      await look(p.page, `${size.width}-${key}-deck`);
      await p.page.tap('[data-sky-up]');
      await p.raised();
      await sleep(1800);
      await look(p.page, `${size.width}-${key}-up`);
      const [before] = [await p.at.print()];
      await sleep(400);
      ok(`${key}: it moves`, before !== (await p.at.print()) && before !== 'none', before);
      if (key === 'starfield') ok('it hears the song', (await p.page.locator('.disc-sky-up').innerText()).includes('hears your song'), await p.page.locator('.disc-sky-up').innerText());
      await p.page.tap('[data-sky-down]');
      await p.lowered();
    }
    // Falling into OPEN.
    await p.page.locator('[data-disc-hub]').evaluate((node) => node.click());
    await sleep(130);
    await look(p.page, `${size.width}-falling`);
  },

  async 'sky-ways'(browser) {
    const p = await skyPhone(browser);
    await p.go('/m/disc');
    ok('without ?sky=1 there is nothing of it', (await p.page.locator('[data-disc-sky], [data-sky-up]').count()) === 0 && (await p.at.sky()) === null);
    await p.go('/m/disc?sky=1');
    await until(() => p.page.locator('[data-disc-sky] canvas').count());
    const first = await p.say.title();
    await p.rise();
    ok('a finger up over the record goes up', (await p.raised()) === true, String(await p.at.up()));
    ok('and the record did not open or turn', (await p.say.near()) === 'deck' && (await p.say.title()) === first);
    await p.beside(1);
    ok('sideways: the next sky', (await until(async () => (await p.at.sky()) === 'mystify', 3000)) === true, String(await p.at.sky()));
    await p.beside(1);
    ok('and the next', (await until(async () => (await p.at.sky()) === 'fluid', 3000)) === true, String(await p.at.sky()));
    await p.beside(-1);
    ok('and back', (await until(async () => (await p.at.sky()) === 'mystify', 3000)) === true, String(await p.at.sky()));
    ok('the record stands as it was', (await p.say.title()) === first);
    // Its edge at the foot is still the record.
    const [w, h] = [size.width, size.height];
    const before = await p.at.ring();
    await p.touch('touchStart', w * 0.68, h * 0.955);
    for (let n = 1; n <= 20; n += 1) { await p.touch('touchMove', w * (0.68 - 0.02 * n), h * 0.952); await sleep(14); }
    const during = await p.at.ring();
    await p.touch('touchEnd');
    ok('a hand on the sunk edge turns the record', Math.abs(during - before) > 0.2, `${before} then ${during}`);
    await p.fall();
    ok('down comes back to the record', (await p.lowered()) === true, String(await p.at.up()));
    await sleep(900);
    // The record is itself again.
    const from = await p.say.title();
    await p.swipe([w * 0.75, h * 0.56], [w * 0.3, h * 0.54], 130);
    await sleep(1500);
    ok('the record turns as ever', (await p.say.title()) !== from, `${from} then ${await p.say.title()}`);
    await p.swipe([w * 0.5, h * 0.53], [w * 0.5, h * 0.2], 300);
    ok('pulled up by its own face it opens', (await until(async () => (await p.say.near()) === 'open', 4000)) === true, String(await p.say.near()));
    ok('inside a place the sky is gone', (await until(() => p.page.evaluate(() => document.querySelector('[data-disc-sky]').hidden))) === true);
    await p.page.tap('[data-disc-home]');
    await until(async () => (await p.say.near()) === 'deck');
    // OMEGA, by key; its hole opens.
    await p.page.tap('[data-sky-up]');
    await p.raised();
    await p.page.tap('[data-sky-next]');
    await until(async () => (await p.at.sky()) === 'fluid');
    await p.page.tap('[data-sky-next]');
    ok('OMEGA is the last', (await until(async () => (await p.at.sky()) === 'omega')) === true);
    const hub = await p.page.locator('[data-disc-hub]').boundingBox();
    ok('OPEN is there to press in it, 44 px at least', hub !== null && hub.width >= 44 && hub.height >= 44, JSON.stringify(hub));
    await p.touch('touchStart', hub.x + hub.width / 2, hub.y + hub.height / 2);
    await sleep(60);
    await p.touch('touchEnd');
    ok('and opens the place', (await until(async () => (await p.say.near()) === 'open', 4000)) === true);
    await p.page.tap('[data-disc-home]');
    await until(async () => (await p.say.near()) === 'deck');
    ok('coming back, one is on the record', (await p.at.up()) === 'down');
    // Off by one touch, kept.
    const keys = await p.page.evaluate(() => [...document.querySelectorAll('.disc-sky-key')].map((each) => each.getBoundingClientRect()).map((box) => [Math.round(box.width), Math.round(box.height)]));
    ok('its keys are 44 px', keys.length === 2 && keys.flat().every((each) => each >= 44), JSON.stringify(keys));
    await p.page.tap('[data-sky-off]');
    ok('off by one touch', (await until(async () => (await p.at.sky()) === 'off')) === true && (await p.page.evaluate(() => document.querySelector('[data-disc-sky]').hidden)));
    await p.go('/m/disc');
    await until(() => p.page.locator('[data-sky-up]').count());
    ok('and it stays off', (await p.at.sky()) === 'off', String(await p.at.sky()));
    await p.rise();
    await p.raised();
    ok('a finger up brings it back, the same one', (await p.at.sky()) === 'omega', String(await p.at.sky()));
    await p.page.keyboard.press('Tab');
    await p.page.locator('[data-sky-next]').focus();
    await p.page.keyboard.press('Escape');
    ok('Escape comes down', (await p.lowered()) === true);
    await p.page.goto((await p.page.url()).replace(/\/m\/disc.*$/, '/m/disc?sky=0'));
    await p.page.waitForSelector('[data-disc][data-ready]');
    ok('?sky=0 puts it away', (await p.page.locator('[data-disc-sky]').count()) === 0);
  },

  async 'sky-still'(browser) {
    const quiet = await skyPhone(browser, { still: true });
    await quiet.go('/m/disc?sky=1');
    for (const key of SKIES) {
      await quiet.choose(key);
      await quiet.go('/m/disc');
      await until(async () => !/^(none|0:0)$/.test(await quiet.at.print()));
      await sleep(500);
      const one = await quiet.at.print();
      await sleep(900);
      ok(`${key}: stands still with reduced motion, and is there`, one === (await quiet.at.print()) && Number(one.split(':')[1]) > 50, one);
      await look(quiet.page, `${key}-still`);
    }
    await quiet.page.tap('[data-sky-up]');
    ok('up and down work all the same', (await quiet.raised()) === true);
    const p = await skyPhone(browser);
    await p.context.addInitScript(() => {
      const battery = Object.assign(new EventTarget(), { level: 0.8, charging: false });
      window.__battery = battery;
      navigator.getBattery = async () => battery;
      let hidden = false;
      Object.defineProperty(document, 'hidden', { get: () => hidden });
      window.__hide = (to) => { hidden = to; document.dispatchEvent(new Event('visibilitychange')); };
      window.__asks = 0;
      const ask = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (run) => { if (/drawnAt|calls\.onLook/.test(run.toString())) window.__asks += 1; return ask(run); };
    });
    await p.go('/m/disc?sky=1');
    await until(async () => !/^(none|0:0)$/.test(await p.at.print()));
    const moves = async () => { await sleep(300); const one = await p.at.print(); await sleep(600); return one !== (await p.at.print()); };
    ok('it moves to begin with', await moves());
    await p.page.evaluate(() => window.__hide(true));
    ok('out of sight it stands still', !(await moves()));
    const asks = await p.page.evaluate(() => window.__asks);
    await sleep(500);
    ok('and asks for no more frames', asks > 0 && asks === (await p.page.evaluate(() => window.__asks)), String(asks));
    await p.page.evaluate(() => window.__hide(false));
    ok('seen again it goes on', await moves());
    await p.page.evaluate(() => { window.__battery.level = 0.15; window.__battery.dispatchEvent(new Event('levelchange')); });
    ok('on a nearly empty battery it stands still', !(await moves()));
    await p.page.evaluate(() => { window.__battery.charging = true; window.__battery.dispatchEvent(new Event('chargingchange')); });
    ok('on its charger it goes on', await moves());
    await p.page.locator('[data-disc-hub]').evaluate((node) => node.click());
    await until(async () => (await p.say.near()) === 'open');
    await sleep(700);
    ok('inside a place it stands still', !(await moves()));
  },

  async 'sky-speed'(browser) {
    const p = await skyPhone(browser);
    await p.go('/m/disc?sky=1');
    await p.playing();
    await p.cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const [cx, cy] = await p.page.evaluate(() => { const read = getComputedStyle(document.querySelector('[data-disc]')); return [parseFloat(read.getPropertyValue('--disc-hub-x')), parseFloat(read.getPropertyValue('--disc-hub-y'))]; });
    await p.page.evaluate(() => {
      window.__frames = [];
      window.__finger = null;
      const name = document.querySelector('.disc-name');
      document.querySelector('[data-disc]').addEventListener('pointermove', (event) => { window.__finger = [event.clientX, event.clientY]; }, true);
      let last = 0;
      const step = (at) => {
        const finger = window.__finger;
        const gap = last === 0 ? 0 : at - last;
        last = at;
        const after = new MessageChannel();
        after.port1.onmessage = () => window.__frames.push({ gap, finger, angle: Number(/rotate\((-?[\d.]+)rad/.exec(name.style.transform)?.[1]) });
        after.port2.postMessage(0);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    const radius = Math.min(size.width * 0.48, 180);
    const spot = (deg) => [cx + radius * Math.sin((deg * Math.PI) / 180), cy - radius * Math.cos((deg * Math.PI) / 180)];
    const take = () => p.page.evaluate(() => { const all = window.__frames; window.__frames = []; return all; });
    const said = (frames) => {
      const all = frames.map((each) => each.gap).filter((gap) => gap > 0).sort((a, b) => a - b);
      return { fps: Math.round((1000 * all.length) / Math.max(1, all.reduce((sum, gap) => sum + gap, 0))), p95: Math.round(all[Math.floor(all.length * 0.95)] ?? 0), worst: Math.round(all[all.length - 1] ?? 0) };
    };
    const table = {};
    for (const key of ['off', ...SKIES]) {
      await p.page.evaluate((to) => window.localStorage.setItem('debaser.disc.sky.v1', JSON.stringify({ key: to === 'off' ? 'starfield' : to, on: to !== 'off' })), key);
      if (key === 'off') await p.page.locator('[data-sky-off]').evaluate((node) => node.click());
      else for (let n = 0; n < 4 && (await p.at.sky()) !== key; n += 1) {
        await p.page.locator('[data-sky-up]').evaluate((node) => node.click());
        await p.raised();
        if ((await p.at.sky()) !== key) { await p.page.locator('[data-sky-next]').evaluate((node) => node.click()); await sleep(1100); }
        await p.page.locator('[data-sky-down]').evaluate((node) => node.click());
        await p.lowered();
      }
      await sleep(2200);
      await take();
      await sleep(2000);
      const rest = said(await take());
      await p.touch('touchStart', ...spot(28));
      for (let n = 0; n <= 130; n += 1) { await p.touch('touchMove', ...spot(28 - 28 * Math.sin((n / 130) * Math.PI * 2))); await sleep(8); }
      const held = (await take()).filter((each) => each.finger !== null);
      await p.touch('touchEnd');
      const off = held.slice(12).map((each) => each.angle - Math.atan2(each.finger[1] - cy, each.finger[0] - cx));
      // The one constant between finger and record is its grip: the middle one of all.
      const grip = [...off].sort((a, b) => a - b)[Math.floor(off.length / 2)];
      const lag = off.map((each) => Math.abs(each - grip) * radius).sort((a, b) => a - b);
      await sleep(1000);
      await p.page.evaluate(() => { window.__finger = null; });
      let up = null;
      if (key !== 'off') {
        await p.page.locator('[data-sky-up]').evaluate((node) => node.click());
        await p.raised();
        await sleep(900);
        await take();
        await sleep(1600);
        up = said(await take());
      }
      const own = await p.page.evaluate(() => ({ ...document.querySelector('[data-disc-sky]').dataset }));
      if (key !== 'off') { await p.page.locator('[data-sky-down]').evaluate((node) => node.click()); await p.lowered(); }
      table[key] = { rest, held: said(held), lag95: +(lag[Math.floor(lag.length * 0.95)] ?? -1).toFixed(1), up, sky: key === 'off' ? null : { ms: own.skyMs, fps: own.skyFps, level: own.skyLevel } };
      console.log(key.toUpperCase().padEnd(10), JSON.stringify(table[key]));
    }
    writeFileSync(join(SHOTS, `speed-${THEME}-${size.width}.json`), JSON.stringify(table, null, 2));
    for (const key of SKIES) ok(`${key}: 56 pictures a second or more, held and at rest, four times slowed`, table[key].held.fps >= 56 && table[key].rest.fps >= 56, `held ${table[key].held.fps}, rest ${table[key].rest.fps}, up ${table[key].up.fps}`);
    for (const key of SKIES) ok(`${key}: the record is under the finger as without it`, table[key].lag95 <= Math.max(3, table.off.lag95 + 2), `${table[key].lag95} px against ${table.off.lag95}`);
  },

  async 'sky-film'(browser) {
    const p = await skyPhone(browser, { dpr: 1 });
    await p.go('/m/disc?sky=1');
    await p.playing();
    await p.page.evaluate(() => {
      const dot = document.createElement('div');
      dot.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #000;z-index:9999;pointer-events:none;opacity:0';
      document.body.appendChild(dot);
      const put = (event) => { if (!event.isTrusted) return; dot.style.opacity = '1'; dot.style.transform = `translate(${event.clientX}px,${event.clientY}px)`; };
      addEventListener('pointerdown', put, true);
      addEventListener('pointermove', put, true);
      for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (event) => { if (event.isTrusted) setTimeout(() => { dot.style.opacity = '0'; }, 120); }, true);
    });
    const frames = [];
    p.cdp.on('Page.screencastFrame', (shot) => {
      frames.push({ at: shot.metadata.timestamp, data: shot.data });
      p.cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {});
    });
    await p.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: size.width * 2, maxHeight: size.height * 2, everyNthFrame: 1 });
    const [w, h] = [size.width, size.height];
    const began = Date.now();
    await sleep(2200);
    await p.swipe([w * 0.5, h * 0.24], [w * 0.52, h * 0.03], 420);
    await p.raised();
    await sleep(1900);
    await p.swipe([w * 0.8, h * 0.5], [w * 0.25, h * 0.5], 320);
    await sleep(2400);
    await p.swipe([w * 0.8, h * 0.5], [w * 0.25, h * 0.5], 320);
    await sleep(2600);
    await p.swipe([w * 0.8, h * 0.4], [w * 0.25, h * 0.4], 320);
    await sleep(3400);
    await p.swipe([w * 0.5, h * 0.3], [w * 0.5, h * 0.52], 420);
    await p.lowered();
    await sleep(1300);
    const [hx, hy] = await p.page.evaluate(() => { const box = document.querySelector('[data-disc-hub]').getBoundingClientRect(); return [box.x + box.width / 2, box.y + box.height / 2]; });
    const R = w * 0.44;
    await p.touch('touchStart', hx + R * Math.sin(0.5), hy - R * Math.cos(0.5));
    for (let n = 0; n <= 150; n += 1) { const a = 0.5 * Math.cos((n / 150) * Math.PI * 4); await p.touch('touchMove', hx + R * Math.sin(a), hy - R * Math.cos(a)); await sleep(14); }
    await p.touch('touchEnd');
    await sleep(1200);
    await p.touch('touchStart', hx, hy);
    await sleep(70);
    await p.touch('touchEnd');
    await until(async () => (await p.say.near()) === 'open');
    await sleep(900);
    await p.cdp.send('Page.stopScreencast');
    const took = (Date.now() - began) / 1000;
    ok('under half a minute', took < 30, `${took.toFixed(1)} s, ${frames.length} frames`);
    const dir = join(SHOTS, `film-${THEME}`);
    mkdirSync(dir, { recursive: true });
    const list = frames.map((each, n) => {
      const name = `${String(n).padStart(5, '0')}.jpg`;
      writeFileSync(join(dir, name), Buffer.from(each.data, 'base64'));
      return `file '${name}'\nduration ${Math.max(0.005, (frames[n + 1]?.at ?? each.at + 0.1) - each.at).toFixed(4)}`;
    });
    writeFileSync(join(dir, 'list.txt'), `${list.join('\n')}\n`);
    const { spawnSync } = require('node:child_process');
    const made = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', join(SHOTS, `SKY-${THEME}.mp4`)], { encoding: 'utf8' });
    ok('the film is made', made.status === 0, made.error?.message ?? made.stderr);
  },

  async 'sky-omega'(browser) {
    const p = await skyPhone(browser, { dpr: 3 });
    await p.go('/m/disc?sky=1');
    await p.choose('omega');
    await p.playing();
    for (let n = 0; n < 4 && (await p.at.sky()) !== 'omega'; n += 1) { await p.page.tap('[data-sky-up]'); await p.raised(); await p.page.tap('[data-sky-next]'); await sleep(700); await p.page.tap('[data-sky-down]'); await p.lowered(); }
    await sleep(3000);
    await p.page.screenshot({ path: join(SHOTS, `OMEGA-${THEME}-record.png`) });
    await p.page.tap('[data-sky-up]');
    await p.raised();
    await sleep(2500);
    await p.page.screenshot({ path: join(SHOTS, `OMEGA-${THEME}-sky.png`) });
    ok('OMEGA stood for its picture', (await p.at.sky()) === 'omega');
  },
};

(async () => {
  if (PARTS[PART] === undefined) {
    console.error(`drive-disc-sky: no part ${PART}`);
    process.exit(2);
  }
  const gpu = args.includes('--gpu') ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: [...gpu, '--autoplay-policy=no-user-gesture-required'] });
  try {
    await PARTS[PART](browser);
  } catch (error) {
    ok('the run came to its end', false, String(error.message).split('\n').slice(0, 4).join(' '));
  }
  ok('no page errors', errors.length === 0, `${errors.length}`);
  await sheetOf(browser).catch((error) => console.log(`no sheet: ${error.message}`));
  await browser.close();
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
