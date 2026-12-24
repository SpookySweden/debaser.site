"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REAL_FOOT = void 0;
exports.realColumns = realColumns;
/**
 * WHAT IS REAL (docs/lanes/show-and-true/): the card's words. Three columns: what the code works out, what somebody chose, and what is
 * only how it is drawn. NO NUMBER IS TYPED HERE: each is read from where the engine reads it, so the card can't drift
 * (`Temp/check-what-is-real.cjs` fails on a typed one). Pure.
 */
const cosmology_1 = require("./cosmology");
const cycle_1 = require("./cycle");
const fate_1 = require("./fate");
const width_words_1 = require("./width-words");
/** A moment so far into a cycle of `minutes`, in whole minutes. */
const minuteOf = (share, minutes) => `${Math.round(share * minutes)} MINUTES IN`;
/** The three columns for a cycle of `minutes` (the CYCLE setting the sky runs on). */
function realColumns(minutes) {
    const firstSuns = cosmology_1.AGES[cosmology_1.AGES.length - 1];
    return [
        {
            title: 'COMPUTED',
            lines: ['THE WEB AND HOW IT GROWS', "THE GALAXIES' LIVES", 'ONE CLOCK: THE SAME CYCLE LENGTH SEES THE SAME MOMENT', "THE SKY'S TEMPERATURE: FROM THE AGE, AFTER THE TURN FROM THE WIDTH"],
        },
        {
            title: 'CHOSEN',
            lines: [
                `ONE CYCLE: ${Math.round(minutes)} MINUTES`,
                `IT TURNS ${minuteOf(cosmology_1.WIDTH.turn, minutes)}`,
                `AT ITS WIDEST: ${(0, width_words_1.widthFigure)(width_words_1.POINT_B_LY * cosmology_1.WIDTH.widest)} LIGHT-YEARS`,
                `AGES IT IS ANCHORED TO: ${(0, cosmology_1.anchoredAges)().map(([, years]) => (0, cosmology_1.ageWords)(years + years * Number.EPSILON)).join(', ')}`,
                `AFTER THE FIRST SUNS, TIME RUNS AT ${(0, cosmology_1.ageWords)(fate_1.YEARS_PER_CYCLE)} A CYCLE`,
            ],
        },
        {
            title: 'DRAWN',
            lines: [
                `THE ZOOM INTO THE NEXT CYCLE: DOWN TO ONE PART IN ${Math.round(Math.exp(cycle_1.ZOOM_LN))}`,
                'THE RINGS OF BENT LIGHT',
                'THE COLOURS',
                `HOW FAST THE OPENING RUNS: FIRST SUNS ${minuteOf(firstSuns[0], minutes)}`,
            ],
        },
    ];
}
exports.REAL_FOOT = "THE OPENING'S SIZES ARE A RACE TO BE READ, NOT A MEASUREMENT.";
