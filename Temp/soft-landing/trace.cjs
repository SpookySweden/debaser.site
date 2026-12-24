/*
 * SOFT LANDING, part 1: where a fall's long pictures come from. One fall, watched by the engine's own profiler (a look every 0.2 ms); each look
 * is given to a named part by the innermost function it knows, and each picture gets its own sum. Then up again, everything of that world
 * forgotten, and the very same fall a second time: what is dear only the first time is code running before it has been made fast.
 *   node Temp/soft-landing/trace.cjs [green|sand|ocean|ice] [seconds] [new|old] [over ms]
 */
const { Session } = require('node:inspector/promises');
const B = require('./lib.cjs');
const [kind = 'green', secs = '2', which = 'new', over = '20'] = process.argv.slice(2);

/** Innermost first: the first name of these on a look's stack says the part. */
const PARTS = [
  ['clearing up memory', /^\(garbage collector\)$/],
  ['tiles baked on the page', /^(bakeTile|bakeRiversSome)$/],
  ['tiles taken over', /^land$/],
  ['tiles sent, sorted, let go', /^(sendWanted|sendMore|bakeSome|letGo|bakeAgain|bind|ready)$/],
  ['ball to ground: world made', /^(madeSome|newWorld|worldSteps|meansSteps|seenOf|detailRows|tilesSteps)$/],
  ['small pictures to warm up', /^warmUp$/],
  ['clouds', /^(deckAt|deckBetween|deckBetweenRow|cloudAt|cloudOver|cloudNear|cloudRow|flowOf)$/],
  ['ground: rays', /^(raycastGrid|rayColumn|gridRay)$/],
  ['ground: samples', /^sampleRow$/],
  ['sky', /^(skyCell|skyBlock|skyRow|coverFrame|depthStrength|airFrame|glowRow|skyInk|skyInkAt|sky[A-Z]\w*)$/],
  ['ground: cells', /^(blockRow|generalBlock|landBlock|crispBlock|glintRow|\w+Block)$/],
  ['ground: the rest', /^(terrainDraw|drawOnce)$/],
  ['step: weather', /^(stepWeather|weatherOf|stepClimate)$/],
  ['step: the rest', /^(step|step[A-Z]\w*)$/],
  ['the rest of the picture', /./],
];

async function watched(p, seconds, orbit = false) {
  const s = new Session();
  s.connect();
  await s.post('Profiler.enable');
  await s.post('Profiler.setSamplingInterval', { interval: 200 });
  await s.post('Profiler.start');
  const spans = [];
  const sent0 = p.count.sent;
  const base = Number(process.hrtime.bigint() / 1000n) - performance.now() * 1000;
  const tiles = [];
  const heard = (i, q) => { const to = performance.now(); spans.push([(to - q.ms) * 1000 + base, to * 1000 + base]); const wt = [...p.sky().terrain.seen.values()].pop()?.tiles; tiles.push(wt === undefined ? 0 : wt.count - wt.wanted.length); };
  const seen = [];
  const pictures = orbit ? (await B.play(p, 120, undefined, (i, ms, step) => { seen.push({ ms, step, high: B.high(p), down: false }); heard(i, seen[i]); }), seen) : await B.fall(p, seconds, { each: heard });
  const { profile } = await s.post('Profiler.stop');
  s.disconnect();
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const partOf = new Map();
  const deep = new Map();
  for (const n of profile.nodes) {
    let part = null;
    for (let id = n.id; id !== undefined && part === null; id = parent.get(id)) {
      const name = byId.get(id).callFrame.functionName;
      part = PARTS.slice(0, -1).find(([, re]) => re.test(name))?.[0] ?? null;
    }
    partOf.set(n.id, part ?? 'the rest of the picture');
    deep.set(n.id, n.callFrame.functionName || '(no name)');
  }
  const sums = pictures.map(() => ({}));
  const fns = pictures.map(() => ({}));
  let t = profile.startTime;
  let k = 0;
  for (let n = 0; n < profile.samples.length; n += 1) {
    const from = t;
    t += profile.timeDeltas[n];
    const id = n > 0 ? profile.samples[n - 1] : profile.samples[0];
    while (k < spans.length && spans[k][1] < from) k += 1;
    for (let m = k; m < spans.length && spans[m][0] < t; m += 1) {
      const ms = (Math.min(t, spans[m][1]) - Math.max(from, spans[m][0])) / 1000;
      if (ms <= 0) continue;
      sums[m][partOf.get(id)] = (sums[m][partOf.get(id)] ?? 0) + ms;
      fns[m][deep.get(id)] = (fns[m][deep.get(id)] ?? 0) + ms;
    }
  }
  return { pictures, sums, fns, tiles, sent: p.count.sent - sent0 };
}

(async () => {
  // (`--orbit`: the first two seconds over a world in place of the fall: arriving there.)
  const orbit = process.argv.includes('--orbit');
  const p = await B.orbit({ flown: () => {}, kind, which, settle: orbit ? 0 : 90 });
  const one = await watched(p, Number(secs), orbit);
  if (!orbit) await B.rise(p);
  const two = orbit ? one : await watched(p, Number(secs));
  const out = { kind, secs, which, one, two };
  const line = (r) => { const s = B.said(r.pictures.map((q) => q.ms)); return `middle ${s.mid.toFixed(1)}  one in twenty ${s.p95.toFixed(1)}  worst ${s.worst.toFixed(1)}  over 16.7: ${s.over17}  over 33: ${s.over33}  of ${s.n}; tiles sent ${r.sent}`; };
  if (process.env.JSON_OUT) require('node:fs').writeFileSync(process.env.JSON_OUT, JSON.stringify(out));
  console.log(`${kind}, a fall of ${secs} s, ${which}\n  first time   ${line(one)}\n  second time  ${line(two)}`);
  for (const [name, r] of orbit ? [['arriving', one]] : [['first time', one], ['second time', two]]) {
    const long = r.pictures.map((q, i) => i).filter((i) => r.pictures[i].ms > Number(over));
    console.log(`  ${name}: pictures over ${over} ms`);
    for (const i of long) {
      const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
      console.log(`    ${String(i).padStart(3)} at ${r.pictures[i].high.toFixed(4)}: ${r.pictures[i].ms.toFixed(1).padStart(5)} = ${top(r.sums[i], 5)}\n${' '.repeat(26)}[${top(r.fns[i], 5)}] +${r.tiles[i] - (r.tiles[i - 1] ?? r.tiles[i])} tiles`);
    }
  }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
