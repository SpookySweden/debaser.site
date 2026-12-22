'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  GRAPH_FPS,
  RELAY_DRIFT_SECONDS,
  SEGMENT,
  SEGMENT_GAP,
  BAR,
  GAP,
  bandEdges,
  bandLevel,
  barCount,
  colourFor,
  LOOK_INKS,
  gentleLevel,
  graphPalette,
  heardSource,
  litSegments,
  needsTab,
  pickSource,
  relayPath,
  settle,
  videoFrom,
  youtubeIdFromPlayer,
  type GraphColour,
  type GraphSource,
} from '../lib/audio/sound-graph';
import {
  askToHearTab,
  subscribeToTabListen,
  subscribeToTabNeeded,
  tabListenServerState,
  tabLevels,
  tabListenState,
  tabNeeded,
  tabSound,
  tellTabNeeded,
} from '../lib/audio/tab-listen';
import { hearThroughExtension } from '../lib/seeing/own-eye';
import { PLATE_ON_BLACK } from '../lib/ui/controls';
import { floatingClock, floatingState, subscribeToFloating, subscribeToFloatingClock } from '../lib/ui/floating-player';
import { soundTrack, tapSound } from '../lib/watch/audio-tap';
import { remoteSound, roomScreenSound, subscribeToRemoteSound, subscribeToRoomScreenSound } from '../lib/audio/room-screen-sound';
import { sharedAudioContext } from '../lib/audio/shared-audio';
import { useMusicPlayer } from './MusicPlayerProvider';
import { explain } from '../lib/ui/explain';

/**
 * The sound graph: one small canvas behind the words on the music bar's black display (Luke, 2026-11-16). The rules it
 * draws by (colours, how see-through each may be so every word stays 4.5:1, the bars, which sound it listens to) are in
 * `app/lib/audio/sound-graph.ts`; this is the listening and the drawing.
 *
 * It hears, in order: the whole tab when the reader allowed it (`[ HEAR ]`, `app/lib/audio/tab-listen.ts`), whatever the
 * bar knows of; the bar's own song through the copy the visualiser already uses (`app/lib/watch/audio-tap.ts`); the PC's
 * sound while REMOTE's `[ SOUND ]` is on; a video file, the floating player's or your room's own (list 4: MEDIA's
 * videos play there, `app/lib/audio/room-screen-sound.ts`), whichever is playing, where its sound may be copied; a
 * YouTube video through the site's relay of its sound (`app/lib/audio/youtube-relay.ts`), kept in step with YouTube's
 * own player and never played aloud; otherwise a slow even swell while something plays, which is not the sound and does
 * not look like it (also while the browser has not yet woken the listening, before the first press). Nothing plays (and
 * the tab may not be heard), the tab is hidden, or the reader asked for less motion: nothing is drawn and the loop stops.
 *
 * It also says when what is playing can be heard no other way than through the tab (`needsTab`): a frame other than
 * YouTube's, a file whose host refused, a video the relay failed on. `[ HEAR ]` is drawn only then (Luke, 2026-11-29).
 *
 * Nothing is recorded, kept or sent: each frame's sound is measured and forgotten.
 */

const FRAME_MS = 1000 / GRAPH_FPS;
/** Listening with nothing known to play and nothing sounding: looked at five times a second is plenty. */
const QUIET_MS = 200;
/** The analyser's size: 128 bins, plenty for a strip a few dozen bars wide. */
const FFT = 256;

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia('(prefers-reduced-motion: reduce)');
      query.addEventListener('change', listener);
      return () => query.removeEventListener('change', listener);
    },
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => true,
  );
}

function usePageHidden(): boolean {
  return useSyncExternalStore(
    (listener) => {
      document.addEventListener('visibilitychange', listener);
      return () => document.removeEventListener('visibilitychange', listener);
    },
    () => document.hidden,
    () => true,
  );
}

/** Loaded, and nothing can copy its sound (its host refused to be measured): a file still loading is not deaf. */
function deaf(element: HTMLMediaElement | null, tap: MediaStream | null): boolean {
  return element !== null && element.currentSrc !== '' && tap === null;
}

/** The theme's colours as the page has them now, by job; in a room wearing a look, kept readable under its words. */
function readPalette(canvas: HTMLCanvasElement, look: string | null): GraphColour[] {
  const style = getComputedStyle(document.documentElement);
  const theme = (job: string) => style.getPropertyValue(`--color-${job}`);
  if (look === null) return graphPalette(theme);
  const own = getComputedStyle(canvas);
  return graphPalette((job) => (job === 'room-readout' ? own.getPropertyValue('--room-readout') : theme(job)), LOOK_INKS);
}

