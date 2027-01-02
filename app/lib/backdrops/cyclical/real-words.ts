/**
 * WHAT IS REAL (docs/lanes/show-and-true/): the card's words. Three columns: what the code works out, what somebody chose, and what is
 * only how it is drawn. NO NUMBER IS TYPED HERE: each is read from where the engine reads it, so the card can't drift
 * (`Temp/check-what-is-real.cjs` fails on a typed one). Pure.
 */
import { AGES, ageWords, anchoredAges, WIDTH } from './cosmology';
import { ZOOM_LN } from './cycle';
import { YEARS_PER_CYCLE } from './fate';
import { ONE_HOLE } from './one-hole-switch';
import { TRUE_MAP } from './true-map';
import { ENDING_REAL, MASS } from './ending-switch';
import { LOOK_BACK } from '../look-back-key';
import { wildOneIn } from '../starfieldplus/mix';
import { PACE, YEARS_POWER } from '../starfieldplus/shared-pace';
import { SUN_FACE } from '../starfieldplus/sun-face-switch';
import { POINT_B_LY, widthFigure } from './width-words';

export type RealColumn = { title: string; lines: string[] };

/** A moment so far into a cycle of `minutes`, in whole minutes. */
const minuteOf = (share: number, minutes: number): string => `${Math.round(share * minutes)} MINUTES IN`;

/** The three columns for a cycle of `minutes` (the CYCLE setting the sky runs on). `oneIn`: of how many galaxies this computer draws one (the engine's `one-in` reading); not given, all of them. `larger`: AUTO made its dots one size larger. */
export function realColumns(minutes: number, oneIn?: number, larger = false): RealColumn[] {
  const firstSuns = AGES[AGES.length - 1];
  return [
    {
      title: 'COMPUTED',
      lines: ['THE WEB AND HOW IT GROWS', "THE GALAXIES' LIVES", ...(ONE_HOLE.on ? ['THE BLACK HOLES: ONE LAW FOR ALL, A RING OF WHAT EACH ONE EATS'] : []), 'ONE CLOCK: THE SAME CYCLE LENGTH SEES THE SAME MOMENT', "THE SKY'S TEMPERATURE: FROM THE AGE, AFTER THE TURN FROM THE WIDTH", ...(TRUE_MAP.here ? ['TRUE MAP: WHERE GALAXIES, HOLES AND THREADS STAND, BY GRAVITY ALONE, ONCE A UNIVERSE'] : []), ...(MASS.on ? [ENDING_REAL.computed] : [])],
    },
    {
      title: 'CHOSEN',
      lines: [
        `ONE CYCLE: ${Math.round(minutes)} MINUTES`,
        `IT TURNS ${minuteOf(WIDTH.turn, minutes)}`,
        `AT ITS WIDEST: ${widthFigure(POINT_B_LY * WIDTH.widest)} LIGHT-YEARS`,
        `AGES IT IS ANCHORED TO: ${anchoredAges().map(([, years]) => ageWords(years + years * Number.EPSILON)).join(', ')}`,
        `AFTER THE FIRST SUNS, TIME RUNS AT ${ageWords(YEARS_PER_CYCLE)} A CYCLE`,
        ...(ONE_HOLE.on ? ['THE BLACK HOLES ALL BRIGHTEN AT ONCE, NOW AND THEN'] : []),
        ...(TRUE_MAP.here ? ['TRUE MAP: HOW FAST THE BLACK HOLES EAT, HELD BACK TO THE MAP BEFORE IT. LEFT ALONE THEY WOULD TAKE SOME SIX TIMES AS MANY GALAXIES BY HALF WAY'] : []),
        ...(SUN_FACE.on ? [`OUR OWN LAW: ONE SYSTEM IN ${wildOneIn()} KEEPS THE COLOURS OF A BLACK HOLE OF THE UNIVERSE BEFORE`] : []),
        ...(MASS.on ? [ENDING_REAL.chosen] : []),
        ...(PACE.on ? ['HOW SLOW IT RUNS WHILE SOMEBODY IS AT WORK', `GUESSED: YEARS SLOW MORE THAN DAYS, TO THE POWER ${YEARS_POWER}, SO THAT BOTH CAN BE SEEN`] : []),
      ],
    },
    {
      title: 'DRAWN',
      lines: [
        ...(larger ? ['THE DOTS: ONE SIZE LARGER ON THIS COMPUTER, SO THAT THE PICTURE KEEPS UP'] : []),
        ...(oneIn === undefined ? [] : [`THIS COMPUTER SHOWS ONE GALAXY IN ${oneIn}: THE REST ARE THERE, BUT NOT DRAWN`]),
        `THE ZOOM INTO THE NEXT CYCLE: DOWN TO ONE PART IN ${Math.round(Math.exp(ZOOM_LN))}`,
        'THE RINGS OF BENT LIGHT',
        'THE COLOURS',
        ...(ONE_HOLE.on ? ['THE BLACK HOLES: HOW FAST A RING TURNS, AND HOW FAR THEIR LIGHT REACHES'] : []),
        ...(MASS.on ? [ENDING_REAL.drawn] : []),
        ...(TRUE_MAP.here ? ['TRUE MAP: EACH SINGLE SPECK, LAID ALONG THE THREADS'] : []),
        ...(SUN_FACE.on ? ['SUNS UP CLOSE: WHERE THEIR RING STANDS IS OURS (THE THIN HOT GAS IS REAL, IT HAS NO SUCH EDGE); THEIR CELLS ARE DRAWN LARGER, AND THEY TURN QUICKER, THAN TRUE'] : []),
        ...(LOOK_BACK.on ? ['THE FAINTEST GALAXIES: BRIGHTER THAN AN EYE WOULD SEE THEM, EACH WITH A LIFE LENT BY ONE ON THE MAP'] : []),
        `HOW FAST THE OPENING RUNS: FIRST SUNS ${minuteOf(firstSuns[0], minutes)}`,
      ],
    },
  ];
}

export const REAL_FOOT = "THE OPENING'S SIZES ARE A RACE TO BE READ, NOT A MEASUREMENT.";
