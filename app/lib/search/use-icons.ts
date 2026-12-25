'use client';

/**
 * SERVER's own copies of the logos for these rows (`/api/web/icon`). SERVER fetches one it hasn't got behind the scenes, so
 * the missing ones are asked for again a little later, twice. A web site's goes with the pass its search gave. Only our own
 * addresses are ever taken.
 */
import { useEffect, useState } from 'react';
import type { RowLogo } from '../web/icons/hosts';

const AGAIN_MS = [4_000, 15_000];
const OURS = /^\/api\/web\/icon\/[0-9a-f]{32}$/;
const ASKED_MOST = 40;

export function useIcons(logos: readonly RowLogo[], refs: readonly string[] = []): Readonly<Record<string, string>> {
  // `host` or `host pass`, one a line: the effect runs again only when what is asked for changes.
  const key = [...new Set(logos.map((logo) => (logo.pass === undefined ? logo.host : `${logo.host} ${logo.pass}`)))].slice(0, ASKED_MOST).sort().join('\n');
  const codes = [...new Set(refs)].slice(0, ASKED_MOST).sort().join(' ');
  const [icons, setIcons] = useState<Record<string, string>>({});
  useEffect(() => {
    if (key === '' && codes === '') return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const asked = key === '' ? [] : key.split('\n').map((line) => line.split(' '));
    const channels = codes === '' ? [] : codes.split(' ');
    const hosts = asked.map(([host]) => host);
    const wanted = [...hosts, ...channels];
    const passes = Object.fromEntries(asked.filter((each) => each.length === 2));
    const ask = async (turn: number): Promise<void> => {
      try {
        const response = await fetch('/api/web/icon', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hosts, passes, refs: channels }), credentials: 'omit' });
        const body = (await response.json()) as { icons?: Record<string, unknown> };
        const held = Object.fromEntries(Object.entries(body.icons ?? {}).filter((each): each is [string, string] => typeof each[1] === 'string' && OURS.test(each[1])));
        if (!live) return;
        setIcons((before) => ({ ...before, ...held }));
        if (turn < AGAIN_MS.length && wanted.some((host) => held[host] === undefined)) timer = setTimeout(() => void ask(turn + 1), AGAIN_MS[turn]);
      } catch {
        // No icons this time: the letters stand.
      }
    };
    void ask(0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, codes]);
  return icons;
}
