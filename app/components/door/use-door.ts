'use client';

import { useEffect, useMemo, useState } from 'react';
import { getAuthRepository } from '../../lib/auth/auth-repository';
import { authorLabel } from '../../lib/auth/author';
import { useForum } from '../ForumProvider';

/** One line at a time of what was really written last on the site, and by whom. Nothing at all where nothing is. */
export function useLately(every = 4200): { who: string; words: string } | null {
  const [at, setAt] = useState(0);
  const { threads } = useForum();
  const written = useMemo(
    () =>
      [...threads]
        .sort((one, two) => two.createdAt.localeCompare(one.createdAt))
        .slice(0, 5)
        .map((each) => ({ who: authorLabel(each.author), words: `wrote: ${each.title}` })),
    [threads],
  );
  useEffect(() => {
    const timer = window.setInterval(() => setAt((before) => before + 1), every);
    return () => window.clearInterval(timer);
  }, [every]);
  return written.length === 0 ? null : written[at % written.length];
}

/** The names people have here, asked once, while somebody chooses theirs. Without an answer no name counts as taken. */
export function useNames(asked: boolean): readonly { name: string }[] {
  const [names, setNames] = useState<readonly { name: string }[]>([]);
  useEffect(() => {
    if (!asked) return;
    let here = true;
    void Promise.resolve(getAuthRepository().listAccounts?.() ?? [])
      .then((all) => (here ? setNames(all.map((each) => ({ name: each.displayName }))) : undefined))
      .catch(() => undefined);
    return () => {
      here = false;
    };
  }, [asked]);
  return names;
}

/** How high the part of the screen over the keyboard is (Safari lays its keyboard over the page and says so only here). */
export function useSeenHeight(): number | null {
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const view = window.visualViewport;
    const look = () => setHeight(Math.round(view?.height ?? window.innerHeight));
    look();
    view?.addEventListener('resize', look);
    window.addEventListener('resize', look);
    return () => {
      view?.removeEventListener('resize', look);
      window.removeEventListener('resize', look);
    };
  }, []);
  return height;
}

export const stillAsked = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
