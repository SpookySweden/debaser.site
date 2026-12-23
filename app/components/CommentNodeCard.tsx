'use client';

import type { ReactNode } from 'react';
import { authorTag } from '../lib/auth/author';
import { commentDomId } from '../lib/forum/anchors';
import { countReplies } from '../lib/forum/format';
import { type Mentionable } from '../lib/forum/mentions';
import { displayTags } from '../lib/forum/tags';
import { highlightIn } from '../lib/forum/thread-thing';
import type { ForumAuthor, ForumComment, ForumTrack } from '../lib/forum/types';
import AddToLetterKey from './AddToLetterKey';
import CharacterPortrait from './CharacterPortrait';
import CommentComposer from './CommentComposer';
import ReplyGate from './ReplyGate';
import { CommentModeration } from './ForumModerationControls';
import InlineTrackPlayer from './InlineTrackPlayer';
import MediaThumbnail from './MediaThumbnail';
import MentionRow from './MentionRow';
import PostText from './PostText';
import ProfileAvatarLink from './ProfileAvatarLink';
import ProfileLink from './ProfileLink';
import ProfileName from './ProfileName';
import TagStrip from './TagStrip';
import { HighlightQuote } from './ThreadThing';
import TimeStamp from './TimeStamp';

import { PLATE, ROW_READ, ROW_UNREAD } from '../lib/ui/controls';
import { HiddenNote, ReportKey } from './ModerationKeys';
import { useModeration } from './ModerationProvider';
import { useForumIdPrefix } from './ForumIdScope';
import { NOTE, explain } from '../lib/ui/explain';

/** The line a reply's REPORT carries: a reply, or a profile's comment the board gathered (`profile-comment:<id>`). */
function reportedLine(id: string, text: string): { kind: 'reply' | 'profile_comment'; id: string; text: string } {
  const PROFILE_COMMENT = 'profile-comment:';
  return id.startsWith(PROFILE_COMMENT) ? { kind: 'profile_comment', id: id.slice(PROFILE_COMMENT.length), text } : { kind: 'reply', id, text };
}

type CommentNodeCardProps = {
  comment: ForumComment;
  /** Place in the whole thread in the order written, 0 for the first. */
  index: number;
  /** 0 for a top-level reply, rising with each nesting level. */
  depth: number;
  avatarSize: number;
  maxIndentDepth: number;
  /** Who a new reply is filed under. */
  viewer: ForumAuthor;
  /** Direct replies to this comment. */
  replyCount: number;
  replyOpen: boolean;
  repliesHidden: boolean;
  busy: boolean;
  error: string | null;
  status: string | null;
  draft: string;
  onDraftChange: (value: string) => void;
  /** The MP3 attached to the open reply box on this comment, if any. */
  track: ForumTrack | null;
  onTrackChange: (track: ForumTrack | null) => void;
  /** Accounts that may be tagged in this reply; empty hides the tagger. */
  accounts?: Mentionable[];
  /**
   * True when this reply is one a board tag filter matched.
   *
   * It is then drawn with a marker and with its scroll anchor set, so the filter can open the post
   * and land on the reply that carried the tag.
   */
  matched?: boolean;
  /**
   * True when this reply was already there the last time its post was opened.
   *
   * Decided by the list, which holds the thread id and the reader's marks
   * (`app/lib/forum/read-state.ts`); the row only draws the answer. A reply filed since is left white
   * even inside a post the reader has read, which is what makes the post's own fill worth having.
   */
  read?: boolean;
  onToggleReply: () => void;
  onToggleReplies: () => void;
  onSubmit: () => void;
  /** The nested replies, when they are on screen. */
  children?: ReactNode;
};

/**
 * One comment in the thread tree.
 *
 * Presentation only: the author's picture (no grey trim, so the drawing gets the
 * space), the body, any attached artwork, its tags, and the two small controls
 * that make the threading usable - `[ REPLY ]` to answer this comment, and
 * `[ n REPLIES ▾ ] / [ n REPLIES ▴ ]` to unfold or fold the replies underneath.
 */
/** A post's name on a letter's card: its first words, on one line. */
function postTitle(body: string): string {
  const line = body.replace(/\s+/g, ' ').trim();
  return line.length <= 60 ? line || 'A POST' : `${line.slice(0, 59)}…`;
}

