import type { Values } from '../knobs';

/**
 * What CYCLICAL OMEGA's settings window holds and where (OMEGA SETTINGS, Luke, 2026-12-11: "organised significntly more cleally
 * with a much more intuitive ui"). Three columns, grouped by where a setting works: EVERYWHERE (the picture, the sound) and THE
 * WHOLE UNIVERSE (its life, the mouse held down) | INSIDE A GALAXY (its stars and planets, the sky behind) | MOVING AND TOUCHING
 * (how you fly, fly to, when you press).
 *
 * Labels only. Every row names the knob it changes by its stored key (`key`), and the keys are exactly the ones `CYCLICAL_DEF`
 * has always had, so nobody's saved settings move. A plain name replaces the old clashing ones (BLACK HOLE three times, NOVA
 * twice, CYCLE three times, SPREAD twice, DETAIL twice). Plain data, no browser: `OmegaSettings.tsx` draws it and
 * `Temp/check-omega-looks.cjs` holds it against the def (every knob and action here, none twice, every row with its sentence).
 *
 * `help`: the sentence along the window's foot while the row is pointed at or focused: one plain sentence of what it does, 95
 * letters at the most (the strip is one line).
 */

export type Row =
  /** `ends`: the words the value reads at the knob's lowest and highest (SKY: SPARSE and RICH); between them it is the number. */
  | { type: 'range'; key: string; label: string; help: string; ends?: readonly [string, string]; when?: (values: Values) => boolean }
  | { type: 'choice'; key: string; label: string; help: string; names?: Readonly<Record<string, string>>; stack?: true; when?: (values: Values) => boolean }
  | { type: 'switch'; key: string; label: string; help: string; when?: (values: Values) => boolean }
  /** What OMEGA is seen in (`../seeing/seen-in.ts`): the reader's own choice beside the settings, not one of them. */
  | { type: 'ways'; label: string; help: string }
  | { type: 'actions'; items: readonly { id: string; label: string; help: string }[] };

export type Group = { label: string; rows: readonly Row[] };
export type Column = { sections: readonly { title: string; groups: readonly Group[] }[] };

const rush = (values: Values) => values.mode === 'rush';
const drift = (values: Values) => values.mode !== 'rush';
const several = (values: Values) => values.parallel !== 'off';

