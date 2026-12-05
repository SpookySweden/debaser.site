import { createClient } from '@supabase/supabase-js';
import { handlePush, pushJson } from '../../../lib/push/send';

/**
 * Phone pings (R1130-71; Luke's database OK, 2026-12-05), called by the database's two triggers
 * (20261205081342_phone_pings.sql) the moment a bell line or a message is written for somebody with a phone turned on:
 *
 *   POST /api/notify/push   header x-notify-push-secret: <the lock>   body { source: 'bell' | 'message', id }
 *     ->  { phones, sent, gone, failed }
 *
 * Like the weekly email, this route holds no database key: the lock is the database's own (in its vault) and the database
 * checks it in every call. The one key here is the site's ping signature (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY, placed by
 * Luke's RUN-ME-pings-key.cmd). Each ping is locked so only that phone can read it, and goes only to a real push service
 * (lib/push/endpoint.ts). A phone the push service says is gone (404, 410) is removed. The work is lib/push/send.ts.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const SEND_TIMEOUT_MS = 8_000;

export async function POST(request: Request): Promise<Response> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  if (!supabaseUrl || !publicKey) return pushJson({ error: 'Pings are not set up on this server.' }, 503);
  const vapidPublic = process.env.VAPID_PUBLIC_KEY ?? '';
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY ?? '';
  const db = createClient(supabaseUrl, publicKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return handlePush(request, {
    rpc: async (name, args) => {
      const { data, error } = await db.rpc(name, args);
      return { data, error };
    },
    send: async (endpoint, init) => {
      const response = await fetch(endpoint, { method: init.method, headers: init.headers, body: init.body as BodyInit, signal: AbortSignal.timeout(SEND_TIMEOUT_MS), redirect: 'manual' });
      return response.status;
    },
    vapid: vapidPublic !== '' && vapidPrivate !== '' ? { publicKey: vapidPublic, privateKey: vapidPrivate } : null,
  });
}