export default function SoundGraph({ look = null }: { look?: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const player = useMusicPlayer();
  const entry = useSyncExternalStore(subscribeToFloating, floatingState, () => null)?.entry ?? null;
  const clock = useSyncExternalStore(subscribeToFloatingClock, floatingClock, () => null);
  const tab = useSyncExternalStore(subscribeToTabListen, tabListenState, tabListenServerState) === 'allowed';
  const reduced = useReducedMotion();
  const hidden = usePageHidden();

  // A video in your room's own player (list 4): MEDIA's PLAY puts it there, not in the floating player.
  const screen = useSyncExternalStore(subscribeToRoomScreenSound, roomScreenSound, () => null);

  // The PC's sound over REMOTE, while its [ SOUND ] is on.
  const remote = useSyncExternalStore(subscribeToRemoteSound, remoteSound, () => null);

  const barPlaying = player.playing && !player.barrMuted;
  const floatPlaying = entry !== null && entry.shape !== 'picture' && !(clock?.paused ?? false);
  const from = videoFrom(floatPlaying, screen !== null && screen.playing);
  const videoPlaying = from !== null;
  const youtubeId =
    from === 'float' && entry !== null
      ? entry.player.kind === 'frame' && entry.player.timeFrom === 'youtube'
        ? youtubeIdFromPlayer(entry.player.src)
        : null
      : from === 'room'
        ? (screen?.youtubeId ?? null)
        : null;
  /** The room's own `<video>`, whose sound may be copied where its host allows (an Internet Archive file). */
  const roomElement = from === 'room' && typeof HTMLMediaElement !== 'undefined' && screen !== null && screen.element instanceof HTMLMediaElement ? screen.element : null;
  /** The video is another site's frame: nothing in the page can copy its sound (YouTube's is fetched by the relay instead). */
  const videoFrame = from === 'float' ? entry !== null && entry.player.kind === 'frame' : from === 'room' && roomElement === null;
  const active = (barPlaying || videoPlaying || tab || remote !== null) && !reduced && !hidden;

  // What the loop reads each frame, without being restarted by every change.
  const live = useRef({ barPlaying, videoPlaying, from, youtubeId, element: player.audioElement, roomElement, videoFrame, remote });
  useEffect(() => {
    live.current = { barPlaying, videoPlaying, from, youtubeId, element: player.audioElement, roomElement, videoFrame, remote };
  }, [barPlaying, videoPlaying, from, youtubeId, player.audioElement, roomElement, videoFrame, remote]);

  // The ears, made once on first need and kept for the visit: an audio context, an analyser, the relay's hidden player.
  const ears = useRef<{
    context: AudioContext;
    analyser: AnalyserNode;
    bytes: Uint8Array<ArrayBuffer>;
    node: AudioNode | null;
    /** What the node is: the tab's or the bar's track (by id), or the relay. */
    heard: string | null;
    relay: HTMLAudioElement | null;
    relayNode: MediaElementAudioSourceNode | null;
    relayId: string | null;
    relayFailed: string | null;
  } | null>(null);

  // The bar folded away, or a stream room's strip took its place: the ears go with it, so the relay stops fetching and
  // this graph's nodes are let go. The sound engine is the page's one, shared (R1130-23), so it is never closed here.
  useEffect(
    () => () => {
      const kept = ears.current;
      if (kept === null) return;
      kept.node?.disconnect();
      kept.relayNode?.disconnect();
      if (kept.relay !== null) {
        kept.relay.pause();
        kept.relay.removeAttribute('src');
        kept.relay.load();
      }
      ears.current = null;
    },
    [],
  );

  // Keeping the relay in step with YouTube's own player: where it is, and paused when it is.
  useEffect(() => {
    const kept = ears.current;
    const relay = kept?.relay ?? null;
    if (relay === null || kept === null || kept.relayId !== youtubeId || from !== 'float' || clock === null) return;
    if (clock.paused) {
      relay.pause();
      return;
    }
    // A media element's position, not React state: moving it is the point.
    // eslint-disable-next-line react-hooks/immutability
    if (Math.abs(relay.currentTime - clock.seconds) > RELAY_DRIFT_SECONDS) relay.currentTime = clock.seconds;
  }, [clock, youtubeId, from]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const context2d = canvas.getContext('2d');
    if (context2d === null) return;
    const draw2d = context2d;
    const drawn = canvas;

    if (!active) {
      draw2d.clearRect(0, 0, drawn.width, drawn.height);
      drawn.dataset.soundGraph = 'off';
      ears.current?.relay?.pause();
      tellTabNeeded(drawn, false);
      return;
    }

    let palette = readPalette(drawn, look);
    // The theme changed (the switcher writes on <html>): the colours and their limits are worked out again.
    const watcher = new MutationObserver(() => {
      palette = readPalette(drawn, look);
    });
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class', 'data-theme'] });

    let bars = 0;
    let edges: [number, number][] = [];
    let levels: number[] = [];
    const fit = () => {
      const box = drawn.getBoundingClientRect();
      // One canvas pixel to a CSS pixel: the meter's blocks are meant to be square, and fewer pixels is cheaper.
      drawn.width = Math.max(1, Math.round(box.width));
      drawn.height = Math.max(1, Math.round(box.height));
      bars = barCount(drawn.width);
      edges = bandEdges(bars, FFT / 2);
      levels = new Array<number>(bars).fill(0);
    };
    fit();
    const sizer = new ResizeObserver(fit);
    sizer.observe(drawn);

    const makeEars = () => {
      if (ears.current !== null) return ears.current;
      // The page's one sound engine, shared with the other graph (R1130-23).
      const context = sharedAudioContext() ?? new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = FFT;
      analyser.smoothingTimeConstant = 0.5;
      // Nothing here is connected to the speakers: what reaches the analyser is only ever measured.
      ears.current = { context, analyser, bytes: new Uint8Array(new ArrayBuffer(FFT / 2)), node: null, heard: null, relay: null, relayNode: null, relayId: null, relayFailed: null };
      return ears.current;
    };

    const listenTo = (kept: NonNullable<typeof ears.current>, node: AudioNode | null, heard: string | null) => {
      if (kept.heard === heard) return;
      kept.node?.disconnect();
      kept.node = node;
      kept.heard = heard;
      node?.connect(kept.analyser);
    };

    // A browser lets an audio context run only after a press: asked again at each choosing, and on the next press.
    const wake = () => {
      const context = ears.current?.context;
      if (context !== undefined && context.state !== 'running') void context.resume().catch(() => undefined);
    };
    window.addEventListener('pointerdown', wake, true);
    window.addEventListener('keydown', wake, true);

    const relayFor = (kept: NonNullable<typeof ears.current>, id: string): HTMLAudioElement => {
      if (kept.relay === null) {
        const relay = new Audio();
        relay.preload = 'auto';
        relay.addEventListener('error', () => {
          if (kept.relayId !== null) kept.relayFailed = kept.relayId;
        });
        kept.relay = relay;
        // Taken into the graph: from now on this player's sound goes to the analyser and nowhere else.
        kept.relayNode = kept.context.createMediaElementSource(relay);
      }
      if (kept.relayId !== id) {
        kept.relayId = id;
        kept.relay.src = relayPath(id);
        const at = videoAt();
        // A player may not know its time yet, and a browser throws at a place that is not a number: in an effect, that takes the page.
        if (at !== null && Number.isFinite(at.seconds)) kept.relay.currentTime = at.seconds;
      }
      return kept.relay;
    };

    /** Where the video is: the floating player's clock, or your room's player read directly (list 4). */
    const videoAt = (): { seconds: number; paused: boolean } | null => {
      if (live.current.from !== 'room') return floatingClock();
      const room = roomScreenSound();
      return room === null || room.element === null ? null : { seconds: room.element.currentTime, paused: !room.playing };
    };

    /** The relay kept in step with your room's YouTube player, asked twice a second (the floating one has its own effect). */
    const stepWithRoom = (relay: HTMLAudioElement) => {
      if (live.current.from !== 'room') return;
      const at = videoAt();
      if (at === null) return;
      if (at.paused) relay.pause();
      else if (Number.isFinite(at.seconds) && Math.abs(relay.currentTime - at.seconds) > RELAY_DRIFT_SECONDS) relay.currentTime = at.seconds;
    };

    const stopRelay = (kept: NonNullable<typeof ears.current> | null) => {
      const relay = kept?.relay;
      if (!kept || !relay || kept.relayId === null) return;
      relay.pause();
      relay.removeAttribute('src');
      relay.load();
      kept.relayId = null;
    };

    /** Which sound to listen to now, connected; the source it settled on. */
    const choose = (): GraphSource => {
      const now = live.current;
      const song = now.element();
      const songTap = tapSound(song);
      const barTrack = soundTrack(songTap);
      // The video's own file: the floating player's <video> (found as the TV finds it), or your room's.
      const video = now.from === 'float' ? document.querySelector<HTMLVideoElement>('[data-floating-player] video') : now.roomElement;
      const videoTap = tapSound(video);
      const videoTrack = soundTrack(videoTap);
      const remoteTrack = soundTrack(now.remote);
      const tabTrack = tabSound()?.getAudioTracks()[0] ?? null;
      const relayable = now.youtubeId !== null;
      const relayFailed = now.youtubeId !== null && ears.current?.relayFailed === now.youtubeId;
      tellTabNeeded(
        drawn,
        needsTab({
          barPlaying: now.barPlaying,
          barDeaf: deaf(song, songTap),
          remote: remoteTrack !== null,
          videoPlaying: now.videoPlaying,
          videoDeaf: now.videoFrame || deaf(video, videoTap),
          relayable,
          relayFailed,
        }),
      );
      const source = pickSource({
        // The tab's sound from the browser's share, or its levels from the extension (HEAR, 0.9.3).
        tab: tabTrack !== null || tabLevels() !== null,
        barPlaying: now.barPlaying,
        barHeard: barTrack !== null,
        remote: remoteTrack !== null,
        videoPlaying: now.videoPlaying,
        videoHeard: videoTrack !== null,
        relayable,
        relayFailed,
      });
      if (source !== 'relay') stopRelay(ears.current);
      if (!heardSource(source)) {
        if (ears.current) listenTo(ears.current, null, null);
        return source;
      }
      const kept = makeEars();
      // The extension's levels need no analyser here: whatever it was hearing is let go.
      if (source === 'tab' && tabTrack === null) {
        listenTo(kept, null, null);
        return source;
      }
      const track = source === 'tab' ? tabTrack : source === 'bar' ? barTrack : source === 'remote' ? remoteTrack : source === 'video' ? videoTrack : null;
      if (track !== null && kept.heard !== `${source}:${track.id}`) {
        try {
          listenTo(kept, kept.context.createMediaStreamSource(new MediaStream([track])), `${source}:${track.id}`);
        } catch {
          // A browser that can't take this stream: nothing is connected, and it is drawn as the swell.
          listenTo(kept, null, null);
        }
      } else if (source === 'relay' && now.youtubeId !== null) {
        const relay = relayFor(kept, now.youtubeId);
        if (relay.paused && !(videoAt()?.paused ?? false)) void relay.play().catch(() => undefined);
        stepWithRoom(relay);
        listenTo(kept, kept.relayNode, 'relay');
      }
      wake();
      return source;
    };

    let frame = 0;
    let last = 0;
    let source: GraphSource = choose();
    let chosenAt = performance.now();
    // Reported on the canvas about once a second, for a check to read: what it hears, how loud, what a frame costs.
    let spent = 0;
    let frames = 0;
    let loud = 0;
    let reportedAt = performance.now();
    let silent = false;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const playing = live.current.barPlaying || live.current.videoPlaying;
      if (now - last < (silent && !playing ? QUIET_MS : FRAME_MS)) return;
      last = now;
      const began = performance.now();
      // Sources come and go (a song loads its copy, the reader allows the tab): asked again twice a second.
      if (began - chosenAt > 500) {
        source = choose();
        chosenAt = began;
      }
      const kept = ears.current;
      // The extension hearing this tab (HEAR, 0.9.3): its levels, measured there the way the analyser here measures.
      const outside = source === 'tab' ? tabLevels() : null;
      // An analyser not yet woken (or a relay not yet playing) measures nothing: the swell, never flat bars.
      const inside =
        outside === null && heardSource(source) && kept !== null && kept.node !== null && kept.context.state === 'running' && !(source === 'relay' && (kept.relay?.paused ?? true));
      if (inside) kept.analyser.getByteFrequencyData(kept.bytes);
      const bytes = outside ?? (inside ? kept.bytes : null);
      const hears = bytes !== null;
      const shown: GraphSource = hears ? source : playing ? 'gentle' : 'off';
      const seconds = now / 1000;
      const { width, height } = drawn;
      draw2d.clearRect(0, 0, width, height);
      const per = SEGMENT + SEGMENT_GAP;
      silent = true;
      for (let i = 0; i < bars; i += 1) {
        const target = bytes !== null ? bandLevel(bytes, edges[i][0], edges[i][1]) : shown === 'gentle' ? gentleLevel(i, seconds) : 0;
        levels[i] = settle(levels[i], target);
        if (levels[i] > 0) silent = false;
        loud += levels[i];
        const colour = colourFor(i, bars, palette);
        const lit = litSegments(levels[i], height);
        if (colour === null || lit === 0) continue;
        draw2d.globalAlpha = colour.alpha;
        draw2d.fillStyle = colour.css;
        const x = i * (BAR + GAP);
        for (let s = 0; s < lit; s += 1) draw2d.fillRect(x, height - (s + 1) * per + SEGMENT_GAP, BAR, SEGMENT);
      }
      draw2d.globalAlpha = 1;
      spent += performance.now() - began;
      frames += 1;
      if (now - reportedAt > 1000) {
        drawn.dataset.soundGraph = shown;
        drawn.dataset.soundGraphMs = (spent / Math.max(1, frames)).toFixed(3);
        drawn.dataset.soundGraphLevel = (loud / Math.max(1, frames * bars)).toFixed(3);
        drawn.dataset.soundGraphFps = String(Math.round((frames * 1000) / (now - reportedAt)));
        spent = 0;
        frames = 0;
        loud = 0;
        reportedAt = now;
      }
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointerdown', wake, true);
      window.removeEventListener('keydown', wake, true);
      watcher.disconnect();
      sizer.disconnect();
      draw2d.clearRect(0, 0, drawn.width, drawn.height);
      tellTabNeeded(drawn, false);
    };
  }, [active, look]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ imageRendering: 'pixelated' }}
      data-sound-graph="off"
    />
  );
}

