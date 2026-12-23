import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '../supabase/client';
import { HISTORY_DATA_SOURCE } from '../history/repository';
import { keepMockLater, readMockLater, readMockRules } from '../history/visits/repository';
import type { SiteRule } from '../history/visits/types';
import { doneIn, fit, isForgotten, namedIn, newestFirst, notDoneIn, savedInto, takenFrom, thingsOf, type LaterKind, type LaterThing, type SavedAs, type Words } from './later';

/**
 * Where WATCH LATER is kept (SPEC-bring-your-history.md, step 2): the account's `watch_later` table (migration 20261217161318; the
 * database is the lock: owner only, guests shut out), or the mock site's copy in this browser, the same one the Takeout import fills.
 * Every write is to the person's own line. Both halves reject when they could not read or write.
 */
export type LaterRepository = {
  /** Every line not taken out, newest saved first. */
  list(person: string): Promise<LaterThing[]>;
  /** A save by hand: PAUSE does not stop it, FORGET THIS SITE does. */
  save(person: string, thing: LaterThing): Promise<SavedAs>;
  take(person: string, address: string): Promise<void>;
  /** What YouTube calls a brought-in video, or that it is gone. */
  name(person: string, address: string, words: Words): Promise<void>;
  /** Watched to nine tenths or its end (or marked by hand): the line moves to the DONE part and is kept 30 days. A line already DONE keeps its first date. */
  done(person: string, address: string, at: number): Promise<void>;
  /** Back on the list, to watch again. */
  notDone(person: string, address: string): Promise<void>;
};

const mock: LaterRepository = {
  async list() {
    return thingsOf(readMockLater());
  },
  async save(_person, thing) {
    const { rows, as } = savedInto(readMockLater(), thing, readMockRules());
    if (as === 'saved') keepMockLater(rows);
    return as;
  },
  async take(_person, address) {
    keepMockLater(takenFrom(readMockLater(), address));
  },
  async name(_person, address, words) {
    keepMockLater(namedIn(readMockLater(), address, words));
  },
  async done(_person, address, at) {
    keepMockLater(doneIn(readMockLater(), address, at));
  },
  async notDone(_person, address) {
    keepMockLater(notDoneIn(readMockLater(), address));
  },
};

/** Rows asked for in one request (the server's own cap is a thousand). */
const PAGE = 1000;
const COLUMNS = 'address, source, kind, title, maker, picture, length_seconds, added_at, done_at, gone_at';

function toThing(row: Record<string, unknown>): LaterThing {
  return {
    address: String(row.address),
    source: String(row.source),
    kind: row.kind as LaterKind,
    title: String(row.title ?? ''),
    maker: String(row.maker ?? ''),
    picture: typeof row.picture === 'string' ? row.picture : null,
    seconds: typeof row.length_seconds === 'number' ? row.length_seconds : null,
    addedAt: Date.parse(String(row.added_at)),
    gone: row.gone_at !== null && row.gone_at !== undefined,
    doneAt: typeof row.done_at === 'string' ? Date.parse(row.done_at) : null,
  };
}

function account(client: SupabaseClient): LaterRepository {
  return {
    async list(person) {
      const things: LaterThing[] = [];
      for (;;) {
        const { data, error } = await client
          .from('watch_later')
          .select(COLUMNS)
          .eq('person', person)
          .is('removed_at', null)
          .order('added_at', { ascending: false })
          .order('address')
          .range(things.length, things.length + PAGE - 1);
        if (error !== null) throw new Error('could not read');
        things.push(...(data ?? []).map((row) => toThing(row as Record<string, unknown>)));
        if ((data ?? []).length < PAGE) return things.sort(newestFirst);
      }
    },
    async save(person, thing) {
      // The table has no site rule of its own, so FORGET is kept here, before anything is written.
      const { data: ruled, error: ruleError } = await client.from('user_site_rules').select('site, rule').eq('rule', 'forget');
      if (ruleError !== null) throw new Error('could not keep');
      if (isForgotten(thing.address, (ruled ?? []).map((row) => ({ site: String(row.site), rule: 'forget' }) as SiteRule))) return 'forgotten';
      const line = fit(thing);
      const { error } = await client.from('watch_later').upsert(
        // Over a line once taken out too: its marker becomes a line again, because this is a press.
        { person, address: line.address, source: line.source, kind: line.kind, title: line.title, maker: line.maker, picture: line.picture, length_seconds: line.seconds, added_at: new Date(line.addedAt).toISOString(), done_at: null, gone_at: null, removed_at: null },
        { onConflict: 'person,address' },
      );
      if (error === null) return 'saved';
      // `watch_later_cap`: 10,000 lines each.
      if (error.code === '54000') return 'full';
      throw new Error('could not keep');
    },
    async take(person, address) {
      // The marker the nightly job makes too: the words go, the address stays, so YouTube's list never brings it back.
      const { error } = await client.from('watch_later').update({ removed_at: new Date().toISOString(), title: '', maker: '', picture: null }).eq('person', person).eq('address', address);
      if (error !== null) throw new Error('could not take it out');
    },
    async name(person, address, words) {
      const change = words === 'gone' ? { gone_at: new Date().toISOString() } : { title: words.title.slice(0, 300), maker: words.maker.slice(0, 100) };
      const { error } = await client.from('watch_later').update(change).eq('person', person).eq('address', address).is('removed_at', null);
      if (error !== null) throw new Error('could not keep');
    },
    async done(person, address, at) {
      // Only a line still to watch: the first time it was watched stays its date. A line that is not on the list matches nothing.
      const { error } = await client.from('watch_later').update({ done_at: new Date(at).toISOString() }).eq('person', person).eq('address', address).is('removed_at', null).is('done_at', null);
      if (error !== null) throw new Error('could not keep');
    },
    async notDone(person, address) {
      const { error } = await client.from('watch_later').update({ done_at: null }).eq('person', person).eq('address', address).is('removed_at', null);
      if (error !== null) throw new Error('could not keep');
    },
  };
}

let kept: LaterRepository | null = null;

/** WATCH LATER for a signed-in person. Null only where the site has neither the mock nor a database to ask. */
export function laterRepository(): LaterRepository | null {
  if (HISTORY_DATA_SOURCE === 'mock') return mock;
  const client = getSupabaseBrowserClient();
  return client === null ? null : (kept ??= account(client));
}
