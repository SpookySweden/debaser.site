'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { closeFloating, floatingState, orderFloating, registerBox, subscribeToFloating, togglePlayerFullscreen } from '../../lib/ui/floating-player';
import { useMusicPlayer } from '../MusicPlayerProvider';
import { cardBoxOf, DOCK_BELOW_SHARE, shownShareOf, subscribeToCardBoxes } from '../../lib/phone/media/video-dock';

/** Once docked, the card's box must show at least this much before the video goes back to it (so it never flickers). */
const UNDOCK_AT_SHARE = 1 / 2;

/**
 * The small video tile just above the music bar (SPEC-android-app.md, step 4; the coordinator, 2026-12-01: "The video tile
 * above the music bar never covers the thumb bar or a card's keys at 390x700 and 360x640; CLOSE is reachable by a thumb").
 *
 * It is part of the foot, so the foot grows by its height while it shows and every screen's room at the foot grows with
 * it (`--bottom-bar`): nothing is ever under it. It shows while a video or a platform's sound player is on and its card's
 * box is gone (another screen) or mostly scrolled away; it then registers its own box with the one video layer, which
 * moves into it. The video is never reloaded, only moved. `data-dock-window` lifts the layer over the foot (FloatingPlayer
 * gives a box inside a docked window the float layer).
 *
 * BACK brings the card back into view when it is on this screen; FULL fills the screen; ■ CLOSE stops it.
 */
export default function PhoneVideoDock() {
  const entry = useSyncExternalStore(subscribeToFloating, () => floatingState().entry, () => null);
  const strip = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [docked, setDocked] = useState(false);
  const [cardHere, setCardHere] = useState(false);
  const id = entry?.id ?? null;
  const { track, playing } = useMusicPlayer();
  const songKey = playing && track !== undefined ? track.id : null;
  const lastSong = useRef(songKey);

  // A new song starting while a video is on: the video is asked to pause where its player takes orders, and a picture
  // closes. The desktop's rule (MusicRoomKeeper.tsx `playing`), which on the desktop runs through your room because its
  // PLAY opens one; the phone's PLAY plays without a room, so the phone gives the same order here. The same song played
  // on again after a pause is new only if a video came on in between, as on the desktop (there the video became the
  // room's current entry).
  // (What is on when the tile mounts, a song and a video together, is left as it is.)
  const lastVideo = useRef(id);
  useEffect(() => {
    if (id !== null && id !== lastVideo.current) lastSong.current = null;
    lastVideo.current = id;
  }, [id]);
  useEffect(() => {
    if (songKey === null || songKey === lastSong.current) return;
    lastSong.current = songKey;
    const screen = floatingState().entry;
    if (screen === null) return;
    if (screen.player.kind === 'picture') closeFloating();
    else orderFloating('pause');
  }, [songKey]);

  useEffect(() => {
    const stripElement = strip.current;
    const boxElement = box.current;
    if (id === null || stripElement === null || boxElement === null) return;
    let unregister: (() => void) | null = null;
    let raf = 0;
    const dock = (on: boolean) => {
      if (on === (unregister !== null)) return;
      if (on) {
        // Shown before it is registered, so the layer finds a box with a size the moment it moves.
        stripElement.style.display = '';
        unregister = registerBox(id, boxElement);
      } else {
        const off = unregister;
        unregister = null;
        off?.();
        stripElement.style.display = 'none';
      }
      setDocked(on);
    };
    const decide = () => {
      const card = cardBoxOf(id);
      setCardHere(card !== undefined);
      if (card === undefined) {
        dock(true);
        return;
      }
      const share = shownShareOf(card);
      if (unregister === null && share < DOCK_BELOW_SHARE) dock(true);
      else if (unregister !== null && share >= UNDOCK_AT_SHARE) dock(false);
    };
    const tick = () => {
      decide();
      raf = window.requestAnimationFrame(tick);
    };
    // A card leaving says so before it takes its box away: decided at once, so the layer never has a frame with no box.
    const stop = subscribeToCardBoxes(decide);
    tick();
    return () => {
      window.cancelAnimationFrame(raf);
      stop();
      dock(false);
    };
  }, [id]);

  const backToCard = () => {
    if (id === null) return;
    cardBoxOf(id)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  return (
    <div ref={strip} className="phone-video-dock" style={{ display: 'none' }} data-dock-window="phone-video" data-phone-video-dock={docked ? 'docked' : 'away'} role="region" aria-label={entry === null ? 'Video' : `Playing: ${entry.title}`}>
      <div ref={box} className="phone-video-dock-box" data-player-box={id ?? undefined} />
      <div className="phone-video-dock-side">
        <p className="phone-video-dock-title">{entry?.title ?? ''}</p>
        <div className="phone-video-dock-keys">
          {cardHere ? (
            <button type="button" className="phone-key phone-dock-key" onClick={backToCard} data-explain="Scrolls back to this video's card, and the video goes back into it.">
              BACK
            </button>
          ) : null}
          <button type="button" className="phone-key phone-dock-key" onClick={togglePlayerFullscreen} aria-label={`Full screen: ${entry?.title ?? ''}`} data-explain="Fills the screen with this video. Back or the player's own key brings it back.">
            FULL
          </button>
          <button type="button" className="phone-key phone-dock-key" onClick={closeFloating} aria-label={`Close: ${entry?.title ?? ''}`} data-explain="Stops this video and closes its player.">
            ■ CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