/**
 * `[ HEAR ]`: lets the graph hear this tab: through the DEBASER extension (0.9.3 on) after one press of its toolbar key, else through the
 * browser's own share prompt. Small, at the right inside the black
 * display, and only while it is not yet allowed (Luke's words: "the button to allow it, if not initially allowed, is small
 * and to the right inside the black of the bar at the bottom") and what is playing can be heard no other way (2026-11-29;
 * the graph beside it says so through `tellTabNeeded`). Not drawn where the browser cannot share a tab's sound.
 */
export function TabListenKey() {
  const status = useSyncExternalStore(subscribeToTabListen, tabListenState, tabListenServerState);
  const needed = useSyncExternalStore(subscribeToTabNeeded, tabNeeded, () => false);
  // While the browser is asking, or the extension waits for its key, the key stays where it was pressed.
  if (status === 'allowed' || status === 'unsupported' || (!needed && status !== 'asking' && status !== 'press')) return null;
  const press = status === 'press';
  const tip = press
    ? "Now press DEBASER's own key in your browser's toolbar, at the top right (the yellow D; under the puzzle piece if it isn't pinned), " +
      'once, on this tab. The first time, the browser asks to let DEBASER hear your tabs. Then the graph hears this tab with no ' +
      '"sharing" strip, until you leave the page. Only how loud each pitch is reaches this page; nothing is recorded or sent. ' +
      "Or press this key again to use your browser's own share instead."
    : "Let the sound graph hear this tab: it can't hear what is playing now by itself. Your browser will ask to share this tab: " +
      'pick this tab, keep "Also share tab audio" on, and press Share. While it listens the browser shows its own "sharing this tab" ' +
      "strip: its HIDE folds it away, its STOP ends it. With DEBASER's extension in, there is no prompt and no strip: one press of its " +
      'key in the toolbar instead. Only the sound is measured; nothing is recorded or sent.';
  return (
    <button
      type="button"
      onClick={() => void askToHearTab(hearThroughExtension)}
      disabled={status === 'asking'}
      title={tip}
      aria-label={tip}
      className={`${PLATE_ON_BLACK} relative shrink-0 self-start`}
      {...(press
        ? explain(
            'Press DEBASER’s key in your browser’s toolbar once, on this tab, and the graph hears it.',
            'The yellow D at the top right (under the puzzle piece if it isn’t pinned). The first time, the browser asks to let it hear your tabs. No sharing strip. Press this key again for the browser’s own share instead.',
          )
        : explain(
            'Lets the sound graph hear this tab, when it can’t hear what is playing by itself.',
            'The browser asks which tab to share: pick this one with its sound. While it listens the browser shows its own "sharing this tab" strip: HIDE folds it away, STOP ends it. With DEBASER’s extension in: one press of its toolbar key instead, and no strip. Nothing is recorded or kept.',
          ))}
      data-tab-listen={status}
    >
      {press ? '[ NOW PRESS THE D ICON ]' : '[ HEAR ]'}
    </button>
  );
}
