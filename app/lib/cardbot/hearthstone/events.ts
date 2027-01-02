/**
 * One match as LIVE shows it (SPEC-cardbot.md, push 3): fed the log's lines in order, it answers a `MatchView` whenever
 * asked. Pure: the reader runs it in its worker, the checks run it in Node.
 *
 * What it works out, and from what:
 * - Whose side is yours: the player whose starting cards the log names as they reach the hand (the game names only your
 *   own); in old logs, the player whose opening cards already carry names.
 * - Turn (each player's own count, as the game shows it), whose turn, first or coin (`FIRST_PLAYER`), the result
 *   (`PLAYSTATE`), mode and format (`DebugPrintGame`; Battlegrounds and Mercenaries are not followed, check A7).
 * - Hand and deck counts: the entities in ZONE HAND and ZONE DECK right now, names or not.
 * - Your deck (check A4): each of your cards in the deck as named or not, starting card or put in later; `odds.ts`
 *   turns that and your deck list into cards left and chances.
 * - Every card of the opponent's the log names, with its turn and how (the SPEC's kinds 1-7): played; secret (named when
 *   it goes off); revealed while staying in their deck (a joust, a reveal, a start-of-game reveal); discarded, burned, milled, pulled into play; known in hand; created (and by
 *   what); taken from you or copied from you; summoned straight onto the board (folded under the list).
 */
import { CARD_CLASSES, FORMATS, PLAY_STATES, ZONES, gameMode, named, type FormatName } from './enums';
import { GameState, type Entity } from './game-state';
import { parsePowerLine } from './power-parser';

export type How =
  | 'played'
  | 'secret'
  | 'quest'
  | 'revealed'
  | 'discarded'
  | 'burned'
  | 'milled'
  | 'pulled'
  | 'took'
  | 'copied'
  | 'summoned';

/** One card of the opponent's that the log named (or a secret it hasn't named yet). */
export type Seen = {
  entity: number;
  /** The card, as known now (a secret stays null until it goes off). */
  card: string | null;
  how: How;
  /** The opponent's own turn number when it happened. */
  turn: number;
  /** Not from their starting deck (discovered, generated, a token, a copy). */
  created: boolean;
  /** The card that made it, where the log names one: the maker's entity (its card is looked up when shown), or a card number. */
  byEntity: number | null;
  by: string | null;
  byDbf: number | null;
  /** Its name was known in their hand before it was played. */
  wasKnown: boolean;
  /** A secret: the turn it went off or was destroyed. */
  triggered: number | null;
  /** A secret's class while it is still hidden (HearthstoneJSON's spelling). */
  cls: string | null;
  /** Pulled or put into play from where. */
  from: 'HAND' | 'DECK' | null;
  /** Revealed by a joust (else by a reveal or the start of the game). */
  joust: boolean;
  /** Its place among every entry of the match, both sides (push 4: the saved card list keeps the log's order). */
  seq: number;
};

/** One of your own cards (push 4, saved with the match): drawn (the opening hand counts, turn 0) or played from your hand. */
export type Mine = { entity: number; card: string | null; how: 'drawn' | 'played'; turn: number; created: boolean; seq: number };

export type YourDeck = {
  /** Your cards in ZONE DECK now: the count every chance is worked over. */
  count: number;
  /** The names of the cards in your deck the log has named (any origin). */
  namedInDeck: string[];
  /** The names the log has given your starting-deck cards, wherever they are now. */
  openingNamed: string[];
  openingUnnamedInDeck: number;
  /** Cards put into your deck during the match with no name given. */
  addedUnnamedInDeck: number;
};

export type MatchView = {
  over: boolean;
  result: 'WON' | 'LOST' | 'TIED' | null;
  mode: string | null;
  format: FormatName | null;
  tracked: boolean;
  /** You are choosing which cards of your opening hand to keep: from the deal until your choice goes in. */
  choosing: boolean;
  /** Your own turn number (each player counts their own turns). */
  turn: number;
  yourTurn: boolean | null;
  /** The log's own names for the mode and format (`GT_RANKED`, `FT_STANDARD`), as saved with the match; null in old logs. */
  gameType: string | null;
  formatType: string | null;
  /** The log's clock (this computer's time, no date) at the match's first line and its newest line; midnights the log passed before it. */
  clock: { start: string | null; end: string | null; day: number };
  /** You conceded (the result is then LOST). */
  conceded: boolean;
  you: { found: boolean; player: number | null; first: boolean | null; hero: string | null; cls: string | null; hand: number; deck: YourDeck; mine: Mine[] };
  opponent: {
    hero: string | null;
    cls: string | null;
    hand: number;
    deck: number;
    /** Their starting deck's size, and how many of those cards are still in their deck with no name given yet. */
    startingSize: number;
    startingUnseen: number;
    knownInHand: Seen[];
    seen: Seen[];
    summoned: Seen[];
  };
};

