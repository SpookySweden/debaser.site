'use client';

import { useMemo, useState } from 'react';
import type { Playlist } from '../lib/audio/library';
import { pressDownload } from '../lib/downloads/download-press';
import type { PlaylistAgain } from '../lib/downloads/download-log';
import { exportSongs, zipParts } from '../lib/playlists/export';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { webTrackNow } from '../lib/web/web-track-lookup';
import { useMusicPlayer } from './MusicPlayerProvider';

/**
 * DOWNLOAD on a playlist (SPEC-downloads-playlists.md decision 7, "A choice of both (Recommended)", build 7), a key on
 * each row of PLAYLISTS for a signed-in reader. `[ DOWNLOAD ]` unfolds:
 * - `[ PLAYLIST FILE ]`: an `.m3u8` naming each song and its address, made here at once (a player such as VLC opens it);
 * - `[ AS TEXT ]`: the same as a plain list to read (its own key: a browser asks before a second file from one press);
 * - `[ ZIP OF THE SONGS ]`: SERVER fetches each song's sound, one at a time, into a zip with the list beside them and
 *   MISSING.txt for any it couldn't get; this row and DOWNLOADS say `ZIPPING SONG 3 OF 12`, then the browser saves it.
 *   A list longer than 50 songs is zipped in parts (`[ ZIP SONGS 1-50 ]`, `[ ZIP SONGS 51-100 ]`...).
 * Each press puts a line in DOWNLOADS, with FETCH AGAIN.
 */
export default function PlaylistDownload({ list, userId }: { list: Playlist; userId: string }) {
  const player = useMusicPlayer();
  const [open, setOpen] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const byId = useMemo(() => new Map(player.queue.map((track) => [track.id, track])), [player.queue]);
  const songs = useMemo(() => exportSongs(list, (id) => byId.get(id) ?? webTrackNow(id) ?? undefined), [list, byId]);
  const parts = zipParts(songs.length);

  async function press(form: PlaylistAgain['form'], part?: { from: number; to: number }) {
    const title = form === 'zip' && parts.length > 1 && part ? `${list.name} (SONGS ${part.from}-${part.to})` : list.name;
    const again = { platform: 'youtube' as const, externalId: list.id, kind: 'audio' as const, title, choice: 'audio' as const, playlist: { name: list.name, form, songs, ...(part ? { part } : {}) } };
    if (form === 'zip') {
      setZipping(true);
      setSaid('STARTING THE ZIP…');
    }
    try {
      const outcome = await pressDownload(again, userId, undefined, (words) => setSaid(words));
      setSaid(outcome.state === 'sent' ? 'SENT TO YOUR BROWSER ✓' : `FAILED: ${outcome.words}`);
    } finally {
      if (form === 'zip') setZipping(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={open ? PLATE_PRESSED : PLATE}
        aria-expanded={open}
        aria-label={`Download ${list.name}`}
        disabled={list.items.length === 0}
        onClick={() => setOpen(!open)}
        data-playlist-download
        {...explain(open ? 'Folds the download choices shut.' : 'Shows the ways to download this playlist: its playlist file, or a zip of its songs.', 'Each one also shows in DOWNLOADS (Ctrl+J).')}
      >
        [ DOWNLOAD ]
      </button>
      {open ? (
        <div className="flex w-full flex-wrap items-center gap-2" data-playlist-download-choices>
          <button
            type="button"
            className={PLATE}
            disabled={songs.length === 0}
            onClick={() => void press('m3u8')}
            data-playlist-file
            {...explain('Saves this playlist as an .m3u8 file: each song by name with its address.', 'A player such as VLC opens it as the list; it is made at once, nothing is fetched.')}
          >
            [ PLAYLIST FILE ]
          </button>
          <button
            type="button"
            className={PLATE}
            disabled={songs.length === 0}
            onClick={() => void press('txt')}
            data-playlist-text
            {...explain('Saves this playlist as a plain text list: each song by name with its address.', 'To read, print or paste somewhere else.')}
          >
            [ AS TEXT ]
          </button>
          {parts.map((part) => (
            <button
              key={part.from}
              type="button"
              className={PLATE}
              disabled={zipping || songs.length === 0}
              onClick={() => void press('zip', part)}
              data-playlist-zip={`${part.from}-${part.to}`}
              {...explain(
                parts.length > 1 ? `The server fetches songs ${part.from} to ${part.to}, one at a time, and your browser saves them as one zip.` : 'The server fetches each song, one at a time, and your browser saves them as one zip.',
                'With the playlist file inside, and MISSING.txt naming any song it could not get. Up to 50 songs a zip; it stops if you close the page.',
              )}
            >
              {parts.length > 1 ? `[ ZIP SONGS ${part.from}-${part.to} ]` : '[ ZIP OF THE SONGS ]'}
            </button>
          ))}
          {said === null ? null : (
            <p className="w-full text-label font-bold text-ink" role="status" data-playlist-download-said>
              {said}
            </p>
          )}
        </div>
      ) : null}
    </>
  );
}
