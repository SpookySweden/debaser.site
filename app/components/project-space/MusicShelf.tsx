'use client';

import { useState } from 'react';
import { formatClock } from '../../lib/audio/format';
import type { AudioTrack } from '../../lib/audio/tracks';
import { SOUND_ACCEPT, soundLength, soundRefusal } from '../../lib/project-space/files';
import { LIMITS, SONG_KINDS, type SongKind } from '../../lib/project-space/rules';
import type { ProjectItem, ProjectRepository } from '../../lib/project-space/types';
import { FIELD, PLATE, PLATE_MAIN, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import ChooseFileKey from '../ChooseFileKey';
import ConfirmKey from '../ConfirmKey';
import { useMusicPlayer } from '../MusicPlayerProvider';
import { faultWords, useShelfItems } from './use-project-space';

const LABEL = 'block text-label font-bold text-ink';
const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';

const lengthWords = (seconds: number | null) => (seconds === null ? '--:--' : formatClock(seconds));

type SongFormProps = {
  initial: { title: string; kind: SongKind };
  /** Only a new song is given its sound; it is never swapped afterwards. */
  needsSound: boolean;
  submit: string;
  onSubmit: (title: string, kind: SongKind, sound: File | null) => Promise<void>;
  onCancel: () => void;
};

function SongForm({ initial, needsSound, submit, onSubmit, onCancel }: SongFormProps) {
  const [title, setTitle] = useState(initial.title);
  const [kind, setKind] = useState<SongKind>(initial.kind);
  const [sound, setSound] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = title.trim() !== '' && (!needsSound || sound !== null);

  function choose(file: File): void {
    const why = soundRefusal(file);
    setError(why);
    setSound(why === null ? file : null);
    // The file's own name is a fair first title.
    if (why === null && title.trim() === '') setTitle(file.name.replace(/\.[^.]*$/, '').slice(0, LIMITS.title));
  }

  async function send(): Promise<void> {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(title, kind, sound);
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE SONG WAS NOT KEPT.'));
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-2 p-3"
      data-song-form=""
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      {needsSound ? (
        <div className="flex flex-wrap items-center gap-2">
          <span {...explain('Picks a sound file from this computer.', 'MP3, M4A, OGG, WAV or FLAC, up to 20 MB.')}>
            <ChooseFileKey id="project-song-file" accept={SOUND_ACCEPT} label="Choose a sound file" onChoose={choose} />
          </span>
          <span className="text-label font-bold text-ink">{sound === null ? 'NO SOUND CHOSEN.' : sound.name}</span>
        </div>
      ) : null}
      <label className={LABEL}>
        TITLE
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={LIMITS.title} className={FIELD} autoComplete="off" />
      </label>
      <fieldset>
        <legend className={LABEL}>WHAT IT IS</legend>
        <div className="flex flex-wrap gap-1">
          {SONG_KINDS.map((one) => (
            <button key={one} type="button" aria-pressed={kind === one} onClick={() => setKind(one)} className={kind === one ? PLATE_PRESSED : PLATE} {...explain(`Files this song as ${one === 'SCORE' ? 'part of the score' : 'a rough mix'}.`)}>
              [ {one} ]
            </button>
          ))}
        </div>
      </fieldset>
      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || !ready} className={PLATE_MAIN} {...explain('Keeps this song on the shelf.', 'Everyone who can see the project can hear it.')}>
          {busy ? '[ ONE MOMENT... ]' : `[ ${submit} ]`}
        </button>
        <button type="button" onClick={onCancel} className={PLATE} {...explain('Puts this box away without keeping anything.', 'What you chose is dropped.')}>
          [ CANCEL ]
        </button>
      </div>
    </form>
  );
}

type MusicShelfProps = { repository: ProjectRepository; projectId: string; projectName: string; canEdit: boolean; onChanged: () => void };