const SKIP_TYPES = new Set(['ENCHANTMENT', 'HERO_POWER', 'PLAYER', 'GAME']);
const BOARD_TYPES = new Set(['MINION', 'WEAPON', 'LOCATION']);
const QUESTISH = ['QUEST', 'QUESTLINE', 'SIGIL', 'OBJECTIVE'];

type Frame = { type: string; entity: number | null; knownBefore: boolean; recorded: boolean };

export class MatchTracker {
  private readonly game: GameState;
  private friendly: number | null = null;
  private frames: Frame[] = [];
  private seen: Seen[] = [];
  private summoned: Seen[] = [];
  private startDeck = new Map<number, Set<number>>();
  private openingTaken = false;
  private revealed = new Set<number>();
  /** Your cards they took: where those go next is part of the taking, not a card of theirs pulled or played. */
  private taken = new Set<number>();
  /** Each player's hero when the match began (a hero card played later doesn't change the class you are playing). */
  private startHero = new Map<number, number>();
  /** The first name each starting card was seen under: a card that turns into another later still counts as the list's card. */
  private firstId = new Map<number, string>();
  /** Push 4: every entry's place in the match, both players' draws and plays (yours picked out in the view), the log's clock. */
  private seq = 0;
  private moves: { entity: number; controller: number; how: 'drawn' | 'played'; turn: number; seq: number }[] = [];
  private playedFrames = new Set<Frame>();
  private conceders = new Set<number>();
  private clockStart: string | null = null;
  private clockEnd: string | null = null;
  /**
   * The mulligan is over: the game's STEP first reached MAIN_READY (6 in logs that write numbers). The game sets TURN to 1
   * before the opening hand is dealt, so until then your draws are the opening hand (turn 0) and a card sent back wasn't drawn.
   */
  private mainBegun = false;

  /** `day`: midnights this log had passed when the match began. `spectating`: someone else's game, watched. */
  constructor(
    private readonly day = 0,
    private readonly spectating = false,
  ) {
    this.game = new GameState({
      created: (e) => this.created(e),
      changed: (e, tag, value, before) => this.changed(e, tag, value, before),
      shown: (e) => this.shown(e),
      blockStart: (type, e) => this.blockStart(type, e),
      blockEnd: () => void this.frames.pop(),
    });
  }

  /** One raw log line; anything but a GameState line is ignored. */
  line(raw: string): void {
    const parsed = parsePowerLine(raw);
    if (!parsed) return;
    // The clock each line starts with ("D 09:31:02.1234567 GameState..."): the match's first and newest.
    const clock = /^D (\d{1,2}:\d{2}:\d{2}(?:\.\d+)?) /.exec(raw)?.[1];
    if (clock) {
      this.clockStart ??= clock;
      this.clockEnd = clock;
    }
    this.game.feed(parsed);
  }

  private isCard(e: Entity): boolean {
    const type = this.game.cardType(e);
    return type === null || !SKIP_TYPES.has(type);
  }

  private move(e: Entity, how: 'drawn' | 'played', turn: number = this.mainBegun ? this.playerTurn() : 0): void {
    const controller = this.game.controller(e);
    if (controller === null || !this.isCard(e)) return;
    this.moves.push({ entity: e.id, controller, how, turn, seq: this.seq++ });
  }

  private playerTurn(): number {
    const g = this.game.entities.get(this.game.gameEntityId);
    const turn = g ? (this.game.number(g, 'TURN') ?? 0) : 0;
    return Math.ceil(turn / 2);
  }

