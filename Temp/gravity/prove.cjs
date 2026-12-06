/**
 * The GRAVITY lane's red-first proof, in ONE call (docs/sessions.md, the heavy-step card, line 1):
 *   node Temp/gravity/prove.cjs nbody|octree|gpu
 * 1. red: the check run against an empty compile folder fails (the module is not there);
 * 2. each planted bug: a copy of the sources with one change, compiled on its own, must make the check fail on the
 *    assertion named for it;
 * 3. green: the real sources compiled to the check's own folder, and the check passes.
 * Writes only under Temp/gravity/plant/ and the check's compile folder. Exits 1 if any step goes the wrong way.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'app', 'lib', 'backdrops');
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const PLANT = path.join(__dirname, 'plant');
// One check holds every module's proof, so every suite compiles them all (as the check's header does).
const ENTRIES = ['cyclical/nbody.ts', 'cyclical/octree.ts'];
const FILES = [...ENTRIES, 'starfieldplus/powers.ts', 'starfieldplus/universe.ts'];

const GPU_FILES = ['cyclical/gpu-gravity.ts', ...FILES];

// Push 4, THE SERVER HELPS: the bakers, the cache, the client and the route, compiled from app/ (the route lives in app/api).
const APP = path.join(ROOT, 'app');
const BAKE_ENTRIES = ['lib/backdrops/shared/bakers.ts', 'lib/backdrops/shared/bake-cache.ts', 'lib/backdrops/shared/bake-client.ts', 'api/omega/bake/[kind]/[key]/route.ts'];
const BAKE_FILES = [...BAKE_ENTRIES, 'lib/seeing/server/cache.ts', 'lib/seeing/server/limits.ts', 'lib/web/search/rate-limit.ts', 'lib/net/visitor-address.ts'];

const SUITES = {
  bake: {
    check: 'Temp/gravity/check-bake.cjs',
    env: 'GRAVITY_BAKE_OUT',
    root: APP,
    out: 'Temp/gravity/bake-out',
    entries: BAKE_ENTRIES,
    files: BAKE_FILES,
    plants: [
      {
        name: 'cache-flips-a-byte',
        why: 'the cache hands over one byte changed',
        file: 'lib/backdrops/shared/bake-cache.ts',
        edits: [['        .then(async (body) => {\n', '        .then(async (body) => {\n          body[body.length >> 1] ^= 1;\n']],
        expect: /the cache hands over the very bytes/,
      },
      {
        name: 'old-version-served',
        why: 'a key of an old version accepted',
        file: 'lib/backdrops/shared/bakers.ts',
        edits: [['  if (!baker || !match || key !== `v${baker.version}-${match[2]}` || !baker.check(match[2])) return null;', '  if (!baker || !match || !baker.check(match[2])) return null;']],
        expect: /keys are checked/,
      },
      {
        name: 'version-spellings',
        why: 'a key whose version is spelled v01 taken as v1',
        file: 'lib/backdrops/shared/bakers.ts',
        edits: [['key !== `v${baker.version}-${match[2]}`', 'Number(match[1]) !== baker.version']],
        expect: /one spelling a key/,
      },
      {
        name: 'rest-spellings',
        why: 'a seed or size with leading zeros taken',
        file: 'lib/backdrops/shared/bakers.ts',
        edits: [['  if (String(seed) !== match[1] || String(size) !== match[2]) return null;\n', '']],
        expect: /one spelling a key/,
      },
      {
        name: 'foreign-files-trimmed',
        why: "any .bin and .tmp in the folder taken for the cache's own",
        file: 'lib/backdrops/shared/bake-cache.ts',
        edits: [
          ['        if (OURS_HALF_WRITTEN.test(name)) {', "        if (name.endsWith('.tmp')) {"],
          ['        if (!OURS.test(name)) continue;', "        if (!name.endsWith('.bin')) continue;"],
        ],
        expect: /other files in the folder are left alone/,
      },
      {
        name: 'failed-scan-kept',
        why: 'a failed first look at the folder kept as the answer (the disk off until a restart)',
        file: 'lib/backdrops/shared/bake-cache.ts',
        edits: [['    })().catch((error: unknown) => {\n      scanned = null;\n      throw error;\n    }));', '    })());']],
        expect: /a failed folder is tried again/,
      },
      {
        name: 'disk-never-trimmed',
        why: 'the disk copy never trimmed to its bound',
        file: 'lib/backdrops/shared/bake-cache.ts',
        edits: [['      if (diskSize <= diskMost) break;\n', '      break;\n']],
        expect: /the disk stays within its bound/,
      },
      {
        name: 'restart-forgets-disk',
        why: 'a restart does not look at what is on disk',
        file: 'lib/backdrops/shared/bake-cache.ts',
        edits: [['      for (const name of await readdir(/* turbopackIgnore: true */ dir)) {', '      for (const name of (await readdir(dir)).slice(0, 0)) {']],
        expect: /a restart keeps the disk/,
      },
      {
        name: 'no-queue-cap',
        why: 'no cap on bakes waiting',
        file: 'lib/backdrops/shared/bake-cache.ts',
        edits: [["      if (!inFlight.has(name) && queue.length >= waitingMost) return { status: 'busy' };\n", '']],
        expect: /busy past the waiting cap/,
      },
      {
        name: 'no-dedupe',
        why: 'the same key asked at once is baked again each time',
        file: 'lib/backdrops/shared/bake-cache.ts',
        edits: [['    let job = inFlight.get(name);\n    if (!job) {', '    let job: Promise<Uint8Array> | undefined;\n    if (!job) {']],
        expect: /asked at once is baked once/,
      },
      {
        name: 'cpu-gate-gone',
        why: 'pre-baking while the processor is busy',
        file: 'lib/backdrops/shared/bake-cache.ts',
        edits: [['      if (cpu() > BAKE_LIMITS.prebakeCpu) {\n        stats.prebakeSkips += 1;\n        continue;\n      }\n', '']],
        expect: /no pre-bake while the processor is busy/,
      },
      {
        name: 'gate-at-95',
        why: 'the pre-bake gate at 95% busy, not 80%',
        file: 'lib/backdrops/shared/bake-cache.ts',
        edits: [['  prebakeCpu: 0.8,', '  prebakeCpu: 0.95,']],
        expect: /no pre-bake while the processor is busy/,
      },
      {
        name: 'gate-at-70',
        why: 'the pre-bake gate at 70% busy, not 80%',
        file: 'lib/backdrops/shared/bake-cache.ts',
        edits: [['  prebakeCpu: 0.8,', '  prebakeCpu: 0.7,']],
        expect: /pre-bakes when quiet/,
      },
      {
        name: 'client-trusts-download',
        why: 'the client takes a download without checking its sum',
        file: 'lib/backdrops/shared/bake-client.ts',
        edits: [["    if (sum === null || sum !== sumOf(body)) return here(`the download did not match its sum (${sum ?? 'none'} vs ${sumOf(body)})`);\n", '']],
        expect: /a cut-short download is refused/,
      },
      {
        name: 'client-no-fallback',
        why: 'the client gives up when the server is down',
        file: 'lib/backdrops/shared/bake-client.ts',
        edits: [['  } catch (error) {\n    return here(', '  } catch (error) {\n    throw error;\n    return here(']],
        expect: /the server down: baked here/,
      },
      {
        name: 'route-flips-a-byte',
        why: 'the route sends one byte changed',
        file: 'api/omega/bake/[kind]/[key]/route.ts',
        edits: [['  return new Response(answer.body as BodyInit, {', '  return new Response(answer.body.map((b, i) => (i === 7 ? b ^ 1 : b)) as BodyInit, {']],
        expect: /the route serves the very bytes/,
      },
      {
        name: 'route-no-limit',
        why: 'the route has no per-address limit',
        file: 'api/omega/bake/[kind]/[key]/route.ts',
        edits: [["  if (!perMinute.allow(address) || !perHour.allow(address)) return words(429, 'Too many bakes asked for. Wait a minute.', { 'Retry-After': '60' });\n", '']],
        expect: /the route limits each address/,
      },
    ],
  },
  // The card path: its check is a browser (Chrome, swiftshader), compiles the modules itself as browser modules, and
  // reads a planted compile from GRAVITY_GPU_OUT.
  gpu: {
    check: 'Temp/gravity/check-gpu-gravity.cjs',
    env: 'GRAVITY_GPU_OUT',
    module: 'es2020',
    selfCompiles: true,
    entries: ['cyclical/gpu-gravity.ts'],
    files: GPU_FILES,
    plants: [
      {
        name: 'no-fallback',
        why: 'probe() false ignored: no CPU fallback',
        file: 'cyclical/gpu-gravity.ts',
        edits: [["  if (!test()) return onCpu(world, 'no WebGL2 with float colour buffers');", '  test();']],
        expect: /probe false gives the CPU path/,
      },
      {
        name: 'readback-frame-wrong',
        why: 'the readback collected in the same frame (none late)',
        file: 'cyclical/gpu-gravity.ts',
        edits: [['      startRead(k);\n      stats.steps += steps;', '      startRead(k);\n      finishRead();\n      stats.steps += steps;']],
        expect: /exactly one frame late/,
      },
      {
        name: 'drift-without-half-kick',
        why: 'the card drifts without the first half kick',
        file: 'cyclical/gpu-gravity.ts',
        edits: [['p.xyz + (v.xyz + a.xyz * (0.5 * h)) * h', 'p.xyz + v.xyz * h']],
        expect: /card and CPU agree/,
      },
      {
        name: 'merge-loses-momentum',
        why: 'a merge on the card drops the eaten momentum',
        file: 'cyclical/gpu-gravity.ts',
        edits: [['    mv += vj.xyz * pj.w;\n', '']],
        expect: /keeps mass and momentum/,
      },
      {
        name: 'lost-not-checked',
        why: 'a lost context not asked about: its stale read is taken as the frame',
        file: 'cyclical/gpu-gravity.ts',
        edits: [
          ['    if (gl.isContextLost()) return loseRead();\n    if (gl.getSyncParameter', '    if (gl.getSyncParameter'],
          ['    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);\n    if (gl.isContextLost()) return loseRead();\n    gl.deleteSync(fence);', '    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);\n    gl.deleteSync(fence);'],
        ],
        expect: /a lost card falls back at once/,
      },
      {
        name: 'lost-clock-kept',
        why: 'the clock not put back when the frame in flight is lost',
        file: 'cyclical/gpu-gravity.ts',
        edits: [['    if (fence) {\n      world.time = readTime;\n      world.carry = readCarry;\n    }\n', '']],
        expect: /a lost card falls back at once/,
      },
      {
        name: 'dispose-keeps-context',
        why: 'dispose leaves the context to garbage collection',
        file: 'cyclical/gpu-gravity.ts',
        edits: [['      renderer.forceContextLoss();\n', '']],
        expect: /dispose lets go of the card/,
      },
    ],
  },
  octree: {
    check: 'Temp/check-cyclical-nbody.cjs',
    out: 'Temp/gravity-out',
    entries: ENTRIES,
    files: FILES,
    plants: [
      {
        name: 'centre-not-mass',
        why: 'a far cube pulls from its middle, not its centre of mass',
        file: 'cyclical/octree.ts',
        edits: [['          agg[na * 4] = t.mx[node];\n          agg[na * 4 + 1] = t.my[node];\n          agg[na * 4 + 2] = t.mz[node];', '          agg[na * 4] = t.cx[node];\n          agg[na * 4 + 1] = t.cy[node];\n          agg[na * 4 + 2] = t.cz[node];']],
        expect: /theta 0\.5: the force is within/,
      },
      {
        name: 'never-approximates',
        why: 'theta ignored: every cube opened (exact, slow)',
        file: 'cyclical/octree.ts',
        edits: [['if (theta > 0 && d2 > far * far) {', 'if (theta > 0 && d2 > far * far && false) {']],
        expect: /faster than all pairs/,
      },
      {
        name: 'split-loses-bodies',
        why: 'a leaf that splits drops its bodies',
        file: 'cyclical/octree.ts',
        edits: [['    insert(w, node, b, depth);\n    t = tree;', '    t = tree;']],
        expect: /theta 0\.5: the force is within|theta 0 opens/,
      },
    ],
  },
  nbody: {
    check: 'Temp/check-cyclical-nbody.cjs',
    out: 'Temp/gravity-out',
    entries: ENTRIES,
    files: FILES,
    plants: [
      {
        name: 'euler',
        why: 'Euler instead of leapfrog',
        file: 'cyclical/nbody.ts',
        edits: [
          [
            '    vx[i] += ax[i] * half; // kick\n    vy[i] += ay[i] * half;\n    vz[i] += az[i] * half;\n    x[i] += vx[i] * h; // drift\n    y[i] += vy[i] * h;\n    z[i] += vz[i] * h;',
            '    x[i] += vx[i] * h; // drift\n    y[i] += vy[i] * h;\n    z[i] += vz[i] * h;\n    vx[i] += ax[i] * h; // kick\n    vy[i] += ay[i] * h;\n    vz[i] += az[i] * h;',
          ],
          ['    vx[i] += ax[i] * half; // kick again\n    vy[i] += ay[i] * half;\n    vz[i] += az[i] * half;', ''],
        ],
        expect: /energy stays/,
      },
      {
        name: 'merge-momentum',
        why: 'a merge adds the mass but not the momentum',
        file: 'cyclical/nbody.ts',
        edits: [['w.vx[keep] = m > 0 ? (w.vx[keep] * mk + w.vx[eat] * me) / m : w.vx[keep];', 'w.vx[keep] = w.vx[keep];']],
        expect: /momentum/,
      },
      {
        name: 'rewind-skips-merge',
        why: 'rewind leaves a merged body merged',
        file: 'cyclical/nbody.ts',
        edits: [['  w.n = s.n;\n  w.time = s.time;', '  w.n = Math.min(w.n, s.n);\n  w.time = s.time;']],
        expect: /rewinding undoes the merge/,
      },
      {
        name: 'path-wrong-start',
        why: 'the aim line drawn from the wrong start (one step ahead)',
        file: 'cyclical/nbody.ts',
        edits: [['const thrownId = addBody(s, body);', 'const thrownId = addBody(s, { ...body, x: body.x + (body.vx ?? 0) * h });']],
        expect: /predicted path/,
      },
      {
        name: 'cap-ignored',
        why: 'the substep cap ignored',
        file: 'cyclical/nbody.ts',
        edits: [['  let steps = Math.min(asked, limits.most);\n  let capped = asked > limits.most;', '  let steps = asked;\n  let capped = false;']],
        expect: /never runs more than the cap/,
      },
    ],
  },
};

