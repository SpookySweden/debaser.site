import { fireBackdropAction } from '../runtime';
import { nextBackdropScene } from '../scene-road';
import { CYCLE_EPOCH, SPREAD_TO, STILL_FROM, universeMs } from './cycle';
import { goesOn, KEPT_AS, ownAt, PAST_THE_TURN, readHeld, readKept, stands, type Held } from './device';
import { DEVICE_SAYS, isDeviceAnswer } from './device-switch';
import { cycleMs, sandboxNow, scrubTo, setSandbox, simNow, subscribeToSandbox, type SimClock } from './sandbox';

/**
 * THE DEVICE on the page (`device.ts` is its law): the one record there is, kept in this browser alone, and the only one that writes it. It follows SANDBOX's clock, tells the sky each second, and answers the row's keys
 * (`DeviceShelf.tsx`), which only shows what is here. No React.
 */
export type DevicePage = { readonly held: Held | null; readonly word: string; readonly busy: boolean; /** `[ LET GO ]` was pressed once. */ readonly sure: boolean };
export const NO_DEVICE: DevicePage = { held: null, word: '', busy: false, sure: false };
let page: DevicePage = NO_DEVICE;
const listeners = new Set<() => void>();
export const devicePage = (): DevicePage => page;
export function subscribeToDevice(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function change(next: Partial<DevicePage>): void {
  page = { ...page, ...next };
  for (const listener of listeners) listener();
}

const real = (): number => universeMs(Date.now());
const tell = (): void => fireBackdropAction('cyclical', DEVICE_SAYS.held + JSON.stringify(page.held));
/** Written to this browser; false: it refused. */
function write(held: Held | null): boolean {
  try {
    if (held === null) window.localStorage.removeItem(KEPT_AS);
    else window.localStorage.setItem(KEPT_AS, JSON.stringify(held));
    return true;
  } catch {
    return false;
  }
}
/** The one way the record changes: here, in the browser, and in the sky. */
function keep(held: Held | null, word = page.word): void {
  change({ held, word: write(held) ? word : 'THIS BROWSER WOULD NOT KEEP IT: IT LASTS UNTIL THE PAGE IS CLOSED' });
  tell();
}

/* ---------------------------------------------------------------- its clock, as SANDBOX's goes */

let clock: SimClock | null = null;
let minutes = 60;
/** Each time the universe's clock is another (paused, quicker, dragged, home again) what has gone by within is written down by the old one, and it goes on by the new: nothing within moves for a drag. */
function follow(): void {
  const now = sandboxNow().clock;
  const was = clock;
  if (was === now) return;
  clock = now;
  const { held } = page;
  // (Let in or laid down it goes by that universe's own time, wherever the strip stands.)
  if (held === null || held.state !== 'sealed') return;
  const at = real();
  // (Just begun: it has stood since it was last written.)
  const from = was === null ? held.at : simNow(was, at);
  keep(goesOn(was === null ? { ...held, runs: false } : held, from, { to: simNow(now, at), runs: now.own }));
}
/** What is said when its sun has burnt out within. */
const BURNT = (name: string): string => `THE SUN OF ${name} HAS BURNT OUT, AND WITH ITS LIGHT THE SHELL WENT`;
const simHere = (): number => simNow(clock ?? sandboxNow().clock, real());
/** The universe's number and share at `sim`. */
export function universeAt(sim: number, each = minutes): { n: number; f: number } {
  const t = (sim - CYCLE_EPOCH) / cycleMs(each);
  return { n: Math.floor(t), f: t - Math.floor(t) };
}

/** Ten times a second: how far the run through the end is, and whether its sun still burns: with the last of its light the shell opens by itself, into the universe there is, or into nothing. */
function look(): void {
  runOn();
  const { held } = page;
  if (held === null || held.state !== 'sealed' || page.busy || stands(held, ownAt(held, simHere()))) return;
  void one(async () => keep((await ask(DEVICE_SAYS.open)).held, BURNT(held.name)));
}

/** Begun with the row, and ended with it (SANDBOX shut: within, time stands from there on). */
export function startDevice(): () => void {
  let kept: Held | null = null;
  try {
    kept = readKept(window.localStorage.getItem(KEPT_AS));
  } catch {
    // (A browser that keeps nothing: nothing was kept.)
  }
  change({ ...NO_DEVICE, held: kept });
  clock = null;
  follow();
  tell();
  const stop = subscribeToSandbox(follow);
  const often = window.setInterval(look, 100);
  const each = window.setInterval(() => {
    // (Not while the sky is asked for something: its answer is the newer.)
    if (page.busy) return;
    tell();
    const { held } = page;
    if (held !== null && held.state === 'sealed') write(goesOn(held, simHere(), {}));
  }, 1000);
  return () => {
    stop();
    window.clearInterval(often);
    window.clearInterval(each);
    run = null;
    const { held } = page;
    if (held === null || held.state !== 'sealed') return;
    page = { ...page, held: goesOn(held, simHere(), { runs: false }) };
    write(page.held);
    tell();
    clock = null;
  };
}
export const deviceMinutes = (each: number): void => void (minutes = each);

/* ---------------------------------------------------------------- the run through the end */

/**
 * `[ SEE IT OUTLAST THE END ]`: to the end, through the black, the next opening, and on past the first suns there. Each part is given its own time, whatever the CYCLE: the black, in which there is nothing but what is within,
 * long enough to be felt, and the opening to be seen. Any touch ends it, where it is (`SandboxStrip.tsx` stopWatch).
 */
const PARTS = { end: 12_000, black: 15_000, opening: 16_000, suns: 12_000 } as const;
type Part = { to: number; ms: number };
let run: { parts: Part[]; clock: SimClock } | null = null;
function runOn(): void {
  if (run === null) return;
  // (Somebody else has the clock since.)
  if (sandboxNow().clock !== run.clock) {
    run = null;
    return;
  }
  const at = real();
  const sim = simNow(run.clock, at);
  if (sim < run.parts[0].to) return;
  run.parts.shift();
  if (run.parts.length === 0) run = null;
  else go(run.parts, at, sim);
}
function go(parts: Part[], at: number, sim: number): void {
  const { to, ms } = parts[0];
  const next: SimClock = { own: true, anchorReal: at, anchorSim: sim, speed: Math.max(1.001, (to - sim) / ms), paused: false, watch: { to }, glide: null, pace: 0, world: 0, length: cycleMs(minutes) };
  run = { parts, clock: next };
  setSandbox({ ...sandboxNow(), clock: next });
}
export function outlast(): void {
  const at = real();
  const sim = simHere();
  const length = cycleMs(minutes);
  const { n } = universeAt(sim);
  const turn = CYCLE_EPOCH + (n + 1) * length;
  const parts = [
    { to: turn - (1 - STILL_FROM) * length, ms: PARTS.end },
    { to: turn, ms: PARTS.black },
    { to: turn + SPREAD_TO * length, ms: PARTS.opening },
    { to: turn + PAST_THE_TURN * length, ms: PARTS.suns },
  ].filter((part) => part.to > sim);
  change({ word: '', sure: false });
  fireBackdropAction('cyclical', DEVICE_SAYS.inside);
  go(parts, at, sim);
}
export const isRunning = (): boolean => run !== null;

/* ---------------------------------------------------------------- the row's keys */

/** How long the sky may take: to find a sun, or to make another universe, a slow machine needs some seconds. */
const ANSWERS_MS = 15_000;
/** Asks the sky for something, and waits for its answer. */
async function ask(word: string): Promise<{ held: Held | null; why: string; at?: number }> {
  const answer = nextBackdropScene(ANSWERS_MS);
  fireBackdropAction('cyclical', word);
  const said = await answer;
  return isDeviceAnswer(said) ? { held: readHeld(said.device), why: said.why, at: said.at } : { held: null, why: 'THE SKY DID NOT ANSWER. TRY AGAIN' };
}
async function one(act: () => Promise<void>): Promise<void> {
  if (page.busy) return;
  change({ busy: true, sure: false, word: '' });
  try {
    await act();
  } finally {
    change({ busy: false });
  }
}
/** What was seen within since is newer in the sky's record than in this one. */
function newer(said: Held | null): void {
  const { held } = page;
  if (said !== null && held !== null && held.state === 'sealed') keep({ ...held, kept: said.kept, place: said.place, pattern: said.pattern });
}
/** When suns may shine on the map; and where the strip is put to find one, if it stands anywhere else or none is found there (past the middle it goes by the universe: one is dark by minute 6, another not). */
const SUNS = { from: 0.28, to: 0.7, at: 0.4 } as const;
export const find = (): Promise<void> =>
  one(async () => {
    const { n, f } = universeAt(simHere());
    let other = f < SUNS.from || f > SUNS.to;
    if (other) await moveTo(n, SUNS.at);
    let { why } = await ask(DEVICE_SAYS.find);
    if (why !== '' && !other) {
      other = true;
      await moveTo(n, SUNS.at);
      ({ why } = await ask(DEVICE_SAYS.find));
    }
    change({ word: why !== '' || !other ? why : `NO SUNS SHONE AT THAT MOMENT, SO THE STRIP WENT TO MINUTE ${Math.floor(SUNS.at * minutes)}` });
  });
export const seal = (): Promise<void> =>
  one(async () => {
    const { held, why } = await ask(DEVICE_SAYS.seal);
    if (held === null) return change({ word: why });
    clock = sandboxNow().clock;
    keep(goesOn({ ...held, runs: clock.own }, held.at, { to: simHere() }), '');
  });
export const cross = (to: 'inside' | 'outside'): Promise<void> =>
  one(async () => {
    const { held, why } = await ask(DEVICE_SAYS[to]);
    newer(held);
    change({ word: why });
  });
export function setRate(rate: number): void {
  const { held } = page;
  if (held !== null) keep(goesOn(held, simHere(), { rate }), '');
}

/** The sky needs a moment for another universe. */
const SETTLES_MS = 250;
/** The strip put to a share of a universe. */
async function moveTo(n: number, share: number): Promise<void> {
  setSandbox({ ...sandboxNow(), clock: scrubTo(sandboxNow().clock, real(), CYCLE_EPOCH + (n + share) * cycleMs(minutes)) });
  await new Promise((done) => setTimeout(done, SETTLES_MS));
}
/** Into the universe after its own (or the one there is, past that; or where it was let in or laid down), where its pattern has grown: at the hour there is, if its suns can shine then, else a third of the way on. */
export const ahead = (): Promise<void> =>
  one(async () => {
    const { held } = page;
    if (held === null) return;
    const { n, f } = universeAt(simHere());
    const to = held.state !== 'sealed' && held.into !== undefined ? held.into : Math.max(n, held.minutes === minutes ? held.n + 1 : n);
    const seenAt = async (share: number | null) => {
      if (share !== null) await moveTo(to, share);
      return ask(DEVICE_SAYS.ahead);
    };
    // (Let in: wherever the strip stands since; else from where it came in.)
    let said = await seenAt(held.state === 'open' ? (n === to ? null : universeAt(held.at).f + 0.01) : n !== to || f < 0.3 || f > 0.6 ? 0.34 : null);
    // (Its sun is not alight then: to when it is.)
    if (said.at !== undefined) said = await seenAt(said.at);
    newer(said.held);
    change({ word: said.why });
  });
export function layDown(): void {
  const { held } = page;
  if (held === null) return;
  const sim = simHere();
  const { n } = universeAt(sim);
  change({ sure: false });
  keep({ ...goesOn(held, sim, { runs: false }), state: 'laid', into: n }, `LAID DOWN IN UNIVERSE ${n.toLocaleString('en-US')}: IT GROWS THERE, IN YOUR SANDBOX ALONE`);
}
/** `[ LET IT IN HERE ]`: the shell opened at the moment the strip stands at; and, open, `[ FORGET ]`. Each asked twice. */
export function letGo(): void {
  const { held, sure } = page;
  if (held === null) return;
  if (!sure) return change({ sure: true });
  change({ sure: false });
  if (held.state !== 'sealed') return keep(null, `${held.name} IS FORGOTTEN`);
  void one(async () => {
    const { held: open, why } = await ask(DEVICE_SAYS.open);
    if (open === null) return change({ word: why });
    const { n, f } = universeAt(open.at);
    keep(open, `${open.name} IS A PART OF UNIVERSE ${n.toLocaleString('en-US')} FROM MINUTE ${Math.floor(f * minutes)} ON, AND HAS BEEN EVER SINCE`);
  });
}
