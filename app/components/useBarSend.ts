'use client';

import { useCallback, useRef, type DragEvent, type PointerEvent as ReactPointerEvent } from 'react';
import type { AudioTrack } from '../lib/audio/tracks';
import { cancelBarDrag, endBarDrag, moveBarDrag, openBarPrompt, type BarSend, type BarSide } from '../lib/ui/bar-drop';
import type { WebStreamItem } from '../lib/web/dedupe';
import { isBarAudioPlatform, playsInBar } from '../lib/web/web-audio';
import { loadWebItem } from '../lib/web/web-track-lookup';
import { useMusicPlayer } from './MusicPlayerProvider';
import type { Half } from './SplitKey';
import { WEB_ORIGIN } from './useBarPlay';

/** How far the pointer goes before a press becomes a drag: under this, it is a press and the card does what it always did. */
const DRAG_PX = 6;

type Player = ReturnType<typeof useMusicPlayer>;

const NO_FILE = 'NO PLAYABLE FILE.';

/** What the music bar does with something from MEDIA: its files, asked for the way PLAY asks (`web-track-lookup.ts`), then the player's own calls. */
function musicSide(item: Pick<WebStreamItem, 'kind' | 'platform' | 'externalId'>, player: Player, onPress: () => void): BarSide {
  if (!playsInBar(item) || !isBarAudioPlatform(item.platform)) {
    const what = item.kind === 'video' ? 'A VIDEO' : item.kind === 'image' ? 'A PICTURE' : item.kind === 'text' ? 'A BOOK OR TEXT' : 'NOT SOUND THE BAR CAN PLAY';
    return { note: `THE MUSIC BAR PLAYS SOUND ONLY. THIS IS ${what}.` };
  }
  const { platform, externalId } = item;
  return {
    queue: async () => {
      onPress();
      const tracks = await loadWebItem(platform, externalId);
      if (tracks === null || tracks.length === 0) return NO_FILE;
      for (const track of tracks) player.enqueue(track, 'end');
      return null;
    },
    play: async () => {
      onPress();
      const tracks = await loadWebItem(platform, externalId);
      if (tracks === null || tracks.length === 0) return NO_FILE;
      player.playList(tracks, WEB_ORIGIN);
      return null;
    },
  };
}

/**
 * What the stream bar does: a room takes a new video at the back of its queue (SPEC-floating-player.md), and that is the card's
 * own `+ QUEUE` key (`QueueHalf.tsx`) when it is the room's. A room plays its queue in order, so there is no PLAY NOW there.
 */
function streamSide(queueHalf: Half | null): BarSide {
  const roomAdd = queueHalf !== null && queueHalf.data?.startsWith('room-') === true && queueHalf.press !== undefined && queueHalf.disabled !== true;
  if (!roomAdd) return { note: 'YOU CANNOT ADD THIS TO A ROOM FROM HERE.' };
  const press = queueHalf.press;
  return {
    queue: async () => {
      press?.();
      return null;
    },
    note: 'A ROOM PLAYS ITS QUEUE IN ORDER, SO IT ONLY TAKES QUEUE.',
  };
}

/** A MEDIA item (the page's rows, the window's cards) as something to send to a bar. */
export function webItemSend(item: WebStreamItem, player: Player, queueHalf: Half | null, onPress: () => void): BarSend {
  return { title: item.title, music: musicSide(item, player, onPress), stream: streamSide(queueHalf) };
}

/** A song of the site's own (the catalogue's audio files) as something to send to a bar. */
export function trackSend(track: AudioTrack, player: Player, play: (track: AudioTrack) => void): BarSend {
  return {
    title: track.title,
    music: {
      queue: async () => {
        player.enqueue(track, 'end');
        return null;
      },
      play: async () => {
        play(track);
        return null;
      },
    },
    stream: { note: 'A SONG PLAYS IN THE MUSIC BAR. THE ROOM TAKES VIDEOS.' },
  };
}

/** One of the site's own videos (the catalogue's video files) as something to send to a bar: it goes to the room, never to the music bar. */
export function videoFileSend(title: string, queueHalf: Half | null): BarSend {
  return { title, music: { note: 'THE MUSIC BAR PLAYS SOUND ONLY. THIS IS A VIDEO.' }, stream: streamSide(queueHalf) };
}

/**
 * **The hand on a card** (SPEC-player-bars.md, step 1): `dragProps` go on the element the card is (a pointer drag from it,
 * past a few pixels, carries it to a bar; under that it is a press as ever), and `sendKey` is the "send to bar" key's press
 * for touch and the keyboard. `send` is read at the moment of the drop, so it is always the card's current state.
 */
export function useBarSend(send: BarSend): {
  dragProps: { onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void; onDragStart: (event: DragEvent<HTMLElement>) => void };
  sendKey: (opener: HTMLElement | null) => void;
} {
  const latest = useRef(send);
  latest.current = send;

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    // A finger scrolls: touch uses the key. Only the main button, and never from a control that has its own drag (a slider, a field).
    if (event.button !== 0 || event.pointerType === 'touch') return;
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [data-no-bar-drag]') !== null) return;
    const startX = event.clientX;
    const startY = event.clientY;
    let dragging = false;
    const body = document.body;
    const was = { select: body.style.userSelect, cursor: body.style.cursor };

    const finish = (drop: boolean) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', key, true);
      if (!dragging) return;
      body.style.userSelect = was.select;
      body.style.cursor = was.cursor;
      // The release is not a press on whatever is under it: the one click that follows is swallowed.
      const swallow = (click: MouseEvent) => {
        click.stopPropagation();
        click.preventDefault();
      };
      window.addEventListener('click', swallow, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener('click', swallow, true), 0);
      if (drop) endBarDrag();
      else cancelBarDrag();
    };
    const move = (next: PointerEvent) => {
      if (!dragging) {
        if (Math.hypot(next.clientX - startX, next.clientY - startY) < DRAG_PX) return;
        dragging = true;
        body.style.userSelect = 'none';
        body.style.cursor = 'grabbing';
      }
      moveBarDrag(latest.current, next.clientX, next.clientY);
    };
    const up = () => finish(true);
    const cancel = () => finish(false);
    const key = (next: KeyboardEvent) => {
      if (next.key === 'Escape') finish(false);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key, true);
  }, []);

  // A picture or a link would start the browser's own drag, which ends the pointer's: this is the site's drag instead.
  const onDragStart = useCallback((event: DragEvent<HTMLElement>) => event.preventDefault(), []);
  const sendKey = useCallback((opener: HTMLElement | null) => openBarPrompt(latest.current, opener), []);
  return { dragProps: { onPointerDown, onDragStart }, sendKey };
}
