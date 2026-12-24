import { NOTIFICATIONS_DATA_SOURCE } from '../notifications/repository';
import { getSupabaseBrowserClient } from '../supabase/client';

/**
 * The phones that asked to be pinged (R1130-71 pings): `push_subscriptions` in Supabase (20261205081342_phone_pings.sql),
 * or a stand-in kept in this browser for the mock data source. Follows the notifications switch
 * (`NEXT_PUBLIC_NOTIFICATIONS_DATA_SOURCE`), since pings are the bell's lines reaching a phone.
 *
 * Nothing here is trusted for who may do what: a phone is added only through the database's `push_subscribe` (signed in,
 * not a guest, a real push service), and Row Level Security lets a member see and remove only their own.
 */
export type PhoneSubscription = { endpoint: string; p256dh: string; auth: string; label: string };

export interface PushRepository {
  readonly source: 'mock' | 'supabase';
  add(phone: PhoneSubscription): Promise<void>;
  remove(endpoint: string): Promise<void>;
  /** Whether the signed-in member's phones include this one. Throws when it could not be asked, rather than saying no. */
  has(endpoint: string): Promise<boolean>;
}

/** The mock's phones, in this browser (the drive reads them to see what the switch sent). */
export const MOCK_PUSH_KEY = 'debaser:mock-push-subscriptions';

function mockRead(): PhoneSubscription[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(MOCK_PUSH_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as PhoneSubscription[]) : [];
  } catch {
    return [];
  }
}

const mock: PushRepository = {
  source: 'mock',
  async add(phone) {
    window.localStorage.setItem(MOCK_PUSH_KEY, JSON.stringify([...mockRead().filter((p) => p.endpoint !== phone.endpoint), phone]));
  },
  async remove(endpoint) {
    window.localStorage.setItem(MOCK_PUSH_KEY, JSON.stringify(mockRead().filter((p) => p.endpoint !== endpoint)));
  },
  async has(endpoint) {
    return mockRead().some((p) => p.endpoint === endpoint);
  },
};

function client() {
  const db = getSupabaseBrowserClient();
  if (db === null) throw new Error('PINGS NEED SUPABASE.');
  return db;
}

const supabase: PushRepository = {
  source: 'supabase',
  async add(phone) {
    const { error } = await client().rpc('push_subscribe', { p_endpoint: phone.endpoint, p_p256dh: phone.p256dh, p_auth: phone.auth, p_label: phone.label });
    if (error !== null) throw new Error('THIS PHONE COULD NOT BE ADDED.');
  },
  async remove(endpoint) {
    const { error } = await client().from('push_subscriptions').delete().eq('endpoint', endpoint);
    if (error !== null) throw new Error('THIS PHONE COULD NOT BE TAKEN OFF.');
  },
  async has(endpoint) {
    // Without a signed-in session (a token refresh that failed) the row rules answer an empty list, which is not a no.
    const { data: signedIn } = await client().auth.getSession();
    if (signedIn.session === null) throw new Error('THIS PHONE COULD NOT BE LOOKED UP.');
    const { data, error } = await client().from('push_subscriptions').select('id').eq('endpoint', endpoint).limit(1);
    // Not asked is not "no": the switch drops this browser's subscription only on a definite no (client.ts).
    if (error !== null) throw new Error('THIS PHONE COULD NOT BE LOOKED UP.');
    return Array.isArray(data) && data.length > 0;
  },
};

export function getPushRepository(): PushRepository {
  return NOTIFICATIONS_DATA_SOURCE === 'supabase' ? supabase : mock;
}
