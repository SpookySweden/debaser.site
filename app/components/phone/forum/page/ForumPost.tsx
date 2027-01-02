'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { postedTrackAsAudio } from '../../../../lib/audio/forum-tracks';
import { offDisc } from '../../../../lib/disc/address';
import { docLinkIn } from '../../../../lib/docs/forum';
import { commentDomId, threadDomId } from '../../../../lib/forum/anchors';
import { agoWords, answeredBy, foldedAnswers, newOn, wordsUnder } from '../../../../lib/forum/one-page';
import { songHrefIn } from '../../../../lib/forum/song-link';
import { displayTags } from '../../../../lib/forum/tags';
import { highlightIn, threadThing } from '../../../../lib/forum/thread-thing';
import type { ForumAuthor, ForumComment, ForumPreview, ForumThread, ForumTrack } from '../../../../lib/forum/types';
import { armPlayContext } from '../../../../lib/history/plays';
import { useForum } from '../../../ForumProvider';
import { HiddenNote } from '../../../ModerationKeys';
import { useModeration } from '../../../ModerationProvider';
import { useMusicPlayer } from '../../../MusicPlayerProvider';
import PostText from '../../../PostText';
import SheetImage from '../../../SheetImage';
import ThreadThing, { HighlightQuote } from '../../../ThreadThing';
import ForumWriter from './ForumWriter';
import { changeVisit } from './visit';

/** So long the end of a post is in sight before it counts as read. */
const READ_MS = 900;

function Who({ author, at, now, fresh, to, pinned, onMore }: { author: ForumAuthor; at: string; now: number; fresh: boolean; to?: string; pinned?: boolean; onMore: () => void }) {
  return (
    <p className="fp-who">
      <span className="fp-by">
        {author.id === null ? (
          <span className="fp-name">{author.displayName}</span>
        ) : (
          <Link href={`/profile/${author.id}`} prefetch={false} className="fp-name" data-explain="Goes to this person's page.">
            {author.displayName}
          </Link>
        )}
        {fresh ? <b className="fp-new">NEW</b> : null}
        {pinned ? <b className="fp-pinned">PINNED</b> : null}
        <span className="fp-small">
          {to === undefined ? '' : `to ${to}, `}
          {agoWords(at, now)}
        </span>
      </span>
      <button type="button" className="fp-dots" onClick={onMore} aria-label={`More about what ${author.displayName} wrote: answer, letter, report`} data-fp-more data-explain="Answer this person, put this in a letter, copy its address, or report it.">
        ···
      </button>
    </p>
  );
}

const Picture = ({ media }: { media: ForumPreview }) => (
  <div className="fp-picture">
    <SheetImage src={media.src} alt={media.alt} width={media.width} height={media.height} sizes="100vw" />
  </div>
);

function Song({ track, by, at }: { track: ForumTrack; by: string; at: 'POST' | 'REPLY' }) {
  const player = useMusicPlayer();
  const on = player.track?.src === track.src;
  const press = () => {
    if (on) {
      player.toggle();
      return;
    }
    armPlayContext({ how: 'post', addedByName: by, whereLabel: at, whereHref: `${offDisc(window.location.pathname)}${window.location.search}` });
    player.play(postedTrackAsAudio(track, by));
  };
  return (
    <button type="button" className="fp-song" onClick={press} data-explain="Plays the song that came with this. It plays on as you move about.">
      <strong>{on && player.playing ? 'PAUSE' : 'PLAY'}</strong>
      <span>{track.title}</span>
    </button>
  );
}

function Words({ thread }: { thread: ForumThread }) {
  const words = wordsUnder(thread);
  const song = songHrefIn(words);
  const doc = docLinkIn(words);
  if (words === '') return null;
  if (song !== null) {
    return (
      <Link href={song} className="fp-line" data-explain="Opens the BEAT BOX at the song this post shares.">
        OPEN THE SONG
      </Link>
    );
  }
  if (doc === null) return <PostText body={words} className="fp-words" />;
  return (
    <>
      <p className="fp-words">{doc.words}</p>
      <Link href={doc.href} className="fp-line" data-explain="Opens the document this post was filed for.">
        OPEN THE DOCUMENT
      </Link>
    </>
  );
}

/** Tells once that the end of a post has been read: it has stood in sight for a moment, with the page in front. */
function useReadToTheEnd(told: (() => void) | null) {
  const end = useRef<HTMLSpanElement>(null);
  const tell = useRef(told);
  useEffect(() => {
    tell.current = told;
  });
  const wanted = told !== null;
  useEffect(() => {
    if (end.current === null || !wanted) return;
    let timer = 0;
    const watch = new IntersectionObserver(([seen]) => {
      window.clearTimeout(timer);
      if (seen.isIntersecting && document.visibilityState === 'visible') timer = window.setTimeout(() => tell.current?.(), READ_MS);
    });
    watch.observe(end.current);
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
    };
  }, [wanted]);
  return end;
}

