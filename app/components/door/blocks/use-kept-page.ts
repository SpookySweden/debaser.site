'use client';

import { useEffect, useRef, useState } from 'react';
import type { ProfileLayout } from '../../../lib/profile/layout';
import type { ProfileLook } from '../../../lib/profile/types';

/** What of a page is changed on the page itself, beside its head. */
export type Page = { layout: ProfileLayout | null; look: ProfileLook | null; bio: string; songAutoplay: boolean };
type Step = { back: Partial<Page>; /** What was done, for the line beside UNDO. */ said: string };
const MOST = 40;
const SAID_MS = 10000;

/**
 * One's own page, kept as it is changed: what is changed shows at once and is sent at once, one after the other, and UNDO goes back as
 * many steps as were taken. What the store refuses is taken back on the page too, and said.
 */
export function useKeptPage(held: Page, save: (patch: Partial<Page>) => Promise<string | null>) {
  const [over, setOver] = useState<Partial<Page>>({});
  const [steps, setSteps] = useState<readonly Step[]>([]);
  const [said, setSaid] = useState<{ words: string; n: number } | null>(null);
  const [fault, setFault] = useState<string | null>(null);
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const page: Page = { ...held, ...over };

  useEffect(() => {
    if (said === null) return;
    const timer = window.setTimeout(() => setSaid(null), SAID_MS);
    return () => window.clearTimeout(timer);
  }, [said]);

  const send = (patch: Partial<Page>, onRefused: () => void) => {
    setFault(null);
    setOver((before) => ({ ...before, ...patch }));
    line.current = line.current
      .then(() => save(patch))
      .catch(() => 'That was not kept. Try again.')
      .then((wrong) => {
        if (wrong === null) return;
        setOver((before) => Object.fromEntries(Object.entries(before).filter(([key, value]) => !(key in patch) || patch[key as keyof Page] !== value)));
        setSaid(null);
        setFault(wrong);
        onRefused();
      });
  };
  const tell = (words: string) => setSaid((was) => ({ words, n: (was?.n ?? 0) + 1 }));

  return {
    page,
    fault,
    said,
    canUndo: steps.length > 0,
    refuse: setFault,
    tell,
    keep: (patch: Partial<Page>, words = 'KEPT.') => {
      const step: Step = { back: Object.fromEntries(Object.keys(patch).map((key) => [key, page[key as keyof Page]])), said: words };
      setSteps((before) => [...before.slice(1 - MOST), step]);
      tell(words);
      send(patch, () => setSteps((before) => before.filter((each) => each !== step)));
    },
    undo: () => {
      const step = steps.at(-1);
      if (step === undefined) return;
      setSteps((before) => before.filter((each) => each !== step));
      tell('PUT BACK.');
      send(step.back, () => setSteps((before) => [...before, step]));
    },
  };
}
