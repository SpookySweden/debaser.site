'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { PLATE, PLATE_LINK } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { floatingClock, floatingState, orderFloating, SPEEDS, subscribeToFloating, subscribeToFloatingClock, takesOrders, takesSpeed, type FloatingEntry } from '../lib/ui/floating-player';
import { closePersonalScreen, personalScreenServerState, personalScreenState, subscribeToPersonalScreen } from '../lib/ui/personal-screen';
import { playInMainRoom } from '../lib/watch/main-room-play';
import { formatMediaTime } from '../lib/watch/rules';
import AddToPlaylistKey from './AddToPlaylistKey';
import DockWindow from './DockWindow';
import NewPostForm from './NewPostForm';
import PlayerBox, { PipKey } from './PlayerBox';
import { useQueueHalf } from './QueueHalf';
import SplitKey from './SplitKey';
import StageKey from './StageKey';
import { SpeakerKey } from './StreamBarKeys';
import { LetterPlaylistKey } from './WebRowKeys';

/**
 * THE PERSONAL SCREEN (SPEC-player-bars.md, step 5; Luke, 2026-12-17: "the personal bar can also play videos which if clicked on a small icon in
 * the personal bar, you can see the video too in a unique window with settings that make sense here, such as to add to room, annotate, etc
 * interacting with the rest of the sites functions").
 *
 * A window like the others (drags, resizes, remembers its place: `DockWindow`). The video is the site's one video layer, never a copy:
 * the window draws a `PlayerBox` with the playing entry's id, which takes the layer over from the small box on the personal bar (the layer
 * keeps the older boxes and gives the video back to the newest when it shuts: `floating-player.ts`, `covered`), so opening and closing
 * never reload it. Along its foot: play, 10 s back and forward, the time line, the sound, speed, BKG, FULL and PIP. Under them the site's
 * own keys for a thing: ADD TO ROOM, + QUEUE (your own queue only), + LETTER / + PLAYLIST, DISCUSS, DETAILS, SOURCE. A key the video or its
 * player cannot use is not shown. There is no like key: the site has likes for songs only. ANNOTATE waits for its database change.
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

const personalEntry = () => (floatingState().entry?.bar === 'personal' ? floatingState().entry : null);

/** The window's inside, on its own for a render check (server rendering always sees the window shut). */
export function PersonalScreenInside() {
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
  const rate = clock?.rate ?? 1;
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
    <section aria-label="Your personal screen" className="flex h-full flex-col gap-1 p-1" data-personal-screen>
      {/* The picture takes what the keys leave, so the window stays tidy down to its smallest size. */}
      <PlayerBox id={entry.id} title={entry.title} className="min-h-16 w-full flex-1 bg-ink-plate" />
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
            {takesSpeed(entry) ? <SpeedKey rate={rate} /> : null}
          </>
        ) : (
          <p className="text-label text-ink-quiet" data-personal-screen-own-controls>
            THIS PLAYER HAS ITS OWN CONTROLS: USE THEM IN THE PICTURE.
          </p>
        )}
        {/* The three that are about how big it is shown wrap together, never one alone on a line. */}
        <span className="flex items-center gap-1">
          {entry.shape === 'video' ? <StageKey row /> : null}
          <PipKey id={entry.id} title={entry.title} />
        </span>
      </div>
      {/* The site's own keys for a thing (SPEC-player-bars.md, "The personal video window"): each drawn by its own component. */}
      <div className="flex flex-wrap items-center gap-1" data-personal-screen-thing-keys>
        {entry.room !== undefined ? (
          <button type="button" className={PLATE} onClick={addToRoom} data-personal-screen-add-to-room {...explain('Puts this video on in your room, from the second it is at.', 'It plays in your room from then on; this window and the bar keep it too.')}>
            [ ADD TO ROOM ]
          </button>
        ) : null}
        <ThingKeys key={entry.play} entry={entry} seconds={seconds} />
      </div>
      {said !== null ? (
        <p role="status" className="text-label text-ink" data-personal-screen-said>
          {said}
        </p>
      ) : null}
    </section>
  );
}

