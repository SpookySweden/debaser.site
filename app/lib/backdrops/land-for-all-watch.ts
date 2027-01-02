/**
 * LAND FOR EVERYBODY, who watches (`./land-for-all.ts` sends for it, only with its switch on): which universe this is, whether it has a world whose land lies ready, whether one goes to that world, and so what is asked for, and when:
 *   its universe's small file     once OMEGA has stood for ten seconds, and the next one's when the universe turns over
 *   the first four files    when one chooses that world or its galaxy, or its disc is wider than 40 cells
 *   the land's code, and that world dressed in its small sheet, from a point on     when those four are there
 *   its helpers and the card's programs     when that world itself is followed, or so wide
 *   the other files         as one falls (`./land-for-all-on.ts` asks for them)
 * Whatever doesn't come, or doesn't fit, is today's ground, and nobody is told. Two minutes after one has left the world, or as soon as one has come to another, all of it is let go but its small sheet.
 */
import { clickedTo } from './cyclical/click-go';
import type { OmegaState } from './cyclical/dive';
import { galaxySeed } from './cyclical/galaxies';
import { LAND } from './fly-the-land';
import { LENGTHS, FIRST, LAND_NOW, LAND_WATCH, RULES, fileAt, indexAt, worldFor, type HourWorld, type LandWatch } from './land-for-all';
import { MEMORY, holds } from './land-for-all-memory';
import type { AllHand } from './land-for-all-on';
import { drawnBy, scratch } from './starfieldplus/draw-lists';

/** Asked for by what is in it, and held to it: old and new never mix. */
async function bytesOf(minutes: number, one: HourWorld, name: string): Promise<ArrayBuffer> {
  const [size, sha] = one.files[name], got = await fetch(fileAt(minutes, one, name));
  if (!got.ok) throw new Error(`${name}: ${got.status}`);
  const all = await got.arrayBuffer();
  if (all.byteLength !== size) throw new Error(`${name}: ${all.byteLength} bytes and not ${size}`);
  if (typeof crypto !== 'undefined' && crypto.subtle !== undefined) {
    const its = [...new Uint8Array(await crypto.subtle.digest('SHA-256', all)).subarray(0, 4)].map((v) => v.toString(16).padStart(2, '0')).join('');
    if (its !== sha) throw new Error(`${name}: ${its} and not ${sha}`);
  }
  return all;
}
/** A machine that isn't asked at all: a phone, or one with too little memory for this land. (What it doesn't say isn't held against it.) */
function mayNot(): boolean {
  const n = navigator as Navigator & { deviceMemory?: number; userAgentData?: { mobile: boolean } };
  return n.userAgentData?.mobile === true || /Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent) || (n.deviceMemory !== undefined && n.deviceMemory < MEMORY.least) || typeof OffscreenCanvas === 'undefined' || typeof DecompressionStream === 'undefined';
}

/** What a check reads: what has been asked for, how one stands to that world, why nothing more is asked. */
export const WATCHED: { one: HourWorld | null; near: 'no' | 'chosen' | 'there'; held: boolean; refused: string | null; asked: string[] } = { one: null, near: 'no', held: false, refused: null, asked: [] };

/** How one stands to it in this step. `there`: it is the world one follows, or it is that wide. `chosen`: one is in its galaxy, or on the way into it. */
export function nearTo(state: OmegaState, one: HourWorld): 'no' | 'chosen' | 'there' {
  const { cosmos, galaxy } = state;
  if (state.rung === 'cosmos' || galaxy === null) {
    const dot = clickedTo(cosmos.root), { matter } = cosmos.cycle;
    return dot >= 0 && dot < matter.n && galaxySeed(cosmos.u, cosmos.n, matter, dot) === one.galaxy ? 'chosen' : 'no';
  }
  if (state.seed !== one.galaxy) return 'no';
  const { visit } = galaxy;
  if (visit !== null && visit.system === one.system && visit.planet === one.planet) return 'there';
  if (drawnBy.is === galaxy) for (const n of scratch.order) if (scratch.kind[n] === 1 && scratch.system[n] === one.system && (scratch.which[n] - 1) % 16 === one.planet && scratch.rad[n] > RULES.near) return 'there';
  return 'chosen';
}

