'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { THING_WORDS, bookIsListed, highlightIn, threadThing, type ThreadThing as Thing } from '../lib/forum/thread-thing';
import type { ForumThread } from '../lib/forum/types';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { rowAddresses } from '../lib/web/row-addresses';
import type { WebItem } from '../lib/web/types';
import { useAuth } from './AuthProvider';
import PostText from './PostText';
import MediaThumb, { MediaFrame } from './media-card/MediaThumb';
import type { MediaMarkKind } from './MediaKindMark';

/* --- reading, once a visit ------------------------------------------------------------------------ */

/** `gone`: it answered, and there is nothing for this reader (deleted, hidden or private: never said which). */
type Read<T> = { state: 'reading' } | { state: 'here'; value: T } | { state: 'gone' } | { state: 'failed' };

const kept = new Map<string, Read<unknown>>();
const asking = new Map<string, Promise<Read<unknown>>>();

/**
 * One thing's answer, asked when its card is first drawn (so never for a closed row) and kept for the visit. Kept under
 * who is reading as well as which thing: somebody who signs out is never shown what the account before them could see. A
 * failed ask is not kept, so opening the post again asks again. `ask` is one of the functions below, never made in a render.
 */
function useKept<T>(name: string, id: string, ask: (id: string, viewer: string | null) => Promise<T | null>): Read<T> {
  const { user, status } = useAuth();
  const viewer = user?.id ?? null;
  const key = `${viewer ?? ''}|${name}|${id}`;
  const settled = status !== 'loading';
  const [answer, setAnswer] = useState<{ key: string; read: Read<unknown> } | null>(null);

  useEffect(() => {
    if (!settled || kept.has(key)) return;
    let current = true;
    let asked = asking.get(key);
    if (asked === undefined) {
      asked = ask(id, viewer).then(
        (value): Read<unknown> => (value === null ? { state: 'gone' } : { state: 'here', value }),
        (): Read<unknown> => ({ state: 'failed' }),
      );
      asking.set(key, asked);
    }
    void asked.then((read) => {
      asking.delete(key);
      if (read.state !== 'failed') kept.set(key, read);
      if (current) setAnswer({ key, read });
    });
    return () => {
      current = false;
    };
  }, [ask, id, key, settled, viewer]);

  if (!settled) return { state: 'reading' };
  return ((kept.get(key) ?? (answer?.key === key ? answer.read : undefined)) as Read<T> | undefined) ?? { state: 'reading' };
}

/** How long an answer may take before the card says it is slow. */
const SLOW_MS = 8000;

function ReadingLine() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return <>{slow ? 'SLOW TO ANSWER. STILL ASKING.' : 'READING...'}</>;
}

const FAILED = 'COULD NOT BE READ JUST NOW.';

/* --- the card ------------------------------------------------------------------------------------- */

type CardProps = {
  thing: Thing;
  state: Read<unknown>['state'];
  /** The kind's word, where the thing itself says it better than its thread could. */
  word?: string;
  mark: MediaMarkKind;
  picture?: string | null;
  title?: string;
  lines: ReactNode;
  keys?: ReactNode;
};

/**
 * One card for every kind (docs/lanes/board-cards): a picture box, the kind in a word, the title, a line or two, the keys.
 * Its height is set, not grown, so an answer that comes late, or never, moves nothing under it. Its shape follows its own
 * width, not the screen's, because the same card stands in the narrow FORUM window.
 */
function Card({ thing, state, word, mark, picture, title, lines, keys }: CardProps) {
  return (
    <section aria-label="What this post is about" aria-busy={state === 'reading' ? true : undefined} data-thread-thing={thing.kind} data-thing-state={state} className="@container mt-2">
      <div className="flex h-40 gap-3 overflow-hidden">
        <span className="block h-40 w-24 shrink-0 border border-ink bg-paper @md:w-40">
          {state === 'reading' ? <span className="media-thumb"><MediaFrame kind={mark} state="loading" /></span> : <MediaThumb src={picture} kind={mark} fit="auto" />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-label text-ink">
          <p className="shrink-0 text-ink-quiet" data-thing-word>{word ?? THING_WORDS[thing.kind]}</p>
          <div className="min-h-0 flex-1 overflow-hidden">
            {title === undefined ? null : <p className="line-clamp-2 text-title leading-tight font-strong wrap-anywhere text-ink" data-thing-title>{title}</p>}
            <div className="mt-1 wrap-anywhere" data-thing-lines>{lines}</div>
          </div>
          {keys === undefined ? null : <p className="flex shrink-0 flex-wrap items-center gap-x-2" data-thing-keys>{keys}</p>}
        </div>
      </div>
    </section>
  );
}

/** What the open post is about, drawn as the thing: nothing for a thread that is about no thing the card knows. */
export default function ThreadThing({ thread }: { thread: Pick<ForumThread, 'anchor'> }) {
  const thing = threadThing(thread);
  if (thing === null) return null;
  return <BookThing thing={thing} />;
}

/* --- a book --------------------------------------------------------------------------------------- */

/** A book's own details, as its page reads them. */
async function askBook(ref: string): Promise<WebItem | null> {
  if (!bookIsListed(ref)) return null;
  const response = await fetch(`/api/web/book/info?ref=${encodeURIComponent(ref)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('The book could not be read.');
  return ((await response.json()) as { item?: WebItem }).item ?? null;
}

function BookThing({ thing }: { thing: Extract<Thing, { kind: 'book' }> }) {
  const read = useKept('book', thing.ref, askBook);
  const item = read.state === 'here' ? read.value : null;
  return (
    <Card
      thing={thing}
      state={read.state}
      mark="book"
      picture={item === null ? null : rowAddresses(item).thumb}
      title={item?.title ?? thing.title}
      lines={read.state === 'reading' ? <ReadingLine /> : read.state === 'failed' ? FAILED : item === null ? 'NOT IN THE CATALOGUE.' : (item.creator ?? '')}
      keys={
        <Link
          href={thing.href}
          prefetch={false}
          className={PLATE}
          data-thing-key
          {...explain(thing.readable ? 'Opens this book in the reader.' : "Opens this book's page on MEDIA.", 'The post is a reader\'s thread for this book.')}
        >
          {thing.readable ? '[ READ ]' : '[ OPEN THE BOOK ]'}
        </Link>
      }
    />
  );
}

/* --- a highlight ---------------------------------------------------------------------------------- */

/** The look a reply's words wear (`CommentNodeCard`). */
const WORDS = 'mt-1 whitespace-pre-line text-prose leading-normal wrap-anywhere text-ink';

/** A reply's words: a highlight as its quote, the reader's own words and the key back to the spot; any other reply as written. */
export function ReplyWords({ body }: { body: string }) {
  const highlight = highlightIn(body);
  if (highlight === null) return <PostText body={body} className={WORDS} />;
  return (
    <div data-highlight>
      <blockquote className="mt-1 border-l-line border-accent-ink pl-2 whitespace-pre-line text-prose leading-normal wrap-anywhere text-ink">{highlight.quote}</blockquote>
      {highlight.comment === '' ? null : <PostText body={highlight.comment} className={WORDS} />}
      {highlight.href === null ? null : (
        <p className="mt-1">
          <Link href={highlight.href} prefetch={false} className={PLATE} data-highlight-key {...explain('Opens the book where these words were highlighted.', 'The words set apart are the book\'s; what is under them is the reader\'s own.')}>
            [ READ IT THERE ]
          </Link>
        </p>
      )}
    </div>
  );
}
