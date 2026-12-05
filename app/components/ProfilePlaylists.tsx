'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Playlist } from '../lib/audio/library';
import { getMusicRepository } from '../lib/audio/repository';
import { openImport } from '../lib/playlists/import-window';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { useAuth } from './AuthProvider';
import { useMusicLibrary } from './MusicLibraryProvider';
import PlaylistDownload from './PlaylistDownload';
import QueuePlaylists from './QueuePlaylists';

/**
 * PLAYLISTS on a profile, beside LETTERS (SPEC-downloads-playlists.md part 1, card R1201-42; Luke, 2026-12-01: "in your
 * profile near letters, add a store for playlists"; decision 4: "Private or public each (Recommended)").
 *
 * The rows are the QUEUE window's PLAYLISTS list itself, so the profile and the window can never disagree: each
 * playlist by name with what is in it, `[ ▶ PLAY ]` (your queue becomes it, asking first if something is waiting) and
 * `[ + QUEUE ]`, and the name opens it to its songs.
 * - The owner sees all of theirs, each with a PRIVATE / PUBLIC switch (every playlist starts PRIVATE).
 * - Anyone else sees only the owner's PUBLIC ones, read-only, and no shelf at all when there are none. The database's
 *   read rule is the lock; this only asks for the public ones.
 * The owner also has `[ IMPORT A PLAYLIST ]` (part 3: the IMPORT window), and `[ RE-PICK ]` on a playlist that was
 * imported, which opens it in the IMPORT window again. Every signed-in reader has `[ DOWNLOAD ]` on each row it sees
 * (build 7, `PlaylistDownload.tsx`): its playlist file, or a zip of its songs.
 */
export default function ProfilePlaylists({ userId, owner }: { userId: string; owner: boolean }) {
  const { user } = useAuth();
  const library = useMusicLibrary();
  const repository = useMemo(() => getMusicRepository(), []);
  // Kept with whose they are, so moving from one profile to another never shows the last person's lists on the next.
  const [read, setRead] = useState<{ ownerId: string; lists: Playlist[] } | null>(null);
  const theirs = read !== null && read.ownerId === userId ? read.lists : null;
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (owner) return;
    let live = true;
    void repository.listPublicPlaylists(userId).then((answer) => {
      if (live) setRead({ ownerId: userId, lists: answer.items });
    });
    return () => {
      live = false;
    };
  }, [owner, repository, userId]);

  if (!owner && (theirs === null || theirs.length === 0)) return null;

  async function flip(list: Playlist) {
    if (user === null) return;
    setBusy(list.id);
    setProblem(null);
    try {
      await repository.setPlaylistPublic({ ownerId: user.id, playlistId: list.id, isPublic: list.isPublic !== true });
      library.reload();
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : 'IT COULD NOT BE CHANGED.');
    } finally {
      setBusy(null);
    }
  }

  const switchKey = (list: Playlist) => {
    const isPublic = list.isPublic === true;
    const imported = list.items.some((item) => item.from !== undefined);
    return (
      <>
      {imported ? (
        <button
          type="button"
          className={PLATE}
          onClick={() => openImport(list.id)}
          aria-label={`Re-pick the songs of ${list.name}`}
          data-playlist-repick
          {...explain('Opens this imported playlist in the IMPORT window, to pick other versions, reorder or add songs.', 'SAVE PLAYLIST there writes the changes back to it.')}
        >
          [ RE-PICK ]
        </button>
      ) : null}
      <button
        type="button"
        className={isPublic ? PLATE_PRESSED : PLATE}
        aria-pressed={isPublic}
        aria-label={isPublic ? `${list.name} is public: make it private` : `${list.name} is private: make it public`}
        disabled={busy !== null}
        onClick={() => void flip(list)}
        data-playlist-public={isPublic ? 'public' : 'private'}
        {...explain(
          isPublic ? 'PUBLIC: anyone who opens your profile sees this playlist and can play it. Press to make it private.' : 'PRIVATE: only you see this playlist. Press to make it public on your profile.',
          'Only you can change it, or what is in it.',
        )}
      >
        {isPublic ? '[ PUBLIC ]' : '[ PRIVATE ]'}
      </button>
      {user === null ? null : <PlaylistDownload list={list} userId={user.id} />}
      </>
    );
  };
  // A visitor signed in may download a public playlist too (downloads are for signed-in members: decision 1).
  const visitorKeys = user === null ? undefined : (list: Playlist) => <PlaylistDownload list={list} userId={user.id} />;

  return (
    <section aria-labelledby="profile-playlists" className="mt-4" data-profile-playlists={owner ? 'owner' : 'visitor'}>
      <div className="title-line text-accent-ink">
        <h2 id="profile-playlists">PLAYLISTS</h2>
      </div>
      {owner ? (
        <div className="flex justify-end px-2 py-1">
          <button
            type="button"
            className={PLATE}
            onClick={() => openImport()}
            data-playlists-import
            {...explain('Opens the IMPORT window: bring in a playlist from YouTube, a Spotify CSV, an .m3u or a list of songs.', 'Each song is looked for here, and you choose which version goes in.')}
          >
            [ IMPORT A PLAYLIST ]
          </button>
        </div>
      ) : null}
      {problem === null ? null : (
        <p className="px-2 py-1 text-label font-bold text-ink" role="status" data-playlists-problem>
          {problem}
        </p>
      )}
      {owner ? <QueuePlaylists rowKeys={switchKey} /> : <QueuePlaylists lists={theirs ?? []} rowKeys={visitorKeys} />}
    </section>
  );
}
