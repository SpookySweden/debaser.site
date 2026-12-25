'use client';

import { useState } from 'react';
import type { WebStreamItem } from '../lib/web/dedupe';
import { isBarAudioPlatform, parseWebAudioSrc, playsInBar } from '../lib/web/web-audio';
import { loadWebItem } from '../lib/web/web-track-lookup';
import { useMusicPlayer } from './MusicPlayerProvider';
import type { Half } from './SplitKey';

/** Where the bar's globe sends a listener back to, for a track started from MEDIA (WebStream.tsx `WEB_ORIGIN`). */
export const WEB_ORIGIN = { origin: 'shelf', href: '/media', where: 'MEDIA' } as const;

/**
 * PLAY for audio the site's music bar can play: asks for the item's files and hands them to the bar, where it keeps playing
 * screen to screen; while it is the bar's track the press pauses and resumes it. `none`: no playable file was found. The
 * MEDIA page's own (WebStream.tsx `useBarPlay`; PhoneMediaCard.tsx keeps the same copy), lifted for the MEDIA window's cards
 * (R1205-10) without the page's words under the key, which the card says its own way.
 */
export function useBarPlay(item: WebStreamItem, onOpen: () => void): Half & { none: boolean } {
  const player = useMusicPlayer();
  const [state, setState] = useState<'idle' | 'finding' | 'none'>('idle');
  const onBar = player.track ? parseWebAudioSrc(player.track.src) : null;
  const mine = onBar !== null && onBar.platform === item.platform && onBar.externalId === item.externalId;
  const sounding = mine && player.playing;
  const press = async () => {
    if (mine) {
      player.toggle();
      return;
    }
    if (!playsInBar(item) || state === 'finding') return;
    onOpen();
    setState('finding');
    // The shared lookup (web-track-lookup.ts): the answer is kept, so likes, lists and followers find it too.
    const tracks = isBarAudioPlatform(item.platform) ? await loadWebItem(item.platform, item.externalId) : null;
    if (tracks) {
      setState('idle');
      player.playList(tracks, WEB_ORIGIN);
      return;
    }
    setState('none');
  };
  return {
    words: state === 'finding' ? '… FINDING' : sounding ? '❚❚ PAUSE' : '▶ PLAY',
    label: sounding ? `Pause "${item.title}" in the music player` : `Play "${item.title}" in the music player`,
    press: () => void press(),
    pressed: sounding,
    busy: state === 'finding',
    data: 'bar-play',
    none: state === 'none',
  };
}
