'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { fetchAgain, openHref, whenWords, type DownloadLine } from '../lib/downloads/download-log';
import { clearDownloads, downloadLogServerState, downloadLogState, forgetDownload, loadDownloadLog, subscribeToDownloadLog } from '../lib/downloads/download-log-store';
import { pressDownload, watchJob } from '../lib/downloads/download-press';
import {
  closeDownloads,
  downloadsRequested,
  downloadsWindowServerState,
  downloadsWindowState,
  openDownloads,
  subscribeToDownloadsWindow,
  toggleDownloads,
} from '../lib/downloads/downloads-window';
import { pressMyThings } from '../lib/export/export-press';
import { keptAccountOf } from '../lib/kept/kept';
import { useBesidePanel } from '../lib/ui/beside-panel';
import { PLATE } from '../lib/ui/controls';
import { NOTE, explain } from '../lib/ui/explain';
import { useAuth } from './AuthProvider';
import ConfirmKey from './ConfirmKey';
import DockWindow from './DockWindow';
import KeptOffline from './KeptOffline';

/**
 * DOWNLOADS (SPEC-downloads-playlists.md part 4, card R1201-44; Luke, 2026-12-01: "also for downloads give a downloads tab
 * accessable with ctrl j, and on the side bar"): what this person has downloaded through the site in this browser, newest
 * first, each line with FETCH AGAIN and × (the line only, never the file on the computer).
 *
 * Drawn once in `layout.tsx`, like HISTORY. Signed-in members only (decision 1): signed out there is no window, and
 * Ctrl+J is left to the browser. Signed in, Ctrl+J opens and shuts it from anywhere, also while typing in a box (it types
 * nothing there), but not on a page that keeps its own keys (the beat box, the workbench), as Ctrl+K is not.
 */
/** Its first size, and the smallest it goes; it opens beside the side panel, not over its key (R1204-04). */
const DOWNLOADS_WINDOW = { size: { w: 640, h: 480 }, min: { w: 400, h: 240 } };

export default function DownloadsWindow() {
  const state = useSyncExternalStore(subscribeToDownloadsWindow, downloadsWindowState, downloadsWindowServerState);
  const { user, status } = useAuth();
  const member = user !== null && status === 'signed-in';
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const asked = search.toString();
  const query = asked.length === 0 ? '' : `?${asked}`;

  useEffect(() => {
    if (member && downloadsRequested(query)) openDownloads();
  }, [member, query]);

  // Signed out (or not yet signed in), the list held in memory goes too, so a sign-out without a reload cannot show
  // the last account's lines again, nor write them back, when someone signs in (KEPT's sign-out rule).
  useEffect(() => {
    if (!member) void loadDownloadLog(null);
  }, [member]);

  const close = useCallback(() => {
    closeDownloads();
    if (downloadsRequested(query)) {
      const rest = new URLSearchParams(asked);
      rest.delete('downloads');
      const left = rest.toString();
      router.replace(left.length === 0 ? pathname : `${pathname}?${left}`);
    }
  }, [asked, pathname, query, router]);

  useEffect(() => {
    if (!member) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'j' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.repeat) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target !== null && target.closest('[data-own-undo], .debaser-beatbox') !== null) return;
      event.preventDefault();
      // Shutting spends `?downloads=1` as the close key does, so the window does not reopen from the address.
      if (downloadsWindowState().open) close();
      else toggleDownloads();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [member, close]);

  useBesidePanel('downloads', DOWNLOADS_WINDOW, state.open && member);
  if (!state.open || !member) return null;
  return (
    <DockWindow title="DOWNLOADS" onClose={close} id="downloads" defaultSize={DOWNLOADS_WINDOW.size} minSize={DOWNLOADS_WINDOW.min} status="IN THIS BROWSER">
      <DownloadsList userId={user.id} />
      <KeptOffline userId={user.id} />
    </DockWindow>
  );
}

