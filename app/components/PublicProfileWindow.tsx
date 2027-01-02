'use client';

import { profileContext } from '../lib/audio/track-context';
import { getMusicRepository } from '../lib/audio/repository';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cachedNotBlocked } from '../lib/moderation/blocked-cache';
import { BlockedProfileCard, ProfileModerationKeys } from './ProfileModerationKeys';
import { HiddenNote, HideControl, ReportKey } from './ModerationKeys';
import { useModeration } from './ModerationProvider';
import { authorFromAccount } from '../lib/auth/author';
import { isAppleSound } from '../lib/audio/apple-song';
import { elementAsTrack } from '../lib/audio/profile-track';
import {
  canCommentOnElement,
  currentProfileElement,
  profileElementById,
  profileElements,
} from '../lib/profile/elements';
import { profileNameColour } from '../lib/profile/name-colours';
import { countryName } from '../lib/profile/countries';
import { filePictureForFrame } from '../lib/profile/frame-picture';
import { getProfileRepository } from '../lib/profile/repository';
import type { ProfileCommentKind, ProfileVisibility } from '../lib/profile/types';
import { canBeAccount } from '../lib/profile/account-id';
import { usePublicProfile } from '../lib/profile/use-public-profile';
import { PROFILE_COMMENTS_ANCHOR, PROFILE_PIN_LABEL } from '../lib/profile/feed';
import { canCommentOnProfile, hiddenProfileCommentCount, profileComments, visibleFeedComments, visibleProfileComments } from '../lib/profile/visibility';
import { HYPER_ARROW } from '../lib/ui/hypertext';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { parseLook } from '../lib/profile/look';
import { setLookChoice, useLookChoice, useWearProfileLook } from '../lib/profile/borrowed-look';
import { useProfileAutoplay } from '../lib/profile/use-profile-autoplay';
import { useAuth } from './AuthProvider';
import AddToLetterKey from './AddToLetterKey';
import LiveWatchKey from './LiveWatchKey';
import CommentRow, { commentRowData } from './CommentRow';
import CommentSlider from './CommentSlider';
import CountryFlag from './CountryFlag';
import ElementComments from './ElementComments';
import { useForum } from './ForumProvider';
import ProfileAvatar from './ProfileAvatar';
import ProfileBlocks, { type ProfileBlockContent, type ProfileBlockMap } from './ProfileBlocks';
import SheetImage from './SheetImage';
import dynamic from 'next/dynamic';
import { layoutOrDefault, textBoxReportWords, type ProfileLayout, type ProfileLayoutBlock } from '../lib/profile/layout';
import ProfileBoardActivity from './ProfileBoardActivity';
import ProfileCommentMenu, { type ProfileCommentOption } from './ProfileCommentMenu';
import ProfileCommentPin from './ProfileCommentPin';
import ProfileCommentWindow from './ProfileCommentWindow';
import ProfileCustomiserWindow from './ProfileCustomiserWindow';
import ProfileLetters from './ProfileLetters';
import ProfilePlaylists from './ProfilePlaylists';
import ProfileName from './ProfileName';
import ProfileRoom from './ProfileRoom';
import ProfileShowcase from './ProfileShowcase';
import TodayMood from './TodayMood';
import ProfileStatusBar from './ProfileStatusBar';
import ProfileTrackPanel from './ProfileTrackPanel';
import ProfileTagList from './ProfileTagList';
import ProfileWire from './ProfileWire';
import { useMusicPlayer } from './MusicPlayerProvider';
import { versionCrop } from '../lib/profile/avatar-crop';
import { explain } from '../lib/ui/explain';

const ProfileLayoutEditor = dynamic(() => import('./ProfileLayoutEditor'), { ssr: false });

type PublicProfileWindowProps = {
  userId: string;
  /** Hides the "open your account page" ribbon when mounted on the account page. */
  compact?: boolean;
  /** The owner's stored look as the page's server read it (push 3b), worn until this window has read the profile itself. */
  firstLook?: unknown;
};

