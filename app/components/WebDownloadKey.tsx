'use client';

import { useState } from 'react';
import { pressDownload } from '../lib/downloads/download-press';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { CHOICE_WORDS, downloadPlan, type DownloadChoice } from '../lib/web/download-plan';
import type { WebItem } from '../lib/web/types';
import type { KeepForm } from '../lib/offline/keep-index';
import { useAuth } from './AuthProvider';
import { KeepThingKey } from './KeepOfflineKey';

/**
 * `[ DOWNLOAD ]` in the opened area under a MEDIA row or card (SPEC-downloads-playlists.md part 2, card R1201-41; Luke,
 * 2026-12-01: "the ability to download any media visible through the site, in the media tab this will be under the
 * expandable options under any content served"). Signed-in members only (decision 1): signed out, or a stream guest,
 * there is no key.
 *
 * What it offers comes from `download-plan.ts`, the same answer the route goes by: the platform's own file (a choice
 * unfolds where there is more than one), or, pressed, one plain line why not (`IT'S LIVE`, `NOT SET UP ON THIS SERVER
 * YET`). Pressed, it asks the server for the file and hands the browser the answer, so the browser's own download
 * starts and its own bar shows how far it is; the page can't see that bar, so the key only says it was sent. Every press
 * the server answers is written in the DOWNLOADS window's list (`download-press.ts`, part 4).
 *
 * YouTube, Vimeo and Twitch (push 3) offer VIDEO, AUDIO and MP3, made on the server first: while it works the key shows
 * the job's own words (`FETCHING FROM YOUTUBE 41%`, `MAKING THE MP3`), then the browser's own download starts by itself.
 *
 * Beside it, KEEP OFFLINE (SPEC-listen-offline.md push 1): the same file kept in this browser instead, a video as SONG
 * ONLY or VIDEO, with the size each will take (from its length). Not on a MEDIA window card's picture (R1206-18: there it
 * covered the middle, where a press plays; `globals.css` keeps it off): a card has it in DETAILS, under MORE (`WebKeepKey`).
 */
type DownloadItem = Pick<WebItem, 'platform' | 'kind' | 'externalId' | 'title' | 'live'> & Partial<Pick<WebItem, 'url' | 'durationSeconds'>>;
type Said = { state: 'asking' } | { state: 'working'; words: string } | { state: 'sent'; name: string } | { state: 'refused'; words: string } | null;

export default function WebDownloadKey({ item }: { item: DownloadItem }) {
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
    const outcome = await pressDownload(
      { platform: item.platform, externalId: item.externalId, kind: item.kind, title: item.title, choice, ...(item.live ? { live: true } : {}) },
      user.id,
      undefined,
      (words) => setSaid({ state: 'working', words }),
    );
    setSaid(outcome.state === 'sent' ? { state: 'sent', name: outcome.name } : { state: 'refused', words: outcome.words });
  }

  function press() {
    if (plan.kind === 'refused') {
      setSaid({ state: 'refused', words: plan.why });
      return;
    }
    if (plan.kind !== 'file' && plan.kind !== 'job') return;
    if (plan.choices.length > 1) setChoosing(!choosing);
    else void start(plan.choices[0]);
  }

  const asking = said?.state === 'asking' || said?.state === 'working';
  const made = plan.kind === 'job';
  const how = made ? 'the server makes the file first, then your browser saves it' : "the platform's own file, through the site";
  return (
    <span className="inline-flex flex-wrap items-center gap-1" data-download>
      <button
        type="button"
        onClick={press}
        disabled={asking}
        aria-expanded={(plan.kind === 'file' || plan.kind === 'job') && plan.choices.length > 1 ? choosing : undefined}
        aria-label={`Download "${item.title}"`}
        className={PLATE}
        data-download-key
        {...explain(`Saves this to your computer: ${how}.`, made ? 'Here and in DOWNLOADS it says how far the server has got; then your browser\'s own bar.' : 'Your browser\'s own download bar shows how far it has got.')}
      >
        {/* On a MEDIA window card the brackets go (globals.css), as UP NEXT beside it has none: both fit one line (R1206-18). */}
        <span data-key-bracket>[ </span>
        {asking ? 'DOWNLOADING…' : 'DOWNLOAD'}
        <span data-key-bracket> ]</span>
      </button>
      {choosing && (plan.kind === 'file' || plan.kind === 'job')
        ? plan.choices.map((choice) => (
            <button key={choice} type="button" onClick={() => void start(choice)} className={PLATE} data-download-choice={choice} {...explain(`Saves it as ${CHOICE_WORDS[choice].toLowerCase()}: ${how}.`, "Pick the one you want; your browser's own download bar shows how far it has got.")}>
              {`[ ${CHOICE_WORDS[choice]} ]`}
            </button>
          ))
        : null}
      {said !== null && said.state !== 'asking' ? (
        <span role="status" className="whitespace-normal text-label text-ink" data-download-said={said.state}>
          {said.state === 'sent' ? 'SENT TO YOUR BROWSER ✓' : said.words}
        </span>
      ) : null}
      <span className="contents" data-web-keep>
        <WebKeepKey item={item} />
      </span>
    </span>
  );
}

/** KEEP OFFLINE for a MEDIA row or card: a sound or a video the download plan already fetches (not a picture, a book or a file). */
export function WebKeepKey({ item }: { item: DownloadItem }) {
  const { user, status } = useAuth();
  if (user === null || status !== 'signed-in' || item.live) return null;
  const plan = downloadPlan(item);
  const keepForms: KeepForm[] = plan.kind === 'file' || plan.kind === 'job' ? (['audio', 'video'] as const).filter((form) => plan.choices.includes(form)) : [];
  if (keepForms.length === 0) return null;
  return (
    <KeepThingKey
      userId={user.id}
      title={item.title}
      forms={keepForms}
      seconds={item.durationSeconds ?? null}
      askFor={(form) => ({
        thingId: `${item.platform}:${item.externalId}`,
        title: item.title,
        form,
        url: item.url ?? `${item.platform}:${item.externalId}`,
        seconds: item.durationSeconds ?? null,
        source: { kind: 'download', again: { platform: item.platform, externalId: item.externalId, kind: item.kind, title: item.title, choice: form } },
      })}
    />
  );
}
