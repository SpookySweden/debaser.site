"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OMEGA_LET_GO = exports.OMEGA_D5_BASE = exports.OMEGA_ONE_LOOK_BASE = exports.OMEGA_ONE_LOOK_DEFAULTS = exports.OMEGA_OLD_DEFAULTS = exports.OMEGA_OLD_SAVED_BASE = exports.omegaPinned = exports.OMEGA_PINNED = exports.OMEGA_DEFAULT = void 0;
/**
 * CYCLICAL OMEGA's ONE DEFAULT (ONE LOOK, Luke, 2026-12-12: "are we designing for the unseen or classic look, i feel its messy to
 * have multiple defaults its not really what i intended ... we need one default and the themes being on is a separate default
 * setting in preferances above the themes"; his answers: the one default is UNSEEN, CLASSIC is removed entirely). Until then the
 * top bar had two ready-made looks, UNSEEN and CLASSIC; now there is one, and `CYCLICAL_DEF.defaults` is it.
 *
 * FROZEN. Every setting written out in full, never read from `CYCLICAL_DEF.defaults`, so a later change of a default (a new
 * starting value for NEBULAE, say) never moves what SAVED SETTINGS are stored against, and `Temp/check-omega-looks.cjs` goes red
 * if the def and this ever part (a deliberate change to the default changes both). It is OMEGA as it came on 2026-12-12: OMEGA's
 * own colours on the site's NIGROSINE ground, DETAIL AUTO (D5, 2026-12-18; it was HIGH from 12-12: `OMEGA_ONE_LOOK_BASE`), GRID 4 px, COLOURS TRUE (2026-12-22: NATURAL, `../seeing/`; it was MIX, the suns and planets as SKY, the rest as
 * RAINBOW: `OMEGA_D5_BASE`). (No NEBULAE: the clouds come from the place, LIVING SKY part 2; an old entry holding one loads without it.) THEME is not in it: whether the backgrounds wear the site's theme is one preference for every
 * background (`../theme-pref.ts`, APPLY THEME TO BACKDROPS in PREFERENCES), and no default, look or RESET carries it.
 * The dark matter is not a setting (`DARK.look = 'unseen'`, darkmatter.ts): the one there is.
 */
exports.OMEGA_DEFAULT = {
    // How it is drawn.
    detail: 'auto',
    cell: 4,
    readout: 'on',
    skysound: 0,
    spacesound: 0,
    music: 50,
    // The whole universe.
    minutes: 60,
    parallel: 'off',
    spread: 'spread',
    pbh: 'middle',
    pointer: 'friction',
    // Inside a galaxy.
    systems: 320,
    planets: 7,
    size: 5,
    crowd: 60,
    holes: 50,
    orbits: 35,
    moons: true,
    manmade: false,
    colours: 'true',
    sky: 50,
    stars: 360,
    galaxy: 60,
    glow: 100,
    twinkle: 100,
    dust: 0,
    dustlight: 50,
    moments: 50,
    // Moving and touching.
    mode: 'drift',
    drift: 76,
    spin: -40,
    speed: 55,
    flybys: 50,
    warp: 40,
    reverse: false,
    steer: false,
    time: 1,
    backwards: false,
    afterglow: 10,
    press: 'look',
    pull: 50,
};
/**
 * No longer settings (LIVING SKY part 9; Luke, 2026-12-11: "systems shouldnt be decided by a slider anymore"): OMEGA's window has
 * no row for them and the picture always takes the default (a galaxy's whole list of suns, the far stars' whole). The keys are
 * still stored: a reader's saved value is kept, and not used.
 */
exports.OMEGA_PINNED = ['systems', 'stars'];
const omegaPinned = (values) => ({ ...values, ...Object.fromEntries(exports.OMEGA_PINNED.map((key) => [key, exports.OMEGA_DEFAULT[key]])) });
exports.omegaPinned = omegaPinned;
/**
 * What a list of SAVED SETTINGS written before ONE LOOK was stored lean against: CLASSIC, OMEGA as it came on 2026-12-11 (commit
 * db017243), kept only so that every such entry still loads with exactly the values it had (`store.ts` reads a list with no
 * `_sb` stamp against this). Not a look any more: nothing offers it.
 */
exports.OMEGA_OLD_SAVED_BASE = {
    ...exports.OMEGA_DEFAULT,
    theme: true,
    detail: 'auto',
    cell: 3,
    colours: 'rainbow',
};
/**
 * What the one default differs by from the defaults a copy written before ONE LOOK was read against: DETAIL came AUTO, then HIGH
 * (and since D5, 2026-12-18, AUTO again, so nothing). A stored copy holding any setting keeps its DETAIL as it was (`store.ts`,
 * `MOVED_DEFAULTS`); one holding none starts on the default.
 */
exports.OMEGA_OLD_DEFAULTS = { detail: 'auto' };
/**
 * D5 (Luke, 2026-12-18): DETAIL comes AUTO again, as it did before ONE LOOK. What the defaults were from ONE LOOK until then, where
 * they differ from today's: a stored copy written in those days (`_d: 2`, `store.ts`) that holds any setting left DETAIL out
 * when it was HIGH, and keeps HIGH.
 */
exports.OMEGA_ONE_LOOK_DEFAULTS = { detail: 'high' };
/**
 * What a list of SAVED SETTINGS written from ONE LOOK until D5 (`_sb: 2`) was stored lean against: the one default as it was then,
 * DETAIL HIGH. FROZEN like `OMEGA_DEFAULT`, so every such entry loads with exactly the values it had.
 */
exports.OMEGA_ONE_LOOK_BASE = { ...exports.OMEGA_DEFAULT, colours: 'mix', ...exports.OMEGA_ONE_LOOK_DEFAULTS };
/**
 * What a list of SAVED SETTINGS written since D5 (`_sb: 3`) is stored lean against: the default as it was then, COLOURS MIX. FROZEN, so every
 * such entry loads with exactly the look it had; one in TRUE says so itself.
 */
exports.OMEGA_D5_BASE = { ...exports.OMEGA_DEFAULT, colours: 'mix' };
/**
 * NATURAL FIRST (Luke, 2026-12-22): what a stored copy written before it (`_d` under 4) reads as the new default where it holds it, though a
 * knob moved keeps its old default otherwise: MIX was how OMEGA came, so a copy in MIX (or saying nothing) is of somebody who picked no
 * colours, and opens in TRUE. Any other COLOURS was picked, and stays.
 */
exports.OMEGA_LET_GO = { colours: 'mix' };
