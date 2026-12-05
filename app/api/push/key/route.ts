/**
 * The public half of the site's ping signature (R1130-71 pings), for a phone turning PING THIS PHONE on: the browser needs
 * it to ask its push service for a ping address. It is public by design (every ping carries it); the private half never
 * leaves the server. Read when asked rather than baked into the build, so a key placed by RUN-ME-pings-key.cmd works at
 * the site's next start. `{ key: null }` while no key is placed: the switch then says pings aren't ready yet.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET(): Response {
  const key = process.env.VAPID_PUBLIC_KEY ?? '';
  return new Response(JSON.stringify({ key: /^[A-Za-z0-9_-]{80,100}$/.test(key) ? key : null }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}
