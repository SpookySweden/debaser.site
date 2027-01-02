'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { isAppleSound } from '../../../lib/audio/apple-song';
import { authorFromAccount } from '../../../lib/auth/author';
import { lend } from '../../../lib/door/hear';
import { copyOf } from '../../../lib/door/keep';
import { personOf, type Person } from '../../../lib/door/try-people';
import { keepTryPage, MADE_UP, useTryPage } from '../../../lib/door/try-page';
import { useSketch, type Picture } from '../../../lib/door/try-store';
import { setLookChoice, useLookChoice, useWearProfileLook } from '../../../lib/profile/borrowed-look';
import { currentProfileElement, profileElementById, profileElements } from '../../../lib/profile/elements';
import { filePictureForFrame } from '../../../lib/profile/frame-picture';
import { layoutOrDefault, textBoxReportWords, type ProfileBlockKind, type ProfileLayoutBlock } from '../../../lib/profile/layout';
import { parseLook } from '../../../lib/profile/look';
import { setAutoplayChoice, useProfileAutoplay } from '../../../lib/profile/use-profile-autoplay';
import { usePublicProfile } from '../../../lib/profile/use-public-profile';
import { canCommentOnProfile, hiddenProfileCommentCount, profileComments, visibleFeedComments, visibleProfileComments } from '../../../lib/profile/visibility';
import { useOptionalAuth } from '../../AuthProvider';
import { useForum } from '../../ForumProvider';
import { ReportKey } from '../../ModerationKeys';
import { useModeration } from '../../ModerationProvider';
import { useMusicPlayer } from '../../MusicPlayerProvider';
import ProfileBoardActivity from '../../ProfileBoardActivity';
import ProfileCommentWindow from '../../ProfileCommentWindow';
import ProfileLetters from '../../ProfileLetters';
import ProfilePlaylists from '../../ProfilePlaylists';
import ProfileRoom from '../../ProfileRoom';
import ProfileShowcase from '../../ProfileShowcase';
import ProfileTagList from '../../ProfileTagList';
import ProfileWire from '../../ProfileWire';
import { CommentsSection } from '../../PublicProfileWindow';
import Board, { type Shown } from './Board';
import type { Page } from './use-kept-page';

const REAL: readonly ProfileBlockKind[] = ['bio', 'textbox', 'frame', 'showcase', 'board', 'comments', 'wire', 'tags', 'letters', 'playlists', 'room'];
/** In the sketch nobody has letters or lists yet: only what can be made there is offered. */
const SKETCH: readonly ProfileBlockKind[] = ['bio', 'textbox', 'frame', 'showcase'];

/** The blocks of a person's page, their look, and their song beginning by itself: `Person.tsx` draws the head over them. */
export default function PersonBlocks({ person, own }: { person: Person; own: boolean }) {
  const { which } = useSketch();
  const user = useOptionalAuth()?.user ?? null;
  if (personOf(person.id) !== null) return <MadeUpBlocks person={person} />;
  if (person.id !== 'me') return <RealBlocks key={person.id} person={person} userId={person.id} own={false} />;
  if (which !== 'real') return <MyTryBlocks person={person} own={own} />;
  return user === null ? null : <RealBlocks key={user.id} person={person} userId={user.id} own={own} />;
}

const songKind = (src: string | null | undefined): 'none' | 'apple' | 'whole' => (src === null || src === undefined ? 'none' : isAppleSound(src) ? 'apple' : 'whole');

function LookSwitch({ look }: { look: unknown }) {
  const choice = useLookChoice();
  if (parseLook(look) === null) return null;
  return (
    <div className="door-blocks-two" role="group" aria-label="Whose look you see on every page" data-look-switch>
      {(['theirs', 'mine'] as const).map((each) => (
        <button key={each} type="button" className="door-blocks-key" aria-pressed={choice === each} onClick={() => setLookChoice(each)} data-look-choice={each} data-explain={each === 'theirs' ? 'Shows every person’s page in the look they gave it.' : 'Shows every person’s page in your own look.'}>
          {each === 'theirs' ? 'THEIR LOOK' : 'MY LOOK'}
        </button>
      ))}
    </div>
  );
}

/** A box's words and a picture in its frame: blocks that carry what they show. */
function carried(block: ProfileLayoutBlock, picture: { src: string; title: string } | undefined, more?: ReactNode): Shown {
  if (block.kind === 'textbox') {
    const title = block.text?.title.trim() ?? '';
    const words = block.text?.words.trim() ?? '';
    return title === '' && words === ''
      ? null
      : {
          bare: title === '',
          title,
          node: (
            <>
              <p className="door-block-words">{words}</p>
              {more}
            </>
          ),
        };
  }
  return picture === undefined
    ? null
    : {
        bare: true,
        node: (
          // Somebody's own picture, shown whole from where it lies.
          // eslint-disable-next-line @next/next/no-img-element
          <img className="door-block-picture" src={picture.src} alt={picture.title || 'A picture'} loading="lazy" draggable={false} referrerPolicy="no-referrer" />
        ),
      };
}
const bio = (words: string): Shown => (words === '' ? null : { node: <p className="door-block-words">{words}</p> });
/** What somebody made up wrote in the forum. */
const wrote = (posts: Person['posts']): Shown =>
  posts.length === 0
    ? null
    : {
        node: (
          <ul className="door-block-posts">
            {posts.map((post) => (
              <li key={post.title}>
                <strong>{post.title}</strong>
                <span>{post.replies} replies</span>
              </li>
            ))}
          </ul>
        ),
      };