/**
 * What everybody else sees when they click a username or a picture.
 *
 * Reachable at `/profile/<id>` from the board, a thread, a comment or the account page.
 * Everything the owner switched off stays off: tags given by other users and comments left
 * on the profile are hidden by default, and the boxes that would add to them are withheld
 * while they are hidden.
 *
 * The page is laid out as two columns, and each column is a thing with its own
 * conversation under it: the drawing (`P1`, `P2`, ...) with its remarks, and the track
 * (`M1`, `M2`, ...) with its remarks. Both columns use the same comment panel, because a
 * drawing and a track are the same shape of thing here - an append-only history, a version
 * being read, and a thread belonging to that version. That is what keeps the page packed
 * rather than pooled: nothing about a drawing is ever found at the foot of the window.
 *
 * Since R1205-11 (SPEC-profile-pages.md) each piece is a block on a 12-column grid, drawn over the see-through
 * window (./ProfileBlocks, ../lib/profile/layout.ts): the drawing and the track are the PICTURE and SONG blocks,
 * side by side in the default layout, each still carrying its own thread.
 */
export default function PublicProfileWindow(props: PublicProfileWindowProps) {
  // (An address that is no person's: nothing below may ask the database for one.)
  if (!canBeAccount(props.userId)) return <p className="p-3 text-prose text-ink" data-profile-nobody>NOBODY HAS THIS ADDRESS.</p>;
  return <Profile {...props} />;
}