  private isOpponents(e: Entity): boolean {
    if (this.friendly === null) return false;
    const c = this.game.controller(e);
    if (c === null || c === this.friendly) return false;
    const type = this.game.cardType(e);
    return type === null || !SKIP_TYPES.has(type);
  }

  private count(player: number, zone: string): number {
    let n = 0;
    for (const e of this.game.entities.values()) {
      if (this.game.controller(e) !== player || this.game.zone(e) !== zone) continue;
      const type = this.game.cardType(e);
      if (type === null || !SKIP_TYPES.has(type)) n += 1;
    }
    return n;
  }

  private add(e: Entity, how: How, extra: Partial<Seen> = {}, list: Seen[] = this.seen): Seen {
    const entry: Seen = {
      entity: e.id,
      card: null,
      how,
      turn: this.playerTurn(),
      created: !e.opening,
      byEntity: null,
      by: null,
      byDbf: null,
      wasKnown: false,
      triggered: null,
      cls: null,
      from: null,
      joust: false,
      ...extra,
      seq: this.seq++,
    };
    list.push(entry);
    return entry;
  }

  /** The end of the opening batch: whose cards made up each starting deck. */
  private takeOpening(): void {
    if (this.openingTaken) return;
    this.openingTaken = true;
    for (const p of this.game.players.values()) {
      const pe = this.game.entities.get(p.entityId);
      const hero = pe ? this.game.number(pe, 'HERO_ENTITY') : null;
      if (hero !== null) this.startHero.set(p.playerId, hero);
    }
    for (const e of this.game.entities.values()) {
      if (!e.opening) continue;
      const c = this.game.controller(e);
      const zone = this.game.zone(e);
      if (c === null || (zone !== 'DECK' && zone !== 'HAND')) continue;
      const type = this.game.cardType(e);
      if (type !== null && SKIP_TYPES.has(type)) continue;
      if (!this.startDeck.has(c)) this.startDeck.set(c, new Set());
      this.startDeck.get(c)!.add(e.id);
      // The opening hand counts as drawn, on turn 0: here when the log made it straight into the hand (old logs), else its
      // move from the deck already counted it.
      if (zone === 'HAND' && !this.moves.some((m) => m.entity === e.id)) this.move(e, 'drawn', 0);
      // Old logs: your opening cards are made with their names already.
      if (this.friendly === null && e.cardId !== null && type !== 'HERO') this.friendly = c;
    }
  }

  private blockStart(type: string, e: Entity | null): void {
    this.takeOpening();
    this.frames.push({ type, entity: e?.id ?? null, knownBefore: e?.cardId != null, recorded: false });
  }

  private playFrame(e: Entity): Frame | null {
    for (let i = this.frames.length - 1; i >= 0; i -= 1) {
      const f = this.frames[i];
      if (f.type === 'PLAY' && f.entity === e.id) return f;
    }
    return null;
  }

  private madeBy(e: Entity): Partial<Seen> {
    if (e.opening) return {};
    const source = this.game.number(e, 'DISPLAYED_CREATOR') ?? this.game.number(e, 'CREATOR');
    const maker = source === null ? undefined : this.game.entities.get(source);
    const byDbf = this.game.number(e, 'CREATOR_DBID');
    const isPlayerOrGame = maker !== undefined && (maker.id === this.game.gameEntityId || this.game.playerByEntity(maker.id) !== null);
    return { byEntity: maker && !isPlayerOrGame ? maker.id : null, byDbf: byDbf && byDbf > 0 ? byDbf : null };
  }

  private created(e: Entity): void {
    if (!this.isOpponents(e)) return;
    const copiedFrom = this.game.number(e, 'COPIED_FROM_ENTITY_ID');
    const original = copiedFrom === null ? undefined : this.game.entities.get(copiedFrom);
    if (original && this.game.controller(original) === this.friendly) this.add(e, 'copied', this.madeBy(e));
    const type = this.game.cardType(e);
    if (this.game.zone(e) === 'PLAY' && type !== null && BOARD_TYPES.has(type)) this.add(e, 'summoned', this.madeBy(e), this.summoned);
  }

