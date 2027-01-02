/**
 * WITHOUT THE ADDRESS NOTHING CHANGES: the same pages, from the commit of main this branch stands on and from this branch, on practice
 * data, dot by dot. A page that stands in more than one way on main itself (MEDIA's practice list has a live stream in it or not, by chance)
 * is photographed again on both sides, up to six times: one of ours must then be one of main's, to the dot. At GitHub (Linux), in half the pages each:
 *   node scripts/fleet.cjs GAMES-SAME --minutes 14 --single -- "node Temp/games/same.cjs 1/2" "node Temp/games/same.cjs 2/2"
 * `--plant`: this tree with one key drawn differently; it must be seen.
 */
const { execFileSync, spawn } = require('node:child_process');
const { existsSync, mkdirSync, openSync, readFileSync, writeFileSync } = require('node:fs');
const { join, resolve } = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('../../scripts/browser.cjs');

const ROOT = resolve(__dirname, '..', '..');
const MAIN = resolve(ROOT, '..', 'main-tree');
const [nth, of] = (process.argv[2] ?? '1/1').split('/').map(Number);
const PLANT = process.argv.includes('--plant');
/** [address, what is pressed there first] */
const PAGES = [
  ['/forum', null],
  ['/forum?arcade=1', null],
  ['/files', null],
  ['/media', null],
  ['/users', null],
  ['/account', null],
  ['/forum', '[data-dock-key="media"]'],
  ['/forum', '[data-dock-key="modules"]'],
  ['/forum', '[data-dock-hide]'],
  ['/forum', '[data-backdrop-key]'],
].filter((_, i) => i % of === nth - 1);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const git = (...list) => execFileSync('git', list, { cwd: ROOT, encoding: 'utf8' }).trim();

function env() {
  const own = { NEXT_FONT_GOOGLE_MOCKED_RESPONSES: join(ROOT, 'Temp', 'google-fonts.cjs'), ...process.env, NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_ANON_KEY: '', NEXT_PUBLIC_AUTH_BACKEND: 'mock' };
  for (const name of 'AQUARIUM BEATBOX BOOKS COMIC COMMS DOCS FORUM GAMES HISTORY LEAGUEBOT LETTERS LORE MEDIA MUSIC NOTIFICATIONS PROFILE_CHARACTER PROFILE RECOMMENDATIONS SEEING WATCH WEB WINDOWS'.split(' ')) own[`NEXT_PUBLIC_${name}_DATA_SOURCE`] = 'mock';
  return own;
}
async function serve(tree, port) {
  const out = openSync(join(ROOT, 'Temp', `same-${port}.log`), 'w');
  const server = spawn(process.execPath, [join(tree, 'node_modules/next/dist/bin/next'), 'dev', '-p', String(port)], { cwd: tree, env: env(), stdio: ['ignore', out, out] });
  for (let n = 0; n < 90; n += 1) {
    if (await fetch(`http://localhost:${port}/forum`).then((a) => a.ok, () => false)) return server;
    await sleep(1500);
  }
  throw new Error(`no answer on ${port}: ${readFileSync(join(ROOT, 'Temp', `same-${port}.log`), 'utf8').slice(-1500)}`);
}

(async () => {
  const from = git('merge-base', 'HEAD', 'origin/main');
  if (!existsSync(MAIN)) {
    execFileSync('git', ['worktree', 'add', '--detach', MAIN, from], { cwd: ROOT, stdio: 'ignore' });
    execFileSync('cp', ['-al', join(ROOT, 'node_modules'), join(MAIN, 'node_modules')]);
  }
  if (PLANT) {
    const file = join(ROOT, 'app/components/ArcadeWindow.tsx');
    writeFileSync(file, readFileSync(file, 'utf8').replace("'ARCADE'", "'ARCADES'"));
  }
  console.log(`main ${from.slice(0, 9)} against this tree ${git('rev-parse', '--short', 'HEAD')}, ${PAGES.length} pages`);
  const servers = await Promise.all([serve(MAIN, 3511), serve(ROOT, 3512)]);
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio'] });
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' });
  await context.clock.install({ time: new Date('2027-01-02T12:00:00Z') });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'tile');
    localStorage.setItem('debaser-companion', JSON.stringify({ computer: false, phone: false }));
  });
  await context.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
  const take = async (port, [address, press]) => {
    const page = await context.newPage();
    await page.goto(`http://localhost:${port}${address}`, { waitUntil: 'load', timeout: 180_000 });
    await page.addStyleTag({ content: 'nextjs-portal { display: none !important } * { caret-color: transparent !important }' });
    await page.waitForSelector('[data-dock][data-dock-settled]', { state: 'attached', timeout: 90_000 });
    await page.clock.runFor(3000);
    if (press !== null) await page.evaluate((key) => document.querySelector(key)?.click(), press);
    await page.mouse.move(800, 400);
    await page.clock.runFor(2500);
    await sleep(900);
    const shot = await page.screenshot({ animations: 'disabled' });
    await page.evaluate(() => localStorage.removeItem('debaser.shell.foot-hide.v1'));
    await page.close();
    return shot.toString('base64');
  };
  const judge = await browser.newPage();
  const differ = (a, b) =>
    judge.evaluate(async ([a, b]) => {
      const dots = async (one) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${one}`)).blob());
        const pen = new OffscreenCanvas(image.width, image.height).getContext('2d');
        pen.drawImage(image, 0, 0);
        return new Uint32Array(pen.getImageData(0, 0, image.width, image.height).data.buffer);
      };
      const [x, y] = await Promise.all([dots(a), dots(b)]);
      let n = Math.abs(x.length - y.length);
      for (let i = 0; i < Math.min(x.length, y.length); i += 1) if (x[i] !== y[i]) n += 1;
      return n;
    }, [a, b]);
  // (Every page is asked for once first: a development server builds it then.)
  for (const page of PAGES) await Promise.all([take(3511, page), take(3512, page)]);
  let changed = 0;
  mkdirSync(join(ROOT, 'Temp', 'shots', 'games'), { recursive: true });
  for (const [i, page] of PAGES.entries()) {
    const olds = [await take(3511, page)], own = [await take(3512, page)];
    let n = await differ(olds[0], own[0]);
    const least = n;
    while (n > 0 && olds.length < 6) {
      olds.push(await take(3511, page));
      own.push(await take(3512, page));
      for (const a of olds) for (const b of own) if (n > 0 && (a === olds.at(-1) || b === own.at(-1))) n = Math.min(n, await differ(a, b));
    }
    const right = n === 0;
    const [old, ours] = [olds[0], own[0]];
    if (!right) changed += 1;
    console.log(`  ${right ? 'ok  ' : 'BAD '} ${page[0]}${page[1] === null ? '' : ` with ${page[1]}`}: ${n} dots differ from main${olds.length === 1 ? '' : ` (the first two pictures by ${least}; ${olds.length} of each taken)`}`);
    if (!right) for (const [name, shot] of Object.entries({ main: old, ours })) writeFileSync(join(ROOT, 'Temp', 'shots', 'games', `same-${nth}-${i}-${name}.png`), Buffer.from(shot, 'base64'));
  }
  await browser.close();
  for (const server of servers) server.kill();
  const right = PLANT ? changed > 0 : changed === 0;
  console.log(PLANT ? (right ? 'CAUGHT: the key drawn differently was seen' : 'NOT CAUGHT') : changed === 0 ? 'the same' : `${changed} pages differ`);
  process.exit(right ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(2);
});
