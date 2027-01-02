import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '../../supabase/client';
import { HISTORY_DATA_SOURCE } from '../repository';
import type { SavedLine } from './takeout-visits';
import { CHUNK, HistoryPaused, MOST_LINES, type AddResult, type BroughtSource, type SiteRule, type Visit, type VisitIn } from './types';
import { eraseLaterUnder, pausedOrUnknown, type LaterErase } from './account-guards';
import { addLater, addVisits, EMPTY_STATE, laterWithoutSite, setRule as setRuleIn, type LaterRow, type VisitsState } from './visits-core';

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
  /** Erase one source's lines (YouTube's Watch Later lines with YouTube's), or every line and every Watch Later line when `source` is null. */
  erase(source: BroughtSource | null): Promise<boolean>;
  /** Erase what one browser's own history brought (step 3), by the name its lines carry, whatever their source. */
  eraseBrowser(browser: string): Promise<boolean>;
  rules(): Promise<SiteRule[]>;
  /** FORGET or DON'T LEARN: how many lines went, or null if it could not be done. */
  setRule(site: string, rule: SiteRule['rule']): Promise<RuleDone | null>;
  clearRule(site: string): Promise<boolean>;
};

/** FORGET / DON'T LEARN done: the log lines the rule's own delete took, and what happened to the Watch Later lines (FORGET only). */
export type RuleDone = { gone: number; later: LaterErase };

export { HistoryPaused };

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

