/**
 * Print what STARFIELD DESCENT's groundwork says about the bodies of one system (SPEC-starfield-descent.md, push 1;
 * `app/lib/backdrops/starfieldplus/bodies.ts`). The sky does not read that data yet (push 3 draws the orbit layers from it),
 * so this is how to see it: each sun and each planet and moon with its kind, what it goes round, its layer, size, air,
 * rings, day, axis and distance from its sun. For building the later pushes, and for the system editor's interview.
 *
 *     node scripts/starfield-bodies.cjs            the five odd systems, then a count of every kind
 *     node scripts/starfield-bodies.cjs 29         one system (0-319)
 *     node scripts/starfield-bodies.cjs 29 --json  the same as data, for another tool
 *
 * Compiles bodies.ts (and what it imports) to Temp/starfield-bodies-out on its own; needs no build and no server.
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const SOURCE = 'app/lib/backdrops/starfieldplus/bodies.ts';
const OUT = path.join(ROOT, 'Temp', 'starfield-bodies-out');

function load() {
  fs.rmSync(OUT, { recursive: true, force: true });
  const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
  if (!fs.existsSync(tsc)) throw new Error(`typescript is not installed (wanted ${tsc}) - run npm install`);
  // `node <tsc>` rather than the npx shim: on Node 24 for Windows spawning a .cmd fails with EINVAL.
  execFileSync(
    process.execPath,
    [tsc, SOURCE, '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'],
    { cwd: ROOT, stdio: ['ignore', 'ignore', 'pipe'] },
  );
  const dir = path.join(OUT, 'backdrops', 'starfieldplus');
  return { B: require(path.join(dir, 'bodies.js')), U: require(path.join(dir, 'universe.js')) };
}

const n = (value, digits = 3) => Number(value.toFixed(digits));

function print(entry) {
  const odd = entry.odd === null ? '' : `  ODD: ${entry.odd}`;
  console.log(`system ${entry.system} "${entry.name}"${odd}`);
  for (const sun of entry.suns) console.log(`  sun  ${sun.id.padEnd(9)} mass ${n(sun.mass)}  radius ${n(sun.radius)}  heat ${n(sun.heat)}`);
  if (entry.separation > 0) console.log(`  the two suns are ${n(entry.separation)} apart`);
  for (const body of entry.bodies) {
    const bits = [
      body.kind.padEnd(7),
      `round ${body.parent.padEnd(8)}`,
      `${body.layer.padEnd(7)}`,
      `radius ${n(body.radius)}`,
      `air ${n(body.air, 4)}`,
      body.rings ? 'rings' : '',
      `spin ${n(body.spin)}`,
      `axis ${n(body.axis)}`,
      `from sun ${n(body.starDistance, 2)}`,
      body.pattern >= 0 ? `pattern ${body.pattern}` : '',
      body.drawn ? '' : '(data only)',
    ].filter(Boolean);
    console.log(`  ${(body.moon < 0 ? '' : '  ') + body.id}`.padEnd(14) + bits.join('  '));
  }
}

const args = process.argv.slice(2);
const json = args.includes('--json');
const which = args.find((arg) => /^\d+$/.test(arg));
const { B, U } = load();
const all = B.makeBodies(U.makeUniverse());

if (which !== undefined) {
  const entry = all[Number(which)];
  if (entry === undefined) {
    console.error(`no system ${which}: there are ${all.length} (0-${all.length - 1})`);
    process.exit(1);
  }
  if (json) console.log(JSON.stringify(entry, null, 2));
  else print(entry);
} else {
  const odd = all.filter((entry) => entry.odd !== null);
  if (json) console.log(JSON.stringify(odd, null, 2));
  else {
    for (const entry of odd) {
      print(entry);
      console.log('');
    }
    const kinds = {};
    for (const entry of all) for (const body of entry.bodies) kinds[body.kind] = (kinds[body.kind] ?? 0) + 1;
    console.log(`every system (${all.length}): ${Object.entries(kinds).map(([kind, count]) => `${count} ${kind}`).join(', ')}`);
  }
}