function run(args, env) {
  return spawnSync(process.execPath, args, { cwd: ROOT, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

function compile(srcRoot, outDir, entries, module = 'commonjs') {
  const r = run([TSC, ...entries.map((e) => path.join(srcRoot, e)), '--outDir', outDir, '--rootDir', srcRoot, '--module', module, '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strictNullChecks']);
  if (r.status !== 0) throw new Error(`compile failed:\n${r.stdout}\n${r.stderr}`);
}

const which = process.argv[2];
const suite = SUITES[which];
if (!suite) {
  console.error(`usage: node Temp/gravity/prove.cjs ${Object.keys(SUITES).join('|')}`);
  process.exit(2);
}
let wrong = 0;
const say = (ok, line) => {
  if (!ok) wrong += 1;
  console.log(`${ok ? 'OK  ' : 'BAD '} ${line}`);
};
const t0 = Date.now();

// 1. Red: no module.
{
  const empty = path.join(PLANT, `${which}-empty`);
  fs.rmSync(empty, { recursive: true, force: true });
  fs.mkdirSync(empty, { recursive: true });
  // The check itself must be here, or "Cannot find module" would be about the check, not the module (a false red).
  const here = fs.existsSync(path.join(ROOT, suite.check));
  const r = run([suite.check], { [suite.env || 'GRAVITY_OUT']: empty });
  say(here && r.status !== 0 && /Cannot find module/.test(r.stderr), here ? `red: with no compiled module the check fails (exit ${r.status})` : `red: the check ${suite.check} is not here (not sent over?)`);
}

// 2. Each planted bug, caught by its own assertion.
for (const plant of suite.plants) {
  const dir = path.join(PLANT, `${which}-${plant.name}`);
  fs.rmSync(dir, { recursive: true, force: true });
  const src = path.join(dir, 'src');
  for (const file of suite.files) {
    let text = fs.readFileSync(path.join(suite.root || SRC, file), 'utf8').replace(/\r\n/g, '\n');
    if (file === plant.file) {
      for (const [from, to] of plant.edits) {
        const at = text.indexOf(from);
        if (at < 0 || text.indexOf(from, at + 1) >= 0) throw new Error(`plant ${plant.name}: the text to change is not there exactly once:\n${from}`);
        text = text.slice(0, at) + to + text.slice(at + from.length);
      }
    }
    fs.mkdirSync(path.dirname(path.join(src, file)), { recursive: true });
    fs.writeFileSync(path.join(src, file), text);
  }
  compile(src, path.join(dir, 'out'), suite.entries, suite.module);
  const r = run([suite.check], { [suite.env || 'GRAVITY_OUT']: path.join(dir, 'out') });
  const lines = r.stderr.split('\n');
  const failure = (lines.find((l) => plant.expect.test(l)) || lines.find((l) => /AssertionError/.test(l)) || lines.find((l) => l.trim()) || '').replace(/\s+/g, ' ').trim().slice(0, 220);
  say(r.status !== 0 && plant.expect.test(r.stderr), `planted (${plant.why}): caught -> ${failure}`);
}

// 3. Green.
{
  if (!suite.selfCompiles) compile(suite.root || SRC, path.join(ROOT, suite.out), suite.entries);
  const r = run([suite.check], {});
  process.stdout.write(r.stdout.replace(/^/gm, '     '));
  if (r.status !== 0) process.stdout.write(r.stderr);
  say(r.status === 0, `green: the real ${which} passes its check`);
}

console.log(`${wrong === 0 ? 'PROVED' : 'NOT PROVED'}: ${which}, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
process.exit(wrong === 0 ? 0 : 1);
