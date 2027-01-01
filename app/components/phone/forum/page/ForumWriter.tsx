'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { needName } from '../../../../lib/door/need-name';
import { mentionsIn } from '../../../../lib/forum/mentions';
import { nameAndWords } from '../../../../lib/forum/one-page';
import { NEW_POST, useDraft } from '../../../../lib/forum/phone-drafts';
import { accountOf } from '../../../../lib/forum/read-state';
import type { ForumComment, ForumPreview, ForumThread, ForumTrack } from '../../../../lib/forum/types';
import { useCatalogue } from '../../../../lib/media/catalogue';
import { uploadMedia } from '../../../../lib/media/upload';
import { postUse, previewOf, recordUses, replyUse } from '../../../../lib/media/uses';
import type { MediaItem } from '../../../../lib/media/types';
import { BOARD_TARGET } from '../../../../lib/forum/anchors';
import { useAuth } from '../../../AuthProvider';
import { useComms } from '../../../CommsProvider';
import { useForum } from '../../../ForumProvider';
import MentionPicker from '../../../MentionPicker';
import { useNotifications } from '../../../NotificationsProvider';
import PicturePicker from '../../../PicturePicker';
import TagChooser from '../../../TagChooser';
import TrackControl from '../../../TrackControl';
import { changeVisit } from './visit';

/** A picture from a phone is often ten megabytes: this wide is as sharp as the site ever shows it. */
const WIDEST = 2000;

async function smaller(file: File): Promise<File> {
  // What moves would stand still once redrawn.
  if (file.type === 'image/gif') return file;
  const bitmap = await createImageBitmap(file);
  const by = Math.min(1, WIDEST / Math.max(bitmap.width, bitmap.height));
  if (by === 1 && file.size < 1500000) return file;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * by);
  canvas.height = Math.round(bitmap.height * by);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.86));
  return blob === null ? file : new File([blob], file.name.replace(/\.\w+$/, '.jpg'), { type: 'image/jpeg' });
}

type Picked = { file: File; shown: string };

/**
 * Where one writes: an answer under a post, or a new post (no `thread`). A line that grows; its words are kept at every letter. The
 * picture comes straight from the phone; what is wanted more rarely (a song, tags, a picture the site has) lies under MORE.
 */
