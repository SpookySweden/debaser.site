'use client';

import { useEffect, useState } from 'react';
import { readHistory, readHistoryKept, subscribeHistory } from './history';
import type { HistoryRow } from './types';

/**
 * The reader's own FOR YOU history (SPEC-recommender.md), for MEDIA's lists to order by: null until it has been read
 * once (signed out it reads as empty at once), then kept current after NOT FOR ME, ERASE or a forgotten row.
 * A member's history kept in this browser answers first (R1130-64), until the fresh read replaces it. These rows only
 * order lists; nothing here is shown to the person as their history (PRIVACY reads the fresh read alone).
 */
export function useHistoryRows(limit = 3000): HistoryRow[] | null {
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  useEffect(() => {
    let live = true;
    let fresh = false;
    void readHistoryKept(limit)
      .then((kept) => live && !fresh && kept !== null && setRows((current) => current ?? kept))
      .catch(() => {
        // Nothing kept: the fresh read answers alone.
      });
    const read = () => {
      void readHistory(limit)
        .then((found) => {
          fresh = true;
          if (live) setRows(found);
        })
        .catch(() => live && setRows([]));
    };
    read();
    const stop = subscribeHistory(read);
    return () => {
      live = false;
      stop();
    };
  }, [limit]);
  return rows;
}
