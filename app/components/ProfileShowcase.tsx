'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AudioTrack } from '../lib/audio/tracks';
import { boardThreadHref, FORUM_ANCHORS } from '../lib/forum/anchors';
import type { ForumThread } from '../lib/forum/types';
import { SHOWCASE_LABELS, type ShowcaseAnswer, type ShowcasePick, type ShowcasePost, type ShowcaseSong } from '../lib/profile/showcase';
import { useShowcase } from '../lib/profile/use-showcase';
import { PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { DEFAULT_DENSITY } from '../lib/web/media-density';
import { viewListClass } from '../lib/web/media-view';
import type { WebItem } from '../lib/web/types';
import ForumGalleryTile from './ForumGalleryTile';
import { useForum } from './ForumProvider';
import MediaThumbnail from './MediaThumbnail';
import { useMusicPlayer } from './MusicPlayerProvider';
import SongCoverCard from './SongCoverCard';
import { WebRow } from './media-card/MediaCard';

const NO_HOSTS = {};

/**
 * A profile's SHOWCASE (SPEC-profile-pages.md, push 5b): up to four things public on the site, each drawn as the card
 * the site already uses for it (a FILES file's thumbnail, a book's MEDIA row, a song's cover card, a post's gallery
 * tile), each opening the thing where it lives. Looked up on every view (`useShowcase`): a pick that is no longer public
 * is left out for visitors (the rest close up) and shows GONE to the owner, so they know to replace it.
 *
 * Draws nothing at all (so the block is not shown) while it has no pick a visitor would see; the owner sees their GONE
 * marks.
 */
export default function ProfileShowcase({ picks, owner }: { picks: ShowcasePick[]; owner: boolean }) {
  const answers = useShowcase(picks);
  if (picks.length === 0 || answers === undefined) return null;
  if (answers === null) {
    return owner ? <p className="p-3 text-label text-ink-quiet">THE SHOWCASE COULD NOT BE READ JUST NOW.</p> : null;
  }
  const slots = owner ? answers : answers.filter((answer) => !answer.gone);
  if (slots.length === 0) return null;
  return (
    <ul className="profile-showcase" data-showcase>
      {slots.map((answer) => (
        <li key={`${answer.kind}:${answer.id}`} className="min-w-0" data-showcase-slot={answer.kind} data-showcase-gone={answer.gone ? 'true' : undefined}>
          <ShowcaseCard answer={answer} />
        </li>
      ))}
    </ul>
  );
}

function ShowcaseCard({ answer }: { answer: ShowcaseAnswer }) {
  if (answer.gone) return <GoneCard kind={SHOWCASE_LABELS[answer.kind]} />;
  if (answer.kind === 'book') return <BookCard bookRef={answer.id} />;
  if (answer.kind === 'song') return <SongCard song={answer} />;
  if (answer.kind === 'post') return <PostCard post={answer} />;
  return (
    <div className="flex flex-col items-start gap-1 p-2">
      {answer.mediaKind === 'image' ? <MediaThumbnail media={{ src: answer.src, alt: answer.title, width: answer.width, height: answer.height }} size={140} /> : null}
      <p className="text-key font-bold wrap-anywhere text-ink">{answer.title}</p>
      {answer.credit.length > 0 ? <p className="text-label wrap-anywhere text-ink-quiet">{answer.credit}</p> : null}
      <Link href={`/files?kind=${answer.mediaKind}`} className={PLATE} {...explain('Opens this file where it lives: the FILES catalogue.')}>
        [ OPEN IN FILES ]
      </Link>
    </div>
  );
}

/** Only the owner ever sees this: the thing is gone, private, or its maker's account is no longer shown. */
function GoneCard({ kind }: { kind: string }) {
  return (
    <div className="flex h-full flex-col justify-center gap-1 p-3 text-center" data-showcase-gone-card>
      <p className="text-key font-bold text-ink">GONE</p>
      <p className="text-label text-ink-quiet">THIS {kind} IS NO LONGER PUBLIC, SO VISITORS DON&apos;T SEE IT. EDIT LAYOUT TO REMOVE OR REPLACE IT.</p>
    </div>
  );
}

/** A book as MEDIA's own card, the uniform one whatever view the reader keeps for MEDIA, read from the book's own details (as its page reads them). */
function BookCard({ bookRef }: { bookRef: string }) {
  const [item, setItem] = useState<WebItem | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    fetch(`/api/web/book/info?ref=${encodeURIComponent(bookRef)}`)
      .then(async (response) => {
        const body = (await response.json().catch(() => ({}))) as { item?: WebItem };
        if (live) setItem(body.item ?? null);
      })
      .catch(() => live && setItem(null));
    return () => {
      live = false;
    };
  }, [bookRef]);
  if (item === undefined) return <p className="p-2 text-label text-ink-quiet">READING...</p>;
  if (item === null) {
    return (
      <p className="p-2 text-label text-ink">
        <Link href={`/media/book/${bookRef}`} className={PLATE} {...explain('Opens this book on the MEDIA page.', 'Its details could not be read just now.')}>
          [ OPEN THE BOOK ]
        </Link>
      </p>
    );
  }
  return (
    <div data-media-density={DEFAULT_DENSITY}>
      <ul className={viewListClass('grid')}>
        <WebRow item={{ ...item, alsoOn: [] }} extraHosts={NO_HOSTS} found={false} view="grid" menuBelow />
      </ul>
    </div>
  );
}

/** A song's cover card, with the one key that plays it. */
function SongCard({ song }: { song: ShowcaseSong }) {
  const player = useMusicPlayer();
  const track: AudioTrack = { id: song.id, title: song.title, credit: song.credit, kind: 'ON A PROFILE SHOWCASE', src: song.src, length: song.length, tags: [], shelf: 'bucket' };
  return (
    <div className="flex flex-col items-stretch">
      <SongCoverCard track={track} fit="" />
      <p className="flex justify-center p-1">
        <button type="button" className={PLATE_MAIN} onClick={() => player.play(track, { where: 'PROFILE SHOWCASE' })} {...explain(`Plays ${song.title} in your player.`)}>
          [ ▶ PLAY ]
        </button>
      </p>
    </div>
  );
}

/** A post as the board's gallery draws it: the board's own copy when this page has it (with its replies), else the look-up's. */
function PostCard({ post }: { post: ShowcasePost }) {
  const forum = useForum();
  const router = useRouter();
  const known = forum.threads.find((thread) => thread.id === post.id && thread.hidden === undefined && thread.privateRecord === undefined);
  const thread: ForumThread = known ?? {
    id: post.id,
    title: post.title,
    body: post.body,
    author: { id: post.author.id, displayName: post.author.name },
    createdAt: post.createdAt,
    anchor: FORUM_ANCHORS.board,
    tags: [],
    comments: [],
    ...(post.media === null ? {} : { media: post.media }),
    origin: 'user',
  };
  return (
    <ul>
      <ForumGalleryTile
        thread={thread}
        onOpen={() => router.push(boardThreadHref(post.id))}
      />
    </ul>
  );
}