  private shown(e: Entity): void {
    this.noteFirst(e);
    // Your side: the first card the log names as it reaches a hand (your opening hand, in every normal match; in a brawl that
    // deals new cards, the first of those). The opponent's cards reach their hand unnamed.
    if (this.friendly === null && this.game.zone(e) === 'HAND') this.friendly = this.game.controller(e);
    // A card of theirs named while it stays in their deck: a joust, a "reveal a card", a start-of-game reveal (once each).
    if (!this.isOpponents(e) || this.game.zone(e) !== 'DECK' || this.revealed.has(e.id)) return;
    this.revealed.add(e.id);
    const joust = this.frames.some((f) => f.type === 'JOUST');
    this.add(e, 'revealed', { ...this.madeBy(e), joust });
  }

  private noteFirst(e: Entity): void {
    if (e.opening && e.cardId !== null && !this.firstId.has(e.id)) this.firstId.set(e.id, e.cardId);
  }

  private changed(e: Entity, tag: string, value: string, before: string | undefined): void {
    this.noteFirst(e);
    // (A log with no STEP lines still leaves the opening by the second turn.)
    if (e.id === this.game.gameEntityId && ((tag === 'STEP' && (value === 'MAIN_READY' || value === '6')) || (tag === 'TURN' && Number(value) >= 2))) this.mainBegun = true;
    if (tag === 'CONTROLLER') {
      if (this.friendly !== null && before !== undefined && Number(before) === this.friendly && Number(value) !== this.friendly) {
        const type = this.game.cardType(e);
        if (type === null || !SKIP_TYPES.has(type)) {
          this.add(e, 'took');
          this.taken.add(e.id);
        }
      }
      return;
    }
    // A quest's mark can come after its move to SECRET in the same packet: the entry becomes a quest then.
    if (QUESTISH.includes(tag) && value === '1') {
      const entry = [...this.seen].reverse().find((s) => s.entity === e.id && s.how === 'secret');
      if (entry) entry.how = 'quest';
      return;
    }
    if (tag === 'PLAYSTATE') {
      if (named(value, PLAY_STATES) === 'CONCEDED') this.conceders.add(e.id);
      return;
    }
    if (tag !== 'ZONE') return;
    const from = before === undefined ? null : named(before, ZONES);
    const to = this.game.zone(e);
    // Both players' draws and plays (the view keeps yours). A card sent back in the mulligan wasn't drawn after all.
    const playing = this.playFrame(e);
    if (from === 'DECK' && to === 'HAND') this.move(e, 'drawn');
    else if (from === 'HAND' && to === 'DECK' && !this.mainBegun) {
      for (let at = this.moves.length - 1; at >= 0; at -= 1) {
        if (this.moves[at].entity !== e.id || this.moves[at].how !== 'drawn') continue;
        this.moves.splice(at, 1);
        break;
      }
    } else if (playing && from === 'HAND' && !this.playedFrames.has(playing)) {
      this.playedFrames.add(playing);
      this.move(e, 'played');
    }
    if (!this.isOpponents(e)) return;

    const made = this.madeBy(e);
    const questish = QUESTISH.some((t) => this.game.number(e, t) === 1);
    const frame = playing;
    if (frame && from === 'HAND' && !frame.recorded) {
      frame.recorded = true;
      const how: How = to === 'SECRET' ? (questish ? 'quest' : 'secret') : 'played';
      this.add(e, how, { ...made, wasKnown: frame.knownBefore, cls: this.classOf(e) });
      return;
    }
    if (from === 'SECRET' && to !== 'SECRET') {
      const entry = [...this.seen].reverse().find((s) => s.entity === e.id && (s.how === 'secret' || s.how === 'quest'));
      if (entry && entry.triggered === null) entry.triggered = this.playerTurn();
      return;
    }
    if (to === 'SECRET' && !frame) {
      this.add(e, questish ? 'quest' : 'secret', { ...made, cls: this.classOf(e), from: from === 'DECK' ? 'DECK' : from === 'HAND' ? 'HAND' : null });
      return;
    }
    if (from === 'HAND' && to === 'GRAVEYARD' && !frame) {
      this.add(e, 'discarded', made);
      return;
    }
    if (from === 'DECK' && to === 'GRAVEYARD') {
      const owner = this.game.controller(e)!;
      const player = [...this.game.players.values()].find((p) => p.playerId === owner);
      const playerEntity = player ? this.game.entities.get(player.entityId) : undefined;
      const max = (playerEntity && this.game.number(playerEntity, 'MAXHANDSIZE')) || 10;
      this.add(e, this.count(owner, 'HAND') >= max ? 'burned' : 'milled', made);
      return;
    }
    if (from === 'DECK' && to === 'REMOVEDFROMGAME') {
      this.add(e, 'milled', made);
      return;
    }
    if ((from === 'DECK' || from === 'HAND') && to === 'PLAY' && !frame && !this.taken.has(e.id)) {
      this.add(e, 'pulled', { ...made, from });
      return;
    }
    if (from === 'SETASIDE' && to === 'PLAY' && !frame) {
      const type = this.game.cardType(e);
      if (type !== null && BOARD_TYPES.has(type)) this.add(e, 'summoned', made, this.summoned);
    }
  }

