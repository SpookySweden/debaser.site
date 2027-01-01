import { onFeed } from './board-query';
import { livePins } from './pins';
import { accountOf, instantOf, type ReadMarks } from './read-state';
import type { ForumComment, ForumThread, ThreadPin } from './types';

/**
 * FORUM on the phone as one page (docs/phone.md, "FORUM, one page"): what is new since one was here, in which order the posts lie,
 * and what waits. Pure, so `Temp/check-forum-one-page.cjs` holds it with a fixed clock.
 *
 * Everything is settled once, as one comes in (`settle`): the order and what counts as new then stay as they are while one reads,
 * though the reading itself is kept at once. So no post ever moves under somebody's eyes.
 */
export type Settled = {
  /** The marks as they were when one came in. */
  marks: ReadMarks;
  /** The newest thing the board held then, by its own clock: what comes later waits until it is asked for. */
  upTo: number;
  /** Posts with something new, in the order they lie. */
  fresh: readonly string[];
  /** The rest, newest first, a pinned one before them. */
  before: readonly string[];
};

/** A post never opened, older than this and older than one's last reading, is not called new. */
const STILL_NEW_MS = 30 * 24 * 60 * 60 * 1000;
/** Posts of the older part that lie open; more are asked for. */
export const LIE_OPEN = 40;
/** Answers that are shown under a post before one asks for the rest. */
export const LAST_ANSWERS = 3;

const at = (iso: string) => instantOf(iso) ?? 0;
const byTime = (a: ForumComment, b: ForumComment) => at(a.createdAt) - at(b.createdAt) || a.id.localeCompare(b.id);

/** What people wrote, and nothing the site filed by itself: no MADE rows, no comments on a thing, and a stream's record only once somebody has answered it. */
export const isPost = (thread: ForumThread) => thread.privateRecord === undefined && onFeed(thread);

/** The moment one last read anything here; null for somebody who never has. */
export function lastHere(marks: ReadMarks): number | null {
  const all = Object.values(marks).map(at);
  return all.length === 0 ? null : Math.max(...all);
}

/** Whether something written at `iso` by `writer` is new to `me`, on a post last read at `mark`. */
function unseen(iso: string, writer: string | null, me: string | null, mark: string | undefined, here: number, now: number): boolean {
  if (me !== null && writer === me) return false;
  const written = at(iso);
  if (mark !== undefined) return written > at(mark);
  return written > here || written > now - STILL_NEW_MS;
}

export type NewOnes = { post: boolean; answers: readonly string[] };

/** What is new on one post. Nothing is, to somebody who was never here. */
export function newOn(thread: ForumThread, marks: ReadMarks, me: string | null, now: number): NewOnes {
  const here = lastHere(marks);
  if (here === null) return { post: false, answers: [] };
  const mark = marks[thread.id];
  return {
    post: mark === undefined && unseen(thread.createdAt, thread.author.id, me, mark, here, now),
    answers: thread.comments.filter((each) => unseen(each.createdAt, each.author.id, me, mark, here, now)).map((each) => each.id),
  };
}

const lastMoment = (thread: ForumThread) => Math.max(at(thread.createdAt), ...thread.comments.map((each) => at(each.createdAt)));

/** The newest moment of the board. */
export const newestOf = (threads: readonly ForumThread[]) => threads.reduce((most, each) => Math.max(most, lastMoment(each)), 0);

export function settle(threads: readonly ForumThread[], pins: ThreadPin[], marks: ReadMarks, me: string | null, now: number): Settled {
  const posts = threads.filter(isPost);
  const pinned = new Set(livePins(pins, new Date(now)).map((each) => each.threadId));
  const fresh: ForumThread[] = [];
  const before: ForumThread[] = [];
  for (const each of posts) {
    const what = newOn(each, marks, me, now);
    (what.post || what.answers.length > 0 ? fresh : before).push(each);
  }
  /** Answers to oneself come before everything else. */
  const first = (each: ForumThread) => (me !== null && each.author.id === me ? 2 : pinned.has(each.id) ? 1 : 0);
  fresh.sort((a, b) => first(b) - first(a) || lastMoment(b) - lastMoment(a));
  before.sort((a, b) => Number(pinned.has(b.id)) - Number(pinned.has(a.id)) || at(b.createdAt) - at(a.createdAt));
  return { marks, upTo: newestOf(threads), fresh: fresh.map((each) => each.id), before: before.map((each) => each.id) };
}

/** The pins come a moment after the board: the pinned ones go to their places, and all else stays as it was settled. */
export function withPins(settled: Settled, threads: readonly ForumThread[], pins: ThreadPin[], me: string | null, now: number): Settled {
  const pinned = new Set(livePins(pins, new Date(now)).map((each) => each.threadId));
  const mine = new Set(threads.filter((each) => me !== null && each.author.id === me).map((each) => each.id));
  const rank = (id: string) => (mine.has(id) ? 2 : pinned.has(id) ? 1 : 0);
  return { ...settled, fresh: [...settled.fresh].sort((a, b) => rank(b) - rank(a)), before: [...settled.before].sort((a, b) => Number(pinned.has(b)) - Number(pinned.has(a))) };
}

