#!/usr/bin/env node
/**
 * ROUNDS in a real browser, with real keys: it loads, stands, runs, jumps, jumps higher when held, and keeps the game's
 * clock. At GitHub:
 *   node scripts/fleet.cjs rounds --os windows --keep Temp/shots/rounds -- "node Temp/run-mock-drive.cjs scripts/drive-rounds.cjs"
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
if (at < 0) { console.error('drive-rounds: run it as `node Temp/run-mock-drive.cjs scripts/drive-rounds.cjs`'); process.exit(2); }
const BASE = process.argv[at + 1];
const OUT = 'Temp/shots/rounds';
setTimeout(() => { console.error('drive-rounds: stopped at its 4-minute limit'); process.exit(3); }, 4 * 60_000).unref();

(async () => {
  mkdirSync(OUT, { recursive: true });
  const wrong = [];
  const ask = (what, holds) => { if (!holds) wrong.push(what); console.log(`${holds ? 'ok   ' : 'WRONG'} ${what}`); };
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (error) => wrong.push(`page error: ${error}`));
  const asked = [];
  page.on('request', (request) => { if (/\/rounds\/.*\.(js|css|wasm|ogg)/.test(request.url())) asked.push(request.url().replace(/^.*\/rounds\//, '')); });
  page.on('console', (line) => { if (line.text().startsWith('ROUNDS')) console.log(line.text()); });
  page.on('response', (answer) => { if (answer.status() >= 400) wrong.push(`${answer.status()} ${answer.url()}`); });
  const loaded = await page.goto(`${BASE}/arcade/rounds`, { timeout: 120_000 });
  ask('search engines are told to stay out', /noindex/.test(loaded.headers()['x-robots-tag'] ?? ''));
  // The game's own look first: that it can be drawn, and that it is no empty picture. Here a processor does the graphics
  // card's work, too slowly to play by: the rest is done in plain shapes.
  await page.waitForFunction(() => globalThis.ROUNDS, null, { timeout: 60_000 });
  ask('the look of the game is drawn', (await page.evaluate(() => globalThis.ROUNDS.drawn)) === 'look');
  await page.waitForTimeout(6000);
  const first = await page.screenshot({ path: `${OUT}/0-look.png` });
  ask('nothing is heard before the first key', await page.evaluate(() => !globalThis.ROUNDS.sound.told().awake));
  ask(`something is to be seen: ${first.length} bytes`, first.length > 60_000);
  await page.click('#full');
  await page.waitForTimeout(6000);
  ask('the mouse at rest chooses nothing', (await page.evaluate(() => globalThis.ROUNDS.look().chosen)) === 0);
  await page.screenshot({ path: `${OUT}/0-choosing.png` });
  const shown = await page.evaluate(() => [...document.querySelectorAll('.card img')].filter((one) => one.complete && one.naturalWidth).length);
  ask(`the cards have their pictures: ${shown}`, shown === 5);
  await page.goto(`${BASE}/arcade/rounds?plain`, { timeout: 120_000 });
  await page.waitForFunction(() => globalThis.ROUNDS, null, { timeout: 30_000 });
  await page.evaluate(() => {
    const { look: seen } = globalThis.ROUNDS;
    globalThis.body = (i = 0) => { const s = seen().player(i); return { up: s[0], x: s[1], y: s[2], health: s[4], bullets: s[17], blocking: s[19], points: s[21] }; };
    // The highest and the furthest it gets, looked at on every frame.
    globalThis.highest = -99;
    const look = () => { globalThis.highest = Math.max(globalThis.highest, globalThis.body().y); requestAnimationFrame(look); };
    look();
  });
  const body = () => page.evaluate(() => globalThis.body());
  await page.waitForTimeout(1500);
  const stood = await body();
  ask(`it stands: ${JSON.stringify(stood)}`, stood.up === 1 && stood.health === 1);
  await page.screenshot({ path: `${OUT}/1-stands.png` });

  await page.keyboard.down('d');
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/2-runs.png` });
  await page.keyboard.up('d');
  const ran = await body();
  ask(`D runs to the right: ${stood.x.toFixed(2)} to ${ran.x.toFixed(2)}`, ran.x > stood.x + 0.5);

  /** How high a jump goes from where it stands now. */
  const jump = async (hold) => {
    await page.keyboard.press('r');
    await page.waitForTimeout(1200);
    const from = (await body()).y;
    await page.evaluate(() => { globalThis.highest = -99; });
    await page.keyboard.press('Space', { delay: hold });
    await page.waitForTimeout(1000);
    return (await page.evaluate(() => globalThis.highest)) - from;
  };
  const [tap, held] = [await jump(0), await jump(600)];
  ask(`a tap jumps ${tap.toFixed(2)}, held ${held.toFixed(2)}`, tap > 2.8 && held > 5 && held < 6.2 && held > tap + 1);

  await page.keyboard.press('n');
  await page.waitForTimeout(600);
  ask('N goes to the next map', (await page.evaluate(() => globalThis.ROUNDS.look().map)) === 1);
  await page.screenshot({ path: `${OUT}/3-next-map.png` });

  // Two players: the second has no gamepad, so stands still. Shot at from above its head's height, aimed by the mouse.
  const other = () => page.evaluate(() => globalThis.body(1));
  const onScreen = ({ x, y }) => [640 + x * 18, 360 - y * 18];
  await page.screenshot({ path: `${OUT}/3-menu.png` });
  await page.click('#full');
  // Both choose a card first, one after the other: the first with the keys, the second (no gamepad) with the mouse.
  const choice = () => page.evaluate(() => { const s = globalThis.ROUNDS.look(); return { who: s.picker, chosen: s.chosen, shown: [...document.querySelectorAll('.card h3')].map((one) => one.textContent) }; });
  await page.waitForTimeout(1200);
  await page.keyboard.press('d', { delay: 60 });
  await page.waitForTimeout(150);
  const before = await choice();
  ask(`five cards for the first player, D goes to the second: ${JSON.stringify(before)}`, before.who === 0 && before.chosen === 1 && before.shown.length === 5);
  await page.screenshot({ path: `${OUT}/3-cards.png` });
  await page.keyboard.press('Space', { delay: 60 });
  await page.waitForTimeout(2400);
  await page.mouse.move(640 + 27 * 18, 360);
  await page.waitForTimeout(400);
  const second = await choice();
  ask(`the mouse goes to the last one for the second player: ${second.who} ${second.chosen}`, second.who === 1 && second.chosen === 4);
  await page.mouse.down();
  await page.waitForTimeout(60);
  await page.mouse.up();
  await page.waitForTimeout(3200);
  const taken = await page.evaluate(() => [...document.querySelectorAll('#score .bar')].map((one) => [...one.children].map((card) => card.dataset.name).join(', ')));
  ask(`each has the card they took: ${taken}`, taken[0] === before.shown[1] && taken[1] === second.shown[4]);
  const target = await other();
  ask(`the button brings a second player: ${JSON.stringify(target)}`, target.up === 1 && target.health === 1);
  const full = await body();
  await page.mouse.move(...onScreen({ x: full.x, y: full.y + 9 }));
  await page.waitForTimeout(100);
  await page.mouse.down();
  await page.waitForTimeout(60);
  await page.screenshot({ path: `${OUT}/4-shoots.png` });
  await page.mouse.up();
  const shot = await body();
  // (How many bullets a shot takes is up to the card.)
  ask(`a click shoots: ${full.bullets} bullets, then ${shot.bullets}`, shot.bullets < full.bullets);
  await page.mouse.down({ button: 'right' });
  await page.waitForTimeout(100);
  const shield = (await body()).blocking;
  await page.screenshot({ path: `${OUT}/5-blocks.png` });
  await page.mouse.up({ button: 'right' });
  const heard = await page.evaluate(() => globalThis.ROUNDS.sound.told());
  ask(`it is heard: ${heard.played.join(' ')}`, heard.ready && !heard.quiet && ['shot', 'jump', 'land'].every((name) => heard.played.includes(name)));
  ask('the right button blocks', shield === 1);

  // A map that moves: platforms that go by themselves, and one that carries a player; then a bridge on ropes.
  const moving = (map) => page.evaluate((to) => {
    const { game, look } = globalThis.ROUNDS;
    // (Two, as the page counts now.)
    game.start(to, 5, 2, 0);
    const seen = look();
    return { things: seen.things, ropes: seen.ropes, at: [...seen.thing(0)].map((n) => Math.round(n * 100) / 100) };
  }, map);
  const platforms = await moving(46);
  // (By how far it goes and not by the clock: a slow computer plays slower. It has 18 to go.)
  await page.waitForFunction((from) => Math.abs(globalThis.ROUNDS.look().thing(0)[2] - from) > 5, platforms.at[2], { timeout: 30_000 }).catch(() => {});
  const later = await page.evaluate(() => { const s = globalThis.ROUNDS.look(); return [...s.thing(0)].map((n) => Math.round(n * 100) / 100); });
  ask(`platforms move: ${platforms.things}, the first from ${platforms.at[2]} to ${later[2]}`, platforms.things === 15 && Math.abs(later[2] - platforms.at[2]) > 5);
  await page.screenshot({ path: `${OUT}/6-platforms.png` });
  const bridge = await moving(30);
  await page.waitForTimeout(2500);
  ask(`a bridge hangs: ${JSON.stringify(bridge)}`, bridge.things > 40 && bridge.ropes > 40);
  await page.screenshot({ path: `${OUT}/7-bridge.png` });
  // An old script with a new game reads it wrongly (2 January 2027): each is asked for by its version.
  ask(`every file is asked for by its version: ${[...new Set(asked)].join(' ')}`, asked.length >= 9 && asked.every((name) => /\?v=\w+$/.test(name)));
  // The game's memory grows while the page is asking for something: what the page held of it is gone then. (It stood still
  // so on 2 January 2027, in a game between two browsers.) Grown here forty times, each time an answer is being read.
  const growing = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  growing.on('pageerror', (error) => wrong.push(`memory that grows: ${error}`));
  await growing.addInitScript(() => {
    const { instantiate } = WebAssembly;
    globalThis.grown = 0;
    WebAssembly.instantiate = async (...given) => {
      const made = await instantiate.apply(WebAssembly, given), real = made.instance.exports, game = { ...real };
      for (const name of ['picture', 'owned', 'packet', 'ground', 'rounds', 'marks', 'noted']) if (real[name]) game[name] = (...told) => { const answer = real[name](...told); if (globalThis.grown < 40) { real.memory.grow(1); globalThis.grown += 1; } return answer; };
      return { module: made.module, instance: { exports: game } };
    };
  });
  await growing.goto(`${BASE}/arcade/rounds?plain`, { timeout: 120_000 });
  await growing.waitForTimeout(4000);
  const through = await growing.evaluate(() => ({ grown: globalThis.grown, up: globalThis.ROUNDS?.look().player(0)[0], says: document.getElementById('says').textContent }));
  ask(`it plays on while its memory grows: ${JSON.stringify(through)}`, through.grown === 40 && through.up === 1 && through.says === '');
  await browser.close();
  if (wrong.length) { console.error(`drive-rounds: ${wrong.length} WRONG\n${wrong.join('\n')}`); process.exit(1); }
  console.log('drive-rounds: all as it should be');
})().catch((error) => { console.error(error); process.exit(1); });