function Profile({ userId, compact = false, firstLook = null }: PublicProfileWindowProps) {
  const { user, status: authStatus } = useAuth();
  const forum = useForum();
  const player = useMusicPlayer();
  const { profile, read, repository, refresh } = usePublicProfile(userId);
  const moderation = useModeration();

  const owner = user !== null && user.id === userId;
  const visitorId = user?.id ?? null;

  // A visit feeds VANITY's FOR YOU and nothing else: never shown, counted once per pair per half hour
  // (`record_profile_visit`). Your own profile is not a visit.
  useEffect(() => {
    if (visitorId === null || visitorId === userId) return;
    void getMusicRepository().recordProfileVisit(visitorId, userId);
  }, [visitorId, userId]);

  const viewer = authorFromAccount(user);
  const theirThreads = forum.threads.filter((thread) => thread.author.id === userId);
  const forumName =
    theirThreads[0]?.author.displayName ??
    forum.threads
      .flatMap((thread) => thread.comments)
      .find((comment) => comment.author.id === userId)?.author.displayName;

  // The name the page is headed with. A profile row that has never been named - an account
  // made by hand, or one created while the sign-up trigger was missing - says 'Anonymous',
  // which is not a name anybody chose: the account's own name is, and so is the byline on
  // anything they have posted.
  const accountName = owner && user !== null ? user.displayName : undefined;
  const displayName =
    profile.displayName !== 'Anonymous' ? profile.displayName : (accountName ?? forumName ?? 'Anonymous');
  const nameColour = profileNameColour(profile);
  const hasCountry = profile.country.length > 0;

  // Which version of each element is being read. Each one carries its own selection, so
  // reading the second drawing does not move the track, and the thread follows the version
  // it belongs to.
  const [pictureId, setPictureId] = useState('');
  const [trackId, setTrackId] = useState('');
  const picture = profileElementById(profile, 'picture', pictureId) ?? currentProfileElement(profile, 'picture');
  const track = profileElementById(profile, 'track', trackId) ?? currentProfileElement(profile, 'track');

  // One window, whichever aspect of the profile was asked about: the drawing, the track,
  // or the profile itself. The menu above both columns is the only way in (see
  // ./ProfileCommentMenu), so these three options are what it offers.
  const [commentingOn, setCommentingOn] = useState<ProfileCommentKind | null>(null);
  const [customising, setCustomising] = useState(false);
  // The owner's layout editor (SPEC-profile-pages.md, push 2): the page itself becomes the editor while this is on.
  const [editingLayout, setEditingLayout] = useState(false);
  // A comment asked for from elsewhere on the page (a character's speech bubble in the room): the comments open at it.
  const [askedComment, setAskedComment] = useState<{ id: string; at: number } | null>(null);
  // A blocked person's comments and other people's hidden ones are left out (SPEC-moderation.md); the database does it too.
  const comments = (owner ? profileComments(profile) : visibleProfileComments(profile)).filter((comment) =>
    moderation.shows('profile_comment', comment.id, comment.author.id, comment.hidden),
  );
  // The feed carries the whole page rather than one list of it - the profile's own remarks, the
  // picture's and the track's - so it is read through its own selector: each kind gated by the
  // owner's switch for that thread, and the owner's own view unfiltered.
  const feedComments = (owner ? profile.comments : visibleFeedComments(profile)).filter((comment) =>
    moderation.shows('profile_comment', comment.id, comment.author.id, comment.hidden),
  );
  const commentOptions: ProfileCommentOption[] = [
    {
      kind: 'avatar',
      ...(picture === undefined ? {} : { tag: picture.tag }),
      available: picture !== undefined && canCommentOnElement(owner, profile.visibility, 'picture'),
      reason: picture === undefined ? 'nothing filed' : 'switched off',
    },
    {
      kind: 'song',
      ...(track === undefined ? {} : { tag: track.tag }),
      available: track !== undefined && canCommentOnElement(owner, profile.visibility, 'track'),
      reason: track === undefined ? 'nothing filed' : 'switched off',
    },
    {
      kind: 'profile',
      available: canCommentOnProfile(owner, profile.visibility),
      reason: 'switched off',
    },
  ];


  // Whether the track on show is playing: the owner's character (SPEC-profile-characters.md) dances to it in their room.
  const trackPlaying = player.playing && track !== undefined && player.track?.src === track.src;

  // Whose look (SPEC-profile-pages.md, part 2): with THEIR LOOK the whole screen wears the owner's look while this page is
  // open, worn and never saved (../lib/profile/borrowed-look.ts). Somebody the reader blocked lends no look.
  const blockedHere = !owner && moderation.isBlocked(userId);
  // Until the profile is read, the look the page's server read (push 3b), which its first-paint script already put on.
  // R1206-21: until the reader's blocks are read, the look is worn only when this browser's kept list already says this person is
  // not blocked (the first-paint script asks the same), so a blocked viewer never sees it, not even for a moment.
  const waiting = !owner && (authStatus === 'loading' || !moderation.roleKnown);
  // Read where it stands each time. Nothing drawn may depend on it (the server cannot read it): only which look is worn.
  const clearBefore = typeof window !== 'undefined' && cachedNotBlocked(userId);
  const worn = read ? (profile.look ?? null) : firstLook;
  const look = parseLook(blockedHere ? null : worn);
  useWearProfileLook(blockedHere || (waiting && !clearBefore) ? null : worn);
  const lookChoice = useLookChoice();

  // The profile's own song plays by itself when its owner and the viewer both allow it (SPEC-profile-pages.md part 3): its
  // current song, once the profile has really been read, never on a blocked one, and not before the reader's block list has been
  // read (until then `blockedHere` is false for everybody).
  const songCleared = authStatus !== 'loading' && moderation.blocksRead && !blockedHere;
  const autoplay = useProfileAutoplay(read && songCleared ? profile : null, currentProfileElement(profile, 'track'), owner);

  // Somebody the reader blocked (SPEC-moderation.md, 4B): a plain card in place of the profile, with the way back.
  if (blockedHere) return <BlockedProfileCard userId={userId} />;

  // The page is blocks on a grid (SPEC-profile-pages.md, R1205-11): every piece below is one block, placed by the
  // layout and drawn by ./ProfileBlocks over the see-through window. The owner's own arrangement, or the default one
  // (../lib/profile/layout.ts) when none is stored or the stored one does not pass the rules.
  const layout = layoutOrDefault(profile.layout ?? null);

  // SAVE LAYOUT: stored on the profile (null = the default), then read back so the page draws what the store holds.
  // A refusal throws with words the editor's bar shows (layoutSaveProblem in ../lib/profile/layout.ts).
  // A PICTURE FRAME's own [ FILE A PICTURE ] (Luke, 2026-12-06: "1a 2b"): into the PICTURE history, never the main picture.
  const filePicture = async (file: File) => {
    const id = await filePictureForFrame({ file, userId, name: displayName, repository, nextVersion: profile.avatar.versions.length + 1 });
    // The page draws the frame from the profile it holds: read the new picture in before the frame points at it.
    await refresh().catch(() => undefined);
    return id;
  };

  const saveLayout = async (next: ProfileLayout | null) => {
    await repository.saveProfile(userId, { layout: next });
    // Stored by now: a failed read-back must not say "not saved" (the next read, or the store's own push, brings it).
    await refresh().catch(() => undefined);
  };

  const blocks: ProfileBlockMap = {
    // The NAME CARD: always on the page (it carries REPORT and BLOCK), with the one comment control, the
    // country and the window's status line.
    name: {
      node: (
        <div className="flex min-h-full flex-col">
          <div className="title-line text-accent-ink">
            {/* The name and nothing else: the window already says it is a profile. In its own
                colour, or the title line's ink when the account has not chosen one: no plate
                behind it, so a name is never drawn the same colour as the thing it sits on.
                Drawn by `ProfileName`, as in every list, so it wears the shade made for this theme. */}
            <ProfileName author={{ id: userId, displayName }} colour={nameColour} lamp={false} flag={false}>
              {displayName.toUpperCase()}
            </ProfileName>
            {/* The owner's way into the customiser: clicking your own name lands here, so this page must
                not be a dead end for somebody who came to change it (a test run, 2026-10-30). */}
            {owner ? (
              <>
                <button type="button" onClick={() => setCustomising(true)} aria-haspopup="dialog" className={PLATE} {...explain('Opens the profile editor: your picture, track, name, bio, name colour, tags, character and privacy.', 'Only you see this key, on your own profile.')}>
                  [ EDIT PROFILE ]
                </button>
                <span className="profile-edit-layout-key">
                  <button type="button" onClick={() => setEditingLayout(true)} className={PLATE} {...explain('Turns this page into its layout editor: drag, size, add and take off blocks.', 'Only you see this key. Not on a narrow window, where the blocks stack.')}>
                    [ EDIT LAYOUT ]
                  </button>
                </span>
              </>
            ) : (
              <span className="flex flex-wrap items-center gap-1">
                {/* The notification key (SPEC-notifications.md, 2C): lit, their room going live tells you. */}
                <LiveWatchKey host={userId} />
                <AddToLetterKey thing={{ kind: 'profile', ref: userId, title: displayName }} />
                {/* The red [ ! ]: REPORT and BLOCK in one window (SPEC-moderation.md; Luke, 2026-11-21). */}
                <ProfileModerationKeys userId={userId} name={displayName} />
              </span>
            )}
          </div>
          <TodayMood person={userId} />

          {/* THEIR LOOK | MY LOOK: only where the profile has a look of its own. One setting for every profile,
              kept by the account (or a guest's browser); PREFERENCES has the same switch. */}
          {look !== null ? (
            <p className="flex flex-wrap items-center gap-1 border-b border-ink px-3 py-1" role="group" aria-label="WHOSE LOOK ON PROFILES" data-profile-look-switch>
              <button type="button" aria-pressed={lookChoice === 'theirs'} onClick={() => setLookChoice('theirs')} className={lookChoice === 'theirs' ? PLATE_PRESSED : PLATE} data-look-choice="theirs" {...explain('Shows profiles in their owner\'s look: theme, material and background.', 'For every profile. Your own settings are never changed by it.')}>
                [ THEIR LOOK ]
              </button>
              <button type="button" aria-pressed={lookChoice === 'mine'} onClick={() => setLookChoice('mine')} className={lookChoice === 'mine' ? PLATE_PRESSED : PLATE} data-look-choice="mine" {...explain('Shows every profile in your own look.', 'For every profile, until you switch back here or in PREFERENCES.')}>
                [ MY LOOK ]
              </button>
            </p>
          ) : null}

          {/* One comment control for the whole profile, drawn whether or not anything is filed and whether
              or not the owner has a thread switched off: the menu is what says which of the three is open. */}
          <div className="border-b border-ink px-3 py-1">
            <ProfileCommentMenu options={commentOptions} onChoose={(kind) => setCommentingOn(kind)} />
          </div>

          {/* The country they wear as a flag. A country nobody gave is not drawn at all (SPEC-efficiency.md):
              an empty row is furniture too. */}
          {hasCountry ? (
            <p className="flex flex-wrap items-center gap-1 px-3 py-1 text-label font-bold text-ink">
              COUNTRY:
              <CountryFlag code={profile.country} />
              {countryName(profile.country)}
              {owner && !compact ? (
                <>
                  {' [ '}
                  <Link href="/account" className="underline hover:bg-ice">
                    CHANGE IT
                  </Link>
                  {' ]'}
                </>
              ) : null}
            </p>
          ) : null}

          {/* The window's status line: when they were last here, in words that age on their own. */}
          <div className="mt-auto">
            <ProfileStatusBar userId={userId} />
          </div>
        </div>
      ),
    },

    // The drawing (`P1`, `P2`, ...) with its own thread tucked underneath.
    picture: {
      title: 'PICTURE',
      node: (
        <div className="space-y-1 p-2">
          <ProfileAvatar
            version={
              picture === undefined
                ? undefined
                : {
                    id: picture.id,
                    version: picture.version,
                    src: picture.src,
                    alt: picture.credit,
                    note: picture.note,
                    createdAt: picture.createdAt,
                  }
            }
            displayName={displayName}
            size={176}
            hideVersionLabel
            crop={versionCrop(profile, picture?.id)}
          />

          {/* No caption under the drawing: its version tag was a console readout, and an empty
              frame already shows there is no picture. */}
          {picture === undefined ? null : (
            <ElementComments
              profile={profile}
              element={picture}
              owner={owner}
              repository={repository}
              onSelect={setPictureId}
            />
          )}
        </div>
      ),
    },

    // The track (`M1`, `M2`, ...) with its own thread.
    song: {
      title: 'SONG',
      node: (
        <div className="min-w-0 space-y-2 p-3">
          <ProfileTrackPanel profile={profile} element={track} owner={owner} autoplay={autoplay} />

          {track === undefined ? null : (
            <ElementComments
              profile={profile}
              element={track}
              owner={owner}
              repository={repository}
              onSelect={setTrackId}
              // The version that is playing reads "pause", so its press pauses (as the track's own key does above);
              // any other press plays that version, and a paused one carries on from where it stopped.
              onPlay={(element) => {
                // (Shown above as well: with one from Apple the link to it stands there.)
                if (isAppleSound(element.src)) setTrackId(element.id);
                if (player.track?.src === element.src && player.playing) player.toggle();
                else
                  player.play(elementAsTrack(profile, element), {
                      origin: 'profile',
                      href: `/profile/${encodeURIComponent(profile.userId)}`,
                      where: `THE PROFILE OF ${profile.displayName.toUpperCase()}`,
                      context: profileContext(profile.displayName),
                    });
              }}
              playing={(element) => player.track?.src === element.src && player.playing}
            />
          )}
        </div>
      ),
    },

    // The page's one crawling line: every remark it carries - on the profile itself, on the picture, on the
    // track. A pinned comment leads a run of three (see ../lib/profile/feed). It draws nothing at all until
    // somebody has commented, and then its block is not shown either.
    wire: { node: <ProfileWire userId={userId} comments={feedComments} /> },

    // The tags other users have given them (the list carries its own TAGS label).
    tags: {
      node: (
        <div className="min-w-0 p-3 text-label font-bold text-ink">
          <ProfileTagList profile={profile} repository={repository} viewer={viewer} owner={owner} />
        </div>
      ),
    },

    // The person's own words, and no block at all when there are none.
    bio: {
      title: 'BIO',
      node:
        profile.bio.length === 0 ? null : (
          <p className="whitespace-pre-line p-3 text-prose leading-normal wrap-anywhere text-ink">{profile.bio}</p>
        ),
    },

    board: { node: <ProfileBoardActivity userId={userId} threads={forum.threads} ready={forum.ready} /> },

    // Letters (SPEC-letters.md): all of the owner's for the owner, the public ones for anyone else.
    letters: { node: <ProfileLetters userId={userId} owner={owner} /> },
    playlists: { node: <ProfilePlaylists userId={userId} owner={owner} /> },

    comments: {
      node: (
        <CommentsSection
          owner={owner}
          visibility={profile.visibility}
          comments={comments}
          hiddenCount={owner ? hiddenProfileCommentCount(profile) : 0}
          userId={userId}
          repository={repository}
          asked={askedComment}
        />
      ),
    },

    // Their room, where their shown character lives and your companion climbs up to visit (Luke, 2026-11-13).
    // Already a window of its own, so it is not framed again.
    room: {
      bare: true,
      node: (
        <ProfileRoom
          // A room of its own for each profile: nothing said, looked up or waited for on one page carries to the next.
          key={userId}
          userId={userId}
          displayName={displayName}
          music={trackPlaying}
          comments={feedComments}
          threads={forum.threads}
          onOpenComment={(id) => setAskedComment({ id, at: Date.now() })}
        />
      ),
    },
  };

  // The blocks that carry their own content (SPEC-profile-pages.md, push 5a): up to four TEXT BOXES, each with its
  // own words, a PICTURE FRAME holding one of the owner's filed pictures, and (push 5b) a SHOWCASE. Drawn from the block itself, so the
  // layout editor shows what is being typed or chosen before it is saved. A box with no words, or a frame with no
  // picture (or one whose picture is gone), draws nothing and is not shown to visitors.
  const own = (block: ProfileLayoutBlock): ProfileBlockContent | undefined => {
    if (block.kind === 'textbox') {
      const title = block.text?.title.trim() ?? '';
      const words = block.text?.words.trim() ?? '';
      return {
        title: title === '' ? 'TEXT BOX' : title,
        node:
          words === '' ? null : (
            <div className="flex min-h-full flex-col">
              <p className="flex-1 whitespace-pre-line p-3 text-prose leading-normal wrap-anywhere text-ink">{words}</p>
              {/* The red [ ! ] for what a box says (Luke's Q1, A pending): the usual account report, starting with the
                  box's words. Hidden for the owner and for guests, as everywhere. */}
              <p className="flex justify-end px-3 pb-2">
                <ReportKey label="[ ! ]" className={`${PLATE} max-sm:min-h-tap max-sm:min-w-tap`} target={{ accountId: userId, name: displayName, note: `ON THEIR PROFILE, A TEXT BOX:\n${textBoxReportWords(block.text)}` }} />
              </p>
            </div>
          ),
      };
    }
    if (block.kind === 'showcase') {
      // Up to four public things, anybody's (push 5b; Luke: "Anything public"), looked up as a guest on every view: gone
      // ones are left out for visitors and marked GONE for the owner ("Hidden, owner sees GONE (Recommended)").
      return { title: 'SHOWCASE', node: <ProfileShowcase picks={block.picks ?? []} owner={owner} /> };
    }
    if (block.kind === 'frame') {
      // One of the owner's own uploads (Luke's Q2, A pending), drawn whole. The block's window is the frame: code
      // draws no frame art (art.md).
      const shown = profileElementById(profile, 'picture', block.pictureId);
      return {
        node:
          shown === undefined ? null : (
            <div className="profile-frame" data-frame-picture={shown.id}>
              <SheetImage src={shown.src} alt={shown.credit} width={480} height={480} fit={{ mode: 'contain' }} />
            </div>
          ),
      };
    }
    return undefined;
  };

  return (
    <div data-profile-page>
      {/* The owner arranging the page (push 2): the same blocks in the editor, loaded only now. */}
      {editingLayout && owner ? (
        <ProfileLayoutEditor
          layout={layout}
          blocks={blocks}
          own={own}
          pictures={profileElements(profile, 'picture').map((element) => ({ id: element.id, tag: element.tag }))}
          onFilePicture={filePicture}
          onSave={saveLayout}
          onClose={() => setEditingLayout(false)}
        />
      ) : (
        <ProfileBlocks layout={layout} blocks={blocks} own={own} />
      )}

      {customising ? <ProfileCustomiserWindow userId={userId} onClose={() => setCustomising(false)} /> : null}

      {commentingOn === null ? null : (
        <ProfileCommentWindow
          profile={profile}
          repository={repository}
          viewer={viewer}
          viewerId={user?.id ?? null}
          owner={owner}
          initial={commentingOn}
          picture={picture}
          track={track}
          onSelect={(kind, versionId) => {
            // Whichever version was chosen in the window becomes the one on screen behind it.
            if (kind === 'avatar') setPictureId(versionId);
            else setTrackId(versionId);
          }}
          onClose={() => setCommentingOn(null)}
        />
      )}
    </div>
  );
}