/** What has come since, by somebody else: it waits. */
function waits(iso: string, writer: string | null, me: string | null, upTo: number): boolean {
  return at(iso) > upTo && (me === null || writer !== me);
}

export type Lying = { fresh: ForumThread[]; before: ForumThread[]; /** How many posts and answers wait. */ waiting: number; /** The posts something waits on: they are not read yet, whatever one sees of them. */ on: readonly string[] };

/** The page as it lies: the settled order, one's own new posts on top, and nothing that waits. */
export function lie(threads: readonly ForumThread[], settled: Settled, me: string | null): Lying {
  const held = new Map<string, ForumThread>();
  let waiting = 0;
  const on: string[] = [];
  for (const thread of threads) {
    if (!isPost(thread)) continue;
    if (waits(thread.createdAt, thread.author.id, me, settled.upTo)) {
      waiting += 1 + thread.comments.length;
      on.push(thread.id);
      continue;
    }
    const comments = thread.comments.filter((each) => !waits(each.createdAt, each.author.id, me, settled.upTo)).sort(byTime);
    if (comments.length < thread.comments.length) {
      waiting += thread.comments.length - comments.length;
      on.push(thread.id);
    }
    held.set(thread.id, { ...thread, comments });
  }
  const take = (ids: readonly string[]) => ids.flatMap((id) => held.get(id) ?? []);
  const known = new Set([...settled.fresh, ...settled.before]);
  const others = [...held.values()].filter((each) => !known.has(each.id)).sort((a, b) => at(b.createdAt) - at(a.createdAt));
  const mine = others.filter((each) => at(each.createdAt) > settled.upTo);
  const found = others.filter((each) => !mine.includes(each));
  return { fresh: [...mine, ...take(settled.fresh)], before: [...take(settled.before), ...found], waiting, on };
}

/** How many answers stay folded: never a new one, and never a single one. */
export function foldedAnswers(thread: ForumThread, fresh: readonly string[]): number {
  const firstNew = thread.comments.findIndex((each) => fresh.includes(each.id));
  const keep = Math.min(Math.max(0, thread.comments.length - LAST_ANSWERS), firstNew === -1 ? Infinity : firstNew);
  return keep <= 1 ? 0 : keep;
}

/** The newest of what is new on a post, in one line: `BIRKE answered ODA`, `ODA answered you`. `fresh`: its new answers; what one wrote oneself is no news. */
export function lastSaid(thread: ForumThread, fresh: readonly string[], me: string | null): { words: string; at: string } {
  const last = thread.comments.filter((each) => fresh.includes(each.id)).at(-1);
  if (last === undefined) return { words: thread.author.displayName, at: thread.createdAt };
  const to = answeredBy(thread, last);
  const whom = to.id !== null && to.id === last.author.id ? '' : to.id !== null && to.id === me ? ' you' : ` ${to.displayName}`;
  return { words: `${last.author.displayName} answered${whom}`, at: last.createdAt };
}

/** Whom an answer answers: the answer it was written under, else whoever wrote the post. */
export function answeredBy(thread: ForumThread, one: ForumComment): ForumThread['author'] {
  return thread.comments.find((each) => each.id === one.parentId)?.author ?? thread.author;
}

/** The first line is a post's name, the rest its words. The board keeps no post without words, so a single line is both. */
export function nameAndWords(written: string): { title: string; body: string } {
  const [name, ...rest] = written.trim().split('\n');
  const title = name.trim();
  return { title, body: rest.join('\n').trim() || title };
}

/** The words to show under a post's name: none when they are the name again. */
export const wordsUnder = (thread: ForumThread) => (thread.body.trim() === thread.title.trim() ? '' : thread.body);

/** Posts with that word: in the name, the words, a tag, an answer, or who wrote any of it. */
export function findPosts(threads: readonly ForumThread[], asked: string): ForumThread[] {
  const word = asked.trim().toLowerCase().replace(/^#/, '');
  const all = threads.filter(isPost).sort((a, b) => lastMoment(b) - lastMoment(a));
  if (word === '') return all;
  return all.filter((each) => [each.title, each.body, each.author.displayName, ...each.tags.map((tag) => tag.label), ...each.comments.flatMap((one) => [one.body, one.author.displayName])].join('\n').toLowerCase().includes(word));
}

/** How long ago, in words. */
export function agoWords(iso: string, now: number): string {
  const minutes = Math.floor((now - at(iso)) / 60000);
  const some = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'} ago`;
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return some(Math.floor(minutes / 60), 'hour');
  const days = Math.floor(minutes / (24 * 60));
  if (days === 1) return 'yesterday';
  if (days < 14) return some(days, 'day');
  if (days < 60) return some(Math.floor(days / 7), 'week');
  if (days < 365) return some(Math.floor(days / 30), 'month');
  return some(Math.floor(days / 365), 'year');
}