function SpeedKey({ rate }: { rate: number }) {
  const at = SPEEDS.findIndex((speed) => speed === rate);
  const next = SPEEDS[(at + 1) % SPEEDS.length];
  return (
    <button type="button" className={PLATE} onClick={() => orderFloating({ rate: next })} aria-label={`Speed ${rate}x: press for ${next}x`} data-personal-screen-speed={rate} {...explain(`Plays at ${next} times normal speed.`, 'Press again to go round the speeds, back to normal.')}>
      [ {rate}× ]
    </button>
  );
}

/** A MEDIA result's id behind a queue-able link, where the entry carries one: what a letter files a link video under. */
const webRefOf = (entry: FloatingEntry) => entry.room?.webRef;

/** The address a video is at, for SOURCE and DISCUSS: its own page for a link, the file it plays for one of ours. Never a `blob:` or `data:` copy. */
function addressOf(entry: FloatingEntry): string | null {
  const from = (entry.details as { from?: unknown } | undefined)?.from;
  const url = entry.room?.link?.url ?? (typeof from === 'string' ? from : entry.player.kind === 'file' ? entry.player.src : null);
  if (url === null) return null;
  return /^https?:\/\//.test(url) || (url.startsWith('/') && !url.startsWith('//')) ? url : null;
}

/** + QUEUE, + LETTER / + PLAYLIST, DISCUSS, DETAILS and SOURCE. Keyed by the PLAY it is about, so nothing said of one video stays for the next. */
function ThingKeys({ entry, seconds }: { entry: FloatingEntry; seconds: number }) {
  const [post, setPost] = useState<{ title: string; body: string } | null>(null);
  const queue = useQueueHalf({ bar: null, room: entry.room, playId: entry.id, title: entry.title, ownOnly: true });
  const fileId = entry.room?.mediaItemId;
  const webRef = webRefOf(entry);
  const address = addressOf(entry);
  const playlist = address === null ? null : { title: entry.title, link: entry.room?.link ?? { url: address, kind: 'file' as const, title: entry.title } };
  const letter = fileId !== undefined ? { kind: 'file' as const, ref: fileId, title: entry.title } : webRef !== undefined ? { kind: 'web' as const, ref: webRef, title: entry.title } : null;

  const discuss = () => {
    const at = formatMediaTime(Math.floor(seconds));
    const link = address === null ? '' : `\n${new URL(address, window.location.origin).href}`;
    setPost({ title: `${entry.title} at ${at}`.slice(0, 120), body: `At ${at} in "${entry.title}".${link}` });
  };

  return (
    <>
      {queue === null ? null : <SplitKey label={`Queue "${entry.title}"`} first={{ ...queue, after: undefined }} second={null} />}
      {entry.room === undefined ? null : letter !== null ? <LetterPlaylistKey letter={letter} playlist={playlist} apart /> : playlist === null ? null : <AddToPlaylistKey thing={playlist} label="[ + PLAYLIST ]" />}
      <button type="button" className={PLATE} onClick={discuss} aria-haspopup="dialog" data-personal-screen-discuss {...explain('Starts a forum post about this video, with the second it is at filled in.', 'Add your words and post it to the board.')}>
        [ DISCUSS ]
      </button>
      {fileId === undefined ? null : (
        <Link href={`/files?item=${encodeURIComponent(fileId)}`} className={PLATE} data-personal-screen-details {...explain('Opens this file\'s own row on FILES: its size and kind, who filed it and where it is used.', 'The video stays here and plays on.')}>
          [ DETAILS ]
        </Link>
      )}
      {address === null ? null : (
        <a href={address} target="_blank" rel="noreferrer" className={PLATE_LINK} data-personal-screen-source aria-label={`Source of "${entry.title}" (new tab)`} {...explain('Opens where this video comes from, in a new tab.', 'Its own page, or the file itself for one kept on this site.')}>
          [ SOURCE ↗ ]
        </a>
      )}
      {/* What + QUEUE has to say (a refusal) comes after the last key, so it never splits them. */}
      {queue?.after}
      {post === null ? null : <NewPostForm initialTitle={post.title} initialBody={post.body} onClose={() => setPost(null)} />}
    </>
  );
}