function MadeUpBlocks({ person }: { person: Person }) {
  const made = MADE_UP[person.id];
  const look = made?.look ?? null;
  useWearProfileLook(look);
  const held: Page = {
    layout: made?.layout ?? [
      { id: 'name', kind: 'name', x: 0, y: 0, w: 7, h: 4 },
      { id: 'bio', kind: 'bio', x: 0, y: 5, w: 6, h: 5 },
      { id: 'board', kind: 'board', x: 0, y: 11, w: 6, h: 6 },
    ],
    look,
    bio: person.about,
    songAutoplay: false,
  };
  return (
    <Board
      name={person.name}
      dye={person.dye}
      own={false}
      held={held}
      save={async () => null}
      offered={[]}
      show={(block) => (block.kind === 'bio' ? bio(person.about) : block.kind === 'board' ? wrote(person.posts) : carried(block, made?.pictures?.find((each) => each.id === block.pictureId)))}
      pictures={[]}
      onPicture={async () => ''}
      song="none"
      visitor={
        <div className="door-blocks-tools">
          <p className="door-example">EXAMPLE. NOBODY WROTE THIS.</p>
          <LookSwitch look={look} />
        </div>
      }
    />
  );
}

/** One's own page in the sketch: kept in this tab. */
function MyTryBlocks({ person, own }: { person: Person; own: boolean }) {
  const page = useTryPage();
  useWearProfileLook(page.look);
  return (
    <Board
      name={person.name}
      dye={person.dye}
      own={own}
      held={{ layout: page.layout, look: page.look === null ? null : { ...page.look }, bio: page.bio, songAutoplay: page.songAutoplay }}
      save={async (patch) => {
        keepTryPage(patch as Parameters<typeof keepTryPage>[0]);
        return null;
      }}
      offered={SKETCH}
      show={(block, now) => (block.kind === 'bio' ? bio(now.bio) : block.kind === 'showcase' ? picked(block, own) : carried(block, page.pictures.find((each) => each.id === block.pictureId)))}
      pictures={page.pictures}
      onPicture={async (picture) => {
        const id = `p${Date.now().toString(36)}`;
        keepTryPage({ pictures: [{ id, src: picture.src, title: picture.title }, ...page.pictures] });
        return id;
      }}
      song={songKind(person.song?.hear)}
    />
  );
}
const picked = (block: ProfileLayoutBlock, own: boolean): Shown => ((block.picks ?? []).length === 0 ? null : { node: <ProfileShowcase picks={block.picks ?? []} owner={own} /> });

