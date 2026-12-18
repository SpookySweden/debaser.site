'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { sharedAudioContext } from '../../lib/audio/shared-audio';
import { backdropMeters, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { loudness } from '../../lib/backdrops/starfieldplus/music';
import { SkySound as Sound } from '../../lib/backdrops/starfieldplus/skysound';
import { SpaceSound } from '../../lib/backdrops/starfieldplus/spacesound';
import { backdropValues, subscribeToBackdropScenes } from '../../lib/backdrops/store';
import { backdropState, subscribeToBackdrop } from '../../lib/ui/backdrop-slot';
import { everPressed } from '../../lib/watch/sound-gate';

/** A reading older than this (the sky not drawing: covered, paused, gone) is silence (ms; the meters come every 500). */
const STALE = 1500;
/** How often the sound is set from the latest reading (ms). */
const TICK = 250;
/**
 * Left of the sky sound while music plays. LUKE'S QUESTION 4 (not yet answered), on its recommended answer "Sky sound dips
 * under the music"; his other answer, "Both at their own volumes", is 1.
 */
const UNDER_MUSIC = 0.35;
/** Nothing heard for this long and the nodes are stopped, not only hushed (ms). */
const QUIET_STOP = 600;

/**
 * SPACE SOUND (LIVING SKY; Luke, 2026-12-13: "Separate knob, off (Recommended)"): the same page side also plays `spacesound.ts`
 * from the space readings (`space-wash`, `space-hiss`, `space-shimmer`) while the SPACE SOUND knob is above 0, on its own
 * knob: with it at 0 nothing here makes a sound in space, whatever SKY SOUND is.
 *
 * SKY SOUND's page side (R1205-18): plays `skysound.ts` from the readings a galaxy's meters carry, while the background in
 * front has a SKY SOUND knob above 0. Only CYCLICAL OMEGA does (2026-12-06: STARFIELDPLUS is frozen; its galaxies have
 * `features.skySound` and its def the knob); every other background costs nothing here. No sound engine is made, nor any
 * node, until there is a fresh reading AND the page has been pressed (the site's rule); the tab hidden or the readings stale
 * stops every node; nothing heard (out of the air) hushes everything at once and stops the nodes 0.6 s on. No picture: with
 * its knob up, a hidden mark says what it is doing, for the drive (`data-sky-sound`: off, hidden, quiet, waiting, playing;
 * `data-sky-sound-level`, the output's loudness; `data-sky-sound-nodes`: none (never made), running or stopped).
 */
export default function SkySound() {
  const id: string = useSyncExternalStore(subscribeToBackdrop, backdropState, backdropState).id;
  const knob = useSyncExternalStore(
    subscribeToBackdropScenes,
    () => Number(backdropValues(id)?.skysound) || 0,
    () => 0,
  );
  const space = useSyncExternalStore(
    subscribeToBackdropScenes,
    () => Number(backdropValues(id)?.spacesound) || 0,
    () => 0,
  );
  const meters = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters);
  const mark = useRef<HTMLSpanElement | null>(null);
  const latest = useRef({ meters, at: 0 });
  useEffect(() => {
    latest.current = { meters, at: performance.now() };
  }, [meters]);

  useEffect(() => {
    // Made only when first needed: a fresh reading and a press (nothing for a background that never hears).
    let context: AudioContext | null = null;
    let sound: Sound | null = null;
    let air: SpaceSound | null = null;
    const nodesOf = () => {
      if (sound === null && air === null) return 'none';
      return (sound?.running ?? false) || (sound?.rolling ?? 0) > 0 || (air?.running ?? false) ? 'running' : 'stopped';
    };
    const say = (state: string, level = 0) => {
      const el = mark.current;
      if (el === null) return;
      el.dataset.skySound = state;
      el.dataset.skySoundLevel = level.toFixed(3);
      el.dataset.skySoundNodes = nodesOf();
    };
    if (knob <= 0 && space <= 0) {
      say('off');
      return;
    }
    // A press is the only thing that may wake the engine (a browser keeps it asleep until then).
    const pressed = () => {
      if (context !== null && context.state !== 'running') void context.resume();
    };
    window.addEventListener('pointerdown', pressed, true);
    window.addEventListener('keydown', pressed, true);
    let flashes: number | null = null;
    let quietSince = 0;
    let spaceQuietSince = 0;
    const tick = () => {
      const now = performance.now();
      const { meters: readings, at } = latest.current;
      const read = (key: string) => readings.find((meter) => meter.id === key)?.value;
      const wind = (read('sky-wind') ?? 0) / 100;
      const storm = (read('sky-storm') ?? 0) / 100;
      const count = read('sky-flashes');
      const close = (read('sky-close') ?? 0) / 100;
      // Each voice has its own knob, and its readings only come while its knob is up.
      const fresh = knob > 0 && count !== undefined && now - at < STALE;
      const spaceFresh = space > 0 && read('space-hiss') !== undefined && now - at < STALE;
      if (document.hidden || (!fresh && !spaceFresh)) {
        sound?.stop(true);
        air?.stop();
        flashes = null;
        say(document.hidden ? 'hidden' : 'quiet');
        return;
      }
      if (!everPressed()) {
        flashes = count ?? null;
        say('waiting');
        return;
      }
      if (context === null) {
        context = sharedAudioContext();
        if (context === null) {
          say('off');
          return;
        }
      }
      if (context.state !== 'running') {
        void context.resume();
        sound?.stop(true);
        air?.stop();
        flashes = count ?? null;
        say('waiting');
        return;
      }
      const duck = loudness.current() === null ? 1 : UNDER_MUSIC;
      let level = 0;
      let playing = false;
      if (fresh) {
        sound ??= new Sound(context);
        const volume = knob / 100;
        // New flashes since the last reading roll thunder (the first reading after a start is where counting begins).
        if (flashes !== null && count > flashes) {
          for (let n = 0; n < Math.min(3, count - flashes); n += 1) sound.thunder(Math.max(0.3, storm), close, volume * duck);
        }
        flashes = count;
        const heard = wind > 0 || storm > 0;
        if (heard) {
          quietSince = now;
          sound.set({ wind, storm }, volume, duck);
        } else {
          // Nothing heard: left the air (or its weather went off). Everything, thunder still rolling too, fades at once, and the
          // nodes stop soon after (Luke's queue line: it "stops on leaving the sky").
          sound.hush();
          if ((sound.running || sound.rolling > 0) && now - quietSince > QUIET_STOP) sound.stop(true);
        }
        playing = heard;
        level = sound.level();
      } else {
        // Its readings are gone (its knob off, or the room changed): a wind or storm still sounding stops with them.
        sound?.stop(true);
      }
      if (spaceFresh) {
        // SPACE SOUND (Luke, 2026-12-13: "Separate knob, off (Recommended)"): space from the gas where you are, on its own knob.
        air ??= new SpaceSound(context);
        const levels = { wash: (read('space-wash') ?? 0) / 100, hiss: (read('space-hiss') ?? 0) / 100, shimmer: (read('space-shimmer') ?? 0) / 100 };
        if (levels.wash > 0 || levels.hiss > 0 || levels.shimmer > 0) {
          spaceQuietSince = now;
          air.set(levels, space / 100, duck);
          playing = true;
        } else {
          // Down in a planet's air the sky hears it instead: space goes quiet at once, and its nodes stop soon after.
          air.hush();
          if (air.running && now - spaceQuietSince > QUIET_STOP) air.stop();
        }
        level = Math.max(level, air.level());
      } else {
        air?.stop();
      }
      say(playing ? 'playing' : 'quiet', level);
    };
    const timer = window.setInterval(tick, TICK);
    const hide = () => tick();
    document.addEventListener('visibilitychange', hide);
    tick();
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pointerdown', pressed, true);
      window.removeEventListener('keydown', pressed, true);
      sound?.close();
      air?.close();
      say('off');
    };
  }, [knob, space]);

  // Both knobs at 0 (every background but OMEGA, and the server): nothing at all, not even the mark.
  return knob > 0 || space > 0 ? <span ref={mark} hidden data-sky-sound="off" data-sky-sound-level="0.000" data-sky-sound-nodes="none" /> : null;
}
