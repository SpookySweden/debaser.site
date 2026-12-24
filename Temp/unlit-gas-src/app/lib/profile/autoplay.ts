import { heardStep, listenThreshold } from '../audio/listens';
import type { PlayNote } from '../history/types';

/*
 * The profile song plays by itself (SPEC-profile-pages.md part 3; Luke, 2026-12-05: "Owner off, visitor on (Recommended)").
 * Kept pure: the profile window asks `decideAutoplay`, the player asks the rest, and Temp/check-profile-autoplay.cjs runs them.
 *
 * The rules: it plays only when the owner's PLAY MY SONG TO VISITORS and the viewer's PLAY PROFILE SONGS WHEN I VISIT are both
 * on and a song is filed; never on your own profile; never over something the viewer chose (the SONG key glows PLAY THEIR SONG);
 * one autoplayed song replaces another from profile to profile; leaving stops it unless the viewer touched it; a tab nobody has
 * pressed waits (PRESS ANYWHERE TO HEAR). It plays as a single and is never put in the viewer's queue.
 *
 * Counting (the SPEC's recommended option, accepted by the coordinator 2026-12-06): an autoplayed song is not a listen, not
 * HISTORY, not FOR YOU and not RADI-OH until the viewer touches it or it plays to its end.
 */

/** The viewer's switch, following the account as `profileAutoplay` in `../settings/settings-bus.ts`; a guest's browser keeps its own. */
export const AUTOPLAY_CHOICE_KEY = 'debaser.profile.autoplay.v1';

/** On unless the viewer turned it off: missing or anything else is on (the viewer's default, part 3). */
export function autoplayChoiceFrom(stored: string | null): boolean {
  return stored !== 'off';
}

export function autoplayChoiceValue(on: boolean): string {
  return on ? 'on' : 'off';
}

/** Where the player kept the gear's old [ AUTOPLAY PROFILES ] switch (`playByDefault`), before the viewer's switch existed. */
export const OLD_PLAYER_SETTINGS_KEY = 'debaser.audio.player.v1';

/**
 * The gear's old switch carried over (coordinator-1206, 2026-12-06: the gear key became the viewer's switch): a browser that
 * had pressed AUTOPLAY PROFILES: ON keeps ON, written down so no later default can flip it. Its OFF was also its default, so
 * it can't be told from never pressed: that takes the viewer's default (on). `null`: nothing to carry.
 */
export function carriedChoice(stored: string | null, oldPlayerSettings: string | null): string | null {
  if (stored !== null || oldPlayerSettings === null) return null;
  try {
    const old = JSON.parse(oldPlayerSettings) as { playByDefault?: unknown } | null;
    return old !== null && typeof old === 'object' && old.playByDefault === true ? autoplayChoiceValue(true) : null;
  } catch {
    return null;
  }
}

/** The browser's word on sound for this tab (`../watch/sound-gate.ts`): `unknown` until asked. */
export type SoundWord = 'open' | 'waiting' | 'unknown';

export type AutoplayAsk = {
  /** The owner's PLAY MY SONG TO VISITORS (`profiles.song_autoplay`). */
  ownerAllows: boolean;
  /** The viewer's PLAY PROFILE SONGS WHEN I VISIT. */
  viewerAllows: boolean;
  /** The song this profile shows, or null for none. */
  songSrc: string | null;
  ownProfile: boolean;
  /** The bar is sounding something the viewer chose: a song, a queue, a room, a follow. */
  chosenPlaying: boolean;
  /** The song that started by itself and has not been touched since, or null. */
  autoplayedSrc: string | null;
  sound: SoundWord;
};

/**
 * What the profile window does now:
 * `play` start this profile's song (replacing an autoplayed one); `keep` it is already the one on; `wait` no press yet, the SONG
 * block says PRESS ANYWHERE TO HEAR; `glow` the viewer's own choice is on, the key reads PLAY THEIR SONG; `stop` an autoplayed song
 * from before is on and this profile plays nothing by itself; `nothing` as today.
 */
export type AutoplayStep = 'play' | 'keep' | 'wait' | 'glow' | 'stop' | 'nothing';

/** Both ends on, a song filed, and not your own profile. */
export function autoplayAllowed(ask: Pick<AutoplayAsk, 'ownerAllows' | 'viewerAllows' | 'songSrc' | 'ownProfile'>): boolean {
  return ask.ownerAllows && ask.viewerAllows && ask.songSrc !== null && !ask.ownProfile;
}

export function decideAutoplay(ask: AutoplayAsk): AutoplayStep {
  const allowed = autoplayAllowed(ask);
  if (ask.autoplayedSrc !== null) {
    if (!allowed) return 'stop';
    if (ask.autoplayedSrc === ask.songSrc) return 'keep';
    return ask.sound === 'open' ? 'play' : 'stop';
  }
  if (!allowed) return 'nothing';
  if (ask.chosenPlaying) return 'glow';
  return ask.sound === 'open' ? 'play' : 'wait';
}