/** What a comment opened from the slider wears for a moment: the press flash and a dotted ring, as on the board. */
const COMMENT_MARK = ['animate-flash', 'outline-2', 'outline-dotted', 'outline-bubble', 'outline-offset-2'];

type CommentsSectionProps = {
  owner: boolean;
  visibility: ProfileVisibility;
  comments: ReturnType<typeof profileComments>;
  hiddenCount: number;
  /** The account whose page this is, and the store the pin is taken on. */
  userId: string;
  repository: ReturnType<typeof getProfileRepository>;
  /** A comment to open the list at, asked for from outside the section; a new object each time it is asked. */
  asked?: { id: string; at: number } | null;
};

/**
 * Comments left directly on the profile - not on the picture, and not on the track.
 *
 * The same row the element threads use, and the same fold: a small arrow carrying the count,
 * which unfolds the list underneath. There is no box to write in here any more: the profile
 * has one comment control, above both columns, and `general` is one of its three options, so
 * this section only reads. Folded is the default, because a profile reads as a picture and a
 * track rather than as a comment page.
 *
 * **The comments also go past as a newswire you can drive** (Luke, 2026-11-14: "make the profile comments section into
 * a newswire style slider too"): one slim line over the fold, with keys to step and to hold it (./CommentSlider.tsx).
 * Pressing a comment there opens the fold with that comment in view and marked, as a row found by the board's search is.
 * Arriving at the section's own address (`#profile-comments`, where the page's wire rows lead) opens the fold too.
 *
 * It is also where a pin is taken, and only the owner is handed the control: a small blue
 * pushpin beside each comment, which pins it to the wire's every-third row and unpins it again
 * (see ./ProfileCommentPin, and ../lib/profile/feed on the run of threes). A comment that is
 * already pinned wears the same `PINNED` plate the wire draws, so the list and the strip agree
 * about which remarks have been lifted.
 */
