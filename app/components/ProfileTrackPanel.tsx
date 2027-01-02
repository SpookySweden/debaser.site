'use client';

import { profileContext } from '../lib/audio/track-context';
import { elementAsTrack } from '../lib/audio/profile-track';
import type { ProfileElement } from '../lib/profile/elements';
import type { PublicProfile } from '../lib/profile/types';
import { PLATE, PLATE_LINK, PLATE_MAIN, PLATE_MEDIUM, PLATE_PRESSED } from '../lib/ui/controls';
import { setAutoplayChoice, type ProfileAutoplay } from '../lib/profile/use-profile-autoplay';
import AppleSongLink from './AppleSongLink';
import { useMusicPlayer } from './MusicPlayerProvider';
import { explain } from '../lib/ui/explain';

type ProfileTrackPanelProps = {
  profile: PublicProfile;
  /** The version on screen, or nothing while the account has filed none. */
  element: ProfileElement | undefined;
  owner: boolean;
  /** The song playing by itself (SPEC-profile-pages.md part 3): the glow, the wait for a press, the viewer's switch. */
  autoplay?: ProfileAutoplay;
};

/**
 * The account's track, beside the picture.
 *
 * The readout and the transport, and nothing else - no comment button either, because the
 * thread underneath this panel carries the way in (`comment`, on its own caption line), and
 * one way in to one thing is enough. What is left is what a player is: what is playing, and
 * the two buttons that drive it.
 *
 * Playing hands the track to the site's player - one player serves every page - so the
 * song keeps going while the reader walks away from the profile.
 */
export default function ProfileTrackPanel({ profile, element, owner, autoplay }: ProfileTrackPanelProps) {
  const player = useMusicPlayer();
  const playing = element !== undefined && player.track?.src === element.src && player.playing;
  const glow = !playing && autoplay?.glow === true;

  return (
    <div className="p-2">
      {/* No version tag beside the caption: `M1` is the store's name for it, not the reader's. */}
      <p className="text-label font-bold text-ink">{owner ? 'your track' : 'their track'}</p>

      {/* The readout, in the player's own colours: it is the same shelf, one track over. */}
      <div className="mt-1 frame bg-hardware px-2 py-1">
        <p className="truncate text-key font-bold text-acid">
          {element === undefined ? 'NONE YET' : element.title}
        </p>
        {/* On the Black readout, so the bar ink: the quiet ink is Nigrosine here, 1.18:1 on Black.
            The credit only: an empty slot is the one line above. */}
        {element === undefined ? null : (
          <p className="mt-1 truncate text-label text-ink-bar">{element.credit}</p>
        )}
      </div>

      {element === undefined ? null : (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              playing
                ? player.toggle()
                : player.play(elementAsTrack(profile, element), {
                    origin: 'profile',
                    href: `/profile/${encodeURIComponent(profile.userId)}`,
                    where: `THE PROFILE OF ${profile.displayName.toUpperCase()}`,
                    context: profileContext(profile.displayName),
                  })
            }
            className={glow ? PLATE_MAIN : PLATE_MEDIUM}
            data-profile-song-key={glow ? 'glow' : playing ? 'pause' : 'play'}
            {...explain(
              playing ? 'Pauses this track where it is.' : glow ? 'Plays their song in your music player, in place of what you have on.' : 'Plays this profile track in your music player.',
              glow ? 'It would have started by itself, but you already had something playing.' : 'It keeps playing as you move round the site.',
            )}
          >
            {playing ? '[ ❚❚ PAUSE ]' : glow ? '[ ▶ PLAY THEIR SONG ]' : '[ ▶ PLAY ]'}
          </button>
          <AppleSongLink src={element.src} title={element.title} className={PLATE_LINK} />
        </div>
      )}

      {/* The browser holds the sound until this tab is pressed (sound-gate.ts): any press starts the song. */}
      {element !== undefined && autoplay?.waiting === true ? (
        <p className="mt-1 text-label font-bold text-ink" data-profile-song-waiting>
          PRESS ANYWHERE TO HEAR
        </p>
      ) : null}

      {/* The viewer's PLAY PROFILE SONGS WHEN I VISIT, here and in PREFERENCES. Not on your own profile, where nothing plays by itself. */}
      {owner || autoplay === undefined ? null : (
        <div className="mt-1">
          <button
            type="button"
            onClick={() => setAutoplayChoice(!autoplay.viewerOn)}
            className={autoplay.viewerOn ? PLATE_PRESSED : PLATE}
            aria-pressed={autoplay.viewerOn}
            data-profile-autoplay-key={autoplay.viewerOn ? 'on' : 'off'}
            {...explain(
              autoplay.viewerOn ? 'Stops profile songs playing by themselves when you visit.' : 'Lets profile songs play by themselves when you visit.',
              'A song plays by itself only when its owner allows it too, and never over something you already have on. PREFERENCES has the same switch.',
            )}
          >
            {autoplay.viewerOn ? '[ SONGS PLAY WHEN I VISIT ]' : '[ SONGS WAIT FOR ME ]'}
          </button>
        </div>
      )}
    </div>
  );
}
