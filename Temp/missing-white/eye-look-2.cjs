// EYE WORLDS, one look in a real browser. ONLY IN A THROWAWAY COPY (GitHub's computers): it makes NEXT fly to an EYE world, and a
// drive from drive-starfieldplus.cjs's TERRAIN ON OMEGA that keeps a picture at every step down. What is drawn is not touched.
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');

if (process.env.GITHUB_ACTIONS !== 'true' && process.env.EYE_DRY !== '1') throw new Error('only in a throwaway copy');
const swap = (t, a, b) => {
  if (t.split(a).length !== 2) throw new Error(`x${t.split(a).length - 1}: ${a.slice(0, 80)}`);
  return t.replace(a, () => b);
};
const K = 'app/lib/backdrops/starfieldplus/keys.ts';
let k = fs.readFileSync(K, 'utf8').replace(/\r\n/g, '\n');
k = swap(k, "import { novaInGas } from './draw-gas';", "import { novaInGas } from './draw-gas';\nimport { bodiesOf } from './layers';\nimport { isEyeBody } from './terrain';");
k = swap(k, 'const full = (n: number): boolean => state.sb.how[n] === WHOLE && state.systems[n].planets.length > 0;', 'const full = (n: number): boolean => state.sb.how[n] === WHOLE && bodiesOf(state.systems)[n].bodies.some((b) => isEyeBody(b));');
k = swap(k, "      if (k >= 0) goTo(state, k, values);\n      return;\n    }\n    case 'big'", "      if (k >= 0) goTo(state, k, values, bodiesOf(state.systems)[k].bodies.find((b) => isEyeBody(b))?.planet);\n      return;\n    }\n    case 'big'");

let t = fs.readFileSync('scripts/drive-starfieldplus.cjs', 'utf8').replace(/\r\n/g, '\n');
t = swap(
  t,
  `  await knob('nearest', 5000);
  let now = null;
  for (let n = 0; n < 10 && !(now?.can === true); n += 1) {
    await knob('follow', 3500);
    now = await seen(false);
    if (n === 4 && !(now?.can === true)) await knob('next', 6000);
  }`,
  `  await knob('next', 9000);
  let now = null;
  for (let n = 0; n < 12 && now?.kind !== 'eye'; n += 1) {
    await sleep(2500);
    now = await seen(false);
    console.log('      at', JSON.stringify({ planet: now?.planet, kind: now?.kind, can: now?.can, day: now?.day }));
    if (n % 4 === 3 && now?.kind !== 'eye') await knob('next', 9000);
  }
  await frame('00-arrived');
  assert.equal(now?.kind, 'eye', 'an EYE world is followed');
  let step = 0;
  const keep = async () => {
    await frame(\`down-\${String((step += 1)).padStart(2, '0')}-\${now.away === null ? 'orbit' : now.away.toFixed(4)}\`);
  };`,
);
t = swap(t, "    await frame('1-orbit-last');\n    await sky('=');\n    await sleep(400);\n    now = await seen();", "    await keep();\n    await sky('=');\n    await sleep(1200);\n    now = await seen();");
t = swap(t, "      await sky('=');\n      await sleep(350);\n      now = await seen();\n    }\n    await sleep(1500);", "      await sky('=');\n      await sleep(900);\n      now = await seen();\n      if (n % 2 === 0) await keep();\n    }\n    await sleep(4000);");
t = swap(
  t,
  '  // Input down here: a drag over the ground',
  "  assert.deepEqual(errors, [], 'no page errors on the way down');\n  pass(`the way down to an EYE world: ${step} pictures, ${JSON.stringify(reached)}, day ${dayAt?.toFixed(2)}, ${planet}`);\n  await context.close();\n  return;\n  // Input down here: a drag over the ground",
);
{
  // (The first after TERRAIN ON OMEGA begins: SKY SOUND's drive has the same line.)
  const from = t.indexOf('async function terrainOnOmega');
  const line = 'for (let tries = 0; tries < 8 && !inside(at); tries += 1) {';
  const at = t.indexOf(line, from);
  if (from < 0 || at < 0) throw new Error('the dive');
  t = t.slice(0, at) + line.replace('< 8', '< 30') + t.slice(at + line.length);
}
const main = t.indexOf('async function main() {');
const launch = t.indexOf('chromium.launch', main);
if (main < 0 || launch < 0) throw new Error('main');
const end = t.indexOf(';\n', launch) + 2;
t = `${t.slice(0, end)}  try {\n    await terrainOnOmega(browser);\n  } finally {\n    await browser.close();\n  }\n  return;\n${t.slice(end)}`;
// What the ground is really drawn with, told to the drive (this copy only).
const G = 'app/lib/backdrops/starfieldplus/terrain/globe.ts';
let g = fs.readFileSync(G, 'utf8').replace(/\r\n/g, '\n');
g = swap(g, "  const { pal, nightPal, starPal, air, detail } = seen;\n", "  const { pal, nightPal, starPal, air, detail } = seen;\n  (globalThis as Record<string, unknown>).__eyePal = { key: w.key, kind: w.kind, light: w.light, sunHeat: w.sunHeat, thick: w.thick, age: w.age, look: hueOf(w), colour: now.colour, sun: now.sun, manmade: now.manmade, l: [now.lx, now.ly, now.lz], palette: now.palette, pal: Array.from(pal) };\n");
t = swap(t, "  await frame('00-arrived');", `  await frame('00-arrived');
  for (const worker of page.workers()) {
    const told = await worker.evaluate(() => globalThis.__eyePal ?? null).catch(() => null);
    if (told === null) continue;
    const hex = (c) => '#' + [c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join('');
    const { pal, palette, ...rest } = told;
    console.log('EYEPAL', JSON.stringify({ ...rest, colour: hex(rest.colour), sun: hex(rest.sun) }));
    console.log('EYEPAL dyes', Object.entries(palette).map(([n, c]) => n + ' ' + hex(c)).join(', '));
    for (const [name, b] of [['DUNES', 25], ['BASALT', 17], ['SALT', 26], ['HOT_DESERT', 7], ['FOREST', 9], ['SEA', 1]]) console.log('EYEPAL', name, 'natural', [0, 1, 2, 3, 4].map((n) => hex(pal[b * 5 + n])).join(' '), '| own', [0, 1, 2, 3, 4].map((n) => hex(pal[(b + 27) * 5 + n])).join(' '));
  }`);
if (process.env.EYE_DRY === '1') {
  fs.writeFileSync('Temp/eye-out/dry-drive.cjs', t);
  console.log('dry: every place found');
  process.exit(0);
}
fs.writeFileSync(K, k);
fs.writeFileSync(G, g);
fs.writeFileSync('scripts/drive-eye-look.cjs', t);
const r = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/drive-eye-look.cjs'], { stdio: 'inherit' });
process.exit(r.status ?? 1);
