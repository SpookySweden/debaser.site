'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { buildCommentTree, type CommentNode } from '../lib/forum/comment-tree';
import { answeredAuthor, mentionsIn } from '../lib/forum/mentions';
import { replyIsRead, type ReadMarks } from '../lib/forum/read-state';
import type { ForumThread, ForumTrack } from '../lib/forum/types';
import CommentNodeCard from './CommentNodeCard';
import { useComms } from './CommsProvider';
import { useForum } from './ForumProvider';
import { useNotifications } from './NotificationsProvider';

type CommentThreadListProps = {
  thread: ForumThread;
  /** Avatar edge length: the board uses larger pictures than the pop-up. */
  avatarSize?: number;
  /** Nesting levels that get their own indent before replies line up flat. */
  maxIndentDepth?: number;
  emptyLabel?: string;
  /**
   * Replies to ring as matches of a board tag filter (see ForumThreadCard).
   *
   * A reply is where a tag is often typed, so the reply is what the filter has to show - and a
   * marker on the post alone would leave the reader hunting through the thread for it.
   */
  matchedIds?: string[];
  /**
   * What this reader has read, so each reply can be drawn quiet or white (`app/lib/forum/read-state.ts`).
   *
   * Passed down rather than read here, because the *answer* is per post and this list is drawn in
   * several places - a post's replies, an asset's comment window, a profile's conversation - and only
   * the board has an account's marks to hand. Empty means nothing read, which is the state a comment
   * window on an asset is in anyway.
   */
  seenByThread?: ReadMarks;
  /**
   * Things drawn among the top-level comments by time (room chat on a DISCUSS page, SPEC-room-chat-discuss.md): each its own
   * `<li>`, placed where its moment falls between the comments.
   */
  extras?: { at: string; key: string; node: ReactNode }[];
};

/**
 * Replies, with reply threads.
 *
 * Every comment carries a small `[ REPLY ]` control that opens a box right
 * under it, so a reply can answer the post (the composer at the foot of the
 * window or card) or answer an existing comment (this list). Comments that have
 * replies carry `[ n REPLIES ▾ ] / [ n REPLIES ▴ ]`, so a long thread can
 * be read without the deep ones pushing everything about.
 *
 * The same component draws the comment window on an asset and the replies under a
 * board post, so the two behave identically.
 */
export default function CommentThreadList({
  thread,
  avatarSize = 44,
  maxIndentDepth = 3,
  emptyLabel = 'NO REPLIES YET.',
  matchedIds = [],
  seenByThread = {},
  extras = [],
}: CommentThreadListProps) {
  const forum = useForum();
  const { accounts } = useComms();
  const notifications = useNotifications();
  const nodes = useMemo(() => buildCommentTree(thread.comments), [thread.comments]);
  /** Each reply's place in the whole thread, in the order written: one `#n` per reply, nested or not (R1130-45). */
  const writtenOrder = useMemo(
    () => new Map([...thread.comments].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)).map((comment, index) => [comment.id, index])),
    [thread.comments],
  );

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  /** The MP3 each open reply box has attached, by the comment it answers. */
  const [draftTracks, setDraftTracks] = useState<Record<string, ForumTrack | null>>({});
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; message: string } | null>(null);
  const [status, setStatus] = useState<{ id: string; message: string } | null>(null);

  async function submitReply(parentId: string) {
    const body = (drafts[parentId] ?? '').trim();

    if (body.length < 2) {
      setError({ id: parentId, message: 'REPLY IS TOO SHORT.' });
      setStatus(null);
      return;
    }

    setBusyId(parentId);
    setError(null);

    try {
      const attached = draftTracks[parentId] ?? null;
      await forum.addComment({
        body,
        threadId: thread.id,
        parentId,
        ...(attached === null ? {} : { track: attached }),
      });

      // Answering a reply tags whoever wrote it (app/lib/forum/mentions.ts), and the words may
      // tag accounts of their own: both are filed from the same call.
      await notifications.notifyTagged({
        threadId: thread.id,
        threadTitle: thread.title,
        body,
        mentions: mentionsIn(body, accounts),
        autoTagId: answeredAuthor(thread, parentId).id,
      });

      setDrafts((current) => ({ ...current, [parentId]: '' }));
      setDraftTracks((current) => ({ ...current, [parentId]: null }));
      setOpenReplyId(null);
      setStatus({ id: parentId, message: 'REPLY FILED.' });
      // Keep the new reply on screen even if that comment's replies were folded.
      setCollapsedIds((current) => current.filter((id) => id !== parentId));
    } catch (caught) {
      setError({ id: parentId, message: caught instanceof Error ? caught.message : 'UNKNOWN ERROR' });
    } finally {
      setBusyId(null);
    }
  }

  function renderNode(node: CommentNode): ReactNode {
    const { comment, children, depth } = node;
    const replyOpen = openReplyId === comment.id;
    const repliesHidden = collapsedIds.includes(comment.id);

    return (
      <CommentNodeCard
        key={comment.id}
        comment={comment}
        index={writtenOrder.get(comment.id) ?? 0}
        depth={depth}
        avatarSize={avatarSize}
        maxIndentDepth={maxIndentDepth}
        viewer={forum.author}
        replyCount={children.length}
        replyOpen={replyOpen}
        repliesHidden={repliesHidden}
        matched={matchedIds.includes(comment.id)}
        read={replyIsRead(seenByThread, thread.id, comment.createdAt)}
        accounts={accounts}
        busy={busyId === comment.id}
        error={error !== null && error.id === comment.id ? error.message : null}
        status={status !== null && status.id === comment.id ? status.message : null}
        draft={drafts[comment.id] ?? ''}
        onDraftChange={(value) => setDrafts((current) => ({ ...current, [comment.id]: value }))}
        track={draftTracks[comment.id] ?? null}
        onTrackChange={(next) => setDraftTracks((current) => ({ ...current, [comment.id]: next }))}
        onToggleReply={() => {
          setOpenReplyId(replyOpen ? null : comment.id);
          setError(null);
          setStatus(null);
        }}
        onToggleReplies={() =>
          setCollapsedIds((current) =>
            repliesHidden ? current.filter((id) => id !== comment.id) : [...current, comment.id],
          )
        }
        onSubmit={() => void submitReply(comment.id)}
      >
        {children.length === 0 || repliesHidden ? undefined : (
          <ul className="mt-2 space-y-2">
            {children.map((child) => renderNode(child))}
          </ul>
        )}
      </CommentNodeCard>
    );
  }

  if (thread.comments.length === 0 && extras.length === 0) {
    return <p className="mt-2 text-label font-bold text-ink">{emptyLabel}</p>;
  }

  // The comments and the extras, one list in time order (the comments keep their own order among themselves).
  const items: { at: number; key: string; node: ReactNode }[] = nodes.map((node) => ({ at: Date.parse(node.comment.createdAt), key: node.comment.id, node: renderNode(node) }));
  for (const extra of extras) items.push({ at: Date.parse(extra.at), key: extra.key, node: extra.node });
  items.sort((a, b) => a.at - b.at);
  return <ul className="mt-2 space-y-2">{items.map((item) => item.node)}</ul>;
}
