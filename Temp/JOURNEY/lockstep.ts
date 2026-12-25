/* eslint-disable */
// THE JOURNEY's ride, put into the sky's own thread in the ride's copy of the tree (never in the tree): THE SKY GOES BY COUNTED STEPS AND NOT BY A CLOCK, and no step is taken while any helper is still at work.
// So a slow machine and a quick one draw the same picture after the same rolls. `ride.cjs` lets it go (`grant`) after each roll; it stands still again when nothing moves and nothing has been asked for a while.
const G = globalThis as any;
const real = { perf: performance.now.bind(performance), wait: setTimeout.bind(globalThis), post: (self as any).postMessage.bind(self) };
const STEP = 1000 / 60;
let now = 1000, base = Date.now(), pace = 1, seed = 7;
Object.defineProperty(performance, 'now', { value: () => (now += 0.001), configurable: true, writable: true });
Date.now = () => base + (now - 1000) * pace;
Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

/* What is still on its way: files, short timers, and helpers that have not told that they are at rest (`quiet.ts` in each). */
let coming = 0, pings = 0;
const waits = new Map<number, string>();
const all = new Set<any>();
/** The web's cloth woven finer, leaf by leaf, for the view of the moment: waited for once the camera stands. On the way it would be made afresh for every picture (three minutes a roll), and nothing but the pictures between two stills hangs on it. */
const leaves = new Set<number>();
G.__coming = (p: Promise<unknown>) => { coming += 1; p.then(() => (coming -= 1), () => (coming -= 1)); return p; };
G.setTimeout = (run: any, ms = 0, ...a: any[]) => { if (!(ms <= 200)) return real.wait(run, ms, ...a); coming += 1; return real.wait((...b: any[]) => { coming -= 1; run(...b); }, ms, ...a); };
const asked = new Map<{ its: string }, number>();
let since = 0;
const Plain = G.Worker;
if (Plain !== undefined) G.Worker = class extends Plain {
  mine = new Set<number>(); its: string;
  constructor(url: any, how?: any) {
    super(url, how);
    this.its = 'helper';
    all.add(this);
    (this as any).addEventListener('message', (e: any) => { if (e.data?.type !== '__pong') return; e.stopImmediatePropagation(); leaves.delete(e.data.id); this.its = e.data.its; waits.delete(e.data.id); this.mine.delete(e.data.id); });
    (this as any).addEventListener('error', () => this.off());
  }
  tell(m: any) { super.postMessage(m); }
  off() { for (const id of this.mine) { waits.delete(id); leaves.delete(id); } this.mine.clear(); }
  postMessage(...a: any[]) { super.postMessage(...a); const id = (pings += 1); waits.set(id, this.its); this.mine.add(id); if (a[0]?.leaf !== undefined) leaves.add(id); since = 0; asked.set(this, steps); super.postMessage({ type: '__ping', id }); }
  terminate() { all.delete(this); this.off(); super.terminate(); }
};
const busy = (rolls = false) => coming > 0 || waits.size > (rolls ? leaves.size : 0);
/** What the threads have let go of is given back after each roll: the web in depth fills eight thousand million bytes else. */
const sweep = () => { G.gc?.(); for (const one of all) one.tell({ type: '__sweep' }); };