/** Leaving the profile: a song still untouched since it started by itself stops; a touched one is the viewer's and plays on. */
export function stepOnLeave(autoplayedSrc: string | null): 'stop' | 'nothing' {
  return autoplayedSrc === null ? 'nothing' : 'stop';
}

/* --- the player's side ---------------------------------------------------------------------------------------- */

/**
 * Whether the bar tells your own room what it is on (the room files it, and HISTORY notes it from there). Not inside a live room,
 * never a song handed over (`assign`), and never a song still untouched since it started by itself.
 */
export function tellsOwnRoom(now: {
  playing: boolean;
  held: boolean;
  src: string | null;
  inLiveRoom: boolean;
  handedSrc: string | null;
  autoplayedSrc: string | null;
}): boolean {
  if (!now.playing || now.held || now.src === null || now.inLiveRoom) return false;
  if (now.handedSrc !== null && now.handedSrc === now.src) return false;
  return now.autoplayedSrc !== now.src;
}

/** Whether RADI-OH's grid is written for what plays: not while it is an untouched autoplayed song. */
export function remembersPlay(src: string, autoplayedSrc: string | null): boolean {
  return src !== autoplayedSrc;
}

/** The last visit's track to keep: an untouched autoplayed song is never kept as the viewer's own. */
export function keptSrc(src: string | null, autoplayedSrc: string | null, stored: string | null): string | null {
  if (src === null || src === autoplayedSrc) return stored;
  return src;
}

/** Ending: an untouched autoplayed song stops at its end (and counts); the bar never walks on into the viewer's queue for it. */
export function stopsAtEnd(src: string | null, autoplayedSrc: string | null): boolean {
  return src !== null && src === autoplayedSrc;
}

/**
 * The listen log's ears (SPEC-vanity.md step 3), moved out of the player so the counting rule can be run: a play is a listen once
 * `listenThreshold` seconds of it were really heard (forward ticks only, muted ticks not). An untouched autoplayed song that
 * reaches the mark is held: it becomes a listen if the viewer touches it while it is on, or when it plays to its end; never if it
 * is stopped untouched.
 */
export type ListenCounter = {
  /** A clock tick of the element. */
  time: (src: string | null, now: number, duration: number, muted: boolean, autoplayed: boolean) => void;
  /** The element reached its end. */
  ended: (autoplayed: boolean) => void;
  /** The viewer touched the song on: a held listen of it is one now. */
  touched: (src: string) => void;
};

/** Why a listen was recorded: heard 30 s as the viewer's own, touched after being held, or an untouched autoplayed song's end. */
export type ListenWhy = 'heard' | 'touched' | 'ended';

export function createListenCounter(record: (src: string, why: ListenWhy) => void): ListenCounter {
  let src: string | null = null;
  let heard = 0;
  let last = 0;
  let logged = false;
  let held = false;

  const restart = () => {
    heard = 0;
    logged = false;
    held = false;
  };

  return {
    time(loaded, now, duration, muted, autoplayed) {
      if (loaded !== src) {
        src = loaded;
        restart();
        last = now;
        return;
      }
      // Back to the very start without a new file (stop then play, the same song picked again, a seek to 0:00): a new play.
      if (now < last && now < 1) restart();
      if (!muted) heard += heardStep(last, now);
      last = now;
      if (!logged && src !== null && heard >= listenThreshold(duration)) {
        logged = true;
        if (autoplayed) held = true;
        else record(src, 'heard');
      }
    },
    ended(autoplayed) {
      // Played to its end: an untouched autoplayed song that was really heard counts now, once.
      if (autoplayed && src !== null && heard > 0 && (!logged || held)) record(src, 'ended');
      restart();
      last = 0;
    },
    touched(touchedSrc) {
      if (held && src === touchedSrc) {
        held = false;
        record(touchedSrc, 'touched');
      }
    },
  };
}

/** HISTORY's line for an untouched autoplayed song that played to its end (a touched one is noted through your room). */
export function autoplayEndNote(
  track: { src: string; title: string; credit?: string },
  from: { where?: string; href?: string } | null,
  lengthSeconds: number | null,
): PlayNote {
  const where = from?.where ?? '';
  const name = /^THE PROFILE OF (.+)$/.exec(where);
  return {
    kind: 'song',
    ref: track.src,
    title: track.title,
    maker: track.credit ?? '',
    how: 'profile',
    whereLabel: where,
    whereHref: from?.href ?? null,
    addedBy: null,
    addedByName: name === null ? '' : name[1],
    lengthSeconds: lengthSeconds !== null && Number.isFinite(lengthSeconds) ? lengthSeconds : null,
  };
}
