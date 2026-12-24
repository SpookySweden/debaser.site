import { buildPushPayload } from '@block65/webcrypto-web-push';
import { isPushEndpoint } from './endpoint';
import { pingFrom, type PingRow } from './message';

/**
 * The ping route's work (app/api/notify/push/route.ts), apart from where its database and network come from, so a check
 * can run it with stand-ins (Temp/check-pings-route.cjs): read the lock, ask the database which phones to ping and what
 * for, lock and sign each ping, send it, and report back which phones it reached and which are gone.
 */

export const PUSH_LOCK_HEADER = 'x-notify-push-secret';
const MIN_LOCK_LENGTH = 32;
const MAX_LOCK_LENGTH = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** A ping older than this is not worth showing: the push service drops it rather than deliver it late. */
const PING_TTL_SECONDS = 6 * 60 * 60;

export function pushJson(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

type PayloadRow = PingRow & { endpoint: string; p256dh: string; auth: string };

export type PushSendInit = { method: string; headers: Record<string, string>; body: Uint8Array };

export type PushRouteDeps = {
  rpc: (name: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { code?: string } | null }>;
  /** Sends one locked ping to a push service; the answer's status. */
  send: (endpoint: string, init: PushSendInit) => Promise<number>;
  vapid: { publicKey: string; privateKey: string } | null;
};

export async function handlePush(request: Request, deps: PushRouteDeps): Promise<Response> {
  const lock = request.headers.get(PUSH_LOCK_HEADER) ?? '';
  if (lock.length < MIN_LOCK_LENGTH || lock.length > MAX_LOCK_LENGTH) return pushJson({ error: 'Not allowed.' }, 401);

  const body = (await request.json().catch(() => ({}))) as { source?: unknown; id?: unknown };
  const source = body.source === 'bell' || body.source === 'message' ? body.source : null;
  const id = typeof body.id === 'string' && UUID.test(body.id) ? body.id : null;
  if (source === null || id === null) return pushJson({ error: 'Not a ping.' }, 400);
  if (deps.vapid === null) return pushJson({ error: 'Pings are not set up on this server yet.' }, 503);

  const read = await deps.rpc('notify_push_payload', { p_secret: lock, p_source: source, p_id: id });
  if (read.error !== null) {
    const refused = read.error.code === '42501';
    return pushJson({ error: refused ? 'Not allowed.' : 'The phones could not be read.' }, refused ? 401 : 500);
  }
  const rows = (Array.isArray(read.data) ? read.data : []) as PayloadRow[];

  const vapid = deps.vapid;
  /** One phone: 'ok', 'gone' (the push service no longer knows it) or 'failed'. All of a member's phones at once, so a slow one never holds the rest up past the route's time. */
  const one = async (row: PayloadRow): Promise<'ok' | 'gone' | 'failed'> => {
    if (!isPushEndpoint(row.endpoint)) return 'failed';
    try {
      const payload = await buildPushPayload(
        { data: JSON.stringify(pingFrom(row, source, id)), options: { ttl: PING_TTL_SECONDS, urgency: 'normal' } },
        { endpoint: row.endpoint, expirationTime: null, keys: { p256dh: row.p256dh, auth: row.auth } },
        { subject: 'https://debaser.site', publicKey: vapid.publicKey, privateKey: vapid.privateKey },
      );
      const headers: Record<string, string> = {};
      for (const [name, value] of Object.entries(payload.headers)) if (typeof value === 'string') headers[name] = value;
      const status = await deps.send(row.endpoint, { method: payload.method, headers, body: payload.body });
      if (status >= 200 && status < 300) return 'ok';
      return status === 404 || status === 410 ? 'gone' : 'failed';
    } catch {
      return 'failed';
    }
  };
  const answers = await Promise.all(rows.map(one));
  const ok = rows.filter((_, i) => answers[i] === 'ok').map((row) => row.endpoint);
  const gone = rows.filter((_, i) => answers[i] === 'gone').map((row) => row.endpoint);
  const failed = answers.filter((answer) => answer === 'failed').length;

  if (ok.length > 0 || gone.length > 0) await deps.rpc('notify_push_done', { p_secret: lock, p_ok: ok, p_gone: gone });
  return pushJson({ phones: rows.length, sent: ok.length, gone: gone.length, failed }, 200);
}