/** A project's MUSIC: the score and rough mixes, played by the site's own music bar. */
export default function MusicShelf({ repository, projectId, projectName, canEdit, onChanged }: MusicShelfProps) {
  const { items, error, setError, changed } = useShelfItems(repository, projectId, 'music', onChanged);
  const player = useMusicPlayer();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const songs = (items ?? []).filter((item): item is ProjectItem & { file: string } => item.file !== null);

  /** The bar's own shape of a song. Its id starts `project:`, which keeps it out of everything public (`project-song.ts`). */
  const track = (item: ProjectItem & { file: string }): AudioTrack => ({
    id: `project:${item.id}`,
    title: item.title,
    credit: projectName,
    kind: item.body,
    src: repository.pictureUrl(item.file),
    length: lengthWords(item.seconds),
    tags: [],
    folderPath: null,
    shelf: 'bucket',
  });

  /** Plays this song and then the ones under it. */
  function press(at: number): void {
    const wanted = track(songs[at]);
    if (player.track?.src === wanted.src) player.toggle();
    else player.playList(songs.slice(at).map(track));
  }

  async function add(title: string, kind: SongKind, sound: File): Promise<void> {
    const seconds = await soundLength(sound);
    const file = await repository.fileSound(projectId, sound);
    await repository.addItem(projectId, 'music', { title, body: kind, url: '', sound: { file, seconds, bytes: sound.size } });
    setAdding(false);
    changed();
  }

  async function remove(item: ProjectItem): Promise<void> {
    try {
      await repository.removeItem(item.id);
      changed();
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE SONG WAS NOT REMOVED.'));
    }
  }

  return (
    <div className="space-y-4">
      {canEdit ? (
        adding ? (
          <SongForm initial={{ title: '', kind: 'SCORE' }} needsSound submit="ADD SONG" onCancel={() => setAdding(false)} onSubmit={(title, kind, sound) => add(title, kind, sound as File)} />
        ) : (
          <button type="button" className={PLATE_MAIN} onClick={() => setAdding(true)} {...explain('Opens a box to add a song.', 'It goes to the end of the list.')}>
            [ + ADD A SONG ]
          </button>
        )
      ) : null}

      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      {items !== null && songs.length === 0 ? <p className="p-3 text-label font-bold text-ink">NOTHING YET.</p> : null}

      <ul>
        {songs.map((item, at) => {
          const playing = player.playing && player.track?.src === repository.pictureUrl(item.file);
          return (
            <li key={item.id} data-song="" className="rule-pixel p-2">
              {editing === item.id ? (
                <SongForm
                  initial={{ title: item.title, kind: item.body === 'ROUGH MIX' ? 'ROUGH MIX' : 'SCORE' }}
                  needsSound={false}
                  submit="SAVE"
                  onCancel={() => setEditing(null)}
                  onSubmit={async (title, kind) => {
                    await repository.updateItem(item.id, { title, body: kind, url: '' });
                    setEditing(null);
                    changed();
                  }}
                />
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" className={PLATE} onClick={() => press(at)} aria-label={`${playing ? 'PAUSE' : 'PLAY'}: ${item.title}`} {...explain(playing ? 'Pauses this song where it is.' : 'Plays this song in the music bar, then the ones under it.', 'It keeps playing as you move round the site.')}>
                    {playing ? '[ ❚❚ ]' : '[ ▶ ]'}
                  </button>
                  <span className="min-w-0 flex-1 break-words text-prose font-bold text-ink" data-song-title="">{item.title}</span>
                  <span className="border border-ink-plate px-1 text-label font-bold">{item.body}</span>
                  <span className="text-label font-bold text-ink">{lengthWords(item.seconds)}</span>
                  {canEdit ? (
                    <span className="flex items-center gap-2">
                      <button type="button" className={PLATE} onClick={() => setEditing(item.id)} {...explain('Opens this song to change its title or what it is.')}>
                        [ EDIT ]
                      </button>
                      <ConfirmKey label="[ REMOVE ]" question="[ REMOVE IT? ]" onConfirm={() => void remove(item)} className={PLATE} what="Takes this song off the shelf, after asking once more." askingWhat="Removes the song and its file for good." />
                    </span>
                  ) : null}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
