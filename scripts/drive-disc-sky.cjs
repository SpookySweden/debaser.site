/*
 * THE SKY behind the record (docs/disc.md, "The sky"), driven as a phone against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-disc-sky.cjs --part <sky-look|sky-ways|sky-still|sky-speed|sky-film|sky-omega> [--theme dark|default] [--width 390 --height 844] [--gpu] [--built]
 * Pictures: Temp/shots/disc/. Each part is a run of its own, side by side with the others.
 *
 *   sky-look    every sky on the record and up in it, with a song that beats
 *   sky-alive   with the record's second version (?alive=1): words sideways, words up, the record scratched, and nothing over anything
 *   sky-ways    up, sideways, down, by finger and by key; the record as it was; the sunk edge turns it; off by one touch, and off without ?sky=1
 *   sky-still   nothing moves with reduced motion, out of sight, on an empty battery, and inside a place
 *   sky-speed   pictures a second and how far the record is off the finger, with no sky and with each, four times slowed (a real card: --gpu --built)
 *   sky-film    a walk through it in under half a minute, as a film
 *   sky-omega   OMEGA at full size, as a still
 */
const { writeFileSync } = require('node:fs');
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
    await page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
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
      if (key === 'starfield') ok('it hears the song', (await p.page.locator('.disc-sky-up').innerText()).includes('moves to your song'), await p.page.locator('.disc-sky-up').innerText());
      await p.page.tap('[data-sky-down]');
      await p.lowered();
    }
    const beats = () => p.page.evaluate(() => Number(document.querySelector('[data-disc-sky]').dataset.skyBeats));
    const from = await beats();
    await sleep(5000);
    const came = (await beats()) - from;
    ok('of a drum every half second it hears most beats, and no more than there are', came >= 6 && came <= 12, `${came} in 5 s`);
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
    await p.page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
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
    await p.page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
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

  /** With `?alive=1`: one address for both; the words, the record and the sky each have their own way of a finger. */
  async 'sky-alive'(browser) {
    const p = await skyPhone(browser);
    const [w, h] = [size.width, size.height];
    await p.go('/m/disc?alive=1');
    ok('?alive=1 puts the sky on too', (await until(() => p.page.locator('[data-disc-sky] canvas').count(), 6000)) > 0);
    await p.go('/m/disc/music?tab=files');
    await p.page.click('button[aria-label="Play DRIVE SONG 1"]');
    await p.page.locator('button[aria-label^="Queue "]').first().click();
    await until(() => p.page.evaluate(() => (window.__sounds ?? []).some((each) => !each.paused && each.currentTime > 0.2)));
    await p.page.tap('[data-disc-home]:visible, [data-disc-foot-home]:visible');
    await until(async () => (await p.say.near()) === 'deck');
    await p.say.atRest();
    await sleep(4000);
    const words = [w * 0.5, await p.page.evaluate(() => { const box = document.querySelector('.disc-name[data-pose="up"]').getBoundingClientRect(); return box.top + box.height / 2; })];
    const middle = await p.page.evaluate(() => { const read = getComputedStyle(document.querySelector('[data-disc]')); return [parseFloat(read.getPropertyValue('--disc-hub-x')), parseFloat(read.getPropertyValue('--disc-hub-y'))]; });
    const R = Math.min(w * 0.645, h * 0.4);
    const scratch = () => p.page.getAttribute('[data-disc]', 'data-scratch');
    /** A finger back and forth on the record; what the sky did meanwhile. */
    const rub = async (mid) => {
      const at = (share) => { const a = (24 * Math.sin(share * Math.PI * 6) * Math.PI) / 180; return [mid[0] + R * 0.86 * Math.sin(a), mid[1] - R * 0.86 * Math.cos(a)]; };
      const beats = () => p.page.evaluate(() => Number(document.querySelector('[data-disc-sky]').dataset.skyBeats));
      const before = await beats();
      const seen = new Set();
      const said = new Set();
      await p.touch('touchStart', ...at(0));
      const from = Date.now();
      for (let t = 0; t < 1500; t = Date.now() - from) {
        await p.touch('touchMove', ...at(t / 1500));
        seen.add(await scratch());
        said.add(await p.page.evaluate(() => document.querySelector('.disc-sky-up .disc-sky-words')?.textContent ?? ''));
        await sleep(8);
      }
      await p.touch('touchEnd');
      await until(async () => (await scratch()) === 'off', 5000);
      await sleep(1100);
      return { states: [...seen], said: [...said], beats: (await beats()) - before };
    };
    /** What lies over what on the whole record. */
    const crowd = () => p.page.evaluate(() => {
      const kinds = { sky: '[data-sky-up]', off: '.disc-sky-key[data-sky-off]', waiting: '.disc-waiting button', crate: '.disc-crate i', keys: '.disc-keys .disc-key', song: '.disc-keys p', side: '.disc-key:not(.disc-key-right):not(.disc-keys *)' };
      const all = Object.entries(kinds).flatMap(([kind, which]) => [...document.querySelectorAll(which)].map((node) => ({ kind: kind + ' ' + node.textContent.slice(0, 9), box: node.getBoundingClientRect() })).filter((each) => each.box.width > 0));
      const over = [];
      for (const [n, a] of all.entries()) {
        if (a.box.left < -0.5 || a.box.right > innerWidth + 0.5 || a.box.top < 0 || a.box.bottom > innerHeight) over.push(a.kind + ' off the screen');
        for (const b of all.slice(n + 1)) if (Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left) > 1.5 && Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top) > 1.5) over.push(a.kind + ' / ' + b.kind);
      }
      return { over, n: all.length };
    });
    const lies = await crowd();
    ok('no key, song or colour lies over another', lies.n >= 15 && lies.over.length === 0, `${lies.n} of them; ${lies.over.join(', ')}`);
    await look(p.page, `${w}-alive-stars`);
    // Sideways on the words: the next place, and no other sky.
    const first = await p.say.title();
    await p.swipe([w * 0.78, words[1]], [w * 0.4, words[1] - 4], 150);
    await p.say.atRest();
    ok('sideways on the words: the next place', (await p.say.title()) !== first && (await p.at.sky()) === 'starfield' && (await p.at.up()) === 'down', `${first} then ${await p.say.title()}, ${await p.at.sky()}`);
    const second = await p.say.title();
    // Up on the words, and on the name itself.
    await p.swipe(words, [words[0] + 8, words[1] - h * 0.2], 150);
    ok('up on the words: the sky', (await p.raised()) === true, String(await p.at.up()));
    ok('and the place stays', (await p.say.title()) === second && (await p.say.near()) === 'deck');
    await sleep(500);
    const edge = await rub([middle[0], middle[1] + await p.page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('[data-disc]')).getPropertyValue('--sky-sink')))]);
    ok('up there a hand on the sunk edge scratches', edge.states.includes('scratch'), edge.states.join(', '));
    ok('the sky never says it hears nothing', edge.said.every((each) => !each.includes('shares no sound')), edge.said.join(' | '));
    await p.beside(1);
    await until(async () => (await p.at.sky()) === 'mystify', 3000);
    await p.fall();
    ok('down: the record', (await p.lowered()) === true);
    await sleep(500);
    await look(p.page, `${w}-alive-lines`);
    // OMEGA, its hole going by with its record.
    await p.page.tap('[data-sky-up]');
    await p.raised();
    for (const key of ['fluid', 'omega']) { await p.page.tap('[data-sky-next]'); await until(async () => (await p.at.sky()) === key, 3000); }
    await sleep(1200);
    await p.page.tap('[data-sky-down]');
    await p.lowered();
    await sleep(700);
    await look(p.page, `${w}-alive-omega`);
    const rubbed = await rub(middle);
    ok('a hand on the record scratches', rubbed.states.includes('scratch'), rubbed.states.join(', '));
    ok('and the sky goes by the hand: a beat at a turn round', rubbed.beats >= 4, `${rubbed.beats} beats`);
    ok('the place and the sky stay', (await p.say.title()) === second && (await p.at.sky()) === 'omega' && (await p.at.up()) === 'down');
    await p.touch('touchStart', w * 0.8, words[1]);
    for (let n = 1; n <= 10; n += 1) { await p.touch('touchMove', w * (0.8 - 0.03 * n), words[1]); await sleep(14); }
    await sleep(250);
    await look(p.page, `${w}-alive-omega-going`);
    const [hole, hub] = await p.page.evaluate(() => {
      // The sky's own black of OPEN, along the row through its middle, against where OPEN is.
      const canvas = document.querySelector('.disc-sky canvas');
      const box = document.querySelector('.disc-dome').getBoundingClientRect();
      const scale = canvas.getBoundingClientRect().width / canvas.width;
      const row = canvas.getContext('2d').getImageData(0, Math.round((box.top + box.height / 2) / scale), canvas.width, 1).data;
      const mid = (box.left + box.right) / 2;
      const black = [];
      for (let x = 0; x < canvas.width; x += 1) if (row[x * 4 + 3] > 0 && row[x * 4] + row[x * 4 + 1] + row[x * 4 + 2] === 0 && Math.abs(x * scale - mid) < box.width) black.push(x * scale);
      return [black.length === 0 ? NaN : (black[0] + black[black.length - 1]) / 2, mid];
    });
    ok("OMEGA's hole goes with its record", Math.abs(hole - hub) < 8, `${hole} against ${hub}`);
    await p.touch('touchEnd');
    await p.say.atRest();
    await p.page.tap('[data-sky-off]');
    ok('off by one touch', (await until(async () => (await p.at.sky()) === 'off')) === true);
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
    await sleep(1200);
    await p.swipe([w * 0.5, h * 0.24], [w * 0.52, h * 0.03], 420);
    await p.raised();
    await sleep(1100);
    await p.swipe([w * 0.8, h * 0.5], [w * 0.25, h * 0.5], 320);
    await sleep(1400);
    await p.swipe([w * 0.8, h * 0.5], [w * 0.25, h * 0.5], 320);
    await sleep(1600);
    await p.swipe([w * 0.8, h * 0.4], [w * 0.25, h * 0.4], 320);
    await sleep(2600);
    await p.swipe([w * 0.5, h * 0.3], [w * 0.5, h * 0.52], 420);
    await p.lowered();
    await sleep(900);
    const [hx, hy] = await p.page.evaluate(() => { const box = document.querySelector('[data-disc-hub]').getBoundingClientRect(); return [box.x + box.width / 2, box.y + box.height / 2]; });
    const R = w * 0.44;
    await p.touch('touchStart', hx + R * Math.sin(0.5), hy - R * Math.cos(0.5));
    for (let n = 0; n <= 80; n += 1) { const a = 0.5 * Math.cos((n / 80) * Math.PI * 4); await p.touch('touchMove', hx + R * Math.sin(a), hy - R * Math.cos(a)); await sleep(14); }
    await p.touch('touchEnd');
    await sleep(700);
    await p.touch('touchStart', hx, hy);
    await sleep(70);
    await p.touch('touchEnd');
    await until(async () => (await p.say.near()) === 'open');
    await sleep(900);
    await p.cdp.send('Page.stopScreencast');
    const took = (Date.now() - began) / 1000;
    ok('under half a minute', took < 30, `${took.toFixed(1)} s, ${frames.length} frames`);
    // Put together by the browser itself (the fleet's computers have no ffmpeg), at the pace it was seen.
    await p.context.close();
    const studio = await browser.newPage();
    await studio.setContent('<canvas></canvas>');
    await studio.evaluate(() => { window.__in = []; });
    for (let n = 0; n < frames.length; n += 40) await studio.evaluate((some) => { window.__in.push(...some); }, frames.slice(n, n + 40));
    const film = await studio.evaluate(async () => {
      const shots = await Promise.all(window.__in.map(async ({ at, data }) => ({ at, image: await createImageBitmap(await (await fetch(`data:image/jpeg;base64,${data}`)).blob()) })));
      const canvas = document.querySelector('canvas');
      [canvas.width, canvas.height] = [shots[0].image.width & ~1, shots[0].image.height & ~1];
      const pen = canvas.getContext('2d');
      pen.drawImage(shots[0].image, 0, 0);
      const type = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9'].find((each) => MediaRecorder.isTypeSupported(each));
      const maker = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 5_000_000 });
      const parts = [];
      maker.ondataavailable = (event) => parts.push(event.data);
      const ended = new Promise((done) => { maker.onstop = done; });
      maker.start();
      const from = performance.now();
      for (const { at, image } of shots) {
        const wait = (at - shots[0].at) * 1000 - (performance.now() - from);
        if (wait > 0) await new Promise((done) => setTimeout(done, wait));
        pen.drawImage(image, 0, 0);
      }
      await new Promise((done) => setTimeout(done, 300));
      maker.stop();
      await ended;
      const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
      let text = '';
      for (let n = 0; n < bytes.length; n += 32768) text += String.fromCharCode(...bytes.subarray(n, n + 32768));
      return { type, data: btoa(text) };
    });
    const file = join(SHOTS, `SKY-${THEME}.${film.type.startsWith('video/mp4') ? 'mp4' : 'webm'}`);
    writeFileSync(file, Buffer.from(film.data, 'base64'));
    ok('the film is made', film.data.length > 100000, `${film.type}, ${Math.round(film.data.length * 0.75 / 1024)} KB`);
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
    ok('the run came to its end', false, String(error.message).split('\n').slice(0, 24).join(' '));
  }
  ok('no page errors', errors.length === 0, `${errors.length}`);
  await sheetOf(browser).catch((error) => console.log(`no sheet: ${error.message}`));
  await browser.close();
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