export default function ForumWriter({ thread, to, onDropTo, onSent }: { thread?: ForumThread; /** The answer this one answers, if it isn't the post. */ to?: ForumComment; onDropTo?: () => void; onSent?: (threadId: string) => void }) {
  const forum = useForum();
  const router = useRouter();
  const { status } = useAuth();
  const { accounts } = useComms();
  const notifications = useNotifications();
  const catalogue = useCatalogue();
  const place = thread?.id ?? NEW_POST;
  const [words, setWords] = useDraft(accountOf(forum.author), place);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [mediaId, setMediaId] = useState('');
  const [track, setTrack] = useState<ForumTrack | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const chooser = useRef<HTMLInputElement>(null);
  const shown = picked?.shown;
  useEffect(() => (shown === undefined ? undefined : () => URL.revokeObjectURL(shown)), [shown]);

  const named = status === 'signed-in';
  const ready = words.trim().length > 1;
  const label = thread === undefined ? 'A new post. The first line is its name.' : to !== undefined ? `Answer ${to.author.displayName}` : thread.comments.length === 0 ? `Be the first to answer ${thread.author.displayName}` : 'Write an answer';

  async function picture(): Promise<MediaItem | undefined> {
    if (picked === null || forum.author.id === null) return catalogue.items.find((each) => each.id === mediaId);
    const title = (thread === undefined ? nameAndWords(words).title : thread.title).slice(0, 120);
    const filed = await uploadMedia({ kind: 'image', file: await smaller(picked.file), title, uploader: { id: forum.author.id, displayName: forum.author.displayName } });
    if (!filed.ok) throw new Error(filed.error);
    return filed.item;
  }

  async function send() {
    const body = words.trim();
    if (!(await needName(thread === undefined ? 'POST' : 'ANSWER', { named, go: router.push }))) return;
    setBusy(true);
    setSaid(null);
    try {
      const item = await picture();
      const media: ForumPreview | undefined = item === undefined ? undefined : previewOf(item);
      const carried = { userTags: tags, media, ...(track === null ? {} : { track }) };
      const used = { mediaId: item?.id ?? '', preview: media, ...(track === null ? {} : { track }) };
      const items = item === undefined || catalogue.items.includes(item) ? catalogue.items : [...catalogue.items, item];
      let home: ForumThread;
      if (thread === undefined) {
        home = await forum.createThread({ ...nameAndWords(body), anchor: BOARD_TARGET.anchor, ...carried });
        recordUses(items, postUse(home, forum.author.id), used);
        changeVisit((now) => ({ sentPosts: [home, ...now.sentPosts] }));
      } else {
        const filed = await forum.addComment({ body, threadId: thread.id, parentId: to?.id, ...carried });
        home = thread;
        recordUses(items, replyUse(filed.comment, thread, forum.author.id), used);
        changeVisit((now) => ({ sentAnswers: [...now.sentAnswers, filed.comment] }));
      }
      setWords('');
      setPicked(null);
      setMediaId('');
      setTrack(null);
      setTags([]);
      onDropTo?.();
      onSent?.(home.id);
      // After it stands: whoever is named in it, and whoever it answers, is told.
      await notifications.notifyTagged({ threadId: home.id, threadTitle: home.title, body, mentions: mentionsIn(body, accounts), ...(thread === undefined ? {} : { autoTagId: (to ?? thread).author.id }) });
    } catch (caught) {
      setSaid(`NOT SENT. YOUR WORDS ARE KEPT. ${caught instanceof Error ? caught.message : ''}`.trim());
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="fp-writer"
      data-ready={ready || picked !== null || undefined}
      onSubmit={(event) => {
        event.preventDefault();
        if (ready && !busy) void send();
      }}
    >
      {to !== undefined ? (
        <button type="button" className="fp-word" onClick={onDropTo} data-explain="Answers the whole post instead of this one person.">
          TO {to.author.displayName} ×
        </button>
      ) : null}
      <div className="fp-field" data-words={`${words} `}>
        <textarea rows={thread === undefined ? 4 : 1} value={words} placeholder={label} aria-label={label} onChange={(event) => setWords(event.target.value)} data-fp-field={place} />
      </div>
      {shown !== undefined ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="fp-picked" src={shown} alt="The picture you added" />
      ) : null}
      {said !== null ? (
        <p role="status" className="fp-small">
          {said}
        </p>
      ) : null}
      {!named && status !== 'loading' && ready ? <p className="fp-small">SENDING ASKS FOR A NAME FIRST. YOUR WORDS ARE KEPT.</p> : null}
      <div className="fp-writer-keys">
        {named ? (
          <button type="button" className="fp-word" onClick={() => (picked === null ? chooser.current?.click() : setPicked(null))} data-explain="Adds one picture from this phone, or takes it off again.">
            {picked === null ? 'PICTURE' : 'NO PICTURE'}
          </button>
        ) : (
          <span />
        )}
        <button type="submit" className="fp-send" disabled={!ready || busy} data-explain="Sends what is written here. Everybody can read it.">
          {busy ? 'SENDING' : 'SEND'}
        </button>
      </div>
      {named ? (
        <details className="fp-more">
          <summary className="fp-word">MORE: A SONG, TAGS</summary>
          <TagChooser id={`fp-tags-${place}`} value={tags} onChange={setTags} options={forum.tagVocabulary} />
          <MentionPicker id={`fp-names-${place}`} accounts={accounts} body={words} onChange={setWords} autoTag={thread === undefined ? null : (to ?? thread).author} />
          <TrackControl id={`fp-track-${place}`} value={track} onChange={setTrack} author={forum.author} />
          {picked === null ? <PicturePicker id={`fp-media-${place}`} value={mediaId} onChange={setMediaId} author={forum.author} /> : null}
        </details>
      ) : null}
      <input
        ref={chooser}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file !== undefined) setPicked({ file, shown: URL.createObjectURL(file) });
        }}
      />
    </form>
  );
}
