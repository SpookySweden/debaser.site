'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { keptAccountOf } from '../kept/kept';
import { downloadBadge } from './download-badge';
import type { DownloadLine } from './download-log';
import { downloadLogServerState, downloadLogState, loadDownloadLog, subscribeToDownloadLog } from './download-log-store';
import { watchJob } from './download-press';

const NONE: readonly DownloadLine[] = [];

/**
 * The DOWNLOADS key's figure for the signed-in `userId` (`downloadBadge`, R1204-14), read from this browser's list of
 * downloads. A job the server was making when the page last closed is watched again from here too (once per job, shared with
 * the window's own watch), so the figure keeps moving with the window shut.
 */
export function useDownloadBadge(userId: string): string | null {
  const log = useSyncExternalStore(subscribeToDownloadLog, downloadLogState, downloadLogServerState);
  const account = keptAccountOf(userId);
  useEffect(() => {
    void loadDownloadLog(account);
  }, [account]);
  const lines = log.account === account ? log.lines : NONE;
  const jobs = lines.filter((line) => line.state === 'working' && line.job !== undefined).map((line) => `${line.id}|${line.job}`).join(',');
  useEffect(() => {
    for (const pair of jobs === '' ? [] : jobs.split(',')) {
      const [id, job] = pair.split('|');
      void watchJob({ id, job }, userId).catch(() => undefined);
    }
  }, [jobs, userId]);
  return downloadBadge(lines);
}