  private classOf(e: Entity): string | null {
    const c = e.tags.get('CLASS');
    return c === undefined ? null : named(c, CARD_CLASSES);
  }

  /** The hero a player began with, and its class where the log gives it (the page reads the hero card's class otherwise). */
  private hero(player: number | null): { hero: string | null; cls: string | null } {
    if (player === null) return { hero: null, cls: null };
    const p = this.game.players.get(player);
    const pe = p ? this.game.entities.get(p.entityId) : undefined;
    const heroId = this.startHero.get(player) ?? (pe ? this.game.number(pe, 'HERO_ENTITY') : null);
    const hero = heroId === null ? undefined : this.game.entities.get(heroId);
    return { hero: hero?.cardId ?? null, cls: hero ? this.classOf(hero) : null };
  }

  private playerEntity(player: number | null): Entity | undefined {
    if (player === null) return undefined;
    const p = this.game.players.get(player);
    return p ? this.game.entities.get(p.entityId) : undefined;
  }

  /**
   * The log is over (a whole file read, or the next match begun): the last entity's detail lines are complete. Never between
   * ticks of a log still being written: its next lines may be more of the same packet.
   */
  finish(): void {
    this.game.settle();
  }

  /** Where the match stands now. Reads only: a packet still open (its last detail lines not written yet) stays open. */
  view(): MatchView {
    const g = this.game;
    const you = this.friendly;
    const opp = you === null ? null : ([...g.players.keys()].find((p) => p !== you) ?? null);
    const game = g.entities.get(g.gameEntityId);
    const mode = g.gameType ? gameMode(g.gameType) : null;
    const formatNumber = g.formatType ? Object.entries(FORMATS).find(([, name]) => `FT_${name}` === g.formatType)?.[0] : undefined;
    const youEntity = this.playerEntity(you);
    const playState = youEntity?.tags.get('PLAYSTATE');
    const result = playState === undefined ? null : named(playState, PLAY_STATES);
    const firstTag = youEntity ? g.number(youEntity, 'FIRST_PLAYER') : null;
    const oppEntity = this.playerEntity(opp);
    const oppFirst = oppEntity ? g.number(oppEntity, 'FIRST_PLAYER') : null;

    const deck: YourDeck = { count: 0, namedInDeck: [], openingNamed: [], openingUnnamedInDeck: 0, addedUnnamedInDeck: 0 };
    const start = you === null ? undefined : this.startDeck.get(you);
    if (you !== null) {
      for (const e of g.entities.values()) {
        const isStart = start?.has(e.id) ?? false;
        const first = this.firstId.get(e.id) ?? e.cardId;
        if (isStart && first !== null) deck.openingNamed.push(first);
        if (g.controller(e) !== you || g.zone(e) !== 'DECK') continue;
        const type = g.cardType(e);
        if (type !== null && SKIP_TYPES.has(type)) continue;
        deck.count += 1;
        if (e.cardId !== null) deck.namedInDeck.push(e.cardId);
        else if (isStart) deck.openingUnnamedInDeck += 1;
        else deck.addedUnnamedInDeck += 1;
      }
    }

    const card = (s: Seen): Seen => {
      const e = g.entities.get(s.entity);
      const maker = s.byEntity === null ? undefined : g.entities.get(s.byEntity);
      return { ...s, card: e?.cardId ?? null, by: maker?.cardId ?? null };
    };
    const knownInHand: Seen[] = [];
    const oppStart = opp === null ? undefined : this.startDeck.get(opp);
    if (opp !== null) {
      for (const e of g.entities.values()) {
        if (g.controller(e) !== opp || g.zone(e) !== 'HAND' || e.cardId === null) continue;
        const type = g.cardType(e);
        if (type !== null && SKIP_TYPES.has(type)) continue;
        knownInHand.push(card({ ...this.blankSeen(e), ...this.madeBy(e) }));
      }
    }
    let startingUnseen = 0;
    for (const id of oppStart ?? []) {
      const e = g.entities.get(id);
      if (e && e.cardId === null && g.zone(e) === 'DECK' && g.controller(e) === opp) startingUnseen += 1;
    }

    return {
      over: game ? game.tags.get('STATE') === 'COMPLETE' || game.tags.get('STATE') === '3' : false,
      result: result === 'WON' || result === 'LOST' || result === 'TIED' ? result : null,
      mode: this.spectating ? 'SPECTATING' : (mode?.mode ?? null),
      format: formatNumber ? FORMATS[Number(formatNumber) as keyof typeof FORMATS] : null,
      tracked: !this.spectating && (mode?.tracked ?? true),
      gameType: g.gameType ? `GT_${g.gameType.replace(/^GT_/, '')}` : null,
      formatType: g.formatType ? `FT_${g.formatType.replace(/^FT_/, '')}` : null,
      clock: { start: this.clockStart, end: this.clockEnd, day: this.day },
      conceded: youEntity !== undefined && this.conceders.has(youEntity.id),
      // (MULLIGAN_STATE 1 is INPUT in a log that writes numbers.)
      choosing: !this.mainBegun && ['INPUT', '1'].includes(youEntity?.tags.get('MULLIGAN_STATE') ?? ''),
      turn: this.playerTurn(),
      // Unknown until the log marks whose turn it is.
      yourTurn: youEntity && g.number(youEntity, 'CURRENT_PLAYER') !== null ? g.number(youEntity, 'CURRENT_PLAYER') === 1 : null,
      you: {
        found: you !== null,
        player: you,
        first: firstTag === 1 ? true : oppFirst === 1 ? false : null,
        ...this.hero(you),
        hand: you === null ? 0 : this.count(you, 'HAND'),
        deck,
        mine: this.moves
          .filter((m) => m.controller === you)
          .map((m) => {
            const e = g.entities.get(m.entity);
            return { entity: m.entity, card: e?.cardId ?? null, how: m.how, turn: m.turn, created: e ? !e.opening : false, seq: m.seq };
          }),
      },
      opponent: {
        ...this.hero(opp),
        hand: opp === null ? 0 : this.count(opp, 'HAND'),
        deck: opp === null ? 0 : this.count(opp, 'DECK'),
        startingSize: oppStart?.size ?? 0,
        startingUnseen,
        knownInHand,
        seen: this.seen.map(card),
        summoned: this.summoned.map(card),
      },
    };
  }

