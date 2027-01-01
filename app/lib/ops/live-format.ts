/**
 * LIVE, the first thing on /admin/ops: what is being built, what waits on Luke, and where Claude goes. Made from a small
 * notes file the coordinator writes (`live/now.json`) and from the token counts in the saved chats (numbers only, never
 * a word of them). Pure: no file is read here (`read-live.ts` and `live-chats.ts` do that, on the server), so a browser
 * may import it and the check can try every case.
 */
import type { DoneView, LiveDone, Machines } from './live-more';
import { familyOf } from './live-prices';
import { spanWords } from './ops-format';

/** A chat that has written nothing for this long is quiet. A builder waiting on a test run is silent for a while. */
export const QUIET_MINUTES = 20;
/** From this share of the whole, reading the same chat again is said out loud, with the chat that does most of it. */
export const AGAIN_LARGE = 1 / 3;

export type LiveStep = { name: string; done: boolean };
export type LivePiece = { id: string; name: string; see: string; state: string; steps: LiveStep[]; now: string; startedAt: string; chats: string[] };
export type LiveAsk = { id: string; text: string; since: string };
export type LiveNotes = {
  writtenAt: string;
  pieces: LivePiece[];
  waiting: LiveAsk[];
  toLookAt: LiveAsk[];
  heldUpBy: { text: string; since: string }[];
  coordinator: string[];
  thinking: string[];
  /** Plain names for chats that belong to no piece (optional: `"names": { "1a2b3c4d": "..." }`). */
  names: Record<string, string>;
  done: LiveDone[];
};

/** One answer of one chat: when, whose, and what it spent (in the price list's money, only ever shown as shares). */
export type LiveAnswer = { t: number; chat: string; folder: string; model: string; again: number; fresh: number; wrote: number };

export type LiveSlice = { key: string; name: string; share: number };
export type LiveWindow = {
  pieces: LiveSlice[];
  models: LiveSlice[];
  kinds: LiveSlice[];
  spent: LiveSlice[];
  /** Set when reading the same chat again is large: the chat or piece that does most of it, and its part of all of it. */
  again: { name: string; part: number } | null;
  answers: number;
};

export type Span = 'hour' | 'today' | 'week';
export const SPANS: { span: Span; key: string }[] = [
  { span: 'hour', key: 'LAST HOUR' },
  { span: 'today', key: 'TODAY' },
  { span: 'week', key: 'LAST 7 DAYS' },
];

export type LiveData = {
  now: string;
  notes: LiveNotes | null;
  /** The notes file can't be read just now, so `notes` are the last good ones. */
  notesOld: boolean;
  /** Chat (first 8 signs) to the last time its saved file was written. */
  wrote: Record<string, string>;
  /** Null while the saved chats are still being counted for the first time. */
  shares: Record<Span, LiveWindow> | null;
  countedAt: string;
  /** False when the saved chats can't be found, so nothing can be said about them. */
  chatsFound: boolean;
  /** Models that answered but have no price here: their part is left out, and the page says so. */
  leftOut: string[];
  done: DoneView;
  machines: Machines;
  /** Of the last 7 days' Claude, the part that went into pieces now live; null while there is too little to count. */
  liveShare: number | null;
};

/* ---------------------------------------------------------------- the notes file */

