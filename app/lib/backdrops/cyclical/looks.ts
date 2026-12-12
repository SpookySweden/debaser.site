import type { BackdropDef, Values } from '../knobs';

/**
 * CYCLICAL OMEGA's two ready-made looks, at the top of its settings window (OMEGA SETTINGS, Luke, 2026-12-11: "the settings
 * regarding the gif you showed me, and whatever the current defaults are, have thosed saved as a clear top bar option").
 *
 * FROZEN. Each look is every setting written out in full, never read from `CYCLICAL_DEF.defaults`, so a later change of a
 * default (a new starting value for NEBULAE, say) never moves what the key gives. `Temp/check-omega-looks.cjs` holds that every
 * knob is named here and every value is one the knob accepts. Nothing here is a stored key: pressing a look writes the same
 * settings a hand moving each slider would.
 *
 * CLASSIC is OMEGA as it came on 2026-12-11 (commit db017243, before the grand changes): THEME on, the grid at 3 px, DETAIL on AUTO.
 * UNSEEN is the dark-matter gif's look: OMEGA's own colours on the site's NIGROSINE ground (THEME off), DETAIL HIGH, GRID 4 px,
 * COLOURS MIX (the suns and planets as SKY, the rest as RAINBOW; 2026-12-12).
 * The dark matter is not a setting, so it is in both: it landed on main (0527c5b3, 2026-12-11) as `DARK.look = 'unseen'`, the one look
 * there is, and the grey goo went with it (Luke chose to drop the grey). UNSEEN and CLASSIC both show it; `Temp/check-omega-looks.cjs`
 * holds that `DARK.look` is still 'unseen' (it would be red if the goo came back as the look).
 */

export const CLASSIC: Values = {
  // How it is drawn.
  theme: true,
  detail: 'auto',
  cell: 3,
  readout: 'on',
  skysound: 0,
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
  colours: 'rainbow',
  nebulae: 0,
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

// COLOURS MIX in UNSEEN only (Luke, 2026-12-11: "also yes make colours mix the default"; coordinator-1211: CLASSIC keeps RAINBOW,
// today's look). NEBULAE 60 so GRAND's clouds are on by default (CLASSIC keeps 0).
export const UNSEEN: Values = { ...CLASSIC, theme: false, detail: 'high', cell: 4, nebulae: 60, colours: 'mix' };

export type OmegaLook = { id: 'unseen' | 'classic'; label: string; tip: string; values: Values };

/** A look is pressed (filled) while every setting that is not locked is the look's: locked ones are where the reader put them. */
export const matchesLook = (def: BackdropDef, look: OmegaLook, values: Values, locks: readonly string[]): boolean =>
  def.knobs.every((knob) => locks.includes(knob.key) || values[knob.key] === look.values[knob.key]);

/** In the order the top bar shows them. */
export const OMEGA_LOOKS: readonly OmegaLook[] = [
  { id: 'unseen', label: 'UNSEEN', tip: 'THE LOOK OF THE DARK-MATTER FILM: OMEGA IN ITS OWN COLOURS ON THE SITE’S DARK GROUND, FINER DETAIL, A BIGGER DOT', values: UNSEEN },
  { id: 'classic', label: 'CLASSIC', tip: 'OMEGA AS IT CAME BEFORE: MATCHED TO THE SITE’S COLOURS, DETAIL LEFT TO THE COMPUTER', values: CLASSIC },
];
