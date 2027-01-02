'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { notesOf, type Note } from '../../lib/video-notes/book';
import { cameOver } from '../../lib/video-notes/drawing';
import { notebook } from '../../lib/video-notes/store';
import { drawingsComeBack } from '../../lib/video-notes/switch';
import type { OnNow } from './use-on-now';

/** So long a drawing stands over the picture. */
const SHOWN_MS = 4000;

/**
 * The drawings that stand over the picture now. One comes by itself when the video runs over its second, once each time, and a jump
 * onto it counts; `show` is a press on its note, which the setting does not keep away. Nothing comes while one draws (`drawing`).
 */
export function usePassing(on: OnNow | null, drawing: boolean) {
  const [shown, setShown] = useState<{ mark: string; notes: Note[] } | null>(null);
  /** Where its clock last was: a frame speaks about once a second, so what counts is what lies between two words. */
  const last = useRef<{ mark: string; seconds: number } | null>(null);

  useEffect(() => {
    if (on === null) return;
    return on.listen(() => {
      const clock = on.clock();
      if (clock === null) return;
      const before = last.current?.mark === on.mark ? last.current.seconds : null;
      last.current = { mark: on.mark, seconds: clock.seconds };
      if (drawing || before === clock.seconds || !drawingsComeBack()) return;
      const notes = notesOf(notebook().book, on.key).filter((note) => note.drawing !== undefined && note.seconds !== null && cameOver(before, clock.seconds, note.seconds));
      if (notes.length > 0) setShown({ mark: on.mark, notes });
    });
  }, [on, drawing]);

  useEffect(() => {
    if (shown === null) return;
    const wait = window.setTimeout(() => setShown(null), SHOWN_MS);
    return () => window.clearTimeout(wait);
  }, [shown]);

  const show = useCallback((mark: string, note: Note) => setShown({ mark, notes: [note] }), []);
  const putAway = useCallback(() => setShown(null), []);
  /** What was just drawn here does not come back the moment the video goes on. */
  const drawnAt = useCallback((mark: string, seconds: number) => {
    last.current = { mark, seconds };
  }, []);
  return { shown: shown !== null && !drawing && shown.mark === on?.mark ? shown.notes : null, show, putAway, drawnAt };
}
