import { CYCLE_EPOCH, HOUR, realNow } from '../cyclical/cycle';
import { SHARED, hear, refused, takeOut, unheard, type News } from '../shared-universe/deeds';
import { PACE } from '../starfieldplus/shared-pace';
import type { Address } from './address';

/** What the page tells the sky: the list as SERVER has it (null: not heard any more) and how far its clock is ahead (ms); or a hole that was not taken. */
export type Heard = { news: News | null; off: number } | { gone: string };
/** ONE SHARED UNIVERSE: SERVER's list of what everybody does, and its pace (so PACE and ONE TIME are on with it, by their own rows). */
export const shared: Address = {
  key: 'shared',
  on: () => SHARED.on,
  told: (what) => {
    SHARED.on = what === true;
    PACE.writes = !SHARED.on;
  },
  says: takeOut,
  hears: (what) => {
    const heard = what as Heard;
    if ('gone' in heard) return refused(heard.gone);
    HOUR.off = heard.off;
    if (heard.news !== null) hear(heard.news);
    else unheard((realNow() - CYCLE_EPOCH) / 1000);
  },
};
