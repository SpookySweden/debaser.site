/**
 * Which visitor is asking, for the per-visitor limits: only ever a counter's key, never stored or logged. Server only,
 * and the one place the site reads an address header.
 *
 * The site is reached through Cloudflare's tunnel and `next start` listens on this machine alone (2026-11-22,
 * SPEC-self-hosting.md), so `cf-connecting-ip`, which Cloudflare writes itself, is the only one a visitor can't choose:
 * `x-real-ip` and `x-forwarded-for` arrive as the caller wrote them (seen on the live site, 2026-11-29). Those two are
 * for a local server, with no Cloudflare in front, and for the kept way back on Vercel, which writes them itself and
 * would pass a made-up `cf-connecting-ip` along.
 *
 * An IPv6 address counts by its /64, the block one household or server gets, so rotating through it buys nothing.
 */
export function visitorAddress(headers: Headers): string {
  const cloudflare = process.env.VERCEL ? undefined : headers.get('cf-connecting-ip')?.trim();
  const real = headers.get('x-real-ip')?.trim();
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const address = (cloudflare || real || forwarded || 'unknown').slice(0, 64).toLowerCase();
  if (!address.includes(':')) return address;
  const [head] = address.split('::');
  // Fewer than four groups before '::' means the rest of the /64 is zeros.
  const groups = head.split(':').filter((group) => group.length > 0);
  return `${[...groups, '0', '0', '0', '0'].slice(0, 4).join(':')}::/64`;
}
