// Owner: GRAVITY (R1206-08, SPEC-starfield-3 push 4, "THE SERVER HELPS"). PORTABLE: imports only ./bakers; runs in a page or a worker.
/**
 * A seed field from SERVER if it can hand it over, else baked here: the same bytes either way (both run bakers.ts).
 * A slow machine downloads in a moment what would take it seconds; a machine that can't reach the server (offline, the
 * route down, busy, too many asks, a cut-short download) bakes for itself and nothing else changes.
 */
import { BAKERS, bakeHere, keyFor, sumOf, type Baker } from './bakers';

/** The little of `fetch` this needs, so a check can stand in for it. */
export type FetchLike = (
  url: string,
  init?: { signal?: AbortSignal },
) => Promise<{ ok: boolean; status: number; headers: { get(name: string): string | null }; arrayBuffer(): Promise<ArrayBuffer> }>;

export type Baked = { body: Uint8Array; from: 'server' | 'here'; why: string };

export type BakeClientOptions = {
  /** `fetch` by default. */
  fetch?: FetchLike;
  /** Where the site is ('' = this page's own). */
  base?: string;
  /** Give up on the server after this long and bake here (8 s by default). */
  timeoutMs?: number;
  bakers?: Readonly<Record<string, Baker>>;
};

/** The address of a bake, or null for an unknown kind or a bad rest. */
export function bakeUrl(kind: string, rest: string, base = '', bakers: Readonly<Record<string, Baker>> = BAKERS): string | null {
  const key = keyFor(kind, rest, bakers);
  return key === null ? null : `${base}/api/omega/bake/${encodeURIComponent(kind)}/${key}`;
}

export async function fetchOrCompute(kind: string, rest: string, options: BakeClientOptions = {}): Promise<Baked> {
  const bakers = options.bakers ?? BAKERS;
  const key = keyFor(kind, rest, bakers);
  if (key === null) throw new Error(`fetchOrCompute: no such bake: ${kind} ${rest}`);
  const here = (why: string): Baked => ({ body: bakeHere(kind, key, bakers) as Uint8Array, from: 'here', why });
  const get = options.fetch ?? (typeof fetch === 'function' ? (fetch as unknown as FetchLike) : null);
  if (!get) return here('no fetch here');
  const stop = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => stop?.abort(), options.timeoutMs ?? 8000);
  try {
    const response = await get(bakeUrl(kind, rest, options.base ?? '', bakers) as string, stop ? { signal: stop.signal } : undefined);
    if (!response.ok) return here(`the server answered ${response.status}`);
    const body = new Uint8Array(await response.arrayBuffer());
    const sum = response.headers.get('x-bake-sum');
    if (sum === null || sum !== sumOf(body)) return here(`the download did not match its sum (${sum ?? 'none'} vs ${sumOf(body)})`);
    return { body, from: 'server', why: '' };
  } catch (error) {
    return here(`the server could not be reached (${error instanceof Error ? error.message : String(error)})`);
  } finally {
    clearTimeout(timer);
  }
}