export default function CommentNodeCard({
  comment,
  index,
  depth,
  avatarSize,
  maxIndentDepth,
  viewer,
  replyCount,
  replyOpen,
  repliesHidden,
  busy,
  error,
  status,
  draft,
  onDraftChange,
  track,
  onTrackChange,
  accounts = [],
  matched = false,
  read = false,
  onToggleReply,
  onToggleReplies,
  onSubmit,
  children,
}: CommentNodeCardProps) {
  const moderation = useModeration();
  const ids = useForumIdPrefix();
  /** A highlight from the reader's book: its quote is drawn as a quote. */
  const highlight = highlightIn(comment.body);
  const indent =depth === 0 ? '' : depth <= maxIndentDepth ? 'ml-4 border-l-line border-ink pl-2' : 'ml-2';
  // A matched reply is ringed, so the eye finds it once the post it answers is open. `scroll-mt`
  // keeps the marker clear of the window's own chrome when the board scrolls to it.
  const marker = matched ? ' scroll-mt-24 outline-2 outline-ena outline-offset-2' : '';
  // The fill is the reply's own reading state, independent of the post's: white while it is newer than
  // the last time the post was opened, quiet once it has been read. `p-1` is the room a fill needs -
  // without it the words touch the edge of the colour and the row stops looking like a row.
  const fill = read ? ROW_READ : ROW_UNREAD;

  return (
    <li id={`${ids}${commentDomId(comment.id)}`} className={`flex items-start gap-2 p-1 ${fill} ${indent}${marker}`}>
      <ProfileAvatarLink
        author={comment.author}
        size={depth === 0 ? avatarSize : Math.max(30, avatarSize - 12)}
        showName={false}
        variant="plain"
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2 text-label font-bold text-ink">
          <span className="inline-flex flex-wrap items-center gap-1">
            #{index + 1}
            <ProfileLink author={comment.author}>
              <ProfileName author={comment.author}>{authorTag(comment.author)}</ProfileName>
            </ProfileLink>
            <CharacterPortrait author={comment.author} />
            {matched ? (
              <span className="border border-ink-plate bg-sun-pale px-1 text-label font-bold text-ink">
                FILTER MATCH
              </span>
            ) : null}
          </span>
          <TimeStamp at={comment.createdAt} />
        </div>

        {highlight === null ? (
          <PostText body={comment.body} className="mt-1 whitespace-pre-line text-prose leading-normal wrap-anywhere text-ink" />
        ) : (
          <HighlightQuote highlight={highlight} />
        )}

        {/* Whoever the reply names: the tags are in the words, said plainly here. */}
        <MentionRow body={comment.body} accounts={accounts} />

        {comment.media === undefined ? null : (
          <div className="mt-1">
            <MediaThumbnail media={comment.media} size={96} />
          </div>
        )}

        {/* The MP3 this reply came with, played from where the reply is read. */}
        {comment.track === undefined ? null : (
          <InlineTrackPlayer
            track={comment.track}
            poster={authorTag(comment.author)}
            origin="REPLY"
            compact
          />
        )}

        {/* The reply's own tags, folded to one line: a tag in a reply box is often the thing a
            filter was looking for, so every one of them is at least a click away on the row. */}
        <TagStrip tags={displayTags(comment.tags)} className="mt-1" limit={5} />

        <div className="mt-1 flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={onToggleReply}
            className={PLATE}
            {...explain(
              replyOpen ? 'Closes the box for answering this reply.' : 'Opens a box under this reply for answering it.',
              'An answer is nested under the reply it answers.',
            )}
          >
            {replyOpen ? '[ CANCEL ]' : '[ REPLY ]'}
          </button>

          {/* The count and which way it folds, in one key: ▾ while the replies are folded away,
              ▴ while they are on screen. */}
          {children === undefined ? null : (
            <button
              type="button"
              onClick={onToggleReplies}
              aria-expanded={!repliesHidden}
              className={PLATE}
              {...explain(
                repliesHidden ? 'Shows the answers to this reply.' : 'Folds the answers to this reply away.',
                'The number is how many answers it has.',
              )}
            >
              {`[ ${countReplies(replyCount)} ${repliesHidden ? '▾' : '▴'} ]`}
            </button>
          )}
          <AddToLetterKey thing={{ kind: 'post', ref: comment.id, title: postTitle(comment.body) }} />
          {/* REPORT its author, carrying the reply (a profile's comment gathered onto the board reports as that comment). */}
          {comment.author.id !== null ? (
            <ReportKey target={{ accountId: comment.author.id, name: comment.author.displayName, context: reportedLine(comment.id, comment.body) }} />
          ) : null}
        </div>
        <HiddenNote mark={moderation.markFor('reply', comment.id, comment.hidden)} authorId={comment.author.id} />

        {/* Only drawn for the house account: rewrite the reply, or take it down. */}
        <CommentModeration comment={comment} />

        {replyOpen ? (
          <ReplyGate>
            <CommentComposer
              id={`${ids}reply-${comment.id}`}
              value={draft}
              onChange={onDraftChange}
              onSubmit={onSubmit}
              variant="reply"
              submitLabel="[ FILE REPLY ]"
              submitWords={{
                what: 'Files what is typed in the box as an answer to this reply.',
                why: 'It is nested under the reply it answers.',
                note: NOTE.others,
              }}
              placeholder="Reply..."
              author={viewer}
              accounts={accounts}
              autoTag={comment.author}
              track={track}
              onTrackChange={onTrackChange}
              busy={busy}
              error={error}
              status={status}
              rows={2}
            />
          </ReplyGate>
        ) : null}

        {children}
      </div>
    </li>
  );
}
