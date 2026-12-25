// DROWNED and SALT WORLDS in a real browser: EYE's flight (Temp/missing-white/eye-look-2.cjs) for another kind, then up again to orbit.
// It changes the source it stands in (NEXT flies to such a world), so ONLY in a throwaway copy: OLD_COPY=1 node Temp/old-fly.cjs drowned|salt
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
if (process.env.OLD_COPY !== '1' && process.env.GITHUB_ACTIONS !== 'true') throw new Error('only in a throwaway copy');
const kind = process.argv[2];
if (kind !== 'drowned' && kind !== 'salt') throw new Error('drowned or salt');
const swap = (t, a, b) => {
  if (t.split(a).length !== 2) throw new Error(`x${t.split(a).length - 1}: ${a.slice(0, 80)}`);
  return t.replace(a, () => b);
};
let s = fs.readFileSync('Temp/missing-white/eye-look-2.cjs', 'utf8').replace(/\r\n/g, '\n');
s = swap(s, "if (process.env.GITHUB_ACTIONS !== 'true' && process.env.EYE_DRY !== '1') throw new Error('only in a throwaway copy');\n", '');
s = swap(s, "import { isEyeBody } from './terrain';", `import { worldBasics } from './terrain/planet';\\nconst isKind = (heat: number) => (b: Parameters<typeof worldBasics>[0] & { moon: number }): boolean => b.moon === -1 && worldBasics(b, { heat }).kind === '${kind}';`);
s = swap(s, 'bodiesOf(state.systems)[n].bodies.some((b) => isEyeBody(b))', 'bodiesOf(state.systems)[n].bodies.some(isKind(bodiesOf(state.systems)[n].suns[0].heat))');
s = swap(s, 'find((b) => isEyeBody(b))', 'find(isKind(bodiesOf(state.systems)[k].suns[0].heat))');
s = s.replaceAll("'eye'", `'${kind}'`);
// Up again, a picture every third notch, to the plain disc.
s = swap(s, '  await context.close();\\n  return;\\n', "  for (let n = 0; n < 60 && now.away !== null; n += 1) {\\n    await sky('-');\\n    await sleep(900);\\n    now = await seen();\\n    if (n % 3 === 0) await keep();\\n  }\\n  await sleep(1500);\\n  await keep();\\n  assert.equal(now.away, null, 'back up in orbit');\\n  assert.deepEqual(errors, [], 'no page errors on the way up');\\n  pass('and up again to orbit');\\n  await context.close();\\n  return;\\n");
// (No arrow between the presses: it changes which dot is nearest, and the dive may never come. drive-cyclical.cjs found it first.)
s = swap(s, "const main = t.indexOf('async function main() {');", "t = swap(t, \"  for (let tries = 0; tries < 30 && !inside(at); tries += 1) {\\n    await sky('ArrowLeft');\\n    await sleep(300);\\n\", \"  for (let tries = 0; tries < 30 && !inside(at); tries += 1) {\\n\");\nconst main = t.indexOf('async function main() {');");
fs.writeFileSync('Temp/old-fly-made.cjs', s);
const r = spawnSync(process.execPath, ['Temp/old-fly-made.cjs'], { stdio: 'inherit' });
process.exit(r.status ?? 1);
