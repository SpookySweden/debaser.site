import { WholeCard } from './whole-card';
import type { GrainAsk } from './whole-grains';
import { shiftOf, SHIFTS } from './whole-laws';
import { HAND, landed } from './whole-hand';
import type { Matter } from './whole-matter';
import type { Sheet } from './whole-paint';

/**
 * THE WHOLE ROAD, who draws it: the card where there is a real one, else nobody here (the processor's own way, `whole-paint.ts`, goes on as it is). The card is looked for once; it is never waited for.
 *
 * Pictures don't queue at the card: each that waits there answers the hand one picture later. So at most two are with it, and one that comes too soon leaves the last picture standing (`cloth.worker.ts` found out why). Each is laid on the sky's canvas as soon as it is back (`whole-hand.ts`).
 */
export type Drawer = { /** `looks`: not known yet; `none`: no card, or it was taken away. */ state: 'looks' | 'card' | 'none'; why: string; card: WholeCard | null; matter: Matter | null; at: number; /** What the last picture was of: where nothing has changed nothing is drawn. */ of: string; /** From where it was seen, and how many pictures from there are in what stands. */ from: string; rests: number; /** More or fewer points, by what the card has needed for them. */ fine: number; /** 1: a picture at every beat; 2: at every second one. */ beats: 1 | 2; /** How many pictures in a row have asked for the other. */ asks: number; /** When the last was asked for. */ last: number; /** The map's own picture that was in it. */ sheet: Sheet | null };
/** AT REST the eye stands, and each picture lays other points of the same threads (`shiftOf`): what one sees is the mean of them, and it fills up within a second. As soon as the eye moves it is the one picture alone again. While time runs on, a picture lives only so long in that mean (half a second at thirty a second), so that nothing that moves has a tail; where time stands, all of them stay. */
const LIVES = 16;
/** THE SAND of the one picture alone is taken out of it (`sifted`), and as others join it less and less is: half after so many, and none after eight times that. */
const SIFTS = 6;
/** AS MANY POINTS AS THIS MACHINE CARRIES: a picture at every beat of a screen of sixty while the eye moves, if the card can have it in `ms`; if it can't even with the fewest points, one at every second beat and never between, in `slow` ms and with more points: a steady thirty is better than forty that stumble. By that `fine`, from the least that is still this web to the most there is room for; a little at a time, so that nobody sees it change. */
const PACE = { ms: 13, slow: 25, /** So long between two pictures then, ms, and always at rest, where nobody waits for one; and so many pictures in a row have to ask for the change. */ apart: 28, asks: 24, first: 0.33, least: 0.1, most: 2, by: 1.06, /** Nor so many that the card's list is fuller than this. */ full: 0.7 };
const MOST = 2;

export function newDrawer(force = false): Drawer {
  const drawer: Drawer = { state: 'looks', why: '', card: null, matter: null, at: 0, of: '', from: '', rests: 0, fine: PACE.first, beats: 1, asks: 0, last: 0, sheet: null };
  const none = (why: unknown): void => {
    drawer.card?.dispose();
    Object.assign(drawer, { state: 'none', why: why instanceof Error ? why.message : String(why), card: null, matter: null });
  };
  // (Only in the sky's own thread is there somebody who lays its pictures down.)
  if (!('WorkerGlobalScope' in globalThis)) {
    none('no thread of its own');
    return drawer;
  }
  WholeCard.make(force).then((card) => {
    // (Let go of while it was still on its way.)
    if (drawer.state === 'none') return card.dispose();
    card.timed = true;
    Object.assign(drawer, { state: 'card', card });
  }).catch(none);
  return drawer;
}

/** The picture of this moment by the card, laid down as soon as it is there. False: there is no card for it now, draw it another way. */
export function drawnByCard(drawer: Drawer, matter: Matter, ask: GrainAsk): boolean {
  const { card } = drawer;
  if (card === null) return false;
  if (card.lost) {
    endDrawer(drawer, 'the graphics card was taken away');
    return false;
  }
  if (drawer.matter !== matter) {
    card.put(matter);
    Object.assign(drawer, { matter, of: '', from: '' });
  }
  const { eye } = ask;
  // (What the hour changes, slowly, is not in the first: how far the web has grown, how strongly it burns. How bright it is shown isn't either, for that is the ink's.)
  const from = `${eye.at.join()} ${eye.cosTurn} ${eye.sinTurn} ${eye.cosTip} ${eye.sinTip} ${eye.per} ${ask.w} ${ask.h} ${ask.layer ?? 9} ${ask.dark ? `${ask.dark.r.toFixed(3)} ${ask.dark.at.join()}` : ''}`;
  const of = `${from} ${ask.lit} ${ask.left} ${ask.ground.join()} ${ask.light ?? 1} ${ask.maps ?? 0} ${ask.gain ?? 1} ${ask.sheet?.faces ?? false} ${ask.dark?.r.toFixed(5) ?? ''} ${ask.grown.toFixed(4)}`;
  const sheet = ask.sheet?.its ?? null;
  HAND.mine = true;
  const rests = from === drawer.from ? drawer.rests + 1 : 0;
  if ((of === drawer.of && sheet === drawer.sheet && rests >= SHIFTS) || drawer.at >= MOST) return true;
  const now = performance.now();
  if ((rests > 0 || drawer.beats === 2) && now - drawer.last < PACE.apart) return true;
  const { w, h } = ask;
  // (Only while the eye moves: at rest every picture has as many, or their mean would not be one picture.)
  if (rests === 0) {
    const took = card.ms();
    const aim = drawer.beats === 1 ? PACE.ms : PACE.slow;
    // (At every beat and too slow with the fewest points; or at every second one, and as quick as every one would ask.)
    drawer.asks = took > 0 && (drawer.beats === 1 ? took > PACE.ms * 1.15 && drawer.fine <= PACE.least * 1.01 : took < PACE.ms * 0.8 && drawer.fine >= PACE.first) ? drawer.asks + 1 : 0;
    if (drawer.asks >= PACE.asks) Object.assign(drawer, { beats: drawer.beats === 1 ? 2 : 1, asks: 0 });
    const room = Math.min(took > 0 ? aim / took : 1, card.full > 0 ? PACE.full / card.full : Infinity);
    drawer.fine = Math.max(PACE.least, Math.min(PACE.most, drawer.fine * Math.max(1 / PACE.by, Math.min(PACE.by, room))));
  }
  card.size(w, h);
  card.draw({ ...ask, fine: drawer.fine * (ask.fine ?? 1), shift: shiftOf(rests), kept: of === drawer.of ? rests : Math.min(rests, LIVES), sift: rests < SIFTS * 8 ? SIFTS / (SIFTS + rests) : 0 }, false);
  Object.assign(drawer, { of, from, rests, sheet, last: now });
  drawer.at += 1;
  card.picture().then((cells) => landed(cells, w, h)).catch(() => { /* the card is gone: `lost` says so */ }).finally(() => void (drawer.at -= 1));
  return true;
}
/** Nothing of it is kept at the card any more. */
export function endDrawer(drawer: Drawer, why = 'let go of'): void {
  drawer.card?.dispose();
  Object.assign(drawer, { state: 'none', why, card: null, matter: null, of: '', from: '', rests: 0, sheet: null });
}