function readLater(): LaterRow[] {
  try {
    const rows = JSON.parse(window.localStorage.getItem(MOCK_LATER) ?? '[]') as LaterRow[];
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}

/** The mock site's Watch Later rows and site rules, shared with the WATCH LATER list (`../../watch-later/repository.ts`): one copy, two readers. */
export const readMockLater = (): LaterRow[] => readLater();
export const keepMockLater = (rows: readonly LaterRow[]): void => window.localStorage.setItem(MOCK_LATER, JSON.stringify(rows));
export const readMockRules = (): SiteRule[] => readState().rules;

function createMockVisits(paused: () => Promise<boolean>): VisitsRepository {
  return {
    async add(lines) {
      if (await paused().catch(() => true)) throw new HistoryPaused('history is paused');
      const { state, result } = addVisits(readState(), lines, Date.now());
      if (!keep(state)) throw new Error('could not keep');
      return result;
    },
    async addSaved(lines) {
      // Like the watches: a paused history takes nothing (one that cannot be read counts as paused), and a forgotten site is never taken again.
      if (await paused().catch(() => true)) throw new HistoryPaused('history is paused');
      const { rows, result } = addLater(readLater(), lines, readState().rules);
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
      // YouTube's go with YouTube; what was saved by hand from another site stays until everything is erased.
      if (source === null) window.localStorage.removeItem(MOCK_LATER);
      else if (source === 'youtube') keepMockLater(readLater().filter((row) => (row.source ?? 'youtube') !== 'youtube'));
      return keep({ ...state, visits: source === null ? [] : state.visits.filter((visit) => visit.source !== source) });
    },
    async eraseBrowser(browser) {
      const state = readState();
      return browser !== '' && keep({ ...state, visits: state.visits.filter((visit) => visit.browser !== browser) });
    },
    async rules() {
      return readState().rules;
    },
    async setRule(site, rule) {
      try {
        const { state, gone } = setRuleIn(readState(), site, rule);
        // The rule and the log first; Watch Later only once that is kept (both or neither).
        if (!keep(state)) return null;
        let later = 0;
        if (rule === 'forget') {
          const before = readLater();
          const after = laterWithoutSite(before, state.rules[state.rules.length - 1].site);
          window.localStorage.setItem(MOCK_LATER, JSON.stringify(after));
          later = before.length - after.length;
        }
        return { gone, later: { gone: later, left: 0, incomplete: false } };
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

/** Rows asked for in one request (the server's own cap is a thousand). */
const PAGE = 1000;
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

function createSupabaseVisits(client: SupabaseClient, paused: () => Promise<boolean>): VisitsRepository {
  return {
    async add(lines) {
      const total: AddResult = { added: 0, had: 0, refused: 0 };
      for (let at = 0; at < lines.length; at += CHUNK) {
        const { data, error } = await client.rpc('user_visits_add', { p_lines: lines.slice(at, at + CHUNK).map((line) => ({ source: line.source, browser: line.browser ?? '', address: line.address, title: line.title, maker: line.maker, at: Math.floor(line.at / 1000) * 1000, dayOnly: line.dayOnly === true })) });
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
      // The table has no pause or site rule of its own, so both are kept here, before anything is written. Both reads fail closed: the
      // injected one (the site's own pause) and one made here from the database itself; either one saying "paused" or "cannot tell" stops it.
      if ((await paused().catch(() => true)) || (await pausedOrUnknown(client))) throw new HistoryPaused('history is paused');
      const { data: ruled, error: ruleError } = await client.from('user_site_rules').select('site, rule').eq('rule', 'forget');
      if (ruleError !== null) throw new Error('could not keep');
      const rules = (ruled ?? []).map((row) => ({ site: String(row.site), rule: 'forget' }) as SiteRule);
      const total: AddResult = { added: 0, had: 0, refused: 0 };
      for (let at = 0; at < lines.length; at += CHUNK) {
        const allowed = addLater([], lines.slice(at, at + CHUNK), rules);
        total.refused += allowed.result.refused;
        const chunk = allowed.rows.map((row) => ({ address: row.address, addedAt: row.addedAt }));
        if (chunk.length === 0) continue;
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
      // The server answers at most a thousand rows at a time (its own cap), so a longer read goes page by page, newest first.
      const want = Math.min(limit, MOST_LINES);
      const rows: Visit[] = [];
      while (rows.length < want) {
        const { data, error } = await client
          .from('user_visits')
          .select(COLUMNS)
          .order('visited_at', { ascending: false })
          .order('id', { ascending: false })
          .range(rows.length, Math.min(rows.length + PAGE, want) - 1);
        if (error !== null) throw new Error('could not read');
        const page = (data ?? []).map((row) => toVisit(row as Record<string, unknown>));
        rows.push(...page);
        if (page.length === 0) break;
      }
      return rows;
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
      // YouTube's Watch Later lines go with YouTube, every line with everything; what was saved by hand from another site stays.
      if (source !== null && source !== 'youtube') return true;
      const later = client.from('watch_later').delete().eq('person', person);
      return (await (source === null ? later : later.eq('source', 'youtube'))).error === null;
    },
    async eraseBrowser(browser) {
      const { data } = await client.auth.getSession();
      const person = data.session?.user.id;
      // A name is asked for always: an empty one would match every line that came from a file.
      if (!person || browser === '') return false;
      const { error } = await client.from('user_visits').delete().eq('person', person).eq('browser', browser);
      return error === null;
    },
    async rules() {
      const { data, error } = await client.from('user_site_rules').select('site, rule').order('site');
      if (error !== null) throw new Error('could not read');
      return (data ?? []).map((row) => ({ site: String(row.site), rule: row.rule === 'forget' ? 'forget' : 'dont-learn' }) as SiteRule);
    },
    async setRule(site, rule) {
      const { data, error } = await client.rpc('user_site_rule_set', { p_site: site, p_rule: rule });
      if (error !== null) return null;
      // The rule is saved and the log lines erased by now; what Watch Later does next is reported, never turned into a plain failure.
      const done: RuleDone = { gone: Number(data ?? 0), later: { gone: 0, left: 0, incomplete: false } };
      if (rule === 'forget') {
        // The rule's own delete covers the lines in the log only; the member may delete their own Watch Later rows, picked by HOST.
        const name = site.trim().toLowerCase().replace(/^www\./, '');
        if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(name)) {
          const { data: session } = await client.auth.getSession();
          const person = session.session?.user.id;
          if (person) {
            done.later = await eraseLaterUnder(client, person, name);
          }
        }
      }
      return done;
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
  return (account ??= createSupabaseVisits(client, paused));
}
