/**
 * THE JOURNEY's one key (docs/lanes/journey/BRIEF.md; `app/lib/backdrops/journey-key.ts`).
 *   node Temp/check-journey.cjs [--plants] [--same main-commit [--jobs 4] [--only web,fall]]
 * KEY: the sky's own thread file is played here with a stand-in `self` and canvas: told the key, every switch is on when the engine makes its
 *      world (so before any picture); not told, every switch stands as its file leaves it. And which addresses have the key at all.
 * SAME (`--same origin/main`): without the key the skies are main's, cell for cell (`Temp/SPLIT-OMEGA/same-sky.cjs`, all its journeys).
 * `--plants`: each is broken on purpose in a copy, and must be seen: a switch forgotten, a key told too late, a switch left on without the key.
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), SKY = path.join(__dirname, 'SPLIT-OMEGA', 'same-sky.cjs');
const { loader } = require(SKY);
// (Each file is compiled once for all that is played here, in whatever process: by its words, in a folder of the machine's own.)
const ts = require('typescript'), KEPT = path.join(os.tmpdir(), 'journey-compiled'), compile = ts.transpileModule;
fs.mkdirSync(KEPT, { recursive: true });
ts.transpileModule = (code, how) => {
  const f = path.join(KEPT, require('node:crypto').createHash('sha1').update(ts.version + code).digest('hex'));
  if (fs.existsSync(f)) return { outputText: fs.readFileSync(f, 'utf8') };
  const made = compile(code, how);
  fs.writeFileSync(`${f}.${process.pid}`, made.outputText);
  fs.renameSync(`${f}.${process.pid}`, f);
  return made;
};
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };

/** Every switch of the way: its file, and how it is read. A new stretch is one line here too. */
const SWITCHES = {
  arms: ['starfieldplus/arms.ts', (m) => m.ARMS.on],
  'their way down': ['starfieldplus/posts.ts', (m) => m.POSTS.on],
  'light-stays': ['starfieldplus/light-stays.ts', (m) => m.STAYS.on],
  'nebula-near': ['starfieldplus/nebula/live.ts', (m) => m.MET.near && m.MET.inside && m.MET.dark],
  'the road to a cloud': ['cyclical/road.ts', (m) => m.CLOUD_ROAD.on],
  'near-ways': ['starfieldplus/near-ways.ts', (m) => m.NEAR_WAYS.on],
  'gas-world': ['starfieldplus/gas/way.ts', (m) => m.GAS_WAY.on],
};

