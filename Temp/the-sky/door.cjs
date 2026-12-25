/**
 * THE DOOR INTO A GALAXY (feedback of 25 December, 18:43Z): why the wheel does nothing before one opens. The built page, rolled straight in by a hand that does not wait (`--gap`, ms between rolls).
 *   node Temp/the-sky/door.cjs patch <throwaway copy>   (its clocks are put in; then `memory.cjs build <copy>`, `memory.cjs serve <copy> <port>`)
 *   node Temp/the-sky/door.cjs run <port> [--on arms,near,...] [--gap 350] [--busy 2]     (`--busy`: so many threads of other work beside it)
 * Says how long the picture of the web stood while the hand rolled, and what the sky's thread did meanwhile: every named part's time, how often it was asked and its longest piece.
 */
const fs = require('node:fs'), path = require('node:path'), { Worker } = require('node:worker_threads');
const arg = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
if (process.argv[2] === 'patch') {
  const L = path.join(path.resolve(process.argv[3]), 'app/lib/backdrops');
  if (!fs.statSync(path.join(L, '../../../.git')).isFile()) throw new Error('give it a throwaway git worktree');
  const any = '// eslint-disable-next-line @typescript-eslint/no-explicit-any\n';
  const edit = (f, list) => { let t = fs.readFileSync(path.join(L, f), 'utf8'); for (const [a, b] of list) { if (t.split(a).length !== 2) { console.log(`not there: ${f}: ${a.slice(0, 70)}`); continue; } t = t.replace(a, () => b); } fs.writeFileSync(path.join(L, f), t); };
  /** `name(args)` measured under a name. */
  const T = (name, call) => `(globalThis as unknown as { __time: <R>(n: string, f: () => R) => R }).__time('${name}', () => ${call})`;
  edit('cyclical/dive.ts', [
    ['function dueStep(state: OmegaState, values: Values, env: EngineEnv): void {\n', `${any}(globalThis as any).__time ??= (n: string, f: () => unknown) => { const G = globalThis as any; const t = performance.now(); const r = f(); const took = performance.now() - t; const one = ((G.__spent ??= {})[n] ??= { all: 0, times: 0, most: 0 }); one.all += took; one.times += 1; one.most = Math.max(one.most, took); return r; };
function dueStep(state: OmegaState, values: Values, env: EngineEnv): void {
  { ${any}const G = globalThis as any; G.__steps = (G.__steps ?? 0) + 1; G.__doorNow = { rung: state.rung, due: state.due === null || state.due === undefined ? 0 : state.due.dot === undefined ? 1 : 2, z: state.cosmos.root.cam.z, to: state.cosmos.root.camTo.z, stand: state.stand?.ready ?? -1, warm: WARM.drawn }; }\n`],
    ['  if (workAhead(Math.max(BESIDE.least, Math.min(ms, BESIDE.most - BESIDE.own)), CYCLICAL_CLOCK.perf, least)) warmUp(values, env, state.cosmos);', `  if (${T('making the galaxy ahead', 'workAhead(Math.max(BESIDE.least, Math.min(ms, BESIDE.most - BESIDE.own)), CYCLICAL_CLOCK.perf, least)')}) ${T('practice pictures (warmUp)', 'warmUp(values, env, state.cosmos)')};`],
    ['      if (madeFor(state.cosmos, dot)) {', `      if (${T('making it while it is waited for (madeFor)', 'madeFor(state.cosmos, dot)')}) {`],
  ]);
  edit('starfieldplus/hearth-live.ts', [
    ['  if (!hazeReady(look.seed, map, leftNow(look, ask), whole > 0 && deep > 0 && look.last > 0)) return NO_WAY;', `  if (!${T('the haze made ready', 'hazeReady(look.seed, map, leftNow(look, ask), whole > 0 && deep > 0 && look.last > 0)')}) return NO_WAY;`],
    ['  if (ARMS.on && !cloudsReady(look.seed & 0xffff, map, foldsMade(), whole > 0 && deep > 0 && look.last > 0)) return NO_WAY;', `  if (ARMS.on && !${T('clouds of the arms made ready', 'cloudsReady(look.seed & 0xffff, map, foldsMade(), whole > 0 && deep > 0 && look.last > 0)')}) return NO_WAY;`],
    ['SUNS.ready?.(sunsLook(look, map, ask)) === false) return NO_WAY;', `${T('suns of the arms made ready', 'SUNS.ready?.(sunsLook(look, map, ask))')} === false) return NO_WAY;`],
  ]);
  console.log('its clocks are in'); process.exit(0);
}
const { openPage, sleep } = require('./memory.cjs');
(async () => {
  const on = arg('--on', '').split(',').filter(Boolean), gap = Number(arg('--gap', 350)), busy = Number(arg('--busy', 0));
  const load = Array.from({ length: busy }, () => new Worker('for (;;) Math.sqrt(Math.random());', { eval: true }));
  const P = await openPage(Number(process.argv[3]), on), { page, inside, look, inGalaxy, point, W, H } = P;
  await page.mouse.move(W * 2, H * 2);
  await inside(() => { self.__askDots = true; });
  for (let n = 0; n < 40 && (await inside(() => self.__dots === undefined)); n += 1) await sleep(500);
  await inside(() => { self.__want = 10357; });
  await sleep(600);
  // The sky's own log, a line for every 50 ms.
  await inside(() => { self.__log = []; const t0 = performance.now(); setInterval(() => self.__log.push({ t: performance.now() - t0, ...self.__doorNow, steps: self.__steps, drawn: self.__map?.tick, spent: JSON.parse(JSON.stringify(self.__spent ?? {})) }), 50); });
  const rolls = [], t0 = Date.now();
  for (let n = 0; n < 80 && !(await inGalaxy()); n += 1) { await point((await look()).map); await page.mouse.wheel(0, -100); rolls.push(Date.now() - t0); await sleep(gap); }
  await sleep(600);
  const log = await inside(() => self.__log);
  const open = log.findIndex((r) => r.rung !== 'cosmos'), full = log.findIndex((r) => r.rung === 'galaxy'), stood = log.findIndex((r) => r.z > 0 && r.z >= 49.6), from = stood < 0 ? open : stood;
  const a = log[Math.max(0, from)], b = log[full < 0 ? log.length - 1 : full];
  const parts = Object.entries(b.spent).map(([k, v]) => [k, v.all - (a.spent[k]?.all ?? 0), v.times - (a.spent[k]?.times ?? 0), v.most]).filter(([, , n]) => n > 0).sort((x, y) => y[1] - x[1]);
  const secs = (b.t - a.t) / 1000;
  console.log(`${on.join('+') || 'off'}, a roll every ${gap} ms, ${busy} busy beside: ${rolls.length} rolls; asked for the galaxy to it being there ${secs.toFixed(2)} s; dive called ${open < 0 ? '-' : ((log[open].t - a.t) / 1000).toFixed(2)} s in; ${((b.drawn - a.drawn) / secs).toFixed(1)} pictures and ${((b.steps - a.steps) / secs).toFixed(0)} steps a second; practised ${a.warm} > ${b.warm}`);
  for (const [k, all, n, most] of parts) console.log(`   ${k}: ${all.toFixed(0)} ms in ${n} pieces (the longest ever ${most.toFixed(0)})`);
  const first = log.findIndex((r) => (r.spent['making the galaxy ahead']?.times ?? 0) > (log[0].spent['making the galaxy ahead']?.times ?? 0)), made = b.spent['making the galaxy ahead'], was = log[0].spent['making the galaxy ahead'];
  if (made !== undefined) console.log(`   from the first roll: made ahead ${(made.all - (was?.all ?? 0)).toFixed(0)} ms in ${made.times - (was?.times ?? 0)} pieces, practice ${((b.spent['practice pictures (warmUp)']?.all ?? 0) - (log[0].spent['practice pictures (warmUp)']?.all ?? 0)).toFixed(0)} ms, begun ${first < 0 ? '-' : (log[first].t / 1000).toFixed(1)} s after it at zoom ${first < 0 ? '-' : log[first].z.toFixed(1)}, asked for at ${(a.t / 1000).toFixed(1)} s`);
  if (arg('--log', null) !== null) fs.writeFileSync(arg('--log'), JSON.stringify(log.map(({ spent, ...r }) => r)));
  for (const w of load) await w.terminate();
  await P.shut(); process.exit(0);
})().catch((e) => { console.log('RED', e.stack); process.exit(1); });