const text = (value: unknown, most = 300): string => (typeof value === 'string' ? value.slice(0, most) : '');
const record = (value: unknown): Record<string, unknown> | null => (typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
const list = (value: unknown, most: number): unknown[] => (Array.isArray(value) ? value.slice(0, most) : []);

/** The first 8 signs of a saved chat's file name, or nothing when it isn't one. */
const chatId = (value: unknown): string => {
  const id = text(value, 64).slice(0, 8).toLowerCase();
  return /^[0-9a-f]{8}$/.test(id) ? id : '';
};
const chats = (value: unknown): string[] => list(value, 40).map(chatId).filter(Boolean);

const asks = (value: unknown): LiveAsk[] =>
  list(value, 40).flatMap((entry, at) => {
    const ask = record(entry);
    const said = text(ask?.text, 500);
    return said === '' ? [] : [{ id: text(ask?.id, 60) || `ask-${at}`, text: said, since: text(ask?.since, 40) }];
  });

/** `live/now.json`, version 1. Null for anything else, a half written file included. */
export function notesFrom(raw: unknown): LiveNotes | null {
  const notes = record(raw);
  if (notes === null || notes.version !== 1 || !Array.isArray(notes.pieces)) return null;
  const pieces = list(notes.pieces, 40).flatMap((entry, at): LivePiece[] => {
    const piece = record(entry);
    const name = text(piece?.name, 100);
    if (piece === null || name === '') return [];
    return [
      {
        id: text(piece.id, 60) || `piece-${at}`,
        name,
        see: text(piece.see, 300),
        state: text(piece.state, 20) || 'working',
        steps: list(piece.steps, 20).flatMap((step) => {
          const one = record(step);
          const said = text(one?.name, 200);
          return said === '' ? [] : [{ name: said, done: one?.done === true }];
        }),
        now: text(piece.now, 300),
        startedAt: text(piece.startedAt, 40),
        chats: chats(piece.chats),
      },
    ];
  });
  return {
    writtenAt: text(notes.writtenAt, 40),
    pieces,
    waiting: asks(notes.waitingOnYou),
    toLookAt: asks(notes.toLookAt),
    heldUpBy: list(notes.heldUpBy, 20).flatMap((entry) => {
      const held = record(entry);
      const said = text(held?.text, 300);
      return said === '' ? [] : [{ text: said, since: text(held?.since, 40) }];
    }),
    done: list(notes.done, 100).flatMap((entry) => {
      const one = record(entry);
      const said = text(one?.text, 300);
      return said === '' ? [] : [{ text: said, at: text(one?.at, 40) }];
    }),
    coordinator: chats(record(notes.coordinator)?.chats),
    thinking: chats(record(notes.thinking)?.chats),
    names: Object.fromEntries(
      Object.entries(record(notes.names) ?? {})
        .slice(0, 200)
        .flatMap(([chat, name]) => (chatId(chat) !== '' && text(name, 80) !== '' ? [[chatId(chat), text(name, 80)]] : [])),
    ),
  };
}

/* ---------------------------------------------------------------- is it working */

export const minutesSince = (iso: string, nowMs: number): number | null => {
  const at = Date.parse(iso);
  return Number.isFinite(at) ? Math.max(0, (nowMs - at) / 60_000) : null;
};

/** "3 min", "1 h 05", "3 days": how long ago, in the words the rest of the page uses. */
export function longWords(minutes: number): string {
  if (minutes < 1) return 'under a minute';
  if (minutes < 48 * 60) return spanWords(minutes);
  return `${Math.round(minutes / (24 * 60))} days`;
}

/** Minutes since any of the piece's chats wrote. Null when it names no chat, or none of them is on the disk. */
export function quietMinutes(piece: LivePiece, wrote: Record<string, string>, nowMs: number): number | null {
  const ages = piece.chats.flatMap((chat) => {
    const age = wrote[chat] === undefined ? null : minutesSince(wrote[chat], nowMs);
    return age === null ? [] : [age];
  });
  return ages.length === 0 ? null : Math.min(...ages);
}

/** States in which a piece is stopped, whatever its chat is doing. */
const STOPPED = ['blocked', 'held', 'stuck'];
export const isOpen = (piece: LivePiece): boolean => !['done', 'live', 'dropped'].includes(piece.state);

/* ---------------------------------------------------------------- the one line */

export type Verdict = { word: 'GOING WELL' | 'HELD UP' | 'NOTHING RUNNING' | "CAN'T TELL"; why: string };

const pieces = (n: number) => (n === 1 ? '1 piece' : `${n} pieces`);

/** Made from the numbers by a plain rule: never by mood, and never "going well" when it can't be told. */
export function verdict(data: LiveData): Verdict {
  if (data.notes === null) return { word: "CAN'T TELL", why: "The notes about the work can't be read right now." };
  const open = data.notes.pieces.filter(isOpen);
  if (open.length === 0) return { word: 'NOTHING RUNNING', why: 'No piece is being built.' };
  const nowMs = Date.parse(data.now);
  const stopped = open.filter((piece) => STOPPED.includes(piece.state));
  if (!data.chatsFound) return { word: "CAN'T TELL", why: "The saved chats can't be read, so nobody knows who is working." };
  const ages = open.filter((piece) => !STOPPED.includes(piece.state)).map((piece) => quietMinutes(piece, data.wrote, nowMs));
  const known = ages.filter((age): age is number => age !== null);
  const active = known.filter((age) => age < QUIET_MINUTES).length;
  const quiet = known.length - active;
  if (active === 0) {
    if (stopped.length > 0) return { word: 'HELD UP', why: `${stopped[0].name} is stopped.` };
    if (known.length === 0) return { word: "CAN'T TELL", why: 'No piece names a chat, so nobody knows who is working.' };
    return { word: 'NOTHING RUNNING', why: `Nothing has been written for ${longWords(Math.min(...known))}.` };
  }
  if (stopped.length > 0) return { word: 'HELD UP', why: `${stopped[0].name} is stopped.` };
  if (quiet >= active) return { word: 'HELD UP', why: `${pieces(quiet)} ${quiet === 1 ? 'has' : 'have'} gone quiet, ${active} still working.` };
  // A piece that names no chat can't be counted either way, so it is not counted against the others.
  const said = known.length === open.length - stopped.length ? `${active} of ${pieces(open.length)}` : pieces(active);
  return { word: 'GOING WELL', why: `${said} ${active === 1 ? 'is' : 'are'} being worked on right now.` };
}

/* ---------------------------------------------------------------- the shares */

/** Whole per cents that add up to exactly 100 (the biggest remainders get the spare ones), biggest first. */
export function wholePercents(slices: LiveSlice[]): { slice: LiveSlice; percent: number }[] {
  const total = slices.reduce((sum, slice) => sum + slice.share, 0);
  if (!(total > 0)) return [];
  const sorted = [...slices].filter((slice) => slice.share > 0).sort((a, b) => b.share - a.share || a.name.localeCompare(b.name));
  const exact = sorted.map((slice) => (100 * slice.share) / total);
  const percents = exact.map(Math.floor);
  const spare = 100 - percents.reduce((sum, n) => sum + n, 0);
  exact
    .map((value, at) => ({ at, left: value - percents[at] }))
    .sort((a, b) => b.left - a.left || a.at - b.at)
    .slice(0, spare)
    .forEach(({ at }) => (percents[at] += 1));
  return sorted.map((slice, at) => ({ slice, percent: percents[at] }));
}

/** A chat that belongs to no piece, named by the folder it runs in: never by anything said in it. */
export function chatName(folder: string, chat: string): string {
  const tree = /worktrees-(.+?)(?:-[0-9a-f]{6})?$/.exec(folder);
  const where = tree !== null ? tree[1].replace(/-/g, ' ') : /debaser-(lane2|l2)/.test(folder) ? 'second account' : /debaser-site$/.test(folder) ? 'main folder' : 'another folder';
  return `${where[0].toUpperCase()}${where.slice(1)} (chat ${chat})`;
}

type Owner = { key: string; name: string; kind: 'Building' | 'Thinking' | 'Coordinating' | 'Other chats' };

const SPENT = [
  { key: 'wrote', name: 'Writing' },
  { key: 'fresh', name: 'Reading something new' },
  { key: 'again', name: 'Reading the same chat again' },
] as const;

const cost = (answer: LiveAnswer) => answer.again + answer.fresh + answer.wrote;

const add = (map: Map<string, LiveSlice>, key: string, name: string, share: number) => {
  const slice = map.get(key);
  if (slice === undefined) map.set(key, { key, name, share });
  else slice.share += share;
};

const sorted = (map: Map<string, LiveSlice>, total: number): LiveSlice[] =>
  [...map.values()].map((slice) => ({ ...slice, share: total > 0 ? slice.share / total : 0 })).sort((a, b) => b.share - a.share);

/** Everything since `since`, split four ways. Each split is of the same whole, so each adds up to all of it. */
export function windowFrom(answers: Iterable<LiveAnswer>, since: number, notes: LiveNotes | null): LiveWindow {
  const within = [...answers].filter((answer) => answer.t >= since && cost(answer) > 0);

  // A chat in no list is a thinker when most of what it did was on Fable (Luke, 2026-12-10: Fable only as thinkers).
  const fable = new Map<string, number>();
  const all = new Map<string, number>();
  for (const answer of within) {
    all.set(answer.chat, (all.get(answer.chat) ?? 0) + cost(answer));
    if (familyOf(answer.model) === 'Fable') fable.set(answer.chat, (fable.get(answer.chat) ?? 0) + cost(answer));
  }

  const ownerOf = (answer: LiveAnswer): Owner => {
    const piece = notes?.pieces.find((one) => one.chats.includes(answer.chat));
    if (notes?.coordinator.includes(answer.chat)) {
      // One the notes name is shown by itself; the others are one line.
      const named = notes.names[answer.chat];
      return named === undefined ? { key: 'coordinator', name: 'The coordinator', kind: 'Coordinating' } : { key: `chat:${answer.chat}`, name: named, kind: 'Coordinating' };
    }
    const thinker = notes?.thinking.includes(answer.chat) || (fable.get(answer.chat) ?? 0) * 2 > (all.get(answer.chat) ?? 0);
    if (piece !== undefined) return { key: `piece:${piece.id}`, name: piece.name, kind: thinker ? 'Thinking' : 'Building' };
    return { key: `chat:${answer.chat}`, name: notes?.names[answer.chat] ?? chatName(answer.folder, answer.chat), kind: thinker ? 'Thinking' : 'Other chats' };
  };

  const by = { pieces: new Map<string, LiveSlice>(), models: new Map<string, LiveSlice>(), kinds: new Map<string, LiveSlice>(), again: new Map<string, LiveSlice>() };
  const spent = { wrote: 0, fresh: 0, again: 0 };
  let total = 0;
  for (const answer of within) {
    const owner = ownerOf(answer);
    const worth = cost(answer);
    total += worth;
    add(by.pieces, owner.key, owner.name, worth);
    add(by.models, familyOf(answer.model), familyOf(answer.model), worth);
    add(by.kinds, owner.kind, owner.kind, worth);
    add(by.again, owner.key, owner.name, answer.again);
    spent.wrote += answer.wrote;
    spent.fresh += answer.fresh;
    spent.again += answer.again;
  }

  const worst = [...by.again.values()].sort((a, b) => b.share - a.share)[0];
  const large = total > 0 && spent.again / total >= AGAIN_LARGE && worst !== undefined;
  return {
    pieces: sorted(by.pieces, total),
    models: sorted(by.models, total),
    kinds: sorted(by.kinds, total),
    spent: total > 0 ? SPENT.map(({ key, name }) => ({ key, name, share: spent[key] / total })) : [],
    again: large ? { name: worst.name, part: worst.share / spent.again } : null,
    answers: within.length,
  };
}
