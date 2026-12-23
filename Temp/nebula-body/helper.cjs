/* NEBULA BODY: the helper's two promises (NEBULA LOOK's review, 2026-12-23), on a real look of the page's with its cloud asked ten times over, fine:
 *   1. a cloud the look in hand needs is never let go: looked at twice, each is made once;
 *   2. no long silence: on a machine twenty times as slow as this one, a word at least every so often (the page gives a helper up after 20 s).
 * Then the same with each mend taken out again, which must be caught. node Temp/nebula-body/helper.cjs [n=10] */
const { loader, home, ROOT } = require('./world.cjs'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const N = Number(opt.n ?? 10), SIDE = 96, SLOW = Number(opt.slow ?? 20), F = 'nebula/helper.ts';
function asked() {
  const L = loader(ROOT), H = L.of('starfieldplus/nebula/helper.ts'), Y = L.of('starfieldplus/nebula/live.ts'), line = []; let look = null; Y.NEBULAE.on = true;
  H.nebulaThread.start = () => { const said = [], helper = H.makeHelper((m) => said.push(m), () => 0), it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => { if (m.type === 'look' && m.parts.length > 0) look ??= m; line.push(() => { helper.take(m); for (let k = 0; k < 60 && helper.more(); k += 1) helper.goOn(); while (said.length > 0) it.onmessage?.({ data: said.shift() }); }); } }; return it; };
  const p = home(L, { w: 384, h: 216, changes: { cell: 5 } });
  for (let k = 0; k < 900 && look === null; k += 1) { p.step(1000 / 60); while (line.length > 0) line.shift()(); p.draw(); }
  if (look === null) throw new Error('the page asked for no look');
  return look;
}
const look = asked();
function run(swaps, patient) {
  const H = loader(ROOT, swaps).of('starfieldplus/nebula/helper.ts'), clock = () => performance.now() * SLOW;
  let made = 0, last = clock(), silence = 0, seen = 0;
  const helper = H.makeHelper((m) => { const t = clock(); silence = Math.max(silence, t - last); last = t; if (m.type === 'seen') seen += 1; }, clock);
  const parts = Array.from({ length: N }, (_, k) => ({ ...look.parts[0], block: { name: `q${k}`, side: SIDE, making: Object.defineProperty({ ...look.parts[0].block.making }, 'counted', { enumerable: true, get() { made += 1; return 1; } }) } }));
  const msg = (id) => ({ type: 'look', id, parts, frames: look.frames.slice(0, 1), inks: look.inks, long: look.long, ...(patient ? { patient: true } : {}) });
  for (const id of [1, 2]) { last = clock(); helper.take(msg(id)); while (helper.more()) helper.goOn(); }
  return { made, silence: silence / 1000, seen };
}
let bad = 0;
const say = (ok, text) => { if (!ok) bad += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); };
for (const patient of [false, true]) { const r = run([], patient), how = patient ? 'a patient look' : 'a look'; say(r.seen === 2, `${how} of ${N} fine clouds, twice: ${r.seen} answered`); say(r.made === N, `${how}: each made once: ${r.made} made of ${N}`); say(r.silence < 10, `${how}: the longest silence ${r.silence.toFixed(1)} s, on a machine ${SLOW} times as slow (given up after 20)`); }
const a = run([[F, "      if (wanted?.has(old) === true) continue;\n", '']], false); say(a.made > N, `planted, "let go what is wanted": ${a.made} made of ${N}`);
const b = run([[F, "    if (now() - word <= BUSY_MS) return;\n", '    if (now() > 0) return;\n']], false); say(b.silence > 20, `planted, "says no word": silent for ${b.silence.toFixed(1)} s`);
console.log(bad === 0 ? 'both promises kept' : `${bad} broken`); process.exit(bad === 0 ? 0 : 1);
