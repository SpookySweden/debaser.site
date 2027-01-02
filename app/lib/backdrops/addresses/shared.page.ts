import { HOUR } from '../cyclical/cycle';
import { SHARED, sharedAsked, type takeOut } from '../shared-universe/deeds';
import { openLine } from '../shared-universe/line';
import { PACE } from '../starfieldplus/shared-pace';
import { ONE_TIME } from '../starfieldplus/world-pace';
import type { PageHalf } from './on-page';
import type { Heard } from './shared';

/** (Its line to SERVER. Not for a stage's copy, for the page has its own, and not with motion off.) */
export const shared: PageHalf = {
  key: 'shared',
  ask: ({ still, stage }) => {
    if (sharedAsked() && !still && !stage) [PACE.on, ONE_TIME.on, PACE.writes, SHARED.on] = [true, true, false, true];
  },
  live: ({ tell, say }) => {
    const line = openLine(
      (news, off) => {
        // (OMEGA's own words, on the page, go by the same hour.)
        HOUR.off = off;
        tell({ news, off } satisfies Heard);
      },
      (gone) => tell({ gone } satisfies Heard),
      say,
    );
    return { hear: (what) => line.send(what as NonNullable<ReturnType<typeof takeOut>>), words: line.words, close: line.close };
  },
};
