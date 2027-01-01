'use client';

import { useState } from 'react';
import { formatClock } from '../lib/audio/format';
import { postedTrackAsAudio } from '../lib/audio/forum-tracks';
import { normaliseAudioTags } from '../lib/audio/tags';
import type { ForumTrack } from '../lib/forum/types';
import { offDisc } from '../lib/disc/address';
import { armPlayContext } from '../lib/history/plays';
import { PLATE } from '../lib/ui/controls';
import AudioTagPill from './AudioTagPill';
import { useMusicPlayer } from './MusicPlayerProvider';
import { useMusicLibrary } from './MusicLibraryProvider';
import { BarredTitle, SongMenuKey, SongMenuPanel } from './SongMenu';
import { explain } from '../lib/ui/explain';

type InlineTrackPlayerProps = {
  track: ForumTrack;
  /** Whoever posted it: the artist line the widget prints. */
  poster: string;
  /** `POST` / `REPLY` - what the file was filed with. */
  origin?: string;
  /** Tighter spacing, for a track under a reply. */
  compact?: boolean;
};

/**
 * The MP3 that came with a post.
 *
 * One display and one button: what it is, who filed it, its tags, and the way to
 * hear it. The sound comes out of the site's own player - the bar at the bottom of
 * the window - rather than an `<audio>` element of its own, so pressing play here
 * is the same act as pressing play on the shelf, and the track keeps going when
 * the reader walks to another thread (see ./MusicPlayerProvider.tsx).
 *
 * The display is the player's own shape: green on black, inset into the grey plate
 * the site's windows are made of. That is deliberate - a track in a thread should
 * look like the thing playing at the bottom of the window, because it is.
 */
export default function InlineTrackPlayer({ track, poster, origin, compact = false }: InlineTrackPlayerProps) {
  const player = useMusicPlayer();
  const current = player.track?.src === track.src;
  const playing = current && player.playing;
  const tags = normaliseAudioTags(track.tags ?? []);
  /** The running time: the player's own when this is what is playing, else what was filed. */
  const [menuOpen, setMenuOpen] = useState(false);
  const barred = useMusicLibrary().barredSrcs.has(track.src);
  const length = current && Number.isFinite(player.duration) ? formatClock(player.duration) : (track.length ?? '--:--');

  function press() {
    // Already the track on the display: the button is a pause. Otherwise it hands
    // the file to the player, which queues it if the shelf does not hold it.
    if (current) {
      player.toggle();
      return;
    }

    // HISTORY (SPEC-history.md): this play is filed FROM A POST BY whoever posted it, with the thread to go back to.
    armPlayContext({ how: 'post', addedByName: poster, whereLabel: origin ?? 'POST', whereHref: `${offDisc(window.location.pathname)}${window.location.search}` });
    player.play(postedTrackAsAudio(track, poster));
  }

  return (
    <div className={`${compact ? 'p-1' : 'p-1.25'}`}>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={press}
          className={PLATE}
          title={playing ? `Pause ${track.title}` : `Play ${track.title}`}
          {...explain(playing ? 'Pauses this track where it is.' : 'Plays this track in the music bar.', 'It keeps playing as you move round the site.')}
        >
          {playing ? '[ ❚❚ ]' : '[ ▶ ]'}
        </button>

        <span className="min-w-0 flex-1 frame bg-hardware px-2 py-0.5">
          <span className={`block truncate font-bold text-acid ${compact ? 'text-label' : 'text-key'}`}>
            {barred ? <BarredTitle>{track.title}</BarredTitle> : track.title}
          </span>
          {/* The byline sits on the `bg-hardware` screen above, which is Black in *both* themes - so it
              takes the bar ink rather than a field ink: `text-ena-deep` was Nigrosine on Black (1.18:1)
              and became Black on Black in the dark theme. Pure White is 21:1 either way. */}
          <span className="block truncate text-label text-ink-bar">
            {poster}
            {track.credit.length === 0 || track.credit === poster ? '' : ` :: ${track.credit}`}
            {origin === undefined ? '' : ` :: ${origin}`}
            {` :: ${length}`}
            {playing ? ` :: ${formatClock(player.elapsed)}` : ''}
          </span>
        </span>

        {/* The song settings panel (`./SongMenu.tsx`), the same one every song row carries. */}
        <SongMenuKey open={menuOpen} onToggle={() => setMenuOpen((open) => !open)} title={track.title} />
      </div>

      {menuOpen ? <SongMenuPanel track={postedTrackAsAudio(track, poster)} onClose={() => setMenuOpen(false)} /> : null}

      {tags.length === 0 ? null : (
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {tags.map((tag) => (
            <AudioTagPill key={tag} tag={tag} compact />
          ))}
        </div>
      )}
    </div>
  );
}
