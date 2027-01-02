#!/usr/bin/env node
/**
 * THE DEVICE, 40 seconds of it, from the page itself in a real browser (the built site on mock data: the live page's own code). The three keys are pressed, and what the screen shows is caught as it is drawn; then the
 * browser puts it together, each part at the pace said in CUT. While the universe ends the page's own SHOW view has its windows and keys put away, and brings them back at the last. Nothing is drawn over it.
 *
 *   node Temp/run-mock-drive.cjs scripts/film-omega-device.cjs --built --out Temp/shots/device.mp4 [--card: on a computer with a graphics card] [--detail high]
 */
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), OUT = opt('--out', 'Temp/shots/device.mp4'), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
setTimeout(() => { console.error('stopped at its 12-minute limit'); process.exit(3); }, 12 * 60_000).unref();
/** Universe 3950, two fifths through a cycle of ten minutes. */
const MOMENT = Date.UTC(2026, 11, 5) + 3950.4 * 600_000;
const [W, H] = [1920, 1080];
/** Seconds after the key that runs it on (`device-store.ts` PARTS: 12 to the end, 15 of black, 16 of the opening, 12 to the suns), and how long each part is in the film. */
const CUT = [[-4, 0.6, 3], [0.6, 12, 5], [12, 27, 12], [27, 43, 12], [43, 53, 4], [53, 57.5, 4]];
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: [...(process.argv.includes('--card') ? ['--use-angle=d3d11', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), by = MOMENT - Date.now(), late = `;{ const real = Date.now.bind(Date); Date.now = () => real() + ${by}; }\n`;
  await context.addInitScript(`${late}localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: '${opt('--detail', 'medium')}', cell: 4, colours: 'true' })); localStorage.setItem('debaser.site.theme.v3', 'signal');`);
  await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => { const answer = await route.fetch(); await route.fulfill({ response: answer, body: `;if (typeof document === 'undefined' && !self.__late) { self.__late = true; ${late} }\n${await answer.text()}` }); });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  await page.goto(`${BASE}/forum?device=1`, { waitUntil: 'load', timeout: 120_000 });
  await page.waitForSelector('[data-device-shelf]', { timeout: 60_000 });
  await sleep(6000);
  const press = (key) => page.evaluate((name) => document.querySelector(`[data-sandbox-key="${name}"]`).click(), key);
  await press('device-find');
  await sleep(7000);
  await press('device-seal');
  await sleep(1500);
  const frames = [];
  const cdp = await context.newCDPSession(page);
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => { frames.push({ at: metadata.timestamp, data }); void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  await sleep(4500);
  await press('device-outlast');
  // (By the browser's own clock, which stamps the pictures: a busy page may take a while to hear the key.)
  const zero = Date.now() / 1000;
  const show = () => page.evaluate(() => document.querySelector('[data-omega-show-key]').click());
  await sleep(600);
  await show();
  await sleep(53_000);
  await show();
  await sleep(4_500);
  await cdp.send('Page.stopScreencast');
  const word = await page.evaluate(() => `${document.querySelector('[data-device-years]')?.textContent} | ${document.querySelector('[data-device-ends]')?.textContent}`);
  console.log(`caught ${frames.length} pictures, ${(frames.length / (frames[frames.length - 1].at - frames[0].at)).toFixed(1)} a second; at the end: ${word}`);
  // Put together by another page of the same browser: each picture when its moment comes.
  const film = await (await browser.newContext()).newPage();
  await film.setContent(`<canvas width="${W}" height="${H}"></canvas>`);
  const starts = CUT.reduce((all, [, , long]) => [...all, all[all.length - 1] + long], [0]);
  const when = (t) => { const k = CUT.findIndex(([from, to]) => t >= from && t < to); if (k < 0) return null; const [from, to, long] = CUT[k]; return starts[k] + ((t - from) / (to - from)) * long; };
  // (The last one of each thirtieth of a second of the film: no more are ever seen.)
  const shown = frames.map(({ at, data }) => ({ at: when(at - zero), data })).filter((one) => one.at !== null).filter((one, k, all) => k + 1 === all.length || Math.floor(all[k + 1].at * 30) !== Math.floor(one.at * 30));
  for (let k = 0; k < shown.length; k += 40) await film.evaluate(async (part) => { window.all ??= []; for (const one of part) window.all.push({ at: one.at, blob: await (await fetch(`data:image/jpeg;base64,${one.data}`)).blob() }); }, shown.slice(k, k + 40));
  const made = await film.evaluate(async (seconds) => {
    const canvas = document.querySelector('canvas'), pen = canvas.getContext('2d');
    const type = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9'].find((one) => MediaRecorder.isTypeSupported(one));
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 9_000_000 }), parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    // (Unpacked a second or two before its moment and let go after it: all at once they are sixteen gigabytes.)
    const open = async (k) => { const one = window.all[k]; if (one !== undefined) one.image ??= await createImageBitmap(one.blob); };
    for (let k = 0; k < 60; k += 1) await open(k);
    pen.drawImage(window.all[0].image, 0, 0);
    recorder.start();
    const from = performance.now();
    await new Promise((done) => { let k = 0, next = 60; const draw = () => { const t = (performance.now() - from) / 1000; while (k + 1 < window.all.length && window.all[k + 1].at <= t && window.all[k + 1].image) { window.all[k].image.close(); k += 1; } while (next < k + 60 && next < window.all.length) { void open(next); next += 1; } pen.drawImage(window.all[k].image, 0, 0); if (t < seconds) requestAnimationFrame(draw); else done(); }; draw(); });
    const ended = new Promise((done) => (recorder.onstop = done));
    recorder.stop();
    await ended;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 32_768) text += String.fromCharCode(...bytes.subarray(i, i + 32_768));
    return { type, data: btoa(text) };
  }, starts[starts.length - 1]);
  const file = made.type.startsWith('video/mp4') ? OUT : OUT.replace(/\.mp4$/, '.webm');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(made.data, 'base64'));
  // And a picture of each part, to be looked at.
  for (const [name, t] of [['a-protected', -2], ['b-to-the-end', 9], ['c-black', 20], ['d-opening', 31], ['e-soup', 39], ['f-next-suns', 54]]) { const one = frames.reduce((best, each) => (Math.abs(each.at - zero - t) < Math.abs(best.at - zero - t) ? each : best)); fs.writeFileSync(path.join(path.dirname(file), `film-${name}.jpg`), Buffer.from(one.data, 'base64')); }
  console.log(`${file}: ${(fs.statSync(file).size / 1e6).toFixed(1)} MB, ${starts[starts.length - 1]} seconds, ${made.type}`);
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
