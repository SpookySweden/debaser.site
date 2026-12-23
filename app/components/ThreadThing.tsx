'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { getDocsRepository } from '../lib/docs/repository';
import { docPath, snippetOf } from '../lib/docs/rules';
import { THING_WORDS, bookIsListed, threadThing, type HighlightReply, type ThreadThing as Thing } from '../lib/forum/thread-thing';
import type { ForumThread } from '../lib/forum/types';
import { KIND_LABELS, cardPicture } from '../lib/letters/things';
import { getRecommendationsRepository, setRecommendationsViewer } from '../lib/recommendations/repository';
import type { RecommendationItem } from '../lib/recommendations/types';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { ITEM_GONE_NOTE } from '../lib/web/bridges';
import { rowAddresses } from '../lib/web/row-addresses';
import { PLATFORM_LABELS, type WebItem } from '../lib/web/types';
import { useWebItem } from '../lib/web/use-web-item';
import { useAuth } from './AuthProvider';
import PostText from './PostText';
import MediaThumb, { MediaFrame } from './media-card/MediaThumb';
import { mediaMarkKind, type MediaMarkKind } from './MediaKindMark';
import { OutboundKeys } from './ThreadSubjectRow';

/* --- reading, once a visit ------------------------------------------------------------------------ */

/** `gone`: it answered, and there is nothing for this reader (deleted, hidden or private: never said which). */
type Read<T> = { state: 'reading' } | { state: 'here'; value: T } | { state: 'gone' } | { state: 'failed' };

const kept = new Map<string, Read<unknown>>();
const asking = new Map<string, Promise<Read<unknown>>>();

/**
 * One thing's answer, asked when its card is first drawn (so never for a closed row). Held under who is reading as well as
 * which thing: somebody who signs out is never shown what the account before them could see. Only a book's answer, the same
 * for everybody, is kept for the visit: a document or a recommendation can be taken back, so each opening of the post asks
 * again, as a failed ask does. `ask` is one of the functions below, never made in a render.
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
      if (name === 'book' && read.state !== 'failed') kept.set(key, read);
      if (current) setAnswer({ key, read });
    });
    return () => {
      current = false;
    };
  }, [ask, id, key, name, settled, viewer]);

  if (!settled) return { state: 'reading' };
  return ((kept.get(key) ?? (answer?.key === key ? answer.read : undefined)) as Read<T> | undefined) ?? { state: 'reading' };
}

/** How long an answer may take before the card says it is slow. */
const SLOW_MS = 8000;

function useSlow(): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return slow;
}

function ReadingLine() {
  return <>{useSlow() ? 'SLOW TO ANSWER. STILL ASKING.' : 'READING...'}</>;
}

