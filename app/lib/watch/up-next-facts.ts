/*
 * What a thing is, for UP NEXT's same-format rule (SPEC-up-next.md "Which format"): an Internet Archive item's kind,
 * collections and maker, and YouTube's category and channel. Asked while the thing plays and again at its end
 * (use-up-next.ts), and kept for the page's life only once answered: an answer that comes late is still there for the
 * next ask, and one that fails is asked again (Luke, 2026-12-24: the cards stopped after a few videos, because a slow
 * answer had been kept as "nothing"). Browser only; nothing is stored or sent anywhere else.
 */

export type ArchiveFacts = { kind: 'audio' | 'video' | 'text' | null; collections: string[]; creator: string };
export type About = Record<string, { category: string; channel: string }>;

/** A question that has had no answer in this long is dropped, so the next one is a new question. */
const GIVE_UP_MS = 30_000;

const archive = new Map<string, Promise<ArchiveFacts>>();

async function readArchive(id: string): Promise<ArchiveFacts> {
  const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(GIVE_UP_MS) });
  if (!response.ok) throw new Error('no answer');
  const { metadata } = (await response.json()) as { metadata?: { mediatype?: unknown; collection?: unknown; creator?: unknown } };
  const list = (value: unknown) => (Array.isArray(value) ? value : [value]).filter((one): one is string => typeof one === 'string');
  const type = metadata?.mediatype;
  return {
    kind: type === 'audio' ? 'audio' : type === 'movies' ? 'video' : type === 'texts' ? 'text' : null,
    collections: list(metadata?.collection),
    creator: list(metadata?.creator)[0] ?? '',
  };
}

/** The Archive's facts for an item. Throws when it did not answer; a question still waiting is waited on, not asked twice. */
export function archiveFactsOf(id: string): Promise<ArchiveFacts> {
  let asked = archive.get(id);
  if (asked === undefined) {
    asked = readArchive(id);
    archive.set(id, asked);
    asked.catch(() => archive.delete(id));
  }
  return asked;
}

/** The route takes 50 ids a question; two questions an ending, to spare the allowance. */
const ABOUT_A_QUESTION = 50;
const ABOUT_QUESTIONS = 2;

const videos: About = {};
const asking = new Map<string, Promise<void>>();

async function readAbout(ids: readonly string[]): Promise<void> {
  const response = await fetch(`/api/web/youtube/about?ids=${ids.join(',')}`, { signal: AbortSignal.timeout(GIVE_UP_MS) });
  if (!response.ok) throw new Error('no answer');
  const body = (await response.json()) as { videos?: About };
  // Only what was answered is kept: a video the answer leaves out (a limit, a failure) is asked about again.
  Object.assign(videos, body.videos ?? {});
}

/**
 * YouTube's category and channel for these videos (`/api/web/youtube/about`), the likeliest first: a YouTube video nothing
 * is said about is never offered, as it may be music or not. Throws when a question got no answer.
 */
export async function aboutVideosOf(ids: readonly string[]): Promise<About> {
  const wanted = [...new Set(ids)].slice(0, ABOUT_A_QUESTION * ABOUT_QUESTIONS);
  const unknown = wanted.filter((id) => videos[id] === undefined);
  const questions: Promise<void>[] = [];
  for (let at = 0; at < unknown.length; at += ABOUT_A_QUESTION) {
    const some = unknown.slice(at, at + ABOUT_A_QUESTION);
    const name = some.join(',');
    let asked = asking.get(name);
    if (asked === undefined) {
      asked = readAbout(some).finally(() => asking.delete(name));
      asking.set(name, asked);
    }
    questions.push(asked);
  }
  await Promise.all(questions);
  return Object.fromEntries(wanted.flatMap((id) => (videos[id] === undefined ? [] : [[id, videos[id]]])));
}