/** The thread's file told `extra` with its first message: what each switch said as the world was made, and after. */
function told(root, extra, down = false) {
  const L = loader(root), replies = [];
  class Canvas { constructor(w, h) { this.width = w; this.height = h; } getContext() { return { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}, drawImage() {} }; } }
  const was = { self: globalThis.self, OffscreenCanvas: globalThis.OffscreenCanvas };
  globalThis.self = { postMessage: (m) => replies.push(m) };
  globalThis.OffscreenCanvas = Canvas;
  try {
    L.of('backdrop.worker.ts');
    // (The land's files are never fetched here: only whether they were sent for.)
    const fly = L.of('fly-the-land.ts');
    let land = false;
    fly.sendForLand = () => { land = true; };
    const read = () => Object.fromEntries(Object.entries(SWITCHES).map(([n, [file, on]]) => [n, on(L.of(file)) === true]));
    let atMake = null, made = null;
    for (const [file, name] of [['cyclical/block-door.ts', 'omegaDoor'], ['cyclical/web-door.ts', 'webDoor']]) {
      if (!fs.existsSync(path.join(root, 'app/lib/backdrops', file))) continue;
      const door = L.of(file)[name], init = door.init;
      door.init = (...a) => { atMake ??= read(); return (made = init(...a)); };
    }
    const E = L.of('engine.ts'), K = L.of('knobs.ts'), palette = Object.fromEntries(E.DYES.map((d) => [d, 0xffffffff]));
    globalThis.self.onmessage({ data: { type: 'init', engine: 'cyclical', canvas: new Canvas(64, 36), w: 64, h: 36, values: K.parseValues(L.of('cyclical/def.ts').CYCLICAL_DEF, {}), solids: [], palette, ground: 0, ...extra } });
    // (`down`: a step with the camera on its way to a world, or what says so: the engine itself stands still.)
    if (down) {
      for (const [file, name] of [['cyclical/block-door.ts', 'omegaDoor'], ['cyclical/web-door.ts', 'webDoor']]) Object.assign(L.of(file)[name], { step() {}, render() {} });
      L.of('journey-land.ts').dueForLand = () => true;
      globalThis.self.onmessage({ data: { type: 'step', steps: 1, pointer: null, meters: false } });
    }
    const S = L.of('cyclical/sim.ts');
    return { hour: Math.abs(S.CYCLICAL_CLOCK.now() - L.of('cyclical/cycle.ts').CYCLE_EPOCH - fly.LAND_HOUR * 3_600_000) < 600_000, land, atMake, after: read(), failed: replies.find((r) => r.type === 'failed')?.message ?? null, key: L.of('journey-key.ts').journeyKey };
  } finally { Object.assign(globalThis, was); }
}
/** What is wrong with a tree's key: an empty list where nothing is. */
function key(root) {
  const wrong = [], { journeyKey } = loader(root).of('journey-key.ts');
  for (const s of ['', '?', '?land=1', '?land=soft', '?journey=toward', '?journey=under', '?journey=out', '?journey=0']) if (journeyKey(s) !== null) wrong.push(`"${s}" has the key`);
  for (const s of ['?journey=1', '?journey=1&land=soft', '?a=b&journey=1']) if (journeyKey(s) === null) wrong.push(`"${s}" has no key`);
  const plain = told(root, {}), open = told(root, { journey: journeyKey('?journey=1') });
  for (const one of [plain, open]) if (one.failed !== null || one.atMake === null) wrong.push(`the thread did not start: ${one.failed}`);
  for (const n of Object.keys(SWITCHES)) {
    if (plain.atMake?.[n] || plain.after[n]) wrong.push(`${n} is on without the key`);
    if (!open.atMake?.[n]) wrong.push(`${n} is off when the world is made, with the key`);
  }
  // THE WEB: the one cloth and the way on to one galaxy with the key, and as ever without; never two webs at once. THE LAND: sent for at once by its own key, and with this one not till one is on the way to a world.
  const L = loader(root), W = L.of('cyclical/web-words.ts'), U = L.of('cyclical/under-words.ts'), T = L.of('cyclical/toward-words.ts');
  for (const [s, want] of [['', '----'], ['?journey=1', '-out'], ['?journey=1&land=soft', '-out'], ['?journey=cloth', '-ou-'], ['?journey=in', 'i---'], ['?journey=out', '-o--'], ['?journey=under', '--u-'], ['?journey=toward', '---t'], ['?land=1', '----']]) {
    const got = (W.journeyAsked(s) ? 'i' : '-') + (W.outAsked(s) ? 'o' : '-') + (U.underAsked(s) ? 'u' : '-') + (T.towardAsked(s) ? 't' : '-');
    if (got !== want) wrong.push(`"${s}" opens ${got} of the web, not ${want}`);
  }
  for (const [n, extra, want] of [['neither key', {}, false], ['its own key', { land: 'soft' }, true], ['the journey', { land: 'soft', journey: 'all' }, false]]) if (told(root, extra).land !== want) wrong.push(`with ${n} the land is ${want ? 'not ' : ''}sent for at the start`);
  if (told(root, { land: 'soft', journey: 'all' }).hour) wrong.push("with the journey the land's own hour is there from the start");
  if (!told(root, { land: 'soft' }).hour) wrong.push("the land's own key hasn't its hour");
  if (told(root, { land: 'soft', journey: 'all' }, true).land !== true) wrong.push('with the journey the land never comes, on the way to a world');
  return wrong;
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'journey-'));
let n = 0;
/** A copy of the site's library with one thing broken. */
function broken(file, from, to) {
  const root = path.join(tmp, String((n += 1)));
  fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(root, 'app', 'lib'), { recursive: true });
  const f = path.join(root, 'app/lib/backdrops', file), text = fs.readFileSync(f, 'utf8');
  if (text.split(from).length !== 2) throw new Error(`the plant has nowhere to go: ${file}: ${from}`);
  fs.writeFileSync(f, text.replace(from, () => to));
  return root;
}
let bad = 0;
const say = (ok, words) => { if (!ok) bad += 1; console.log(`${ok ? 'ok ' : 'RED'} ${words}`); };
const same = (root, only) => { const r = spawnSync(process.execPath, [SKY, arg('--same'), root, '--jobs', arg('--jobs', '4'), ...(only ? ['--only', only] : [])], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9 }); return { ok: r.status === 0, out: (r.stdout + r.stderr).trim() }; };