const FAILED = <span className="bg-bubble-pale px-1 text-ink-bar">COULD NOT BE READ JUST NOW.</span>;
/** One answer for deleted, hidden and private: which of them it is isn't this reader's to know. */
const NOT_YOURS = 'GONE, OR NOT OPEN TO YOU.';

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
          {state === 'reading' ? <span className="media-thumb"><MediaFrame kind={mark} state="loading" /></span> : <MediaThumb src={picture} kind={mark} fit="contain" />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1 pb-1 text-label text-ink" data-thing-words>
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
  if (thing.kind === 'recommendation') return <RecommendationThing thing={thing} />;
  if (thing.kind === 'doc') return <DocThing thing={thing} />;
  if (thing.kind === 'media') return <MediaThing thing={thing} />;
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
      lines={read.state === 'reading' ? <ReadingLine /> : read.state === 'failed' ? FAILED : item === null ? (bookIsListed(thing.ref) ? 'NOT IN THE CATALOGUE.' : '') : (item.creator ?? '')}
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

/* --- a recommendation ----------------------------------------------------------------------------- */

/** How many of a recommendation's things the card names before it counts the rest. */
const THINGS_NAMED = 3;

/** Its things, as this reader may read them: none at all means it is gone, or not theirs. */
async function askRecommendation(id: string): Promise<RecommendationItem[] | null> {
  const items = await getRecommendationsRepository().items(id);
  return items.length === 0 ? null : items;
}

function RecommendationThing({ thing }: { thing: Extract<Thing, { kind: 'recommendation' }> }) {
  const { user, status } = useAuth();
  // Before the ask below: the mock store answers whoever it was last told of (the Supabase one asks the session itself).
  useEffect(() => {
    if (status !== 'loading') setRecommendationsViewer(user === null ? null : { id: user.id, name: user.displayName });
  }, [status, user]);
  const read = useKept('recommendation', thing.id, askRecommendation);
  const items = read.state === 'here' ? read.value : [];
  const more = items.length - THINGS_NAMED;
  return (
    <Card
      thing={thing}
      state={read.state}
      mark="other"
      picture={items.map((item) => cardPicture(item.picture)).find((picture) => picture !== undefined)}
      lines={
        read.state === 'reading' ? (
          <ReadingLine />
        ) : read.state !== 'here' ? (
          read.state === 'failed' ? FAILED : NOT_YOURS
        ) : (
          <>
            <ul>
              {items.slice(0, THINGS_NAMED).map((item) => (
                <li key={item.id} className="flex items-baseline gap-2">
                  <span className="min-w-0 truncate text-key font-strong">{item.title || item.ref}</span>
                  <span className="shrink-0 text-ink-quiet">{KIND_LABELS[item.kind]}</span>
                </li>
              ))}
            </ul>
            {more > 0 ? <p>+ {more} MORE</p> : null}
          </>
        )
      }
      keys={
        read.state === 'gone' ? undefined : (
          <Link href={thing.href} prefetch={false} className={PLATE} data-thing-key {...explain('Opens this recommendation and everything in it.', 'The post is where people talk about it.')}>
            [ OPEN IT ]
          </Link>
        )
      }
    />
  );
}

/* --- a document or a lore page -------------------------------------------------------------------- */

type DocCard = { title: string; lines: string; href: string; lore: boolean };

/** The document, if this reader may open it: the docs' own store answers, and only what the card says is kept. */
async function askDoc(id: string, viewer: string | null): Promise<DocCard | null> {
  const doc = await getDocsRepository(viewer).getDoc(id);
  if (doc === null) return null;
  return { title: doc.title, lines: snippetOf(doc.bodyText, 280) || doc.summary.trim() || 'NOTHING WRITTEN YET.', href: docPath(doc), lore: doc.slug !== null };
}

function DocThing({ thing }: { thing: Extract<Thing, { kind: 'doc' }> }) {
  const read = useKept('doc', thing.id, askDoc);
  const doc = read.state === 'here' ? read.value : null;
  return (
    <Card
      thing={thing}
      state={read.state}
      word={doc?.lore ? 'LORE' : undefined}
      mark="text"
      title={doc?.title}
      lines={read.state === 'reading' ? <ReadingLine /> : doc === null ? (read.state === 'failed' ? FAILED : NOT_YOURS) : <span className="line-clamp-2 text-prose">{doc.lines}</span>}
      keys={
        doc === null ? undefined : (
          <Link href={doc.href} prefetch={false} className={PLATE} data-thing-key {...explain(doc.lore ? 'Opens this lore page.' : 'Opens this document.', 'The post holds the comments on it.')}>
            [ OPEN ]
          </Link>
        )
      }
    />
  );
}

/* --- a MEDIA item --------------------------------------------------------------------------------- */

const KIND_SAID: Record<WebItem['kind'], string> = { audio: 'AUDIO', video: 'VIDEO', image: 'IMAGE', text: 'TEXT', other: 'OTHER' };

function MediaThing({ thing }: { thing: Extract<Thing, { kind: 'media' }> }) {
  // The read the strip above already made. It doesn't tell a failure from a wait, so a long wait is called a failure; an
  // answer that still comes takes its place.
  const slow = useSlow();
  const item = useWebItem(thing.id);
  const addresses = item ? rowAddresses(item) : null;
  return (
    <Card
      thing={thing}
      state={item === undefined ? (slow ? 'failed' : 'reading') : item === null ? 'gone' : 'here'}
      mark={item ? mediaMarkKind(item) : 'other'}
      picture={addresses?.thumb}
      title={thing.title}
      lines={
        item === undefined ? (
          slow ? FAILED : 'READING...'
        ) : item === null ? (
          ITEM_GONE_NOTE
        ) : (
          <>
            <p>{PLATFORM_LABELS[item.platform]} · {KIND_SAID[item.kind]}</p>
            {item.creator ? <p className="truncate">{item.creator}</p> : null}
          </>
        )
      }
      keys={
        item === null ? undefined : (
          <>
            <Link href={thing.href} prefetch={false} className={PLATE} data-thing-key {...explain('Finds this item on the MEDIA page.', 'The post holds the comments on it.')}>
              [ OPEN ]
            </Link>
            {addresses?.link ? <OutboundKeys href={addresses.link} title={thing.title} platform={PLATFORM_LABELS[item!.platform]} /> : null}
          </>
        )
      }
    />
  );
}

/* --- a highlight ---------------------------------------------------------------------------------- */

/** A highlight in a reader's book thread: the book's words set apart, the reader's own under them, and the key back to the spot. */
export function HighlightQuote({ highlight }: { highlight: HighlightReply }) {
  return (
    <div data-highlight>
      <blockquote className="mt-1 border-l-line border-accent-ink pl-2 whitespace-pre-line text-prose leading-normal wrap-anywhere text-ink">{highlight.quote}</blockquote>
      {highlight.comment === '' ? null : <PostText body={highlight.comment} className="mt-1 whitespace-pre-line text-prose leading-normal wrap-anywhere text-ink" />}
      {highlight.href === null ? null : (
        <p className="mt-1 flex">
          <Link href={highlight.href} prefetch={false} className={PLATE} data-highlight-key {...explain('Opens the book where these words were highlighted.', 'The words set apart are the book\'s; what is under them is the reader\'s own.')}>
            [ READ IT THERE ]
          </Link>
        </p>
      )}
    </div>
  );
}
