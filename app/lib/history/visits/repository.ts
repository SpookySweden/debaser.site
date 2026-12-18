import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '../../supabase/client';
import { HISTORY_DATA_SOURCE } from '../repository';
import type { SavedLine } from './takeout-visits';
import { CHUNK, MOST_LINES, type AddResult, type BroughtSource, type SiteRule, type Visit, type VisitIn } from './types';
import { addVisits, EMPTY_STATE, setRule as setRuleIn, type VisitsState } from './visits-core';

/**
 * Where the lines brought in are kept (`user_visits`, `user_site_rules`, `watch_later`; migration 20261217161318). Both halves answer
 * the same questions: the account's tables for a signed-in person on the real site (the database is the lock: owner only, guests
 * shut out, a paused history refused), the mock site's copy in this browser otherwise. A visitor has none: it needs an account.
 */
export type VisitsRepository = {
  /** Lines in, in chunks the database takes. Rejects with `PAUSED` when history is paused. */
  add(lines: readonly VisitIn[]): Promise<AddResult>;
  /** Watch Later lines in: a line once taken away stays taken away (its marker stays). */
  addSaved(lines: readonly SavedLine[]): Promise<AddResult>;
  /** The newest lines first, at most `limit`. */
  list(limit: number): Promise<Visit[]>;
  count(): Promise<number>;
  remove(id: string): Promise<boolean>;
  /** Erase one source's lines, or every line (and every Watch Later line) when `source` is null. */
  erase(source: BroughtSource | null): Promise<boolean>;
  rules(): Promise<SiteRule[]>;
  /** FORGET or DON'T LEARN: how many lines went, or null if it could not be done. */
  setRule(site: string, rule: SiteRule['rule']): Promise<number | null>;
  clearRule(site: string): Promise<boolean>;
};

export class HistoryPaused extends Error {}

/* --- the mock site's copy ------------------------------------------------------------------------- */

const MOCK_KEY = 'debaser.visits.mock.v1';
const MOCK_LATER = 'debaser.watch-later.mock.v1';

function readState(): VisitsState {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(MOCK_KEY) ?? 'null') as VisitsState | null;
    return parsed !== null && Array.isArray(parsed.visits) && Array.isArray(parsed.rules) ? parsed : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

