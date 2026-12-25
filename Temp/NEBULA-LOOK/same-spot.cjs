// WHOSE IS IT: one page, one held moment, one place; the clouds off, on, and off again, with nothing else changed. The first and the last show what moves by itself.
//   node Temp/NEBULA-LOOK/same-spot.cjs <folder> --cycle 463 [--from 1050,570]          a mock dev server and a real browser (GitHub's computers: node scripts/fleet.cjs)
// In at the place of the map by the wheel, as a visitor goes; then so many notches on; at each stop three pictures, and how many cells are DARKER THAN THE PAGE (nothing in a sky may be but a hole).
const fs = require('node:fs'), path = require('node:path');
// (The switch handed out, in the script the browser gets: this copy of the tool only.)
const tool = path.join(__dirname, '..', 'look-at-it', 'omega.cjs'), mine = path.join(__dirname, '..', 'look-at-it', 'omega-switch.cjs');
let text = fs.readFileSync(tool, 'utf8').replace(/\r\n/g, '\n');
const at = "  if (process.argv.includes('--white'))";
if (text.split(at).length !== 2) throw new Error('omega.cjs has moved');
text = text.replace(at, () => `  swap(/const NEBULAE = \\{/, () => 'const NEBULAE = globalThis.__nebulae = {');\n  swap(/const NEBULAE_SEEN = \\{/, () => 'const NEBULAE_SEEN = globalThis.__nebulaeSeen = {');\n${at}`);
if (process.env.FLEET === '1') text = text.replace("require('playwright')", "require('playwright-core')").replace('chromium.launch({ args', "chromium.launch({ executablePath: '/usr/bin/google-chrome', args");
fs.writeFileSync(mine, text);
const { open, sleep } = require(mine);
const out = process.argv[2], [x, y] = (process.argv.includes('--from') ? process.argv[process.argv.indexOf('--from') + 1] : '1050,570').split(',').map(Number);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const sky = await open({ at: 0.4, minutes: 60, theme: '' });
  try {
    const had = await sky.ask(() => globalThis.__nebulae !== undefined);
    if (!had) throw new Error('the switch was not found in the page: this proves nothing');
    await sleep(4000);
    await sky.page.mouse.move(x, y);
    for (let n = 0; n < 120 && (await sky.see()).rung !== 'galaxy'; n += 1) { await sky.wheel(true); await sleep(120); }
    const s = await sky.see();
    if (s.rung !== 'galaxy') throw new Error('no galaxy there');
    console.log('SPOT in:', JSON.stringify({ dot: s.dot, seed: s.seed, stage: s.stage }), JSON.stringify(await sky.words()));
    /** How many cells are darker than the page, and by how much on the whole. */
    const dark = () => sky.ask(() => { const { pixels, env } = globalThis.__look; const g = env.ground >>> 0; const of = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255); let [n, black] = [0, 0]; for (const c of pixels) if (c !== 0 && of(c) < of(g) - 3) { n += 1; if (of(c) < 3) black += 1; } return { darker: n, black, page: g.toString(16) }; });
    for (const [stop, notches] of [['1', 0], ['2', 25], ['3', 6], ['4', 6]]) {
      for (let n = 0; n < notches; n += 1) { await sky.wheel(true); await sleep(150); }
      await sky.ask(() => void (globalThis.__nebulae.on = true));
      await sleep(9000);
      await sky.hold(true);
      const said = [];
      for (const [name, on, wait] of [['a-off', false, 5000], ['b-on', true, 32_000], ['c-off', false, 5000]]) {
        await sky.ask((v) => void (globalThis.__nebulae.on = v), on);
        await sleep(wait);
        await sky.page.screenshot({ path: path.join(out, `spot-${stop}-${name}.png`) });
        const seen = await sky.ask(() => ({ ...globalThis.__nebulaeSeen }));
        said.push(`${name}: ${JSON.stringify(await dark())}${on ? ` clouds ${seen.clouds} drawn ${seen.drawn} waited ${seen.waited} less ${seen.less} why ${seen.why || 'nothing'}` : ''}`);
      }
      const where = await sky.see();
      console.log(`SPOT ${stop}: system ${where.system} zoom ${where.zoom} | ${said.join(' | ')}`);
      await sky.hold(false);
    }
    console.log('SPOT errors', JSON.stringify(sky.errors));
  } finally { await sky.close(); }
})().then(() => process.exit(0), (e) => { console.log(`RED ${e.stack}`); process.exit(1); });
