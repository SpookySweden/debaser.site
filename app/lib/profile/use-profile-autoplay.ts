'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useMusicPlayer } from '../../components/MusicPlayerProvider';
import { isFollowing } from '../audio/follow';
import { isAppleSound } from '../audio/apple-song';
import { elementAsTrack } from '../audio/profile-track';
import { profileContext } from '../audio/track-context';
import { noteSettingChanged, subscribeToAccountSettings } from '../settings/settings-bus';
import { askForSound, soundAllowed, soundWaiting, subscribeSoundGate } from '../watch/sound-gate';
import { AUTOPLAY_CHOICE_KEY, OLD_PLAYER_SETTINGS_KEY, autoplayChoiceFrom, autoplayChoiceValue, carriedChoice, decideAutoplay, stepOnLeave, type SoundWord } from './autoplay';
import type { ProfileElement } from './elements';
import type { PublicProfile } from './types';

/*
 * The profile song plays by itself, on the profile window's side (SPEC-profile-pages.md part 3): the viewer's switch, the
 * browser's word on sound, and `decideAutoplay` run on open, on the next profile, on the switch turned off and on leaving.
 * The rules themselves are `./autoplay.ts`; the player keeps the song out of the viewer's queue and counts (`playProfileSong`).
 */

// ---- the viewer's switch: PLAY PROFILE SONGS WHEN I VISIT ------------------------------------------------------------

const listeners = new Set<() => void>();
/** The choice for this visit only, when this browser's storage can't be written. */
let held: string | null = null;

function storedChoice(): string | null {
  try {
    return window.localStorage.getItem(AUTOPLAY_CHOICE_KEY) ?? held;
  } catch {
    return held;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const stop = subscribeToAccountSettings(listener);
  const fromTab = (event: StorageEvent) => {
    if (event.key === AUTOPLAY_CHOICE_KEY) listener();
  };
  window.addEventListener('storage', fromTab);
  return () => {
    listeners.delete(listener);
    stop();
    window.removeEventListener('storage', fromTab);
  };
}

/** The gear's old AUTOPLAY PROFILES: ON, written down as the viewer's switch once per page (`carriedChoice`). */
let carried = false;
function carryOldChoice(): void {
  if (carried) return;
  carried = true;
  try {
    const value = carriedChoice(window.localStorage.getItem(AUTOPLAY_CHOICE_KEY), window.localStorage.getItem(OLD_PLAYER_SETTINGS_KEY));
    if (value === null) return;
    window.localStorage.setItem(AUTOPLAY_CHOICE_KEY, value);
  } catch {
    return;
  }
  for (const listener of listeners) listener();
}

/** On unless the viewer turned it off (a guest's browser keeps its own). On for the server, which has no storage. */
export function useAutoplayChoice(): boolean {
  useEffect(() => carryOldChoice(), []);
  return autoplayChoiceFrom(useSyncExternalStore(subscribe, storedChoice, () => null));
}

export function setAutoplayChoice(on: boolean): void {
  const value = autoplayChoiceValue(on);
  try {
    window.localStorage.setItem(AUTOPLAY_CHOICE_KEY, value);
    held = null;
  } catch {
    held = value;
  }
  noteSettingChanged('profileAutoplay');
  for (const listener of listeners) listener();
}

// ---- the browser's word on sound ---------------------------------------------------------------------------------

function soundWord(): SoundWord {
  return soundAllowed() ? 'open' : soundWaiting() ? 'waiting' : 'unknown';
}

// ---- the window's side ---------------------------------------------------------------------------------------------

/** How many profile windows show each song now: a window that closes leaves the song alone while another still shows it. */
const showing = new Map<string, number>();

export type ProfileAutoplay = {
  /** Something the viewer chose is on: the SONG key glows and reads PLAY THEIR SONG. */
  glow: boolean;
  /** The tab has had no press yet: the SONG block says PRESS ANYWHERE TO HEAR. */
  waiting: boolean;
  /** This profile's song is on because it started by itself and is untouched. */
  autoplayed: boolean;
  /** The viewer's switch, for the SONG block's small key. */
  viewerOn: boolean;
};

export function useProfileAutoplay(profile: PublicProfile | null, song: ProfileElement | undefined, owner: boolean): ProfileAutoplay {
  const player = useMusicPlayer();
  const viewerOn = useAutoplayChoice();
  const sound = useSyncExternalStore(subscribeSoundGate, soundWord, () => 'unknown' as SoundWord);
  useEffect(() => askForSound(), []);

  const songSrc = profile !== null && song !== undefined ? song.src : null;
  const marked = player.autoplayedSrc;
  const step = decideAutoplay({
    ownerAllows: profile?.songAutoplay === true,
    viewerAllows: viewerOn,
    // (Half a minute from Apple plays at a touch only.)
    songSrc: songSrc !== null && isAppleSound(songSrc) ? null : songSrc,
    ownProfile: owner,
    chosenPlaying: (player.playing && marked === null) || player.room !== null || isFollowing(),
    autoplayedSrc: marked,
    sound,
  });

  // One start per profile shown: a song the viewer paused or stopped is not started again by itself, and a visit that opened
  // over the viewer's own song (the glow) never starts it.
  const started = useRef<string | null>(null);
  const latest = useRef(player);
  useEffect(() => {
    latest.current = player;
  });

  useEffect(() => {
    if (songSrc === null) return;
    showing.set(songSrc, (showing.get(songSrc) ?? 0) + 1);
    return () => {
      const left = (showing.get(songSrc) ?? 1) - 1;
      if (left > 0) showing.set(songSrc, left);
      else showing.delete(songSrc);
    };
  }, [songSrc]);

  useEffect(() => {
    if (step === 'stop') {
      // A window still reading its profile has nothing to say yet: the window it replaced stops its own song on leaving.
      if (profile !== null) player.stopAutoplayed();
      return;
    }
    if ((step !== 'play' && step !== 'glow') || profile === null || song === undefined) return;
    const key = `${profile.userId} ${song.src}`;
    if (started.current === key) return;
    started.current = key;
    // A visit that opened over the viewer's own song only glows: pausing theirs later does not start this one.
    if (step === 'glow') return;
    player.playProfileSong(elementAsTrack(profile, song), {
      origin: 'profile',
      href: `/profile/${encodeURIComponent(profile.userId)}`,
      where: `THE PROFILE OF ${profile.displayName.toUpperCase()}`,
      context: profileContext(profile.displayName),
    });
    // Only a change of step (or of the song) acts: the player itself changes on every tick of the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, songSrc, profile?.userId]);

  // Leaving the profile: a song still untouched since it started by itself stops; a touched one plays on. A moment later,
  // not at once: when the next page is a profile whose song takes over, its window starts that song in the same commit (the
  // mark moves on), and `stopAutoplayed(src)` then leaves it alone; stopping first would lose what the bar held before. A
  // window opened again on the same profile shows the same song by then (`showing`): it plays on.
  useEffect(
    () => () => {
      const now = latest.current;
      const src = now.autoplayedSrc;
      if (stepOnLeave(src) !== 'stop' || src === null) return;
      window.setTimeout(() => {
        if ((showing.get(src) ?? 0) === 0) now.stopAutoplayed(src);
      }, 0);
    },
    [],
  );

  const trackOn = songSrc !== null && player.track?.src === songSrc && player.playing;
  return {
    glow: step === 'glow' && !trackOn,
    waiting: step === 'wait',
    autoplayed: songSrc !== null && marked === songSrc,
    viewerOn,
  };
}