export type Reached = { thread: ForumThread; one?: ForumComment };

/** One post as it lies on the page: whole, with its last answers and a line to answer on. */
export default function ForumPost({ thread, marks, me, now, whole, alone, waits, pinned, onReach, to, onTo }: { thread: ForumThread; /** The marks one came in with. */ marks: Record<string, string>; me: string | null; now: number; whole: boolean; /** One came for this very post: it is never short. */ alone: boolean; /** Something newer waits on it: it is not read yet. */ waits: boolean; pinned: boolean; onReach: (what: Reached) => void; to?: ForumComment; onTo: (one: ForumComment | undefined) => void }) {
  const forum = useForum();
  const moderation = useModeration();
  const [sent, setSent] = useState(false);
  const fresh = newOn(thread, marks, me, now);
  const folded = whole ? 0 : foldedAnswers(thread, fresh.answers);
  const mark = forum.seenByThread[thread.id];
  const newest = [thread.createdAt, ...thread.comments.map((each) => each.createdAt)].reduce((most, each) => (Date.parse(each) > Date.parse(most) ? each : most));
  const unread = !waits && (mark === undefined || Date.parse(mark) < Date.parse(newest));
  // A pinned post stands first on every visit: read, and with nothing new on it, it is only its name and its first words.
  const short = pinned && !whole && !alone && marks[thread.id] !== undefined && !fresh.post && fresh.answers.length === 0;
  const end = useReadToTheEnd(unread ? () => forum.markThreadRead(thread.id) : null);
  // A tag that stands in the words, where one can touch it, is not said twice.
  const tags = displayTags(thread.tags).filter((tag) => !thread.body.toLowerCase().includes(`#${tag.label.toLowerCase()}`));

  if (short)
    return (
      <article id={threadDomId(thread.id)} className="fp-post fp-short" aria-label={thread.title} data-fp-post={thread.id} data-fp-short>
        <Who author={thread.author} at={thread.createdAt} now={now} fresh={false} pinned onMore={() => onReach({ thread })} />
        <h2 className="fp-title">{thread.title}</h2>
        <button type="button" className="fp-line" onClick={() => changeVisit((old) => ({ whole: [...old.whole, thread.id] }))} data-fp-again data-explain="Shows this post whole again, with its answers.">
          READ IT AGAIN
        </button>
      </article>
    );

  return (
    <article id={threadDomId(thread.id)} className="fp-post" aria-label={thread.title} data-fp-post={thread.id}>
      <Who author={thread.author} at={thread.createdAt} now={now} fresh={fresh.post} pinned={pinned} onMore={() => onReach({ thread })} />
      <h2 className="fp-title">{thread.title}</h2>
      {thread.media !== undefined ? <Picture media={thread.media} /> : null}
      {thread.track !== undefined ? <Song track={thread.track} by={thread.author.displayName} at="POST" /> : null}
      {threadThing(thread) !== null ? <ThreadThing thread={thread} /> : null}
      <Words thread={thread} />
      {tags.length > 0 ? (
        <p className="fp-tags">
          {tags.map((tag) => (
            <Link key={tag.id} href={`/forum#tag-${encodeURIComponent(tag.label.toLowerCase())}`} className="fp-tag" data-explain="Shows only the posts with this tag.">
              #{tag.label.toLowerCase()}
            </Link>
          ))}
        </p>
      ) : null}
      <HiddenNote mark={moderation.markFor('thread', thread.id, thread.hidden)} authorId={thread.author.id} />
      {folded > 0 ? (
        <button type="button" className="fp-line fp-earlier" onClick={() => changeVisit((old) => ({ whole: [...old.whole, thread.id] }))} data-explain="Shows every answer to this post, from the first.">
          {folded} EARLIER ANSWERS
        </button>
      ) : null}
      <ul className="fp-says">
        {thread.comments.slice(folded).map((one) => {
          const quote = highlightIn(one.body);
          return (
            <li key={one.id} id={commentDomId(one.id)} className="fp-said">
              <Who author={one.author} at={one.createdAt} now={now} fresh={fresh.answers.includes(one.id)} to={one.parentId === undefined ? undefined : answeredBy(thread, one).displayName} onMore={() => onReach({ thread, one })} />
              {one.media !== undefined ? <Picture media={one.media} /> : null}
              {one.track !== undefined ? <Song track={one.track} by={one.author.displayName} at="REPLY" /> : null}
              {quote === null ? <PostText body={one.body} className="fp-words" /> : <HighlightQuote highlight={quote} />}
              <HiddenNote mark={moderation.markFor('reply', one.id, one.hidden)} authorId={one.author.id} />
            </li>
          );
        })}
      </ul>
      <span ref={end} className="fp-end" aria-hidden="true" />
      <p role="status" className="sr-only">
        {sent ? 'Your answer stands.' : ''}
      </p>
      <ForumWriter thread={thread} to={to} onDropTo={() => onTo(undefined)} onSent={() => setSent(true)} />
    </article>
  );
}
