// CYCLICAL GL2b, the review's point 5: the backdrop runs in a worker (backdrop.worker.ts answers the hover there), where there is
// no `window`: the list must be made in slices there too (timers), not at once. Run once.
const fs = require('fs');
const edit = (f, pairs) => {
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${f}: not once: ${a.slice(0, 80)}`);
    s = s.replace(a, b);
  }
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/sim.ts', [
  [` * In a page it is made in idle time, a slice at a time, never inside a frame (one cycle is about a second of work); where there
 * is no idle time to wait for (a check in node) it is made at once. The hover asks again until it is there.`,
   ` * In a page or the backdrop's worker (\`backdrop.worker.ts\` answers the hover there) it is made a slice at a time, in idle time where
 * the browser offers it and on a timer where it does not (a worker), never inside a frame (one cycle is about a second of work); in
 * node (a check), with neither, it is made at once. The hover asks again until it is there.`],
  [`  if (typeof window === 'undefined') return made(meetingsOf(cycle));
  if (greatBuilding !== cycle) {
    greatBuilding = cycle;
    const later = (go: (left: number) => void): void => {
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback((d) => go(d.timeRemaining()));
      else window.setTimeout(() => go(8), 50);
    };`,
   `  const scope = globalThis as { window?: unknown; WorkerGlobalScope?: unknown; importScripts?: unknown; requestIdleCallback?: (go: (d: { timeRemaining(): number }) => void) => number };
  if (scope.window === undefined && scope.WorkerGlobalScope === undefined && typeof scope.importScripts !== 'function') return made(meetingsOf(cycle));
  if (greatBuilding !== cycle) {
    greatBuilding = cycle;
    const later = (go: (left: number) => void): void => {
      if (typeof scope.requestIdleCallback === 'function') scope.requestIdleCallback((d) => go(d.timeRemaining()));
      else setTimeout(() => go(8), 50);
    };`],
]);
edit('Temp/check-cyclical-great-hover.cjs', [
  [`  globalThis.window = { requestIdleCallback: (cb) => asked.push(cb), setTimeout: () => assert.fail('requestIdleCallback is offered: no timer') };
  try {`,
   `  globalThis.window = {};
  globalThis.requestIdleCallback = (cb) => asked.push(cb);
  const timer = globalThis.setTimeout;
  globalThis.setTimeout = () => assert.fail('requestIdleCallback is offered: no timer');
  try {`],
  [`  } finally {
    delete globalThis.window;
  }
}
console.log('check-cyclical-great-hover: all held');`,
   `  } finally {
    delete globalThis.window;
    delete globalThis.requestIdleCallback;
    globalThis.setTimeout = timer;
  }
}

// 5. In the backdrop's worker (backdrop.worker.ts answers the hover there): no window and no idle callback, so timers, in slices.
{
  const timers = [];
  globalThis.WorkerGlobalScope = function WorkerGlobalScope() {};
  const timer = globalThis.setTimeout;
  globalThis.setTimeout = (cb, ms) => timers.push({ cb, ms });
  try {
    const { cosmos } = open(88, 0.3);
    let d = -1;
    const f = cosmos.rails.f;
    const all = G.meetingsOf(R.makeCycle(0, cosmos.cycle.n, { detail: 'high' }));
    for (let k = 0; k < cosmos.cycle.matter.n && d < 0; k += 1) {
      const patch = patchOf(cosmos, k);
      if (k !== S.homeDotOf(cosmos.cycle) && cosmos.rails.matterIn[k] !== 1 && all.some((m) => (m.i === patch || m.j === patch) && m.end > f)) d = k;
    }
    assert.ok(d >= 0, 'a galaxy with a meeting ahead in cycle 88');
    assert.ok(!/MEET|TAKEN BY/.test(lastLine(S.galaxyLine(cosmos, d))) && timers.length === 1, \`in a worker the first hover says no meeting yet and sets one timer (\${timers.length})\`);
    let slices = 0;
    while (timers.length > 0) {
      slices += 1;
      assert.ok(slices < 5000, 'the timed slices end');
      const t = timers.shift();
      assert.ok(t.ms >= 16, \`a slice waits for the next turn of the worker (\${t.ms} ms)\`);
      t.cb();
    }
    assert.ok(slices > 1, \`made over several timed slices (\${slices}), not at once\`);
    assert.ok(/^(MEETS|MEETING|MET) A /.test(lastLine(S.galaxyLine(cosmos, d))), 'then the same hover says its meeting');
    console.log(\`5. in the worker: \${slices} timed slices, then "\${lastLine(S.galaxyLine(cosmos, d))}"\`);
  } finally {
    delete globalThis.WorkerGlobalScope;
    globalThis.setTimeout = timer;
  }
}
console.log('check-cyclical-great-hover: all held');`],
  [` *   4. IN A PAGE: nothing is made inside a frame (no idle work asked for by steps alone); the first hover asks for idle time and
 *      says no meeting yet; once the idle slices have run, the same hover says it.`,
   ` *   4. IN A PAGE: nothing is made inside a frame (no idle work asked for by steps alone); the first hover asks for idle time and
 *      says no meeting yet; once the idle slices have run, the same hover says it;
 *   5. IN THE WORKER (backdrop.worker.ts answers the hover; no window, no idle callback): made over several timed slices, not at once.`],
]);
edit('Temp/cyclical/mutate-great-hover.cjs', [
  [`  { name: 'the list is made inside a frame',`,
   `  { name: 'in the worker the list is made at once (no window read as node)', file: SIM, from: "scope.window === undefined && scope.WorkerGlobalScope === undefined && typeof scope.importScripts !== 'function'", to: "scope.window === undefined" },
  { name: 'the list is made inside a frame',`],
  [`from: "  if (typeof window === 'undefined') return made(meetingsOf(cycle));", to: '  return made(meetingsOf(cycle));' }`,
   `from: "  if (scope.window === undefined && scope.WorkerGlobalScope === undefined && typeof scope.importScripts !== 'function') return made(meetingsOf(cycle));", to: '  return made(meetingsOf(cycle));' }`],
]);
console.log('ok');
