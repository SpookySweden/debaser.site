/** The fault under broken cloud on the page's own way: CYCLICAL OMEGA itself played (no bench), its sky flown to a world and down to its ground; cells of ground between clouds, and those with a tone their block had not made
 *  ready. The code as it was at <commit>, then as it is here. node Temp/pale-ice/on-the-page.cjs <commit> */
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { execFileSync, spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'); const LINE = 'pixels[i + x] = TONE_INK[tv < 0 ? 0 : tv >= most ? most : tv | 0];'; const MANY = 8;
if (process.argv[2] === '--play') {
  const S = require('../SPLIT-OMEGA/same-sky.cjs'); const L = S.loader(process.argv[3]); const nth = Number(process.argv[4]);
  const p = S.omega(L, {}); const g = p.sky(); const all = L.of('starfieldplus/layers.ts').bodiesOf(g.systems).flatMap((s, k) => s.bodies.filter((b) => b.kind === 'rocky' && b.moon === -1 && b.air > 0).map((b) => [k, b.planet])); const [k, planet] = all[Math.floor(((nth + 0.5) * all.length) / 8)];
  globalThis.READY = [0, 0]; S.SIM(L).goTo(g, k, p.gv(), planet); p.run(330, 30); const far = globalThis.READY.slice(); S.down(p, 40); const at = S.SIM(L).terrainAway(g); process.stdout.write(`\n@${JSON.stringify({ k, planet, far, all: globalThis.READY, at })}`); process.exit(0);
}
const base = process.argv[2]; try { execFileSync('git', ['cat-file', '-e', `${base}^{commit}`], { cwd: ROOT, stdio: 'ignore' }); } catch { execFileSync('git', ['fetch', '-q', '--depth', '1', 'origin', base], { cwd: ROOT }); }
for (const [what, from] of [[`as it was (${base.slice(0, 9)})`, base], ['as it is here', null]]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-')); if (from !== null) { execFileSync('git', ['archive', '-o', path.join(dir, 'a.tar'), from, 'app/lib'], { cwd: ROOT }); execFileSync('tar', ['-xf', 'a.tar'], { cwd: dir }); } else fs.cpSync(path.join(ROOT, 'app/lib'), path.join(dir, 'app/lib'), { recursive: true });
  const f = path.join(dir, 'app/lib/backdrops/starfieldplus/terrain/globe.ts'); const t = fs.readFileSync(f, 'utf8'); if (t.split(LINE).length !== 2) throw new Error('the line'); fs.writeFileSync(f, t.replace(LINE, () => `{ const q = tv < 0 ? 0 : tv >= most ? most : tv | 0; const S = (globalThis as unknown as { READY?: number[] }).READY; if (S !== undefined && !warming) { S[0] += 1; if (q < toneLow || q > toneHigh) S[1] += 1; } } ${LINE}`));
  let all = 0, bad = 0; for (let n = 0; n < MANY; n += 1) { const r = spawnSync(process.execPath, [__filename, '--play', dir, n], { encoding: 'utf8', maxBuffer: 1e8 }); const said = /@(\{.*\})/.exec(r.stdout ?? ''); if (said === null) { console.log(`${n}: ${(r.stderr || r.stdout).slice(-300)}`); continue; } const j = JSON.parse(said[1]); all += j.all[0]; bad += j.all[1]; console.log(`${what}: s${j.k}p${j.planet}: ${j.all[1]} of ${j.all[0]} cells between clouds have a colour left over (arriving ${j.far[1]} of ${j.far[0]}; last at ${j.at} radii)`); }
  console.log(`${what}: together ${bad} of ${all}`);
}
