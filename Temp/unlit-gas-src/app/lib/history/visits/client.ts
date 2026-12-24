'use client';

import { readPaused } from '../../recommender/history';
import { getSupabaseBrowserClient } from '../../supabase/client';
import { readPlaysPaused, signedInForHistory } from '../plays';
import { visitsRepository, type RuleDone, type VisitsRepository } from './repository';
import { MOST_LINES, type BroughtSource, type SiteRule, type Visit } from './types';

/**
 * The browser's half of the lines brought in: who is asking decides where they are kept (the account's tables, the mock site's copy
 * here, or nowhere for a visitor), and the window redraws after any change. Reads and writes go only to the person's own lines.
 */
const listeners = new Set<() => void>();
const redraw = () => listeners.forEach((listener) => listener());

export function subscribeVisits(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The changes to what suggestions may learn from: the key, a site rule, [ X ] and ERASE, and not an import (it takes
 * effect at the next read, so nothing on screen moves). The word left in storage tells another tab (`suggest.ts`).
 */
const steering = new Set<() => void>();
export const BROUGHT_CHANGED_KEY = 'debaser.visits.changed';

export function subscribeSteering(listener: () => void): () => void {
  steering.add(listener);
  return () => {
    steering.delete(listener);
  };
}

const changed = () => {
  redraw();
  try {
    window.localStorage.setItem(BROUGHT_CHANGED_KEY, `${Date.now()}:${Math.random()}`);
  } catch {
    // Another tab learns of it at its next read.
  }
  steering.forEach((listener) => listener());
};

/** The repository for whoever is signed in, or null for a visitor (the window says it needs an account). */
export async function visitsFor(): Promise<VisitsRepository | null> {
  return visitsRepository(await signedInForHistory(), () => readPlaysPaused().catch(() => readPaused()).catch(() => true));
}

export async function readVisits(limit = MOST_LINES): Promise<Visit[]> {
  return (await (await visitsFor())?.list(limit)) ?? [];
}

export async function countVisits(): Promise<number> {
  return (await (await visitsFor())?.count()) ?? 0;
}

export async function readRules(): Promise<SiteRule[]> {
  return (await (await visitsFor())?.rules()) ?? [];
}

export async function removeVisit(id: string): Promise<boolean> {
  const done = (await (await visitsFor())?.remove(id)) ?? false;
  changed();
  return done;
}

/** ERASE one source's lines, or all of them (and every Watch Later line) when `source` is null. */
export async function eraseVisits(source: BroughtSource | null): Promise<boolean> {
  const done = (await (await visitsFor())?.erase(source)) ?? true;
  changed();
  return done;
}

/** FORGET THIS SITE ('forget') or DON'T LEARN FROM THIS SITE ('dont-learn'): lines gone, or null when it could not be done. */
export async function ruleSite(site: string, rule: SiteRule['rule']): Promise<RuleDone | null> {
  const gone = (await (await visitsFor())?.setRule(site, rule)) ?? null;
  changed();
  return gone;
}

export async function clearRule(site: string): Promise<boolean> {
  const done = (await (await visitsFor())?.clearRule(site)) ?? false;
  changed();
  return done;
}

/** After an import: the window redraws. */
export function visitsChanged(): void {
  redraw();
}

/* --- LEARN FROM BROUGHT-IN HISTORY (the PRIVACY tab's switch; `user_history_settings.learn_from_visits`) ----------------- */

const MOCK_LEARN = 'debaser.visits.learn.mock.v1';

/** Whether what was brought in may steer suggestions. On unless switched off; a switch that cannot be read is taken as off. */
export async function readLearn(): Promise<boolean> {
  const db = getSupabaseBrowserClient();
  if (db === null) {
    try {
      return window.localStorage.getItem(MOCK_LEARN) !== '0';
    } catch {
      return false;
    }
  }
  if (!(await signedInForHistory())) return false;
  const { data, error } = await db.from('user_history_settings').select('learn_from_visits').maybeSingle();
  return error === null && data?.learn_from_visits !== false;
}

export async function setLearn(on: boolean): Promise<boolean> {
  const db = getSupabaseBrowserClient();
  if (db === null) {
    try {
      window.localStorage.setItem(MOCK_LEARN, on ? '1' : '0');
    } catch {
      return false;
    }
    changed();
    return true;
  }
  const { data } = await db.auth.getSession();
  const person = data.session?.user.id;
  if (!person) return false;
  const { error } = await db.from('user_history_settings').upsert({ person, learn_from_visits: on, changed_at: new Date().toISOString() });
  changed();
  return error === null;
}
