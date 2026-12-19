'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { floatingClock, floatingState, orderFloating, subscribeToFloating, subscribeToFloatingClock, takesOrders } from '../lib/ui/floating-player';
import { closePersonalScreen, personalScreenServerState, personalScreenState, subscribeToPersonalScreen } from '../lib/ui/personal-screen';
import { playInMainRoom } from '../lib/watch/main-room-play';
import { formatMediaTime } from '../lib/watch/rules';
import DockWindow from './DockWindow';
import PlayerBox, { PipKey } from './PlayerBox';
import { SpeakerKey } from './StreamBarKeys';

/**
 * THE PERSONAL SCREEN (SPEC-player-bars.md, step 5; Luke, 2026-12-17: "the personal bar can also play videos which if clicked on a small icon in
 * the personal bar, you can see the video too in a unique window with settings that make sense here, such as to add to room, annotate, etc
 * interacting with the rest of the sites functions").
 *
 * A window like the others (drags, resizes, remembers its place: `DockWindow`). The video is the site's one video layer, never a copy:
 * the window draws a `PlayerBox` with the playing entry's id, which takes the layer over from the small box on the personal bar (the layer
 * keeps the older boxes and gives the video back to the newest when it shuts: `floating-player.ts`, `covered`), so opening and closing
 * never reload it. Along its foot: play, 10 s back and forward, the time line, the sound, FULL and PIP, and ADD TO ROOM. A key the player cannot
 * use is not shown (a frame that takes no orders has no play or seek). ANNOTATE is not here: it waits for its database change.
 */

const WINDOW = { size: { w: 720, h: 520 }, min: { w: 420, h: 320 } };
const noClock = () => null;

export default function PersonalScreen() {
  const state = useSyncExternalStore(subscribeToPersonalScreen, personalScreenState, personalScreenServerState);
  if (!state.open) return null;
  return (
    <DockWindow title="PERSONAL SCREEN" onClose={closePersonalScreen} id="personal-screen" defaultSize={WINDOW.size} minSize={WINDOW.min} status="YOUR OWN VIDEO">
      <PersonalScreenInside />
    </DockWindow>
  );
}

/** The window's inside, on its own for a render check (server rendering always sees the window shut). */
export function PersonalScreenInside() {
  const personalEntry = () => (floatingState().entry?.bar === 'personal' ? floatingState().entry : null);
  const entry = useSyncExternalStore(subscribeToFloating, personalEntry, personalEntry);
  const clock = useSyncExternalStore(subscribeToFloatingClock, floatingClock, noClock);
  const [said, setSaid] = useState<string | null>(null);
  const play = entry?.play ?? 0;
  // What was asked of the sound belongs to the play it was asked in: a new play starts with the video's own.
  const [soundSet, setSoundAsked] = useState<{ play: number; volume: number; muted: boolean } | null>(null);
  const soundAsked = soundSet !== null && soundSet.play === play ? soundSet : null;

  const paused = clock?.paused ?? true;
  const seconds = clock?.seconds ?? 0;
  const length = clock?.duration ?? Number.NaN;
  const duration = Number.isFinite(length) && length > 0 ? length : 0;
  const volume = soundAsked?.volume ?? clock?.volume ?? 1;
  const muted = soundAsked?.muted ?? clock?.muted ?? false;
  useEffect(() => {
    if (soundAsked !== null) orderFloating({ volume: soundAsked.volume, muted: soundAsked.muted });
  }, [soundAsked]);

  const addToRoom = useCallback(() => {
    if (entry === null || entry.room === undefined) return;
    const result = playInMainRoom(entry.room, entry.title, Math.floor(seconds));
    setSaid(result === 'room' ? 'IN YOUR ROOM NOW, FROM THE SAME SECOND.' : result === 'ask' ? 'YOU ARE IN SOMEBODY ELSE\'S ROOM: ANSWER ITS QUESTION FIRST.' : 'YOUR ROOM IS NOT READY YET. TRY AGAIN.');
  }, [entry, seconds]);

  if (entry === null) {
    return (
      <p className="p-2 text-label text-ink" data-personal-screen-empty>
        NOTHING IS PLAYING ON YOUR PERSONAL BAR. CARRY A VIDEO ONTO THE BAR, OR PRESS ITS TO BAR KEY, AND IT PLAYS HERE.
      </p>
    );
  }
  const orders = takesOrders(entry);
  return (
    <section aria-label="Your personal screen" className="flex flex-col gap-2 p-1" data-personal-screen>
      <PlayerBox id={entry.id} title={entry.title} className="aspect-video w-full bg-ink-plate" />
      <p className="truncate text-label font-bold text-ink" data-personal-screen-title>
        {entry.title}
      </p>
      <div className="flex flex-wrap items-center gap-1" data-personal-screen-keys>
        {orders ? (
          <>
            <button type="button" className={PLATE} onClick={() => orderFloating(paused ? 'play' : 'pause')} aria-label={paused ? 'Play' : 'Pause'} data-personal-screen-play {...explain(paused ? 'Plays the video from where it is.' : 'Pauses the video where it is.', 'The same video that is on the personal bar.')}>
              {paused ? '[ ▶ ]' : '[ ❚❚ ]'}
            </button>
            <button type="button" className={PLATE} onClick={() => orderFloating({ seek: Math.max(0, seconds - 10) })} aria-label="Back 10 seconds" data-personal-screen-back {...explain('Goes back ten seconds.', 'Where the player says how far it has got.')}>
              [ -10 ]
            </button>
            <button type="button" className={PLATE} onClick={() => orderFloating({ seek: Math.min(duration > 0 ? duration : seconds + 10, seconds + 10) })} aria-label="Forward 10 seconds" data-personal-screen-forward {...explain('Goes forward ten seconds.', 'Where the player says how far it has got.')}>
              [ +10 ]
            </button>
            {duration > 0 ? (
              <input type="range" aria-label="Seek" min={0} max={duration} step={0.1} value={Math.min(seconds, duration)} onChange={(event) => orderFloating({ seek: Number(event.target.value) })} className="min-w-24 flex-1" data-personal-screen-seek />
            ) : (
              <span className="min-w-24 flex-1" />
            )}
            <span className="shrink-0 tabular-nums text-label text-ink" data-personal-screen-clock={seconds.toFixed(1)}>
              {formatMediaTime(seconds)} / {duration > 0 ? formatMediaTime(duration) : '--:--'}
            </span>
            <SpeakerKey muted={muted} volume={volume} onMuted={(next) => setSoundAsked({ play, volume, muted: next })} onVolume={(next) => setSoundAsked({ play, volume: next, muted })} />
          </>
        ) : (
          <p className="text-label text-ink-quiet" data-personal-screen-own-controls>
            THIS PLAYER HAS ITS OWN CONTROLS: USE THEM IN THE PICTURE.
          </p>
        )}
        <PipKey id={entry.id} title={entry.title} />
        {entry.room !== undefined ? (
          <button type="button" className={PLATE} onClick={addToRoom} data-personal-screen-add-to-room {...explain('Puts this video on in your room, from the second it is at.', 'It plays in your room from then on; this window and the bar keep it too.')}>
            [ ADD TO ROOM ]
          </button>
        ) : null}
      </div>
      {said !== null ? (
        <p role="status" className="text-label text-ink" data-personal-screen-said>
          {said}
        </p>
      ) : null}
    </section>
  );
}
