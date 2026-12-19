'use client';

import { artSlot } from '../lib/ui/art/slots';
import { PLATE_ON_BLACK, PLATE_ON_BLACK_PRESSED } from '../lib/ui/controls';
import { chooseScreen, useScreenView } from '../lib/watch/canvas-view';
import { setVisualiserOn, useVisualiserOn } from '../lib/watch/visualiser';
import ArtMark from './ArtMark';
import { explain } from '../lib/ui/explain';
import { ROOM_TITLE_KEY, ROOM_TITLE_KEY_PRESSED } from '../lib/watch/room-frame';

/** The key's hand-drawn mark (`mark-visualiser` in app/lib/ui/art/slots.ts), shown at 16px; `[ VIS ]` until it's drawn (a mark for a while on 2026-11-17, words again at Luke's ask). */
const MARK_SRC = `/${artSlot('mark-visualiser')?.path ?? 'assets/icons/visualiser.png'}`;

/**
 * The visualiser key (Luke, 2026-11-11), beside the canvas key in a room's screen corner: this viewer's own music
 * visualiser on or off over the screen. Nothing is synced: each person sees their own.
 */
export default function VisualiserToggle({
  roomId,
  audio,
  className,
  onTitle = false,
}: {
  roomId: string;
  /** As the canvas key's: a song plays, so the canvas is the default. */
  audio: boolean;
  className?: string;
  /** On the room window's title line (R1206-04): drawn as that line's keys are, not as a plate on the black picture. */
  onTitle?: boolean;
}) {
  const showing = useVisualiserOn(roomId);
  // The canvas, or the owner's PC screen (SPEC-screens.md): either way the visualiser would lie over it.
  const onCanvas = useScreenView(roomId, audio) !== 'picture';
  return (
    <button
      type="button"
      className={`${showing ? (onTitle ? ROOM_TITLE_KEY_PRESSED : PLATE_ON_BLACK_PRESSED) : onTitle ? ROOM_TITLE_KEY : PLATE_ON_BLACK} ${className ?? ''}`}
      aria-pressed={showing}
      aria-label={showing ? 'Hide the visualiser' : 'Show the music visualiser'}
      title="Visualiser"
      {...explain(showing ? 'Hides the music visualiser.' : 'Shows the music visualiser: shapes that move to the sound.', 'Only on your screen.')}
      onClick={() => {
        // Over the canvas the visualiser would only cover it: switched on from there, the screen goes back to the picture.
        if (!showing && onCanvas) chooseScreen(roomId, 'picture', audio);
        setVisualiserOn(roomId, !showing);
      }}
      data-visualiser-toggle={showing ? 'on' : 'off'}
    >
      <ArtMark src={MARK_SRC} size={16} fallback={<span>[ VIS ]</span>} />
    </button>
  );
}
