// THE GROUND IN A REAL BROWSER, filmed: CYCLICAL OMEGA at 1920 x 1080, DOT SIZE 4, one world of each kind asked for: (a) down from orbit, (b) a slow drag low
// over the land, (c) standing still while the clouds pass. The browser's own frames (CDP screencast), put together by ffmpeg.
//   ONLY IN A THROWAWAY COPY (it makes NEXT fly to a world of the kind wanted, and nothing else): copy the tree, then in the copy
//   node Temp/run-mock-drive.cjs Temp/terrain-readable/drive-real.cjs --kinds ice,temperate,desert,airless --out /somewhere
// It borrows scripts/drive-omega-journey.cjs's way in (its 'ground' journey up to the galaxy).
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
if (!fs.existsSync('.throwaway')) throw new Error('only in a throwaway copy (it writes to keys.ts): make a file called .throwaway in it');
const K = 'app/lib/backdrops/starfieldplus/keys.ts';
let k = fs.readFileSync(K, 'utf8').replace(/\r\n/g, '\n');
if (!k.includes('__want')) {
  const at = "      if (k >= 0) goTo(state, k, values);\n      return;\n    }\n    case 'big'";
  if (k.split(at).length !== 2) throw new Error('keys.ts: NEXT');
  k = k.replace(at, () => `      const wanted = (globalThis as Record<string, unknown>).__want as string | undefined;
      for (let n = 0; wanted !== undefined && n < state.systems.length; n += 1) {
        if (state.sb.how[n] !== WHOLE) continue;
        for (const b of bodiesOf(state.systems)[n].bodies) {
          if (b.moon !== -1 || b.kind === 'gas' || b.kind === 'anomaly') continue;
          if (terrainWorld({ ...state.terrain, sliced: false }, state.systems, n, b.planet)?.kind !== wanted) continue;
          goTo(state, n, values, b.planet);
          return;
        }
      }
${at}`).replace("from './terrain';", "from './terrain';\nimport { bodiesOf } from './layers';\nimport { terrainWorld } from './terrain';");
  fs.writeFileSync(K, k);
}
// (Half way through a cycle, its galaxies alight, whatever the hour: the clock moved on at its source, for the page, the sky's thread and the drive's own copy alike.)
const S = 'app/lib/backdrops/cyclical/sim.ts';
const sim = fs.readFileSync(S, 'utf8').replace(/now: \(\): number => Date\.now\(\)( \+ -?\d+)?,/, () => {
  spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', 'app/lib/backdrops/cyclical/cycle.ts', '--outDir', 'Temp/real-cycle-out', '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck'], { stdio: 'inherit' });
  const C = require(path.resolve('Temp/real-cycle-out/cycle.js'));
  return `now: (): number => Date.now() + ${Math.round(C.CYCLE_EPOCH + (C.cycleAt(Date.now(), 60).n + 1.42) * 3600000 - Date.now())},`;
});
fs.writeFileSync(S, sim);
let t = fs.readFileSync('scripts/drive-omega-journey.cjs', 'utf8').replace(/\r\n/g, '\n');
const swap = (a, b) => { if (t.split(a).length !== 2) throw new Error(`x${t.split(a).length - 1}: ${a.slice(0, 70)}`); t = t.replace(a, () => b); };
t = t.replace(/const clockBy = .*;\nS\.CYCLICAL_CLOCK\.now = .*;/, () => 'const clockBy = 0;');
if (!t.includes('const clockBy = 0;')) throw new Error('the clock');
swap('const CELL = 3;', 'const CELL = 4;');
// (HOME need not be on the screen: any spiral alight will do.)
swap("cosmos.find(what === 'ground' ? 'home' : what)", "cosmos.find('spiral')");
const from = t.indexOf('  const grounds = async () => {');
const to = t.indexOf('  try {\n    await stop(');
t = `${t.slice(0, from)}  const grounds = async () => {
    const OUT = ${JSON.stringify(path.resolve(opt('out', 'Temp/terrain-readable/real')))};
    fs.mkdirSync(OUT, { recursive: true });
    const cdp = await context.newCDPSession(page);
    const film = async (name, act) => {
      const dir = path.join(OUT, name);
      fs.rmSync(dir, { recursive: true, force: true });
      fs.mkdirSync(dir, { recursive: true });
      const times = [];
      const take = ({ data, metadata, sessionId }) => { fs.writeFileSync(path.join(dir, times.length + '.jpg'), Buffer.from(data, 'base64')); times.push(metadata.timestamp); cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); };
      cdp.on('Page.screencastFrame', take);
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, everyNthFrame: 1 });
      await act();
      await cdp.send('Page.stopScreencast');
      cdp.off('Page.screencastFrame', take);
      let list = '';
      for (let n = 0; n < times.length; n += 1) list += "file '" + n + ".jpg'\\nduration " + Math.max(0.001, (times[n + 1] ?? times[n] + 0.03) - times[n]).toFixed(4) + '\\n';
      fs.writeFileSync(path.join(dir, 'list.txt'), list);
      require('node:child_process').spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-i', path.join(dir, 'list.txt'), '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(OUT, name + '.mp4')], { stdio: 'inherit' });
      console.log('      film', name, times.length, 'pictures in', (times[times.length - 1] - times[0]).toFixed(1), 's');
      fs.rmSync(dir, { recursive: true, force: true });
    };
    for (const want of KINDS_HERE) {
      for (const worker of page.workers()) await worker.evaluate((w) => { globalThis.__want = w; }, want).catch(() => {});
      await key('next');
      let s = null;
      for (let n = 0; n < 40 && s?.kind !== want; n += 1) { await sleep(500); s = await seen(); }
      console.log('    ' + want + ':', JSON.stringify({ kind: s?.kind, day: s?.day, away: s?.away }));
      if (s?.kind !== want) continue;
      await sleep(2500);
      await film(want + '-a-down', async () => {
        for (let n = 0; n < 90; n += 1) { s = await seen(); if (s.away !== null && s.away < 1.014) break; await roll(true); await sleep(150); }
        await sleep(1000);
      });
      await film(want + '-b-drag', async () => {
        await page.mouse.move(960, 600);
        await page.mouse.down();
        for (let n = 1; n <= 110; n += 1) { await page.mouse.move(960 + n, 600 + n * 2.6); await sleep(40); }
        await page.mouse.up();
        await sleep(600);
      });
      for (let n = 0; n < 5; n += 1) { await roll(false); await sleep(150); }
      await sleep(1200);
      await film(want + '-c-still', () => sleep(6000));
      await page.screenshot({ path: path.join(OUT, want + '.png') });
      for (let n = 0; n < 90 && (await seen()).away !== null; n += 1) { await roll(false); await sleep(80); }
      await sleep(1000);
    }
  };

${t.slice(to)}`;
// (A visit of its own for each kind: a world's card, once opened by the drag, stands in the way of the next one's key.)
let bad = 0;
for (const kind of opt('kinds', 'ice,temperate,desert,airless').split(',')) {
  fs.writeFileSync('scripts/drive-real-made.cjs', t.replace('KINDS_HERE', JSON.stringify([kind])));
  bad += spawnSync(process.execPath, ['scripts/drive-real-made.cjs', '--only', 'ground', '--base', opt('base', '')], { stdio: 'inherit' }).status === 0 ? 0 : 1;
}
process.exit(bad === 0 ? 0 : 1);