export function makeWatch(): LandWatch {
  /** The small file as it came, and for which length of a universe; the last universe it was asked for; since when that length stands. */
  let came: unknown = null, minutes = 0, askedFor = NaN, since = 0;
  let one: HourWorld | null = null, first: Record<string, ArrayBuffer> | null = null, coming = false, refused = false, lastNear = 0;
  let hand: AllHand | null = null, sent = false, none = mayNot(), dressed: object | null = null;
  /** Today's ground for this universe; `forGood`: for every other as well. */
  const refuse = (why: string, forGood = false): void => { refused = true; none ||= forGood; WATCHED.refused = why; first = null; hand?.drop(); };
  /** All of it let go; `sheet`: that too, for it is another universe's. */
  const letGo = (sheet: boolean): void => { first = null; WATCHED.held = false; hand?.drop(); if (sheet && hand !== null) { if (LAND.hand === hand) LAND.hand = null; hand = null; } };
  const fetchOne = (n: number): void => {
    askedFor = n; const its = minutes; WATCHED.asked.push(`${n}.json`);
    fetch(indexAt(its, n)).then((r) => (r.ok ? r.json() : null)).then((got: unknown) => { if (its === minutes && n === askedFor) came = got; }, () => undefined);
  };
  /** The four files, once (and once more after they have been let go); none of them where there is no card to draw them with. */
  const fetchFirst = (its: HourWorld): void => {
    coming = true;
    import('./last-hand').then(({ CARE }) => {
      const why = !CARE.here() || CARE.card === null ? 'no card' : !holds(CARE.card) ? 'a small card' : null; if (why !== null) { refuse(why, true); throw new Error(why); }
      WATCHED.asked.push(...FIRST); return Promise.all(FIRST.map(async (f) => [f, await bytesOf(minutes, its, f)] as const));
    }).then(
      (got) => { coming = false; if (one === its && !refused) { first = Object.fromEntries(got); WATCHED.held = true; } },
      (e: unknown) => { coming = false; if (one === its && !refused) refuse(String(e)); },
    );
  };
  const fetchMore = (its: HourWorld) => (name: string): Promise<ArrayBuffer> => { WATCHED.asked.push(name); return bytesOf(minutes, its, name); };
  const sendForHand = (its: HourWorld): void => {
    sent = true;
    import('./land-for-all-on').then(
      (all) => { sent = false; if (one !== its || refused || LAND.hand !== null) return; hand = all.makeAllHand({ galaxy: its.galaxy, system: its.system, planet: its.planet, hour: its }, fetchMore(its), refuse); LAND.hand = hand; },
      () => { sent = false; if (one === its) refuse('its code did not come'); },
    );
  };
  return {
    end() { LAND_NOW.one = null; letGo(true); one = null; first = null; came = null; minutes = 0; LAND_WATCH.now = null; },
    step(given) {
      const state = given as OmegaState, { cosmos } = state, now = performance.now();
      if (none || cosmos === undefined) { LAND_NOW.one = null; return; }
      if (cosmos.minutes !== minutes) { minutes = cosmos.minutes; since = now; came = null; askedFor = NaN; }
      LAND_NOW.one = null; const n = cosmos.n, its = LENGTHS.includes(minutes) && cosmos.u === 0 ? worldFor(came, minutes, n) : null;
      if (its !== one) { letGo(true); one = its; refused = false; Object.assign(WATCHED, { one, refused: null }); }
      if (one === null) {
        WATCHED.near = 'no';
        if (LENGTHS.includes(minutes) && cosmos.u === 0 && now - since >= RULES.stood && askedFor !== n) fetchOne(n);
        return;
      }
      if (refused || hand?.wants === false) return;
      const near = (WATCHED.near = nearTo(state, one)); LAND_NOW.one = one; LAND_NOW.there = near === 'there';
      // (Two minutes: from having been there; in its galaxy alone the four files wait as they came, and no longer once one has gone from that.)
      if (near === 'there' || (near === 'chosen' && hand?.holds !== true)) lastNear = now;
      // (Two minutes are long: come to another world before that, one has left this one.)
      const visit = near === 'there' ? null : (state.galaxy?.visit ?? null), elsewhere = visit !== null && visit.planet >= 0 && visit.arrive >= 1 && state.rung === 'galaxy';
      if (elsewhere || now - lastNear > RULES.left) { if (hand?.holds === true || now - lastNear > RULES.left) if (first !== null || hand?.holds === true) letGo(false); return; }
      if (near === 'no') return;
      if (first === null && !coming && hand?.holds !== true && (near === 'there' || hand === null)) fetchFirst(one);
      if (hand === null) { if (!sent && (near === 'there' || first !== null)) sendForHand(one); return; }
      if (first === null) return;
      // (Nothing of that world has been seen yet: it wears its small sheet from a point on. That needs neither a helper nor the card.)
      if (near !== 'there') { if (dressed !== first) { dressed = first; hand.dress(first); } return; }
      { hand.take(first); first = null; WATCHED.held = false; }
    },
  };
}