/** Somebody who is really here, or oneself with an account: everything from the profile, by the site's own parts and rules. */
function RealBlocks({ person, userId, own }: { person: Person; userId: string; own: boolean }) {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;
  const forum = useForum();
  const player = useMusicPlayer();
  const moderation = useModeration();
  const { profile, ready, read, repository, refresh } = usePublicProfile(userId);
  const [writing, setWriting] = useState(false);
  const mine = user?.id === userId;
  const blocked = !mine && moderation.isBlocked(userId);
  const track = currentProfileElement(profile, 'track');

  // Nothing of a person is worn or heard before it is known that the reader has not blocked them (as on the older page).
  const clear = mine || (auth?.status !== 'loading' && moderation.roleKnown && moderation.blocksRead && !blocked);
  useWearProfileLook(read && clear ? (profile.look ?? null) : null);
  const autoplay = useProfileAutoplay(read && clear ? profile : null, track, mine);

  // PLAY and PAUSE beside the song are the site's player's while that has this song (`lib/door/hear.ts`).
  const heardHere = track !== undefined && player.track?.src === track.src;
  useEffect(() => {
    lend(heardHere && track !== undefined ? { src: track.src, playing: player.playing, toggle: player.toggle } : null);
  }, [heardHere, track, player.playing, player.toggle]);
  useEffect(() => () => lend(null), []);

  if (!ready || !read || blocked || profile.banned === true) return null;
  const viewer = authorFromAccount(user);
  const shows = (comment: (typeof profile.comments)[number]) => moderation.shows('profile_comment', comment.id, comment.author.id, comment.hidden);
  const comments = (mine ? profileComments(profile) : visibleProfileComments(profile)).filter(shows);
  const feed = (mine ? profile.comments : visibleFeedComments(profile)).filter(shows);
  const whole = songKind(track?.src) === 'whole';
  const maySay = user !== null && canCommentOnProfile(mine, profile.visibility);

  const show = (block: ProfileLayoutBlock, page: Page): Shown => {
    switch (block.kind) {
      case 'bio':
        return bio(page.bio);
      case 'textbox':
        return carried(
          block,
          undefined,
          <ReportKey label="REPORT THESE WORDS" className="door-word door-block-report" target={{ accountId: userId, name: person.name, note: `ON THEIR PROFILE, A TEXT BOX:\n${textBoxReportWords(block.text)}` }} />,
        );
      case 'frame': {
        const held = profileElementById(profile, 'picture', block.pictureId);
        return carried(block, held === undefined ? undefined : { src: held.src, title: held.credit });
      }
      case 'showcase':
        return picked(block, mine);
      case 'board':
        return { bare: true, node: <ProfileBoardActivity userId={userId} threads={forum.threads} ready={forum.ready} /> };
      case 'letters':
        return { bare: true, node: <ProfileLetters userId={userId} owner={mine} /> };
      case 'playlists':
        return { bare: true, node: <ProfilePlaylists userId={userId} owner={mine} /> };
      case 'tags':
        return !mine && (!profile.visibility.showTags || profile.tags.length === 0) ? null : { bare: true, node: <ProfileTagList profile={profile} repository={repository} viewer={viewer} owner={mine} /> };
      case 'wire':
        return feed.length === 0 ? null : { bare: true, node: <ProfileWire userId={userId} comments={feed} /> };
      case 'room':
        return { bare: true, node: <ProfileRoom key={userId} userId={userId} displayName={person.name} music={heardHere && player.playing} comments={feed} threads={forum.threads} onOpenComment={() => undefined} /> };
      case 'comments':
        return !mine && comments.length === 0 && !maySay
          ? null
          : {
              bare: comments.length > 0,
              node: (
                <>
                  {comments.length === 0 ? <p className="door-block-words">Nobody has written here yet.</p> : <CommentsSection owner={mine} visibility={profile.visibility} comments={comments} hiddenCount={mine ? hiddenProfileCommentCount(profile) : 0} userId={userId} repository={repository} />}
                  {maySay ? (
                    <button type="button" className="door-blocks-key" onClick={() => setWriting(true)} data-blocks-say data-explain="Opens a place to write something on this page.">
                      SAY SOMETHING
                    </button>
                  ) : null}
                </>
              ),
            };
      default:
        return null;
    }
  };

  const keepPicture = async (picture: Picture): Promise<string> => {
    const file = await copyOf(picture);
    const note = [picture.title, picture.by].filter((each) => each !== '').join(', ').slice(0, 120);
    let id: string;
    if (file !== null) id = await filePictureForFrame({ file, userId, name: person.name, repository, nextVersion: profile.avatar.versions.length + 1 });
    else {
      // (One from GIPHY stays where it is, as in the chats.)
      if (!picture.moves) throw new Error('That picture did not come. Take another.');
      const filed = await repository.addAvatarVersion(userId, { src: picture.src, note, makeMain: false });
      id = filed.avatar.versions.reduce((newest, each) => (each.version > newest.version ? each : newest)).id;
    }
    await refresh().catch(() => undefined);
    return id;
  };

  return (
    <>
      <Board
        name={person.name}
        dye={person.dye}
        own={own}
        held={{ layout: profile.layout === null || profile.layout === undefined ? null : layoutOrDefault(profile.layout), look: profile.look ?? null, bio: profile.bio, songAutoplay: profile.songAutoplay === true }}
        save={async (patch) => {
          try {
            await repository.saveProfile(userId, patch);
          } catch (failure) {
            return failure instanceof Error ? failure.message : 'That was not kept. Try again.';
          }
          // (Kept by now: a page that cannot be read again at once is no failure.)
          await refresh().catch(() => undefined);
          return null;
        }}
        offered={REAL}
        show={show}
        pictures={profileElements(profile, 'picture').map((each) => ({ id: each.id, src: each.src, title: each.note || each.tag }))}
        onPicture={keepPicture}
        song={songKind(track?.src)}
        visitor={
          parseLook(profile.look) === null && !(whole && profile.songAutoplay === true) ? null : (
            <div className="door-blocks-tools">
              <LookSwitch look={profile.look} />
              {whole && profile.songAutoplay === true ? (
                <button type="button" className="door-blocks-switch" role="switch" aria-checked={autoplay.viewerOn} onClick={() => setAutoplayChoice(!autoplay.viewerOn)} data-songs-by-themselves={autoplay.viewerOn ? 'on' : 'off'} data-explain="Whether the songs of people who want it begin by themselves when you open their page.">
                  <span>
                    SONGS BEGIN BY THEMSELVES
                    <small>{autoplay.waiting ? 'touch anywhere to hear this one' : autoplay.glow ? 'yours is playing, so this one waits' : 'on every page that offers it'}</small>
                  </span>
                  <strong>{autoplay.viewerOn ? 'YES' : 'NO'}</strong>
                </button>
              ) : null}
            </div>
          )
        }
      />
      {writing ? (
        <ProfileCommentWindow
          profile={profile}
          repository={repository}
          viewer={viewer}
          viewerId={user?.id ?? null}
          owner={mine}
          initial="profile"
          picture={currentProfileElement(profile, 'picture')}
          track={track}
          onSelect={() => undefined}
          onClose={() => setWriting(false)}
        />
      ) : null}
    </>
  );
}