/* The page's messages: kept while the sky stands, and answered at once; what it draws goes to the page with the next answer. */
let hear: (e: { data: any }) => void = () => {}, state: () => any = () => null, begun = false, steps = 0, running = false;
const page: any = { pointer: null }, told: any = { meters: null };
const rolls: any[] = [], said = new Set<string>();
(self as any).postMessage = (m: any, ...rest: any[]) => {
  if (m?.type !== 'drawn') return real.post(m, ...rest);
  for (const k of ['card', 'scene', 'marks']) if (m[k] !== undefined) told[k] = m[k];
  if (m.meters !== null) told.meters = m.meters;
};
const step = (n: number, meters = false) => { now += n * STEP; const { pointer, ...more } = page; hear({ data: { type: 'step', steps: n, pointer, meters, ...more } }); for (const k of Object.keys(more)) delete page[k]; steps += n; };
const near = (a: number, b: number, by: number) => Math.abs(a - b) < by;
/** What isn't at rest yet by the sky's own cameras; an empty list: nothing moves. */
function moves(part: string): string[] {
  const s = state(), out: string[] = [];
  if (s === null) return ['no sky'];
  const web = G.__web, o = G.__out;
  if (part === 'in') { if (web === undefined || web.view === 'wait') out.push('the web is not there'); else { if (web.going !== 0) out.push('the web: still rolling'); if (web.comes) out.push('the web: strands coming in'); /* (Its resting picture is made anew for ever as the hour goes by, one going over into the next: that is no end to wait for.) */ } return out; }
  if (o !== undefined && (o.k > 0 || o.to > 0)) { if (o.waits) out.push('past the map: the web is not there'); else if (!(near(o.k, o.to, 0.001) || o.k >= o.far * 0.9995)) out.push('past the map: still rolling'); return out; }
  if (s.rung !== 'cosmos' && s.rung !== 'galaxy') return ['between map and galaxy'];
  if (s.rung === 'cosmos') { const { cam, camTo } = s.cosmos.root; if (!near(Math.log(cam.z / camTo.z), 0, 0.002)) out.push('the map: still rolling'); if (s.due) out.push('the map: a galaxy is being made'); return out; }
  const v = s.galaxy?.visit;
  if (!v) return out;
  if (v.terrain) { if (!near(v.terrain.c.lh, v.terrain.c.lhAim, 0.004)) out.push('over ground: still rolling'); }
  else { if (v.arrive < 1) out.push('a flight'); if (!near(Math.log(v.shown / v.zoom), 0, 0.003)) out.push('in a galaxy: still rolling'); }
  if (G.__landSent && !G.__opened && !G.__landFailed) out.push('the land has not opened');
  const L = G.__SEEN;
  if (L !== undefined && v.terrain) {
    if (!L.land && L.failed === null) out.push('the land is not drawn yet');
    if (L.round !== null && L.round.told.waiting > 0) out.push(`the land: ${L.round.told.waiting} squares wait`);
    if (L.round !== null && L.round.moving) out.push('the land: squares rising');
    const shade = L.round?.near?.shade; if (shade && (shade.near?.job || shade.middle?.job)) out.push('the land: a shadow being laid');
  }
  return out;
}
/** Lets the sky go: `least` steps, and on until for `quiet` steps nothing has moved and nothing been asked of a helper; `most` real ms after all of it came to rest, or `whole` after the roll, it is LATE. */
async function grant({ part, least = 30, quiet = 45, asks = 150, most = 60_000, whole = 240_000 }: any) {
  running = true; G.__rest = null;
  const began = real.perf(), first = steps, channel = new MessageChannel(); let go: () => void = () => {}, calm = 0, rested = 0, stood = 0, still: string[] = [];
  channel.port1.onmessage = () => go();
  const breath = () => new Promise<void>((done) => { go = done; channel.port2.postMessage(0); });
  const idle = async () => { while (busy(still.some((w) => /rolling/.test(w))) && real.perf() - began < whole && (rested === 0 || real.perf() - rested < most)) await new Promise((r) => real.wait(r, 3)); };
  await idle();
  step(0); // (the pointer, where it is now)
  for (const a of rolls.splice(0)) hear({ data: a });
  let late: string[] = [], on: string[] = [];
  for (;;) {
    await idle();
    // (The land is drawn by a card the processor imitates: one picture to six steps, as a slow page has it.)
    const land = G.__SEEN?.land === true && state()?.galaxy?.visit?.terrain, n = land ? 6 : 1;
    step(n, steps % 30 < n);
    since += 1; await breath();
    still = moves(part);
    if (still.length > 0) calm = rested = 0; else { calm += 1; stood += n; if (rested === 0) rested = real.perf(); }
    const need = land ? 14 : quiet;
    if (steps - first >= least && calm >= need && since >= need && !busy()) break;
    const t = real.perf();
    // (Some ask on for ever, though nothing moves and every answer is there: the clouds live, and are looked at anew every so often. It ends after so many steps, the same everywhere; not LATE, but told: `on`.)
    if (stood >= asks && still.length === 0 && !busy()) { on = [...new Set([...asked].filter(([, at]) => steps - at < need).map(([one]) => one.its))]; break; }
    if ((rested > 0 && t - rested > most) || t - began > whole) {
      late = [...new Set([...still, ...[...waits.values()].map((n) => `${n}: at work`), ...(coming > 0 ? ['a file or a timer'] : [])])]; if (late.length === 0) late = ['only just']; break;
    }
  }
  running = false;
  sweep();
  G.__rest = { steps: steps - first, ms: Math.round(real.perf() - began), late, on };
}
G.__grant = (how: any) => void grant(how).catch((e) => { G.__rest = { steps: 0, ms: 0, on: [], late: [`the ride broke: ${e?.stack}`] }; });
G.__now = () => ({ pointer: page.pointer, rolls: rolls.length, running, busy: [...new Set(waits.values())], coming, rung: state()?.rung, said: [...said] });

export function rideDoor(its: (e: { data: any }) => void, of: () => unknown): void {
  hear = its; state = of as () => any;
  self.onmessage = ({ data: m }: MessageEvent) => {
    if (m.type === '__clock') { base = m.at; pace = m.pace; G.__isSky = true; return; }
    if (G.__isSky !== true) return its({ data: m });
    if (m.type === 'init') { its({ data: m }); begun = true; return; }
    if (m.type === 'step') {
      // (Where the page's windows and bars are is told once, before the first step: later it comes whenever the page gets to it.)
      for (const k of ['values', 'palette', 'ground', 'solids']) if (m[k] !== undefined && (k !== 'solids' || steps === 0)) page[k] = m[k];
      page.pointer = m.pointer;
      if (!begun) return;
      const { meters, ...news } = told;
      for (const k of Object.keys(news)) delete told[k];
      return real.post({ type: 'drawn', meters: m.meters ? (meters ?? []) : null, ...news });
    }
    if (m.type === 'probe') return real.post({ type: 'probed', id: m.id, text: null });
    if (m.type === 'action' && /^(wheel|zoom)-/.test(m.name)) return void rolls.push(m);
    if (m.type === 'action') said.add(m.name);
    its({ data: m });
  };
}
