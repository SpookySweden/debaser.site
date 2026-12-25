/**
 * THE DOCK (SPEC-dock.md, Luke 2026-12-02: "the buttons along the bottom for room and window and player , rework the ui like this
 * to be modular buttons, rename window to "os" and add a few more like media, forum, account, etc"): the buttons centred along
 * the bottom of the desktop, which ones there are, in what order, and which a person has hidden or ticked on.
 *
 * Fixed + hideable (his answer, "Fixed + hideable"): the core six and MODULES stand in this order; each core button can be
 * hidden, MODULES never (it is the way back to the ticks, so nothing can be lost). The extras ("modulos, to select more")
 * start off and, ticked on in MODULES' ROW part, stand after MODULES in this list's order.
 *
 * Pure and importing nothing, so a check can hold it and `modules.ts` can read the stored ticks through it.
 */

export type DockKey =
  | 'os'
  | 'room'
  | 'player'
  | 'media'
  | 'forum'
  | 'account'
  | 'modules'
  | 'comms'
  | 'users'
  | 'arcade'
  | 'files'
  | 'leaguebot'
  | 'cardbot'
  | 'search'
  | 'music'
  | 'queue'
  | 'history'
  | 'desk';

export type DockDef = {
  key: DockKey;
  /** The word under its mark, and its name for a screen reader. */
  label: string;
  /** Core: on the dock from a first visit, in the fixed order. Extras start off. */
  core: boolean;
  /** Can't be hidden: the way back to the ticks. */
  always?: true;
  /** Its mark until the pixel marks land (step 2): a glyph from the system font, never a drawing. */
  glyph: string;
  /** What a press does, for EXPLAIN and the ROW part's line under each tick. */
  what: string;
};

/** In the order the dock draws them: the core six, MODULES, then the extras. */
export const DOCK: readonly DockDef[] = [
  { key: 'os', label: 'OS', core: true, glyph: '❐', what: 'Shows or puts away the site window, the old way: its pages, FILL and HIDE.' },
  { key: 'room', label: 'ROOM', core: true, glyph: '▣', what: 'Opens your room: the screen, the queue and who is here. Pressed again, it folds away.' },
  { key: 'player', label: 'PLAYER', core: true, glyph: '♪', what: 'Opens the music bar along the foot of the screen. Pressed again, it folds away.' },
  { key: 'media', label: 'MEDIA', core: true, glyph: '▦', what: 'Opens the MEDIA window: search MEDIA and browse big pictures; rest on one to see it move, press it to play.' },
  { key: 'forum', label: 'FORUM', core: true, glyph: '▤', what: 'Opens the FORUM window: the newest posts and your replies, more as you make it bigger.' },
  { key: 'account', label: 'ACCOUNT', core: true, glyph: '⚿', what: 'Opens the ACCOUNT window: your card, notifications and settings, more as you make it bigger.' },
  { key: 'modules', label: 'MODULES', core: true, always: true, glyph: '⊞', what: 'Opens MODULES: which pages are on the top bar, and which buttons are on this dock.' },
  { key: 'comms', label: 'COMMS', core: false, glyph: '✉', what: 'Opens COMMS, your messages.' },
  { key: 'users', label: 'USERS', core: false, glyph: '☻', what: 'Opens USERS, everybody on the site.' },
  { key: 'arcade', label: 'ARCADE', core: false, glyph: '◄►', what: 'Opens the ARCADE window: the games.' },
  { key: 'files', label: 'FILES', core: false, glyph: '▥', what: 'Opens FILES, the catalogue of every file the site holds.' },
  { key: 'leaguebot', label: 'LEAGUEBOT', core: false, glyph: '⚔︎', what: 'Opens LEAGUEBOT: League of Legends stats, scouting and advice.' },
  { key: 'cardbot', label: 'CARDBOT', core: false, glyph: '♠︎', what: 'Opens CARDBOT: your Hearthstone decks, and later a live match tracker.' },
  { key: 'search', label: 'SEARCH', core: false, glyph: '⌕', what: 'Opens the one SEARCH box over the whole site.' },
  { key: 'music', label: 'MUSIC', core: false, glyph: '♫', what: 'Opens MY MUSIC: what you liked and the lists you made.' },
  { key: 'queue', label: 'QUEUE', core: false, glyph: '≡', what: 'Opens the QUEUE window: what plays next.' },
  { key: 'history', label: 'HISTORY', core: false, glyph: '◷', what: 'Opens HISTORY, the log of what you played.' },
  { key: 'desk', label: 'DESK', core: false, glyph: '▭', what: 'Opens YOUR DESK: what is waiting for you.' },
];

/**
 * A short screen (Luke, 2026-12-04, to "On a short screen like a 1366x768 laptop, the always-there dock takes 77 px off every
 * window. How should the dock behave on short screens?": "Tuck away (A)"): under this height the dock tucks into a thin strip on
 * the bottom edge, rises over the windows when pointed at or tabbed into, and takes no room from them. The same height is in
 * globals.css (THE DOCK, short screens) and in the dock's pre-paint script (DockMount.tsx); check-dock holds the three together.
 */
export const DOCK_SHORT_SCREEN = '(max-height: 800px)';

/** Only what somebody changed from the start: a core button hidden (false), an extra ticked on (true). */
export type DockChoices = Partial<Record<DockKey, boolean>>;

export const isDockKey = (key: string): key is DockKey => DOCK.some((def) => def.key === key);

/** Anything stored, read back through one door: unknown keys and non-booleans are dropped, and MODULES can't be turned off. */
export function parseDockChoices(stored: unknown): DockChoices {
  const result: DockChoices = {};
  if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) return result;
  for (const [key, value] of Object.entries(stored)) {
    if (!isDockKey(key) || typeof value !== 'boolean') continue;
    const def = DOCK.find((candidate) => candidate.key === key);
    if (def?.always) continue;
    // Only a change from the start is kept, so a button's starting state can change later without touching anybody's choice.
    if (def !== undefined && value !== def.core) result[key] = value;
  }
  return result;
}

export function dockIsOn(def: DockDef, choices: DockChoices | undefined): boolean {
  return def.always === true || (choices?.[def.key] ?? def.core);
}

export function withDockTick(choices: DockChoices | undefined, def: DockDef, on: boolean): DockChoices {
  const next: DockChoices = { ...(choices ?? {}) };
  if (def.always) return next;
  if (on === def.core) delete next[def.key];
  else next[def.key] = on;
  return next;
}

/**
 * What the dock draws, in order: the core buttons left on, MODULES, then the extras ticked on. A folded window (`held`)
 * keeps its button whatever the ticks say: it is the way back (Luke, 2026-12-25; folded-windows.ts).
 */
export function dockShown(choices: DockChoices | undefined, held?: ReadonlySet<string>): DockDef[] {
  return DOCK.filter((def) => dockIsOn(def, choices) || held?.has(def.key) === true);
}