function keep(state: VisitsState): boolean {
  try {
    window.localStorage.setItem(MOCK_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/** Newest first, the way the account's index reads them. */
const newestFirst = (a: Visit, b: Visit) => Date.parse(b.visitedAt) - Date.parse(a.visitedAt) || Number(b.id) - Number(a.id);

/** A mock Watch Later line: address, when added, and a marker once taken away. */
type LaterRow = { address: string; addedAt: number; removed: boolean };

function createMockVisits(paused: () => Promise<boolean>): VisitsRepository {
  return {
    async add(lines) {
      if (await paused()) throw new HistoryPaused('history is paused');
      const { state, result } = addVisits(readState(), lines, Date.now());
      if (!keep(state)) throw new Error('could not keep');
      return result;
    },
    async addSaved(lines) {
      let rows: LaterRow[] = [];
      try {
        rows = JSON.parse(window.localStorage.getItem(MOCK_LATER) ?? '[]') as LaterRow[];
      } catch {
        rows = [];
      }
      const result: AddResult = { added: 0, had: 0, refused: 0 };
      for (const line of lines) {
        if (rows.some((row) => row.address === line.address)) result.had += 1;
        else {
          rows.push({ address: line.address, addedAt: line.addedAt, removed: false });
          result.added += 1;
        }
      }
      window.localStorage.setItem(MOCK_LATER, JSON.stringify(rows));
      return result;
    },
    async list(limit) {
      return [...readState().visits].sort(newestFirst).slice(0, limit);
    },
    async count() {
      return readState().visits.length;
    },
    async remove(id) {
      const state = readState();
      return keep({ ...state, visits: state.visits.filter((visit) => visit.id !== id) });
    },
    async erase(source) {
      const state = readState();
      if (source === null) window.localStorage.removeItem(MOCK_LATER);
      return keep({ ...state, visits: source === null ? [] : state.visits.filter((visit) => visit.source !== source) });
    },
    async rules() {
      return readState().rules;
    },
    async setRule(site, rule) {
      try {
        const { state, gone } = setRuleIn(readState(), site, rule);
        return keep(state) ? gone : null;
      } catch {
        return null;
      }
    },
    async clearRule(site) {
      const state = readState();
      return keep({ ...state, rules: state.rules.filter((rule) => rule.site !== site) });
    },
  };
}

/* --- the account's tables ------------------------------------------------------------------------- */

const COLUMNS = 'id, source, browser, address, site, title, maker, visited_at, day_only';

function toVisit(row: Record<string, unknown>): Visit {
  return {
    id: String(row.id),
    source: row.source as BroughtSource,
    browser: String(row.browser ?? ''),
    address: String(row.address ?? ''),
    site: String(row.site ?? ''),
    title: String(row.title ?? ''),
    maker: String(row.maker ?? ''),
    visitedAt: String(row.visited_at),
    dayOnly: row.day_only === true,
  };
}

function createSupabaseVisits(client: SupabaseClient): VisitsRepository {
  return {
    async add(lines) {
      const total: AddResult = { added: 0, had: 0, refused: 0 };
      for (let at = 0; at < lines.length; at += CHUNK) {
        const { data, error } = await client.rpc('user_visits_add', { p_lines: lines.slice(at, at + CHUNK).map((line) => ({ source: line.source, browser: line.browser ?? '', address: line.address, title: line.title, maker: line.maker, at: line.at, dayOnly: line.dayOnly === true })) });
        if (error !== null) {
          if (/paused/i.test(error.message)) throw new HistoryPaused('history is paused');
          throw new Error('could not keep');
        }
        const said = data as Partial<AddResult> | null;
        total.added += said?.added ?? 0;
        total.had += said?.had ?? 0;
        total.refused += said?.refused ?? 0;
      }
      return total;
    },
    async addSaved(lines) {
      const { data } = await client.auth.getSession();
      const person = data.session?.user.id;
      if (!person) throw new Error('sign in first');
      const total: AddResult = { added: 0, had: 0, refused: 0 };
      for (let at = 0; at < lines.length; at += CHUNK) {
        const chunk = lines.slice(at, at + CHUNK);
        // ignoreDuplicates: a line already there, or taken away (its marker), is left exactly as it is.
        const { data: put, error } = await client
          .from('watch_later')
          .upsert(chunk.map((line) => ({ person, address: line.address, source: 'youtube', kind: 'video', added_at: new Date(line.addedAt).toISOString() })), { onConflict: 'person,address', ignoreDuplicates: true })
          .select('address');
        if (error !== null) throw new Error('could not keep');
        total.added += put?.length ?? 0;
        total.had += chunk.length - (put?.length ?? 0);
      }
      return total;
    },
    async list(limit) {
      const { data, error } = await client.from('user_visits').select(COLUMNS).order('visited_at', { ascending: false }).order('id', { ascending: false }).limit(Math.min(limit, MOST_LINES));
      if (error !== null) throw new Error('could not read');
      return (data ?? []).map((row) => toVisit(row as Record<string, unknown>));
    },
    async count() {
      const { count, error } = await client.from('user_visits').select('id', { count: 'exact', head: true });
      return error === null ? (count ?? 0) : 0;
    },
    async remove(id) {
      const { error } = await client.from('user_visits').delete().eq('id', id);
      return error === null;
    },
    async erase(source) {
      const { data } = await client.auth.getSession();
      const person = data.session?.user.id;
      if (!person) return false;
      const query = client.from('user_visits').delete().eq('person', person);
      const { error } = await (source === null ? query : query.eq('source', source));
      if (error !== null) return false;
      if (source !== null) return true;
      return (await client.from('watch_later').delete().eq('person', person)).error === null;
    },
    async rules() {
      const { data, error } = await client.from('user_site_rules').select('site, rule').order('site');
      if (error !== null) throw new Error('could not read');
      return (data ?? []).map((row) => ({ site: String(row.site), rule: row.rule === 'forget' ? 'forget' : 'dont-learn' }) as SiteRule);
    },
    async setRule(site, rule) {
      const { data, error } = await client.rpc('user_site_rule_set', { p_site: site, p_rule: rule });
      return error === null ? Number(data ?? 0) : null;
    },
    async clearRule(site) {
      const { data } = await client.auth.getSession();
      const person = data.session?.user.id;
      if (!person) return false;
      const { error } = await client.from('user_site_rules').delete().eq('person', person).eq('site', site);
      return error === null;
    },
  };
}

let mock: VisitsRepository | null = null;
let account: VisitsRepository | null = null;

/** The lines brought in for this person: null for a visitor (it needs an account). `paused` is HISTORY's PAUSE, read when the mock site takes lines. */
export function visitsRepository(signedIn: boolean, paused: () => Promise<boolean>): VisitsRepository | null {
  if (HISTORY_DATA_SOURCE === 'mock') return (mock ??= createMockVisits(paused));
  const client = getSupabaseBrowserClient();
  if (!signedIn || client === null) return null;
  return (account ??= createSupabaseVisits(client));
}
