'use client';

import { useState } from 'react';
import { AUTH_BACKEND } from '../lib/auth/auth-repository';
import { getSupabaseBrowserClient } from '../lib/supabase/client';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { CHOICE_WORDS, downloadPlan, type DownloadChoice } from '../lib/web/download-plan';
import type { WebItem } from '../lib/web/types';
import { useAuth } from './AuthProvider';

/**
 * `[ DOWNLOAD ]` in the opened area under a MEDIA row or card (SPEC-downloads-playlists.md part 2, card R1201-41; Luke,
 * 2026-12-01: "the ability to download any media visible through the site, in the media tab this will be under the
 * expandable options under any content served"). Signed-in members only (decision 1): signed out, or a stream guest,
 * there is no key.
 *
 * What it offers comes from `download-plan.ts`, the same answer the route goes by: the platform's own file (a choice
 * unfolds where there is more than one), or, pressed, one plain line why not (`IT'S LIVE`, `NOT SET UP ON THIS SERVER
 * YET`). Pressed, it asks the server for the file and hands the browser the answer, so the browser's own download
 * starts and its own bar shows how far it is; the page can't see that bar, so the key only says it was sent.
 */
type Said = { state: 'asking' } | { state: 'sent'; name: string } | { state: 'refused'; words: string } | null;

async function signIn(userId: string): Promise<Record<string, string>> {
  if (AUTH_BACKEND !== 'supabase') return { 'x-debaser-mock-user': userId };
  const client = getSupabaseBrowserClient();
  const { data } = client ? await client.auth.getSession() : { data: { session: null } };
  const token = data.session?.access_token ?? null;
  return token === null ? {} : { Authorization: `Bearer ${token}` };
}

export default function WebDownloadKey({ item }: { item: Pick<WebItem, 'platform' | 'kind' | 'externalId' | 'title' | 'live'> }) {
  const { user, status } = useAuth();
  const [said, setSaid] = useState<Said>(null);
  const [choosing, setChoosing] = useState(false);
  if (user === null || status !== 'signed-in') return null;
  const plan = downloadPlan(item);
  if (plan.kind === 'none') return null;

  async function start(choice: DownloadChoice) {
    if (user === null) return;
    setChoosing(false);
    setSaid({ state: 'asking' });
    try {
      const response = await fetch('/api/web/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await signIn(user.id)) },
        body: JSON.stringify({ platform: item.platform, externalId: item.externalId, kind: item.kind, title: item.title, choice, ...(item.live ? { live: true } : {}) }),
      });
      const answer = (await response.json().catch(() => null)) as { ticket?: unknown; name?: unknown; error?: unknown } | null;
      if (!response.ok || typeof answer?.ticket !== 'string') {
        setSaid({ state: 'refused', words: typeof answer?.error === 'string' ? answer.error : "IT COULDN'T BE DOWNLOADED JUST NOW." });
        return;
      }
      const name = typeof answer.name === 'string' ? answer.name : '';
      // Same site, sent as an attachment: the browser saves it and the page stays where it is.
      const link = document.createElement('a');
      link.href = `/api/web/download?ticket=${encodeURIComponent(answer.ticket)}`;
      link.download = name;
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setSaid({ state: 'sent', name });
    } catch {
      setSaid({ state: 'refused', words: "IT COULDN'T BE DOWNLOADED JUST NOW." });
    }
  }

  function press() {
    if (plan.kind === 'refused') {
      setSaid({ state: 'refused', words: plan.why });
      return;
    }
    if (plan.kind !== 'file') return;
    if (plan.choices.length > 1) setChoosing(!choosing);
    else void start(plan.choices[0]);
  }

  const asking = said?.state === 'asking';
  return (
    <span className="inline-flex flex-wrap items-center gap-1" data-download>
      <button
        type="button"
        onClick={press}
        disabled={asking}
        aria-expanded={plan.kind === 'file' && plan.choices.length > 1 ? choosing : undefined}
        aria-label={`Download "${item.title}"`}
        className={PLATE}
        data-download-key
        {...explain('Saves this to your computer: the platform\'s own file, through the site.', 'Your browser\'s own download bar shows how far it has got.')}
      >
        {asking ? '[ DOWNLOADING… ]' : '[ DOWNLOAD ]'}
      </button>
      {choosing && plan.kind === 'file'
        ? plan.choices.map((choice) => (
            <button key={choice} type="button" onClick={() => void start(choice)} className={PLATE} data-download-choice={choice} {...explain(`Saves it as ${CHOICE_WORDS[choice].toLowerCase()}: the platform's own file, through the site.`, "Pick the one you want; your browser's own download bar shows how far it has got.")}>
              {`[ ${CHOICE_WORDS[choice]} ]`}
            </button>
          ))
        : null}
      {said !== null && said.state !== 'asking' ? (
        <span role="status" className="whitespace-normal text-label text-ink" data-download-said={said.state}>
          {said.state === 'sent' ? 'SENT TO YOUR BROWSER ✓' : said.words}
        </span>
      ) : null}
    </span>
  );
}
