'use client';

import { dailyFor } from '../lib/character/daily';
import { usePortrait } from '../lib/character/use-portrait';

/**
 * The NAME CARD's small "TODAY: CHEERFUL" (SPEC-character-everywhere.md, Luke 2026-12-05: "Mood + greeting"): the owner's
 * mood word for the Stockholm day, the one that goes with the greeting their character plays today. Words only, from the
 * kind list in `daily.ts`; it does not replace their CALM / BUSY / PARTY. Only while they show a character (read through
 * the portraits' batched read): no character, no line, and nothing while it is read.
 */
export default function TodayMood({ person }: { person: string }) {
  const shown = usePortrait(person);
  if (shown === null || shown === undefined || shown === false) return null;
  const { mood } = dailyFor(person, new Date());
  return (
    <p className="px-3 text-label text-ink-quiet" data-today-mood={mood}>
      TODAY: {mood}
    </p>
  );
}