export function CommentsSection({
  owner,
  visibility,
  comments,
  hiddenCount,
  userId,
  repository,
  asked = null,
}: CommentsSectionProps) {
  const [open, setOpen] = useState(false);
  const list = useRef<HTMLUListElement | null>(null);
  const moderation = useModeration();

  /** The full list opened at one comment: in view, and wearing the mark a jump on the board wears. */
  const openAt = useCallback(
    (commentId: string) => {
      setOpen(true);
      const index = comments.findIndex((comment) => comment.id === commentId);
      if (index === -1) return;

      // Two frames: the first lets the fold draw its list, and by the second the row is there to scroll to.
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => {
          const row = list.current?.children[index];
          if (!(row instanceof HTMLElement)) return;
          row.scrollIntoView({ block: 'center' });
          row.classList.add(...COMMENT_MARK);
          // A redraw of the row inside that time (a pin taken, the comments read again) rewrites its classes and
          // would wipe the mark, as it did on the board: it is put back for the whole time.
          const keep = new MutationObserver(() => {
            if (!row.classList.contains(COMMENT_MARK[0])) row.classList.add(...COMMENT_MARK);
          });
          keep.observe(row, { attributes: true, attributeFilter: ['class'] });
          window.setTimeout(() => {
            keep.disconnect();
            row.classList.remove(...COMMENT_MARK);
          }, 1600);
        }),
      );
    },
    [comments],
  );

  // Asked for from outside (a speech bubble pressed in the room): a frame later, so nothing is set inside the effect.
  useEffect(() => {
    if (asked === null) return;
    const frame = window.requestAnimationFrame(() => openAt(asked.id));
    return () => window.cancelAnimationFrame(frame);
  }, [asked, openAt]);

  // The section's own address opens it: on arrival, when the address changes, and when a link to it is pressed on
  // this same page (the page's wire rows; the router moves the address without telling anybody, so the press is heard).
  useEffect(() => {
    const asked = () => window.location.hash === `#${PROFILE_COMMENTS_ANCHOR}`;
    const openIfAsked = () => {
      if (asked()) setOpen(true);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest(`a[href$="#${PROFILE_COMMENTS_ANCHOR}"]`) !== null) setOpen(true);
    };

    const frame = window.requestAnimationFrame(openIfAsked);
    window.addEventListener('hashchange', openIfAsked);
    document.addEventListener('click', onClick);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', openIfAsked);
      document.removeEventListener('click', onClick);
    };
  }, []);

  // No readout on the title line: how many are visible and pinned is counted back at a visitor,
  // and the fold's own arrow already carries the count. No `general` label either - the comment
  // menu above the columns is where the three threads are named.
  return (
    <section
      id={PROFILE_COMMENTS_ANCHOR}
    >
      <div className="title-line text-accent-ink">
        <span>COMMENTS</span>
      </div>

      <CommentSlider comments={comments} onOpen={openAt} />

      <div className="flex flex-wrap items-baseline gap-x-2 px-2 py-1 text-label font-bold text-ink">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className={HYPER_ARROW}
          aria-expanded={open}
          title={open ? 'Fold the comments away' : 'Show the comments'}
          {...explain(open ? 'Folds the comments on this profile away.' : 'Unfolds the comments people left on this profile.', 'The number beside the arrow is how many there are.')}
        >
          {open ? '▾' : '▸'}
          {comments.length === 0 ? '' : ` ${comments.length}`}
        </button>
      </div>

      {!open ? null : (
        <div className="border-t border-ink p-2 text-ink">
          {/* One line for the owner: how many visitors cannot see, or just that they cannot once there are none. */}
          {owner && !visibility.showProfileComments ? (
            <p className="text-label font-bold text-ink">
              {hiddenCount > 0 ? `${hiddenCount} ` : ''}HIDDEN FROM VISITORS.
            </p>
          ) : null}

          {comments.length === 0 ? (
            <p className="text-label font-bold text-ink">
              {owner || visibility.showProfileComments ? 'NONE YET.' : 'COMMENTS OFF.'}
            </p>
          ) : (
            <ul ref={list} className="space-y-1">
              {comments.map((comment) => (
                <CommentRow
                  key={comment.id}
                  data={commentRowData(comment)}
                  {...(comment.pinned === true ? { pinnedLabel: PROFILE_PIN_LABEL } : {})}
                  action={
                    <span className="inline-flex flex-wrap items-center gap-1">
                      {owner ? (
                        <ProfileCommentPin userId={userId} commentId={comment.id} pinned={comment.pinned === true} repository={repository} />
                      ) : null}
                      <HiddenNote mark={moderation.markFor('profile_comment', comment.id, comment.hidden)} authorId={comment.author.id} />
                      <HideControl
                        kind="profile_comment"
                        id={comment.id}
                        authorId={comment.author.id}
                        text={comment.body}
                        mark={moderation.markFor('profile_comment', comment.id, comment.hidden)}
                      />
                      {comment.author.id !== null ? (
                        <ReportKey
                          target={{
                            accountId: comment.author.id,
                            name: comment.author.displayName,
                            context: { kind: 'profile_comment', id: comment.id, text: comment.body },
                          }}
                        />
                      ) : null}
                    </span>
                  }
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