  private blankSeen(e: Entity): Seen {
    return { entity: e.id, card: e.cardId, how: 'played', turn: this.playerTurn(), created: !e.opening, byEntity: null, by: null, byDbf: null, wasKnown: true, triggered: null, cls: null, from: null, joust: false, seq: -1 };
  }
}

/**
 * A whole log's text -> the view of each match in it, in order (the checks' way in). A log from before the game wrote its
 * GameState lines (older clients, or Verbose off) has only the PowerTaskList copy of the same lines: it is read through
 * that. LIVE never needs this: the setup turns Verbose on, and a log that has GameState lines is read through those only.
 */
export function matchesIn(text: string): MatchView[] {
  const out: MatchView[] = [];
  let tracker: MatchTracker | null = null;
  const onlyTaskList = !/GameState\.DebugPrintPower\(\) - /.test(text);
  for (const each of text.split(/\r?\n/)) {
    const raw = onlyTaskList ? each.replace('PowerTaskList.DebugPrintPower() - ', 'GameState.DebugPrintPower() - ') : each;
    if (/GameState\.DebugPrintPower\(\) -\s+CREATE_GAME\s*$/.test(raw)) {
      if (tracker) {
        tracker.finish();
        out.push(tracker.view());
      }
      tracker = new MatchTracker();
    }
    tracker?.line(raw);
  }
  if (tracker) {
    tracker.finish();
    out.push(tracker.view());
  }
  return out;
}
