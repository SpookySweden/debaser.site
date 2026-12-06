'use client';

import { ACCENT_COLOUR, PLATE, PLATE_LARGE } from '../lib/ui/controls';
import { setKeysInPicture, useKeysInPicture } from '../lib/watch/keys-in-picture';
import { setAutoplayChoice, useAutoplayChoice } from '../lib/profile/use-profile-autoplay';
import { useOptionalAuth } from './AuthProvider';
import { useMusicPlayer } from './MusicPlayerProvider';
import PopoutWindow from './PopoutWindow';
import { explain } from '../lib/ui/explain';

/**
 * The player's options, one window for every way in.
 *
 * The profile screen opens this the first time there is a track to play; the player's
 * gear reopens it later. Everything here is the visitor's own choice and survives a reload:
 * the volume and "don't show again" in the player's store, PROFILE SONGS PLAY WHEN I VISIT in
 * the visitor's switch (`../lib/profile/use-profile-autoplay.ts`).
 */
export default function MusicOptionsPrompt({ onClose }: { onClose: () => void }) {
  const player = useMusicPlayer();
  const user = useOptionalAuth()?.user ?? null;
  const keysInPicture = useKeysInPicture(user?.id ?? null);
  const profileSongs = useAutoplayChoice();

  return (
    <PopoutWindow
      title="PLAYER OPTIONS"
      onClose={onClose}
      maxWidth="max-w-sm"
      // Empty on purpose: no title-bar tip (the title names it; SPEC-less-text.md).
      status=""
    >
      <div className="space-y-3 text-label font-bold text-ink">
        <label className="flex items-center gap-2">
          <span className="w-28 shrink-0">DEFAULT VOLUME</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(player.volume * 100)}
            onChange={(event) => player.setVolume(Number(event.target.value) / 100)}
            className="h-4 flex-1 cursor-pointer"
            style={{ accentColor: ACCENT_COLOUR }}
            aria-label="Default volume"
          />
          <span className="w-7 text-right">{Math.round(player.volume * 100)}</span>
        </label>

        {/* The visitor's own switch, the same one PREFERENCES and a profile's SONG block show (SPEC-profile-pages.md part 3;
            coordinator-1206, 2026-12-06: the gear's old AUTOPLAY PROFILES became it, one setting rather than two that disagree). */}
        <button
          type="button"
          onClick={() => setAutoplayChoice(!profileSongs)}
          aria-pressed={profileSongs}
          className={PLATE_LARGE}
          {...explain(profileSongs ? 'Stops profile songs playing by themselves when you visit a profile.' : 'Lets a profile\'s song start by itself when you visit, if its owner allows it too.', 'Only when the owner has PLAY MY SONG TO VISITORS on as well, and never over something you already have on.')}
          data-player-options-autoplay={profileSongs ? 'on' : 'off'}
        >
          {profileSongs ? '[ PROFILE SONGS PLAY WHEN I VISIT: ON ]' : '[ PROFILE SONGS PLAY WHEN I VISIT: OFF ]'}
        </button>

        {/* ROOMBARS (Luke, 2026-11-21): a room's playback keys also along the foot of its picture (`keys-in-picture.ts`). */}
        <button
          type="button"
          onClick={() => setKeysInPicture(!keysInPicture)}
          aria-pressed={keysInPicture}
          aria-label="Keys in the picture: play, skip, back, seek, sound, full screen and picture in picture also along the foot of a room's picture"
          title="Also along the foot of a room's picture"
          className={PLATE_LARGE}
          {...explain(keysInPicture ? 'Takes the playback keys off the foot of a room\'s picture.' : 'Puts the playback keys along the foot of a room\'s picture too.', 'Play, skip, back, seek, sound, full screen and picture in picture, where your eyes already are. Saved to your account.')}
          data-keys-in-picture-toggle={keysInPicture ? 'on' : 'off'}
        >
          {keysInPicture ? '[ KEYS IN THE PICTURE: ON ]' : '[ KEYS IN THE PICTURE: OFF ]'}
        </button>

        <div className="flex flex-wrap items-center gap-2 border-t border-ink pt-2">
          <button
            type="button"
            onClick={() => {
              player.dismissPrompt();
              onClose();
            }}
            className={PLATE}
            {...explain('Closes this and stops it opening by itself again.', 'The same options stay under OPTIONS on the music bar.')}
          >
            [ DON&apos;T SHOW AGAIN ]
          </button>
        </div>
      </div>
    </PopoutWindow>
  );
}
