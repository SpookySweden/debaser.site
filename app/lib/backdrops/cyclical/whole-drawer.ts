import { WholeCard } from './whole-card';
import type { GrainAsk } from './whole-grains';
import { HAND } from './whole-hand';
import type { Matter } from './whole-matter';
import type { Sheet } from './whole-paint';

/**
 * THE WHOLE ROAD, who draws it: the card where there is a real one, else nobody here (the processor's own way, `whole-paint.ts`, goes on as it is). The card is looked for once; it is never waited for.
 *
 * Pictures don't queue at the card: each that waits there answers the hand one picture later. So at most two are with it, and one that comes too soon leaves the last picture standing (`cloth.worker.ts` found out why).
 */
export type Drawer = { /** `looks`: not known yet; `none`: no card, or it was taken away. */ state: 'looks' | 'card' | 'none'; why: string; card: WholeCard | null; matter: Matter | null; at: number; /** What the last picture was of: where nothing has changed nothing is drawn. */ of: string; /** The map's own picture that was in it. */ sheet: Sheet | null; canvas: OffscreenCanvas | null };
const MOST = 2;

export function newDrawer(force = false): Drawer {
  const drawer: Drawer = { state: 'looks', why: '', card: null, matter: null, at: 0, of: '', sheet: null, canvas: null };
  const none = (why: unknown): void => {
    drawer.card?.dispose();
    Object.assign(drawer, { state: 'none', why: why instanceof Error ? why.message : String(why), card: null, matter: null });
  };
  if (typeof OffscreenCanvas === 'undefined') {
    none('no canvas off the page');
    return drawer;
  }
  WholeCard.make(force).then((card) => {
    const canvas = new OffscreenCanvas(1, 1);
    card.onto(canvas);
    // (Let go of while it was still on its way.)
    if (drawer.state === 'none') return card.dispose();
    Object.assign(drawer, { state: 'card', card, canvas });
  }).catch(none);
  return drawer;
}

/** The picture of this moment by the card, for the thread to lay down. False: there is no card for it now, draw it another way. */
export function drawnByCard(drawer: Drawer, matter: Matter, ask: GrainAsk): boolean {
  const { card, canvas } = drawer;
  if (card === null || canvas === null) return false;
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
  if ((of === drawer.of && sheet === drawer.sheet) || drawer.at >= MOST) {
    HAND.picture = 'as it was';
    return true;
  }
  card.size(ask.w, ask.h);
  card.draw(ask);
  Object.assign(drawer, { of, sheet });
  drawer.at += 1;
  const done = (): void => void (drawer.at -= 1);
  void card.done().then(done, done);
  HAND.picture = canvas;
  return true;
}
/** Nothing of it is kept at the card any more. */
export function endDrawer(drawer: Drawer, why = 'let go of'): void {
  drawer.card?.dispose();
  Object.assign(drawer, { state: 'none', why, card: null, matter: null, canvas: null, of: '', sheet: null });
}