/** The window's inside: the list for this account, read from this browser. */
export function DownloadsList({ userId }: { userId: string }) {
  const log = useSyncExternalStore(subscribeToDownloadLog, downloadLogState, downloadLogServerState);
  const account = keptAccountOf(userId);
  useEffect(() => {
    void loadDownloadLog(account);
  }, [account]);
  const lines = log.account === account ? log.lines : null;
  // A job the server was making when the page last closed is asked about again while its line shows (once per job). Only
  // the page that pressed a zip stops it on closing: another tab closing leaves it be (a zip no page asks about stops
  // after 90 seconds on its own).
  const jobs = (lines ?? [])
    .filter((line) => line.state === 'working' && line.job !== undefined)
    .map((line) => `${line.id}|${line.job}`)
    .join(',');
  useEffect(() => {
    for (const pair of jobs === '' ? [] : jobs.split(',')) {
      const [id, job] = pair.split('|');
      void watchJob({ id, job }, userId);
    }
  }, [jobs, userId]);

  return (
    <section aria-label="Your downloads" data-downloads-list className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1" data-downloads-keys>
        <p className="text-label text-ink" data-downloads-browser-note>
          THE BROWSER&apos;S OWN LIST: ITS ⋯ MENU, DOWNLOADS
        </p>
        {lines !== null && lines.length > 0 ? (
          <ConfirmKey
            label="[ CLEAR ALL ]"
            question="[ YES, CLEAR THE LIST ]"
            onConfirm={() => void clearDownloads()}
            what="Asks first, then clears every line of this list."
            askingWhat="Clears every line of this list now."
            why="Only the list: the files already on your computer stay where they are."
            note={NOTE.undo}
            className={`${PLATE} ml-auto`}
            data-downloads-clear
          />
        ) : null}
      </div>

      {lines === null ? (
        <p className="p-2 text-label font-bold text-ink">READING YOUR LIST...</p>
      ) : lines.length === 0 ? (
        <p className="p-2 text-label text-ink" data-downloads-empty>
          NOTHING DOWNLOADED THROUGH THE SITE IN THIS BROWSER YET.
        </p>
      ) : (
        <ul>
          {lines.map((line) => (
            <DownloadLineRow key={line.id} line={line} userId={userId} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function DownloadLineRow({ line, userId }: { line: DownloadLine; userId: string }) {
  const [asking, setAsking] = useState(false);
  const again = async () => {
    setAsking(true);
    try {
      await fetchAgain(line, userId, { pressDownload, pressMyThings });
    } finally {
      setAsking(false);
    }
  };

  return (
    <li className="rule-pixel flex items-center gap-2 py-1" data-downloads-line={line.id} data-downloads-state={line.state}>
      <span className="min-w-0 flex-1 px-1">
        {openHref(line) === null ? (
          <span className="block truncate text-label font-bold text-ink">{line.title}</span>
        ) : (
          <Link href={openHref(line) ?? ''} className="block truncate text-label font-bold text-ink hover:underline focus-visible:underline" data-downloads-open {...(line.again.thing === 'export' ? explain('Opens your ACCOUNT page, where DOWNLOAD MY THINGS is.', 'To make the file again.') : explain('Finds this on MEDIA, searched by its title.', 'To play it or see it where it lives.'))}>
            {line.title}
          </Link>
        )}
        <span className="block truncate text-label text-ink">
          {line.from} · {line.as} · {whenWords(line.at)}
        </span>
        <span className="block whitespace-normal text-label text-ink" role="status" data-downloads-said>
          {asking
            ? 'ASKING AGAIN…'
            : line.state === 'working'
              ? (line.words ?? 'STARTING')
              : line.state === 'sent'
                ? 'SENT TO YOUR BROWSER ✓'
                : `FAILED: ${line.words ?? "IT COULDN'T BE DOWNLOADED JUST NOW."}`}
        </span>
        {line.state === 'working' ? (
          // The job's own bar: how far the server has got making the file (empty until it knows).
          <span
            className="mt-1 block h-1 bg-chrome-dark"
            role="progressbar"
            aria-label={`How far the server has got with "${line.title}"`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={typeof line.percent === 'number' ? Math.round(line.percent) : undefined}
            data-downloads-bar
          >
            <span className="block h-full bg-sun" style={{ width: `${typeof line.percent === 'number' ? line.percent : 0}%` }} />
          </span>
        ) : null}
      </span>
      <button
        type="button"
        onClick={() => void again()}
        disabled={asking || line.state === 'working'}
        className={PLATE}
        aria-label={`Fetch "${line.title}" again`}
        data-downloads-again
        {...explain('Asks for the same file again: your browser saves a fresh copy.', "Your browser's own download bar shows how far it has got.")}
      >
        [ FETCH AGAIN ]
      </button>
      <button
        type="button"
        onClick={() => void forgetDownload(line.id)}
        className={PLATE}
        aria-label={`Clear "${line.title}" from the list`}
        data-downloads-forget
        {...explain('Clears this one line from the list.', 'Only the line: the file on your computer stays where it is.')}
      >
        [ × ]
      </button>
    </li>
  );
}
