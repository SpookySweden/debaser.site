// @serial: a stopwatch.
/**
 * WHAT THE CROWD COSTS, old against new by turns on one computer, over the film's own road (720 pictures), each ride a process of its own. GitHub's computers, never SERVER.
 *   node Temp/every-speck/cost.cjs <the other tree> [young | middle | old] [--pairs 2]      prints PAIR lines
 *   node Temp/every-speck/cost.cjs --sum <log> ...                                          several computers' pairs put together
 * The crowd's own time (what `drawCrowd` takes) and the whole picture's. Once more with the time split in four, on this tree only (`--parts`).
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process'), MINE = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : or), which = ['young', 'middle', 'old'].find((w) => argv.includes(w)) ?? 'middle';
const at = (l, f) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * f))] ?? 0; };
if (argv[0] === '--one') {
  const { ride } = require('./road.cjs'), crowd = [], whole = [], slow = []; let first = 0, room = 0;
  ride(which, argv[1], (n, T) => { const t = T.took[T.took.length - 1] ?? 0; if (t > 0) crowd.push(t); if (argv.includes('--parts')) slow.push([t, n, T.A.crowdSeen().anew ?? 0]); whole.push(T.ms); first = T.first; if (n === 719) room = T.A.crowdSeen()?.x.buffer.byteLength ?? 0; }, { times: argv.includes('--parts') }); if (slow.length > 0) console.log(`SLOW ${which}: ${slow.sort((a, b) => b[0] - a[0]).slice(0, 12).map(([t, n, a]) => `picture ${n} ${t.toFixed(1)} ms (${a} clusters dealt)`).join(', ')}`);
  const parts = argv.includes('--parts') ? [0, 1, 2, 3].map((k) => [at(globalThis.__crowd.map((c) => c[k]), 0.5), at(globalThis.__crowd.map((c) => c[k]), 0.95)]) : undefined;
  console.log(`ONE ${JSON.stringify({ crowd: [at(crowd, 0.5), at(crowd, 0.95), at(crowd, 1)], over: crowd.filter((t) => t > 6).length / crowd.length, whole: [at(whole, 0.5), at(whole, 0.95)], parts, first, room })}`);
} else if (argv[0] === '--sum') {
  const pairs = argv.slice(1).flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(/PAIR (\{.*\})/g)].map((m) => JSON.parse(m[1]))), by = {}; for (const p of pairs) (by[p.which] ??= []).push(p);
  for (const [w, l] of Object.entries(by)) { console.log(`${w}: ${l.length} pairs, ${new Set(l.map((p) => p.cpu)).size} kinds of processor`);
    for (const [name, get] of [['the crowd, middle', (r) => r.crowd[0]], ['the crowd, one in twenty', (r) => r.crowd[1]], ['the crowd, worst', (r) => r.crowd[2]], ['the crowd\'s very first picture, its tables and all', (r) => r.first], ['its memory, MB (not ms)', (r) => r.room / 1e6], ['the whole picture, middle', (r) => r.whole[0]], ['the whole picture, one in twenty', (r) => r.whole[1]]]) { const a = l.map((p) => get(p.old)), b = l.map((p) => get(p.new)), d = l.map((_, i) => b[i] / a[i]); console.log(`  ${name}: old ${at(a, 0.5).toFixed(2)} ms (${at(a, 0).toFixed(1)} to ${at(a, 1).toFixed(1)}), new ${at(b, 0.5).toFixed(2)} ms (${at(b, 0).toFixed(2)} to ${at(b, 1).toFixed(2)}); new is ${(100 * at(d, 0.5)).toFixed(1)} in 100 of old, cheaper in ${d.filter((v) => v < 1).length} of ${l.length}`); } }
} else {
  const other = path.resolve(argv[0]), run = (root, ...more) => { const r = spawnSync(process.execPath, [__filename, '--one', root, which, ...more], { encoding: 'utf8', maxBuffer: 1 << 26, env: { ...process.env, NODE_PATH: path.join(MINE, 'node_modules') } }); if (r.status !== 0) throw new Error(r.stderr); if (more.length > 0) console.log(r.stdout.match(/^SLOW.*$/m)?.[0]); return JSON.parse(r.stdout.match(/ONE (\{.*\})/)[1]); }, cpu = os.cpus()[0].model.trim();
  console.log(`${which}, ${cpu}`);
  for (let n = 0; n < Number(opt('--pairs', 2)); n += 1) { const pair = { which, cpu }; for (const side of n % 2 ? ['new', 'old'] : ['old', 'new']) pair[side] = run(side === 'old' ? other : MINE); console.log(`PAIR ${JSON.stringify(pair)}`); }
  if (argv.includes('--parts')) { const p = run(MINE, '--parts').parts; console.log(`PARTS new, middle and one in twenty: ${['the dust', 'the dealing', 'the laying down', 'carrying the picture'].map((w, k) => `${w} ${p[k].map((v) => v.toFixed(2)).join(' / ')}`).join(', ')} ms`); }
}
