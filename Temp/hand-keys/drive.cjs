// The real page (Temp/fly-the-land/page.cjs), a real mouse and keyboard: a look at each step.  node Temp/hand-keys/drive.cjs [--base http://localhost:PORT] [--rolls 21]     into Temp/hand-keys/out/drive/
const fs = require('node:fs'), path = require('node:path'), { open } = require('../fly-the-land/page.cjs'), OUT = path.join(__dirname, 'out/drive'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const t0 = Date.now(), at = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`, P = await open({ base: opt('base'), wide: 1280, tall: 720 }), line = () => P.page.evaluate(() => document.querySelector('[data-land-hand]')?.innerText.replace(/\s+/g, ' ') ?? null), go = async (n) => { for (let k = 0; k < n; k += 1) await P.next(); };
  const shot = async (n) => { await P.page.screenshot({ path: path.join(OUT, `${n}.png`) }); console.log(at(), n, '|', await line(), '|', (await P.words())?.match(/[\d.]+ K?M UP/)?.[0]); };
  for (let k = 0; k < 900; k += 1) { await P.next(); const w = (await P.words()) ?? ''; if (w.includes('TODAY')) throw new Error(w); if (w.startsWith('THE NEW GROUND') && !w.includes('COMING')) break; } console.log(at(), 'there'); await go(14); await shot('0-orbit');
  for (let r = 0; r < +opt('rolls', 20); r += 1) { await P.page.mouse.wheel(0, -100); await go(4); } await shot('1-flying'); await go(45); await shot('2-rest');
  await P.page.mouse.move(+opt('x', 640), +opt('y', 330)); await go(3); await shot('3-ring'); await P.page.keyboard.down('r'); await go(6); await shot('4-rising'); await go(14); await P.page.keyboard.up('r'); await go(4); await shot('5-rock');
  await P.page.keyboard.down('f'); for (const k of [1, 2, 3, 4]) { await go(25); await shot(`6-time-${k}`); } await P.page.keyboard.up('f'); await go(8); await shot('7-after');
  await P.page.keyboard.press('u'); await go(40); await shot('8-back'); console.log(JSON.stringify(await P.page.evaluate(() => window.__sky.failed)), P.wrong.slice(0, 4), P.threads.length); await P.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
