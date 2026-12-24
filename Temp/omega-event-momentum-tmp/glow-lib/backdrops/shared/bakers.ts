// Owner: GRAVITY (R1206-08, SPEC-starfield-3 push 4, "THE SERVER HELPS"). PORTABLE: imports nothing; runs in a page, a worker or the server.
/**
 * What can be baked: each kind is a PURE function from a key to bytes, the same bytes on every machine. The server bakes
 * them once and keeps them (bake-cache.ts, the route /api/omega/bake/[kind]/[key]); a page asks the server and bakes for
 * itself when the server can't answer (bake-client.ts). Both run the function here, so the bytes cannot drift apart.
 *
 * A key is `v<version>-<rest>`: the version is in the address, so a browser's year-long copy is never stale. Raise a
 * kind's version whenever its bytes change.
 *
 * `standin` is a stand-in until CYCLICAL's seed functions (the cycle field, the galaxy atlas) arrive: a smooth noise
 * field of float32s, built from integer hashing so every engine gives the same bits.
 */

export type Baker = {
  /** Raise it whenever `bake` would give different bytes for the same rest. */
  readonly version: number;
  /** True if `rest` names a real bake. Cheap: nothing is baked. */
  check(rest: string): boolean;
  /** The bytes. Pure: the same rest gives the same bytes, here and on every machine. */
  bake(rest: string): Uint8Array;
  /** The rests likely to be wanted after this one (the server pre-bakes them when it is quiet). */
  next(rest: string): string[];
};

const KEY = /^v(\d{1,4})-([a-z0-9.]{1,80})$/;
const REST = /^[a-z0-9.]{1,80}$/;

/** A 32-bit integer hash (lowbias32): integers only, so every machine agrees. */
function hash(x: number): number {
  let h = x >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

const STANDIN_SIZES = new Set([16, 32, 64, 128, 256, 512]);

function standinParts(rest: string): { seed: number; size: number } | null {
  const match = /^(\d{1,10})\.(\d{2,3})$/.exec(rest);
  if (!match) return null;
  const seed = Number(match[1]);
  const size = Number(match[2]);
  // One spelling only (no leading zeros): another would be a second cache entry and URL for the same bytes.
  if (String(seed) !== match[1] || String(size) !== match[2]) return null;
  if (!Number.isSafeInteger(seed) || seed < 1 || seed > 0xffffffff || !STANDIN_SIZES.has(size)) return null;
  return { seed, size };
}

/** The stand-in: rest `<seed>.<size>`, a size x size field of float32 smooth noise (a 9 x 9 lattice, bilinear). */
const standin: Baker = {
  version: 1,
  check: (rest) => standinParts(rest) !== null,
  bake(rest) {
    const parts = standinParts(rest);
    if (!parts) throw new Error(`standin: not a key: ${rest}`);
    const { seed, size } = parts;
    const cells = 8;
    const lattice = new Float64Array((cells + 1) * (cells + 1));
    for (let i = 0; i < lattice.length; i++) lattice[i] = hash(hash(seed) ^ Math.imul(i + 1, 0x9e3779b1)) / 4294967296;
    const field = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const fy = (y * cells) / size;
      const iy = Math.floor(fy);
      const ty = fy - iy;
      for (let x = 0; x < size; x++) {
        const fx = (x * cells) / size;
        const ix = Math.floor(fx);
        const tx = fx - ix;
        const a = lattice[iy * (cells + 1) + ix];
        const b = lattice[iy * (cells + 1) + ix + 1];
        const c = lattice[(iy + 1) * (cells + 1) + ix];
        const d = lattice[(iy + 1) * (cells + 1) + ix + 1];
        field[y * size + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
      }
    }
    return new Uint8Array(field.buffer);
  },
  next(rest) {
    const parts = standinParts(rest);
    return parts && parts.seed < 0xffffffff ? [`${parts.seed + 1}.${parts.size}`] : [];
  },
};

export const BAKERS: Readonly<Record<string, Baker>> = { standin };

/** The kind's baker, never one of Object's own names (`__proto__`, `constructor`): older engines lack `Object.hasOwn`. */
const bakerOf = (bakers: Readonly<Record<string, Baker>>, kind: string): Baker | undefined => (Object.prototype.hasOwnProperty.call(bakers, kind) ? bakers[kind] : undefined);

/** The key for a rest under a kind's current version, or null for an unknown kind or a bad rest. */
export function keyFor(kind: string, rest: string, bakers: Readonly<Record<string, Baker>> = BAKERS): string | null {
  const baker = bakerOf(bakers, kind);
  if (!baker || !REST.test(rest) || !baker.check(rest)) return null;
  return `v${baker.version}-${rest}`;
}

/**
 * The rest of a key, if the kind is known, the version is the current one and the rest names a real bake; else null.
 * Only the spelling `keyFor` gives is taken (no `v01-`): each bake has one key, so one cache entry and one URL.
 */
export function restOf(kind: string, key: string, bakers: Readonly<Record<string, Baker>> = BAKERS): string | null {
  const baker = bakerOf(bakers, kind);
  const match = KEY.exec(key);
  if (!baker || !match || key !== `v${baker.version}-${match[2]}` || !baker.check(match[2])) return null;
  return match[2];
}

/** Bake here, with no server: the bytes the route would send. Null for an unknown kind or a bad key. */
export function bakeHere(kind: string, key: string, bakers: Readonly<Record<string, Baker>> = BAKERS): Uint8Array | null {
  const rest = restOf(kind, key, bakers);
  return rest === null ? null : bakers[kind].bake(rest);
}

/** FNV-1a over the bytes, as 8 hex digits: the route sends it (X-Bake-Sum) so a cut-short download is caught. */
export function sumOf(bytes: Uint8Array): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) h = Math.imul(h ^ bytes[i], 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}