export const OMEGA_COLUMNS: readonly Column[] = [
  {
    sections: [
      {
        title: 'EVERYWHERE',
        groups: [
          {
            label: 'PICTURE',
            rows: [
              { type: 'choice', key: 'detail', label: 'DETAIL', help: 'How many dots the sky is made of. AUTO draws as many as this computer can keep smooth.' },
              { type: 'range', key: 'cell', label: 'DOT SIZE', help: 'How big one dot is on the screen. Bigger dots are chunkier and easier on the computer. 1 is the finest there is, four times the dots of 2: good to look at, but it moves slowly even on a strong computer.' },
              { type: 'choice', key: 'readout', label: 'CORNER WORDS', help: 'The words and bars in the bottom-left corner that say where the cycle is. OFF: the sky alone.' },
              { type: 'choice', key: 'galaxymap', label: 'GALAXY MAP', help: 'Rest over a galaxy for its names, roads and a ruler. A roll puts them out. SEEN IN NATURAL.' },
              { type: 'choice', key: 'worlds', label: 'WORLDS', help: 'At a sun, its worlds wear numerals and stand in a list: press one to go there. L for the keyboard.' },
            ],
          },
          {
            label: 'SOUND',
            rows: [
              { type: 'range', key: 'skysound', label: 'PLANET WIND', help: 'Wind, storms and thunder heard down in a planet’s air. 0 is silent. Space is silent unless SPACE SOUND is on.' },
              { type: 'range', key: 'spacesound', label: 'SPACE SOUND', help: 'Space from the gas where you are: a low wash in a cloud, a faint hiss in the gaps. 0 is silent (as it comes).' },
              { type: 'range', key: 'music', label: 'MOVES TO MUSIC', help: 'The glow and drift swell and fall with the song you are playing. 0, or no song: the sky as usual.' },
            ],
          },
        ],
      },
      {
        title: 'THE WHOLE UNIVERSE',
        groups: [
          {
            label: 'ITS LIFE',
            rows: [
              { type: 'range', key: 'minutes', label: 'ONE LIFETIME', help: 'How long one whole cycle takes, from the vaults opening to the zoom into the next. The same for everyone.' },
              { type: 'choice', key: 'pbh', label: 'OLD VAULTS', names: { narrow: 'FEW', middle: 'MIDDLE', wide: 'MANY' }, help: "What the last universe's holes leave behind. More: more pulsing as the vaults open, more wells, clumpier web." },
              { type: 'choice', key: 'parallel', label: 'UNIVERSES', names: { off: '1' }, help: 'Sibling universes side by side, each from a related seed. A possibility in the theory, not a claim.' },
              { type: 'choice', key: 'spread', label: 'THEIR TIMES', names: { spread: 'APART', step: 'IN STEP' }, when: several, help: 'Where in their lives the universes are: evenly apart so none is first, or all at the same moment.' },
            ],
          },
          {
            label: 'WHEN YOU HOLD THE MOUSE DOWN',
            rows: [{ type: 'choice', key: 'pointer', label: 'IT WILL', names: { friction: 'BURN', hole: 'BLACK HOLE', ignore: 'NOTHING' }, help: 'What a press on the empty background does. A drag moves the whole universe. Yours alone, and it fades back.' }],
          },
        ],
      },
    ],
  },
  {
    sections: [
      {
        title: 'INSIDE A GALAXY',
        groups: [
          {
            label: 'STARS AND PLANETS',
            rows: [
              { type: 'range', key: 'planets', label: 'PLANETS EACH', help: 'The most planets one sun keeps.' },
              { type: 'range', key: 'size', label: 'THEIR SIZE', help: 'How big suns, planets and moons are drawn.' },
              { type: 'range', key: 'crowd', label: 'ASTEROIDS', help: 'How full each system is of belts, clumps, rings and comets as you come in. 0: none.' },
              { type: 'range', key: 'holes', label: 'BLACK HOLES', help: 'Black holes between the systems, bending the stars behind them into rings. 0: none, nothing bends.' },
              { type: 'range', key: 'orbits', label: 'ORBIT LINES', help: 'How clearly each planet’s path is dotted in. 0 hides them.' },
              { type: 'switch', key: 'moons', label: 'MOONS', help: 'Moons round the bigger planets.' },
              { type: 'switch', key: 'manmade', label: 'MAN-MADE', help: 'What life has built: satellites and stations round worlds with air, and crossing lights down in it.' },
              // (Beside COLOURS, which is for its first way; and here its larger keys have room: the first column is full to the foot.)
              { type: 'ways', label: 'SEEN IN', help: 'How the sky is gathered, never what is there: a camera, a filter a gas, heat, or its mass. V switches it.' },
              { type: 'choice', key: 'colours', label: 'COLOURS', help: "For SEEN IN: NATURAL. TRUE is what a camera takes. The others are free, till a galaxy's age sets them." },
            ],
          },
          {
            // LIVING SKY (coordinator-1211, Luke 2026-12-11): ONE SKY dial, SPARSE to RICH. NEBULAE, FAR STARS and STAR SYSTEMS are
            // gone from this window: clouds, suns and far stars come from the place (`looks.ts`, `OMEGA_PINNED`).
            label: 'THE SKY BEHIND',
            rows: [
              { type: 'range', key: 'sky', label: 'SKY', ends: ['SPARSE', 'RICH'], help: 'How much sky there is, from sparse (left) to rich (right): far stars, gas, clouds and suns. It moves nothing.' },
              { type: 'range', key: 'galaxy', label: 'MILKY WAY', help: 'The band of stars round the sky, far galaxies and stars in their colours. 0 hides it.' },
              { type: 'range', key: 'glow', label: 'SUN GLOW', help: 'How far each sun’s light spreads round it.' },
              { type: 'range', key: 'twinkle', label: 'TWINKLE', help: 'How much each far star flickers.' },
              { type: 'range', key: 'dust', label: 'DUST', help: 'Specks close by that fly past as you move: how many.' },
              { type: 'range', key: 'dustlight', label: 'DUST COLOUR', help: 'The dust near a sun takes its colour as you sweep past. 0: plain white dust.' },
              { type: 'range', key: 'moments', label: 'RARE SIGHTS', help: 'Shooting stars, a comet crossing, a far star flaring up. How often. 0: never.' },
            ],
          },
        ],
      },
    ],
  },
  {
    sections: [
      {
        title: 'MOVING AND TOUCHING',
        groups: [
          {
            label: 'HOW YOU FLY',
            rows: [
              { type: 'choice', key: 'mode', label: 'FLIGHT', help: 'Drift slowly round the universe, or rush on through an endless cosmos.' },
              { type: 'range', key: 'drift', label: 'SPEED', when: drift, help: 'How fast you drift through the universe. Press the empty sky for a warp jump.' },
              { type: 'range', key: 'speed', label: 'SPEED', when: rush, help: 'How fast you rush. It builds up and eases off, and never jumps.' },
              { type: 'range', key: 'spin', label: 'TURNING', when: drift, help: 'Your gaze turns slowly, one way or the other, as you drift.' },
              { type: 'range', key: 'flybys', label: 'FLY-BYS', when: rush, help: 'The rush leans toward the systems ahead and sweeps past beside them. How hard. 0: straight on.' },
              { type: 'range', key: 'warp', label: 'WARP', when: rush, help: 'How long the streaks are when you go fast.' },
              { type: 'range', key: 'time', label: 'TIME', help: 'Everything slower or faster: the planets round their suns, and your drift.' },
              { type: 'range', key: 'afterglow', label: 'TRAILS', help: 'Whatever moves glows on behind it, like an old screen. High, a long exposure. 0: none.' },
              { type: 'switch', key: 'reverse', label: 'REVERSE', when: rush, help: 'Rush backwards: everything falls away into the distance.' },
              { type: 'switch', key: 'steer', label: 'STEER', when: rush, help: 'Your rush turns toward your pointer.' },
              { type: 'switch', key: 'backwards', label: 'TIME BACKWARDS', help: 'Time runs backwards: planets go back round, and whatever you threw flies back.' },
            ],
          },
          {
            label: 'FLY TO',
            rows: [
              {
                type: 'actions',
                items: [
                  { id: 'survey', label: 'WHOLE', help: 'See the whole universe at once. Press it again and you are back exactly where you were. The W key too.' },
                  { id: 'nearest', label: 'NEAREST SUN', help: 'Fly to the nearest sun and go round it.' },
                  { id: 'next', label: 'NEXT', help: 'A tour: on to the nearest sun you have not seen yet.' },
                  { id: 'big', label: 'A BIG ONE', help: 'Fly to the nearest sun with a full family of planets.' },
                  { id: 'unseen', label: 'UNVISITED', help: 'Fly to the nearest sun you have never been to. Suns you have visited wear a faint ring.' },
                  { id: 'toheart', label: 'TO THE HEART', help: 'In a spiral or a giant galaxy: fly to a sun beside its great black hole. A dwarf has no heart.' },
                  { id: 'follow', label: 'FOLLOW', help: 'Ride along with each planet in turn, its strongest storm too, then the sun. Or click a planet to follow it.' },
                  { id: 'wide', label: 'BACK OUT', help: 'Leave, back out to the open sky. ESC does it too. Down in a planet’s air it climbs back up first.' },
                  { id: 'forget', label: 'FORGET VISITS', help: 'Wipe the record of suns you have visited from this browser. The rings go.' },
                ],
              },
            ],
          },
          {
            label: 'WHEN YOU PRESS',
            rows: [
              { type: 'choice', key: 'press', label: 'ON A PRESS', stack: true, names: { look: 'LOOK', move: 'MOVE', well: 'PULL', sun: 'ADD SUN', planet: 'ADD PLANET', hole: 'ADD HOLE', nova: 'BLOW UP' }, help: 'What a press on the empty sky does. LOOK: a drag pans and a click follows. SHIFT-drag moves a sun.' },
              { type: 'range', key: 'pull', label: 'PULL STRENGTH', help: 'How hard what you add pulls: black holes and the pull.' },
              {
                type: 'actions',
                items: [
                  { id: 'nova', label: 'BLOW UP A SUN', help: 'The sun you are at, or the nearest ahead, blows apart.' },
                  { id: 'hole', label: 'DROP A HOLE', help: 'A black hole beside the system you are at, or ahead of you.' },
                  { id: 'shower', label: 'THROW PLANETS IN', help: 'A dozen planets thrown in across the view.' },
                  { id: 'clear', label: 'PUT IT ALL BACK', help: 'Put the universe back as it was.' },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

/** The top bar's own keys and what the foot says for them. */
export const BAR_HELP = {
  theme: 'OMEGA takes the theme’s dark ground; its own colours stay true. The same switch as in PREFERENCES.',
  reset: 'Every setting back to how OMEGA comes. Locked settings and THEME stay as they are.',
  save: 'Keeps every setting as it is now in your list, to come back to. It is named SETTING and its number.',
  saved: 'Your saved settings: press one to put it on; its pencil names it, colours its words or deletes it.',
  party: 'Every setting somewhere at random, inside limits that keep it worth looking at. Locked ones stay.',
  sandbox: 'The time is yours: pause, speed up, drag along the cycle. The windows step aside; ESC brings them back.',
  photo: 'Save a picture of the sky as it is now, without the windows, to your downloads. Nothing is sent anywhere.',
  ghost: 'Records your pointer for ten seconds, then loops it while your own is still, so the sky is still played with.',
  morph: 'Slides every setting from where it is to the default. Locked settings stay.',
  hint: 'Point at any setting to read what it does here; the keys on the right sway, randomise or lock it.',
} as const;

/** Every key of the def the sheet draws: for the check, and for hiding nothing by mistake. */
export function sheetKeys(): { knobs: string[]; actions: string[] } {
  const knobs: string[] = [];
  const actions: string[] = [];
  for (const column of OMEGA_COLUMNS)
    for (const section of column.sections)
      for (const group of section.groups)
        for (const row of group.rows) {
          if (row.type === 'actions') for (const item of row.items) actions.push(item.id);
          else if (row.type !== 'ways') knobs.push(row.key);
        }
  return { knobs, actions };
}

/** The window's size before anybody resizes it, in CSS pixels (measured by `scripts/drive-settings-sheet.cjs`). */
export const OMEGA_SIZE = { w: 1250, h: 570 };
