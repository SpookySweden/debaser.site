import { WholeCard } from './whole-card';
import type { GrainAsk } from './whole-grains';
import { HAND, landed } from './whole-hand';
import type { Matter } from './whole-matter';
import type { Sheet } from './whole-paint';

/**
 * THE WHOLE ROAD, who draws it: the card where there is a real one, else nobody here (the processor's own way, `whole-paint.ts`, goes on as it is). The card is looked for once; it is never waited for.
 *
 * Pictures don't queue at the card: each that waits there answers the hand one picture later. So at most two are with it, and one that comes too soon leaves the last picture standing (`cloth.worker.ts` found out why). Each is laid on the sky's canvas as soon as it is back (`whole-hand.ts`).
 */
export type Drawer = { /** `looks`: not known yet; `none`: no card, or it was taken away. */ state: 'looks' | 'card' | 'none'; why: string; card: WholeCard | null; matter: Matter | null; at: number; /** What the last picture was of: where nothing has changed nothing is drawn. */ of: string; /** The map's own picture that was in it. */ sheet: Sheet | null };
const MOST = 2;

export function newDrawer(force = false): Drawer {
  const drawer: Drawer = { state: 'looks', why: '', card: null, matter: null, at: 0, of: '', sheet: null };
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
    Object.assign(drawer, { matter, of: '' });
  }
  const { eye } = ask;
  const of = `${eye.at.join()} ${eye.cosTurn} ${eye.sinTurn} ${eye.cosTip} ${eye.sinTip} ${eye.per} ${ask.w} ${ask.h} ${ask.lit} ${ask.left} ${ask.ground.join()} ${ask.fine ?? 1} ${ask.layer ?? 9} ${ask.light ?? 1} ${ask.maps ?? 0} ${ask.gain ?? 1} ${ask.sheet?.faces ?? false} ${ask.dark ? `${ask.dark.r.toFixed(5)} ${ask.dark.at.join()}` : ''} ${ask.grown.toFixed(4)}`;
  const sheet = ask.sheet?.its ?? null;
  HAND.mine = true;
  if ((of === drawer.of && sheet === drawer.sheet) || drawer.at >= MOST) return true;
  const { w, h } = ask;
  card.size(w, h);
  card.draw(ask, false);
  Object.assign(drawer, { of, sheet });
  drawer.at += 1;
  card.picture().then((cells) => landed(cells, w, h)).catch(() => { /* the card is gone: `lost` says so */ }).finally(() => void (drawer.at -= 1));
  return true;
}
/** Nothing of it is kept at the card any more. */
export function endDrawer(drawer: Drawer, why = 'let go of'): void {
  drawer.card?.dispose();
  Object.assign(drawer, { state: 'none', why, card: null, matter: null, of: '', sheet: null });
}