/** The key's own faults, each played in a process of its own, side by side. */
const LINE = () => /^ {2}'near-ways[^\n]*\n/m.exec(fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/journey-key.ts'), 'utf8'))[0];
const FAULTS = {
  'a switch forgotten': () => broken('journey-key.ts', LINE(), ''),
  'the thread never opens them': () => broken('backdrop.worker.ts', '      if (message.journey !== undefined) openAll();\n', ''),
  'the land sent for too early': () => broken('backdrop.worker.ts', 'if (message.journey === undefined) sendNow();', 'sendNow();'),
  'two webs at once': () => broken('cyclical/web-words.ts', "JOURNEY.on || new", "JOURNEY.on || journeyKey(search) !== null || new"),
  'a switch left on': () => broken('starfieldplus/gas/way.ts', 'on: false', 'on: true'),
};
if (arg('--one', null) !== null) {
  const name = arg('--one');
  process.stdout.write(`\n@@${JSON.stringify(key(name === 'none' ? ROOT : FAULTS[name]()))}`);
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(0);
}
const played = (name) => new Promise((done) => { const c = spawn(process.execPath, [__filename, '--one', name], { cwd: ROOT }); let o = ''; c.stdout.on('data', (d) => (o += d)); c.stderr.on('data', (d) => (o += d)); c.on('close', () => done(o.includes('@@') ? JSON.parse(o.split('@@').pop()) : null) || (o.includes('@@') ? 0 : console.log(o.slice(-600)))); });

(async () => {
const names = ['none', ...(process.argv.includes('--plants') ? Object.keys(FAULTS) : [])];
const found = await Promise.all(names.map(played));
names.forEach((name, i) => {
  const wrong = found[i];
  if (name === 'none') say(wrong !== null && wrong.length === 0, `KEY: ${wrong === null ? 'it broke' : wrong.length === 0 ? `${Object.keys(SWITCHES).length} switches, all on before the world is made with it, none without it` : wrong.join('; ')}`);
  else say(wrong !== null && wrong.length > 0, `planted, ${name}: ${wrong === null ? 'it broke' : wrong.length > 0 ? 'seen' : 'NOT SEEN'} (${(wrong ?? []).join('; ')})`);
});
if (arg('--same', null) !== null) {
  const r = same(ROOT, arg('--only', null));
  console.log(r.out);
  say(r.ok, `SAME: without the key against ${arg('--same')}`);
  if (process.argv.includes('--plants')) {
    const p = same(broken('starfieldplus/near-ways.ts', 'on: false as boolean', 'on: true as boolean'), 'follow');
    say(!p.ok && /FIRST DIFFERS/.test(p.out), `planted, NEAR_WAYS left on: ${p.ok ? 'NOT SEEN' : 'seen'} (${p.out.split('\n')[0]})`);
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad === 0 ? 'ALL HELD' : `${bad} RED`);
process.exit(bad === 0 ? 0 : 1);
})();
