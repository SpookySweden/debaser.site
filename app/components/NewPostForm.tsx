'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { TRACK_TARGET_GROUP, forumTrackFromArchive, trackTargetKey, trackTargets } from '../lib/audio/forum-tracks';
import { useCatalogue } from '../lib/media/catalogue';
import { postUse, previewFor, recordUses, replyUse } from '../lib/media/uses';
import { AUTO_FILED_BODY, BOARD_TARGET, POST_TARGETS, autoThreadTitle, postTargetTree } from '../lib/forum/anchors';
import { countReplies } from '../lib/forum/format';
import { mentionsIn } from '../lib/forum/mentions';
import { hashTagsIn } from '../lib/forum/post-format';
import { deriveTags, mergeTags } from '../lib/forum/tags';
import type { ForumThread, ForumTrack } from '../lib/forum/types';
import CommentComposer from './CommentComposer';
import { useComms } from './CommsProvider';
import { useForumIdPrefix } from './ForumIdScope';
import { useForum } from './ForumProvider';
import { useMusicPlayer } from './MusicPlayerProvider';
import { useNotifications } from './NotificationsProvider';
import PicturePicker from './PicturePicker';
import PopoutWindow from './PopoutWindow';
import TreePicker from './TreePicker';
import { PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { NOTE, explain, explainFrom } from '../lib/ui/explain';

/** Destinations as folders and items, the shape a file dialog draws. */
const TARGET_TREE = postTargetTree();

/** The composer's form, which the submit key in the window's foot files. */
const FORM_ID = 'new-post-form';

type NewPostFormProps = {
  onClose: () => void;
  onCreated?: (thread: ForumThread) => void;
  /**
   * A track to start with, for the screens that open this window *because* of one: the music
   * directory's `[ INJECT ]` opens the composer with that file already filed, so the two presses
   * it costs are "start a post about this" and "file it".
   */
  initialTrack?: ForumTrack | null;
  /**
   * The destination to start on, as a key of the FILE UNDER tree. The music directory passes the
   * track's own key (`trackTargetKey`), so a post written from a row is filed *under* that track
   * rather than onto the board with the file attached.
   */
  initialTarget?: string;
  /** Words to start with, where the screen that opens it knows what the post is about (the PERSONAL SCREEN's DISCUSS). */
  initialTitle?: string;
  initialBody?: string;
  /**
   * The form without its window (the phone's NEW POST sheet, SPEC-android-app.md step 8: the sheet draws its own title
   * and close): the same fields, with the submit key and any ERROR under them. Absent, the window as before.
   */
  bare?: boolean;
};

/** `bare`: what the window would hold, in a plain column, its foot (`actions`) last. */
function BareFrame({ actions, children }: { title: string; onClose: () => void; maxWidth?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2" data-new-post-bare>
      <div>{children}</div>
      {actions !== undefined ? <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div> : null}
    </div>
  );
}

/**
 * The composer, presented as a Win95 pop-up window.
 *
 * It stays out of the way until something opens it: the board's `+ NEW POST` key, or the
 * music directory's `[ INJECT ]` on a row, which opens it filed under that track. A post can be
 * filed straight onto the board (with attached media) or onto any item on the site - a sheet, a
 * text box, a track on the shelf.
 *
 * Filed onto an item, the words are a *comment* on that item's one thread, not a thread of their
 * own: the database keeps one thread per item (`forum_threads_anchor_key`), so a second titled post
 * under the same sheet used to fail with a duplicate-key error. The composer now opens the item's
 * thread if it has none (`COMMENTS ON <item>`, with the track on it when the item is one) and files
 * the comment there, which is also what the item's own comment box does - so the board, the box and
 * this window all read one thread per item (Luke, 2026-10-24).
 *
 * The window is short (R1130-56): title, words, and the submit key in its foot. The destination (a
 * tree of pages you open and click into) and the artwork (a pane of thumbnails with the chosen
 * sheet beside it) are each folded behind a key under the words, shut until pressed; the shut key
 * names what is chosen, so nothing is filed somewhere the writer cannot see. Nothing here draws
 * artwork - a sheet is a file in the project assets folder, and the picker only points at it
 * (CLAUDE.md).
 */
export default function NewPostForm({ onClose, onCreated, initialTrack = null, initialTarget, initialTitle = '', initialBody = '', bare = false }: NewPostFormProps) {
  const Frame = bare ? BareFrame : PopoutWindow;
  const forum = useForum();
  // Inside the FORUM window its ids wear the window's prefix, so the board's own form open beneath is never its twin.
  const ids = useForumIdPrefix();
  const formId = `${ids}${FORM_ID}`;
  const { status: signIn } = useAuth();
  const { accounts } = useComms();
  const notifications = useNotifications();
  // The shelf, so every track on it is a destination: a post can be filed under a song the way it
  // is filed under a sheet (app/lib/audio/forum-tracks.ts, `trackAnchor`).
  const { queue } = useMusicPlayer();
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [tags, setTags] = useState<string[]>([]);
  const [targetKey, setTargetKey] = useState<string>(initialTarget ?? POST_TARGETS[0].key);
  const [mediaId, setMediaId] = useState('');
  const [track, setTrack] = useState<ForumTrack | null>(initialTrack);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [filingOpen, setFilingOpen] = useState(false);
  const [pictureOpen, setPictureOpen] = useState(false);

  const musicTargets = useMemo(() => trackTargets(queue), [queue]);
  const targetTree = useMemo(
    () =>
      musicTargets.length === 0
        ? TARGET_TREE
        : [
            ...TARGET_TREE,
            {
              label: TRACK_TARGET_GROUP,
              items: musicTargets.map((entry) => ({ key: entry.key, label: entry.anchor.label, note: 'track' })),
            },
          ],
    [musicTargets],
  );
  const target =
    POST_TARGETS.find((option) => option.key === targetKey) ??
    musicTargets.find((option) => option.key === targetKey) ??
    POST_TARGETS[0];
  const anchor = target.anchor;
  const isBoardPost = target.key === BOARD_TARGET.key;
  // Filed under a track, the post carries that file: the subject is what plays at the top of the
  // thread, so the MP3 control is not offered - there is nothing else to attach.
  const subjectTrack = useMemo(() => {
    if (anchor.kind !== 'track') return null;
    const file = queue.find((entry) => trackTargetKey(entry) === anchor.id);
    return file === undefined ? null : forumTrackFromArchive(file);
  }, [anchor, queue]);
  /**
   * Threads this window opened itself, by anchor id. The board's own list only learns of a new
   * thread when the repository's subscription delivers it, so a second comment filed from the same
   * window before then would open the item's thread twice - which the database refuses (one thread
   * per item, `forum_threads_anchor_key`).
   */
  const [openedHere, setOpenedHere] = useState<Record<string, ForumThread>>({});
  /** The item's thread, when it already has one: the comment joins it rather than opening another. */
  const existingThread = isBoardPost ? undefined : (forum.threadForAnchor(anchor) ?? openedHere[anchor.id]);
  const catalogue = useCatalogue();
  const media = previewFor(catalogue.items, mediaId);
  // The `#tag` words are filed as tags when the post is, so they show here first (post-format.ts).
  const previewTags = useMemo(
    () => mergeTags(hashTagsIn(body), deriveTags({ text: `${title}\n${body}`, anchor })),
    [title, body, anchor],
  );
  /** Whoever the words name with `@`: tagging them is what files a notification. */
  const mentions = useMemo(() => mentionsIn(body, accounts), [accounts, body]);

  // Focus the title field as the window opens.
  useEffect(() => {
    document.getElementById(`${ids}new-post-title`)?.focus();
  }, [ids]);

  async function handleSubmit() {
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();

    if (isBoardPost && trimmedTitle.length < 4) {
      setError('TITLE MUST BE AT LEAST 4 CHARACTERS.');
      setStatus(null);
      return;
    }

    if (trimmedBody.length < 4) {
      setError(`${isBoardPost ? 'POST BODY' : 'COMMENT'} MUST BE AT LEAST 4 CHARACTERS.`);
      setStatus(null);
      return;
    }

    setBusy(true);
    setError(null);

    try {
      let thread: ForumThread;
      let status: string;

      if (isBoardPost) {
        thread = await forum.createThread({
          title: trimmedTitle,
          body: trimmedBody,
          anchor,
          userTags: tags,
          media,
          ...(track === null ? {} : { track }),
        });
        recordUses(catalogue.items, postUse(thread, forum.author.id), { mediaId, preview: media, ...(track === null ? {} : { track }) });
        status = 'THREAD FILED.';
      } else {
        // The item's one thread, opened here if nothing has been said about it yet - the track
        // itself rides on the thread, so it plays at the top rather than on every comment.
        const commentInput = {
          body: trimmedBody,
          userTags: tags,
          ...(subjectTrack === null && track !== null ? { track } : {}),
        };
        let opened = false;

        if (existingThread === undefined) {
          try {
            const home = await forum.createThread({
              title: autoThreadTitle(anchor),
              body: AUTO_FILED_BODY,
              anchor,
              userTags: [],
              ...(subjectTrack === null ? {} : { track: subjectTrack }),
            });
            opened = true;
            setOpenedHere((current) => ({ ...current, [anchor.id]: home }));

            try {
              const filed = await forum.addComment({ threadId: home.id, ...commentInput });
              thread = filed.thread;
              recordUses(catalogue.items, replyUse(filed.comment, thread, forum.author.id), commentInput);
            } catch (caught) {
              // Opened and then not commented on would leave an empty thread on the board: take it
              // down again, and let the comment's own refusal be the one that is shown.
              await forum.deleteThread(home.id).catch(() => undefined);
              setOpenedHere((current) => {
                const next = { ...current };
                delete next[anchor.id];
                return next;
              });
              throw caught;
            }
          } catch (caught) {
            if (opened) throw caught;
            // Somebody else opened the item's thread since the board was last read: the repository
            // finds it by its anchor and files the comment there, as the item's own comment box does.
            const filed = await forum.addComment({ anchor, ...commentInput });
            thread = filed.thread;
            recordUses(catalogue.items, replyUse(filed.comment, thread, forum.author.id), commentInput);
          }
        } else {
          const filed = await forum.addComment({ threadId: existingThread.id, ...commentInput });
          thread = filed.thread;
          recordUses(catalogue.items, replyUse(filed.comment, thread, forum.author.id), commentInput);
        }

        status = opened ? 'FILED.' : 'COMMENT FILED.';
      }

      // Whoever the post names is told, after the post itself is filed: a tag that could not be
      // delivered must not lose the post (see `notifyTagged`).
      await notifications.notifyTagged({
        threadId: thread.id,
        threadTitle: thread.title,
        body: trimmedBody,
        mentions,
      });

      setTitle('');
      setBody('');
      setTags([]);
      setMediaId('');
      setTrack(null);
      setStatus(status);
      onCreated?.(thread);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'UNKNOWN ERROR');
    } finally {
      setBusy(false);
    }
  }

  // Asked before a word is typed (R1130-47): the live database refuses a signed-out post, so the form
  // would take it all and then lose it. `loading` is left alone: the session has not been read yet.
  if (signIn !== 'signed-in' && signIn !== 'loading') {
    return (
      <Frame title="NEW POST" onClose={onClose}>
        <p className="p-2 text-label font-bold text-ink">
          LOG IN FIRST TO POST.{' '}
          <Link href="/account" onClick={onClose} className="key px-1 py-1 text-label" {...explain('Goes to the ACCOUNT page to log in or make an account.', 'Posting needs an account. Open + NEW POST again afterwards.')}>
            [ LOG IN ]
          </Link>
        </p>
      </Frame>
    );
  }

  const submitLabel = isBoardPost ? '[ FILE POST ]' : '[ FILE COMMENT ]';
  const submitWords = isBoardPost
    ? {
        what: 'Files the post on the board, with its title, words and anything attached.',
        why: 'It opens on the feed, sorted by NEW. Anybody you tag with @ is told.',
        note: NOTE.others,
      }
    : {
        what: 'Files the words as a comment on what is picked under FILE UNDER.',
        why: "If nobody has said anything about it yet, its thread is opened on the board first.",
        note: NOTE.others,
      };

  return (
    <Frame
      title="NEW POST"
      onClose={onClose}
      maxWidth="max-w-2xl"
      // The submit key is in the window's foot, outside what scrolls, so it is in view whatever is open above it
      // (R1130-56). A long ERROR wraps beside it and never pushes it out.
      actions={
        <>
          {error !== null ? (
            <span className="min-w-0 break-words bg-bubble-pale px-1 text-label font-bold leading-normal text-ink-bar">ERROR: {error}</span>
          ) : status !== null ? (
            <span className="min-w-0 break-words text-label font-bold text-ink-quiet">OK: {status}</span>
          ) : null}
          <button type="submit" form={formId} disabled={busy} className={`${PLATE_MAIN} shrink-0`} {...explainFrom(submitWords)}>
            {busy ? '[ WORKING... ]' : submitLabel}
          </button>
        </>
      }
    >
        {/* An item's thread has its title already (`COMMENTS ON <item>`), so the field is only asked
            for on a post of the board's own. */}
        {isBoardPost ? (
          <>
            <label htmlFor={`${ids}new-post-title`} className="block text-label font-bold text-ink">
              TITLE:
            </label>
            <input
              id={`${ids}new-post-title`}
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1 w-full frame bg-paper p-2 font-mono text-prose text-ink outline-none focus:bg-sun-pale focus:outline-2 focus:outline-offset-1 focus:outline-dotted focus:outline-focus-ring max-sm:min-h-tap"
            />
          </>
        ) : null}

        <CommentComposer
          id={`${ids}new-post-body`}
          formId={formId}
          value={body}
          onChange={setBody}
          onSubmit={handleSubmit}
          submitLabel={submitLabel}
          placeholder={isBoardPost ? 'Write the post...' : 'Write the comment...'}
          author={forum.author}
          accounts={accounts}
          previewTags={previewTags}
          tags={tags}
          onTagsChange={setTags}
          track={subjectTrack ?? track}
          onTrackChange={subjectTrack === null ? setTrack : undefined}
          rows={4}
          underField={
            // Two folds, shut until pressed (R1130-56). Both keys share a line and both areas open under it, so
            // pressing one never moves either key. A shut key names what is chosen.
            <div className="mt-2">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  className={`${PLATE} max-w-full text-left`}
                  aria-expanded={filingOpen}
                  aria-controls={`${ids}new-post-filing`}
                  onClick={() => setFilingOpen((open) => !open)}
                  {...explain('Opens or shuts the list of places this can be filed.', 'The key names the one picked.')}
                >
                  [ FILE UNDER: {anchor.label} ]
                </button>
                {isBoardPost ? (
                  <button
                    type="button"
                    className={`${PLATE} max-w-full text-left`}
                    aria-expanded={pictureOpen}
                    aria-controls={`${ids}new-post-picture`}
                    onClick={() => setPictureOpen((open) => !open)}
                    {...explain('Opens or shuts the pictures this post can carry.', media === undefined ? 'A post needs none.' : 'The key names the one picked.')}
                  >
                    {media === undefined ? '[ + PICTURE ]' : `[ PICTURE: ${media.alt} ]`}
                  </button>
                ) : null}
              </div>
              {isBoardPost ? null : (
                // Filed onto an item the words are a comment on its one thread: what that thread holds already.
                <p className="mt-1 text-label font-bold text-ink-quiet">
                  {existingThread === undefined ? 'NEW THREAD' : countReplies(existingThread.comments.length)}
                </p>
              )}
              <div id={`${ids}new-post-filing`} hidden={!filingOpen} className="fold-body mt-2">
                <TreePicker
                  id={`${ids}new-post-target`}
                  groups={targetTree}
                  value={targetKey}
                  onChange={setTargetKey}
                  openInitially={[BOARD_TARGET.group]}
                />
              </div>
              {isBoardPost ? (
                <div id={`${ids}new-post-picture`} hidden={!pictureOpen} className="fold-body mt-2">
                  <PicturePicker id={`${ids}new-post-media`} value={mediaId} onChange={setMediaId} author={forum.author} heightClass="h-28" />
                </div>
              ) : null}
            </div>
          }
        />
    </Frame>
  );
}
