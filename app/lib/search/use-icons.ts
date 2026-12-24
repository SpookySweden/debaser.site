'use client';

/**
 * SERVER's own copies of the logos for these hosts (`/api/web/icon`). SERVER fetches one it hasn't got behind the scenes, so
 * the missing ones are asked for again a little later, twice. A signed-in reader's session goes with the ask (web sites'
 * logos are the owner's alone). Only our own addresses are ever taken.
 */
import { useEffect, useState } from 'react';
import { webReaderHeaders } from '../web/web-session';

const AGAIN_MS = [4_000, 15_000];
const OURS = /^\/api\/web\/icon\/[0-9a-f]{32}$/;
const ASKED_MOST = 40;

export function useIcons(hosts: readonly string[]): Readonly<Record<string, string>> {
  const key = [...new Set(hosts)].slice(0, ASKED_MOST).sort().join(' ');
  const [icons, setIcons] = useState<Record<string, string>>({});
  useEffect(() => {
    if (key === '') return;
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wanted = key.split(' ');
    const ask = async (turn: number): Promise<void> => {
      try {
        const response = await fetch('/api/web/icon', { method: 'POST', headers: { ...(await webReaderHeaders()), 'Content-Type': 'application/json' }, body: JSON.stringify({ hosts: wanted }), credentials: 'omit' });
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
  }, [key]);
  return icons;
}
