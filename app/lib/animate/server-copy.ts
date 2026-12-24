/**
 * ANIMATE on the server (SPEC-pixel-mode.md "The server plan", push 5): what a server copy of a project is, made of the same parts as
 * ANIMATE's browser storage, so a save sends only what changed.
 *
 * A version is a short manifest listing fingerprints (SHA-256 of each part's own bytes): the head (the project without its drawings), one
 * JSON per drawing, one PNG per drawing plane, and each imported picture or sound. A part that hasn't changed has the same fingerprint, so
 * it is never sent twice and every version that uses it shares it. JSON goes up gzipped; pictures and sounds as they are.
 *
 * Pure apart from hashing and gzip (both in every browser and in Node), so `Temp/check-animate-server.cjs` proves it without a browser.
 */
import { planeFile, planeKey } from './planes';
import { unusedDrawings } from './project';
import type { Drawing, PlaneName, Project } from './types';

export const SERVER_FILE_MAX = 64 * 1024 * 1024;
/** The newest this many versions of a project that aren't KEPT stay; every KEPT one stays. */
export const SERVER_VERSIONS_KEPT = 10;
export const SERVER_SAVE_GAP_MS = 60_000;
export const SERVER_PEN_REST_MS = 2_000;
export const SERVER_STEADY_MS = 180_000;

/** What the bucket takes (the migration's allowed_mime_types). Anything else goes up gzipped. */
export const SERVER_TYPES = [
  'application/json', 'application/gzip', 'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4', 'audio/flac',
] as const;

export type ServerFileInfo = { bytes: number; type: string };

export type ServerManifest = {
  format: 1;
  localId: string;
  name: string;
  savedAt: number;
  head: string;
  drawings: Record<string, string>;
  planes: Record<string, string>;
  assets: Record<string, string>;
  /** Every fingerprint this version needs, with its stored size and type. */
  files: Record<string, ServerFileInfo>;
};

/** A part as it is stored. `pack` makes it when it is really to be sent; null when it can't be made as listed any more (it changed since). */
export type ServerPart = { type: string; pack(): Promise<Blob | null> };

export type CopyReaders = {
  /** A plane's newest picture, by its key (`d_3.line`). */
  plane(key: string): Promise<Blob | null>;
  /** An imported picture or sound, by its asset id. */
  asset(id: string): Promise<Blob | null>;
};

const FINGERPRINT = /^[0-9a-f]{64}$/;
export const isFingerprint = (value: string): boolean => FINGERPRINT.test(value);

export async function fingerprint(bytes: Uint8Array | ArrayBuffer): Promise<string> {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const digest = await crypto.subtle.digest('SHA-256', data as Uint8Array<ArrayBuffer>);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function gzip(bytes: Uint8Array): Promise<Blob> {
  const stream = new Blob([bytes as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Blob([await new Response(stream).arrayBuffer()], { type: 'application/gzip' });
}

export async function gunzip(blob: Blob): Promise<Uint8Array> {
  const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** The type a picture or sound is stored as, from its first bytes when the browser didn't say. Null: it goes up gzipped. */
export function sniffType(head: Uint8Array, said: string): string | null {
  if ((SERVER_TYPES as readonly string[]).includes(said) && said !== 'application/json' && said !== 'application/gzip') return said;
  const text = (from: number, n: number) => String.fromCharCode(...head.slice(from, from + n));
  if (head[0] === 0x89 && text(1, 3) === 'PNG') return 'image/png';
  if (head[0] === 0xff && head[1] === 0xd8) return 'image/jpeg';
  if (text(0, 4) === 'GIF8') return 'image/gif';
  if (text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP') return 'image/webp';
  if (text(0, 4) === 'RIFF' && text(8, 4) === 'WAVE') return 'audio/wav';
  if (text(0, 3) === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0)) return 'audio/mpeg';
  if (text(0, 4) === 'OggS') return 'audio/ogg';
  if (text(0, 4) === 'fLaC') return 'audio/flac';
  if (text(4, 4) === 'ftyp') return 'audio/mp4';
  if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) return 'audio/webm';
  return null;
}

/** The project without its drawings: what `project.json` holds besides them. */
export function projectHead(project: Project): Omit<Project, 'drawings'> & { drawings: Record<string, never> } {
  return { ...project, drawings: {} };
}

function assetIds(project: Project, drawings: Drawing[]): string[] {
  const ids = new Set<string>();
  if (project.audio !== null) ids.add(project.audio.assetId);
  for (const drawing of drawings) {
    for (const plane of ['line', 'colour'] as PlaneName[]) for (const op of drawing.planes[plane]) if (op.kind === 'image') ids.add(op.assetId);
  }
  return [...ids];
}

type Stored = { sha: string; type: string; bytes: number };

/** A picture's file as it was when it was read: any change to it changes one of the two. Null when the browser can't say. */
function stampOf(blob: Blob, now: number): string | null {
  const changed = (blob as Partial<File>).lastModified;
  // Changed only just now: it could change again within the same tick of the clock and look the same, so it isn't trusted yet.
  return typeof changed !== 'number' || now - changed < 2000 ? null : `${blob.size} ${changed}`;
}

/**
 * What earlier saves of one project already read, kept for as long as the project is open. A drawing is known by its own object (a changed
 * drawing is always a new one), a plane's picture by its file's size and time, an imported file by its id (never reused). With no file time
 * to go by, the picture is read every time: a wrong picture kept is worse than a slow save.
 */
export class CopyMemory {
  readonly drawings = new WeakMap<Drawing, Stored>();
  readonly planes = new Map<string, Stored & { stamp: string }>();
  readonly assets = new Map<string, Stored>();
  readonly manifests = new Map<string, ServerManifest>();
}

/**
 * A project as server parts: the manifest and every part it lists, by fingerprint. The drawings no cel uses are left behind, as in the
 * project file. A plane or asset whose picture can't be read is left out of the manifest (the browser copy still has it). With a `memory`,
 * only what changed since is read; a part is made (`pack`) only when the server turns out not to have it.
 */
export async function buildServerCopy(project: Project, readers: CopyReaders, savedAt: number, memory: CopyMemory = new CopyMemory()): Promise<{ manifest: ServerManifest; parts: Map<string, ServerPart> }> {
  const parts = new Map<string, ServerPart>();
  const files: Record<string, ServerFileInfo> = {};
  const encoder = new TextEncoder();

  /** Lists a part. `make` reads and packs it again for one that is known but has to be sent after all. */
  const list = (stored: Stored, make: () => Promise<Blob | null>): string => {
    if (!parts.has(stored.sha)) {
      parts.set(stored.sha, { type: stored.type, pack: make });
      files[stored.sha] = { bytes: stored.bytes, type: stored.type };
    }
    return stored.sha;
  };
  const packJson = async (value: unknown): Promise<{ stored: Stored; blob: Blob }> => {
    const bytes = encoder.encode(JSON.stringify(value));
    const blob = await gzip(bytes);
    return { stored: { sha: await fingerprint(bytes), type: 'application/gzip', bytes: blob.size }, blob };
  };
  const packBlob = async (blob: Blob, fallbackType: string): Promise<{ stored: Stored; blob: Blob }> => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const type = sniffType(bytes.slice(0, 16), blob.type || fallbackType);
    const made = type === null ? await gzip(bytes) : new Blob([bytes as Uint8Array<ArrayBuffer>], { type });
    return { stored: { sha: await fingerprint(bytes), type: type ?? 'application/gzip', bytes: made.size }, blob: made };
  };
  /** Made again from its file, and only if it still is what was listed. */
  const again = (sha: string, read: () => Promise<Blob | null>, fallbackType: string) => async () => {
    const blob = await read();
    if (blob === null) return null;
    const made = await packBlob(blob, fallbackType);
    return made.stored.sha === sha ? made.blob : null;
  };

  const unused = new Set(unusedDrawings(project));
  const kept = Object.values(project.drawings).filter((drawing) => !unused.has(drawing.id));
  const top = await packJson(projectHead(project));
  const head = list(top.stored, async () => top.blob);
  const drawings: Record<string, string> = {};
  const planes: Record<string, string> = {};
  for (const drawing of kept) {
    const known = memory.drawings.get(drawing);
    if (known !== undefined) drawings[drawing.id] = list(known, async () => (await packJson(drawing)).blob);
    else {
      const made = await packJson(drawing);
      memory.drawings.set(drawing, made.stored);
      drawings[drawing.id] = list(made.stored, async () => made.blob);
    }
    for (const plane of ['line', 'colour'] as PlaneName[]) {
      if (drawing.planes[plane].length === 0) continue;
      const key = planeKey(drawing.id, plane);
      // A file's size and time come with it; its bytes are only read when they are asked for.
      const blob = await readers.plane(key);
      if (blob === null) continue;
      const stamp = stampOf(blob, Date.now());
      const before = memory.planes.get(key);
      if (stamp !== null && before?.stamp === stamp) {
        planes[key] = list(before, again(before.sha, () => readers.plane(key), 'image/png'));
        continue;
      }
      const made = await packBlob(blob, 'image/png');
      if (stamp === null) memory.planes.delete(key);
      else memory.planes.set(key, { ...made.stored, stamp });
      planes[key] = list(made.stored, async () => made.blob);
    }
  }
  const assets: Record<string, string> = {};
  for (const id of assetIds(project, kept)) {
    const known = memory.assets.get(id);
    if (known !== undefined) {
      assets[id] = list(known, again(known.sha, () => readers.asset(id), ''));
      continue;
    }
    const blob = await readers.asset(id);
    if (blob === null) continue;
    const made = await packBlob(blob, '');
    memory.assets.set(id, made.stored);
    assets[id] = list(made.stored, async () => made.blob);
  }
  return { manifest: { format: 1, localId: project.id, name: project.name, savedAt, head, drawings, planes, assets, files }, parts };
}

/** A manifest read back, or null when it isn't one. */
export function readManifest(raw: unknown): ServerManifest | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const m = raw as Partial<ServerManifest>;
  if (m.format !== 1 || typeof m.localId !== 'string' || typeof m.head !== 'string' || !isFingerprint(m.head)) return null;
  for (const map of [m.drawings, m.planes, m.assets]) {
    if (typeof map !== 'object' || map === null || !Object.values(map).every((v) => typeof v === 'string' && isFingerprint(v))) return null;
  }
  if (typeof m.files !== 'object' || m.files === null || !Object.keys(m.files).every(isFingerprint)) return null;
  return m as ServerManifest;
}

/** Every fingerprint a manifest needs. */
export function manifestFingerprints(manifest: ServerManifest): string[] {
  return [...new Set([manifest.head, ...Object.values(manifest.drawings), ...Object.values(manifest.planes), ...Object.values(manifest.assets)])];
}

/** The ZIP entry name each part has in a project file (`project-file.ts`), so a server version opens through the same reader. */
export function projectFileName(kind: 'plane' | 'asset', key: string): string {
  return kind === 'plane' ? `planes/${planeFile(key)}` : `assets/${key}`;
}

/**
 * Is a server version due? Only when the project changed since the last one, at least a minute after it, and once the pen has rested 2 s
 * (or after 3 minutes of steady drawing). Ctrl+S and leaving the page don't ask this.
 */
export function serverSaveDue(state: { changedAt: number | null; firstChangeAt: number | null; lastServerAt: number; penAt: number }, now: number): boolean {
  if (state.changedAt === null || state.changedAt <= state.lastServerAt) return false;
  if (now - state.lastServerAt < SERVER_SAVE_GAP_MS) return false;
  if (now - state.penAt >= SERVER_PEN_REST_MS) return true;
  return state.firstChangeAt !== null && now - state.firstChangeAt >= SERVER_STEADY_MS;
}

/** The versions that fall out: past the newest SERVER_VERSIONS_KEPT that aren't KEPT. Never the head. */
export function versionsToDrop<V extends { id: string; createdAt: string; kept: boolean }>(versions: V[], head: string | null, keep = SERVER_VERSIONS_KEPT): V[] {
  const unkept = versions.filter((v) => !v.kept && v.id !== head).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const room = Math.max(0, keep - (versions.some((v) => v.id === head && !v.kept) ? 1 : 0));
  return unkept.slice(room);
}

/** The fingerprints only the dropped manifests list: safe to remove. */
export function filesOnlyIn(dropped: ServerManifest[], staying: ServerManifest[]): string[] {
  const needed = new Set(staying.flatMap(manifestFingerprints));
  return [...new Set(dropped.flatMap(manifestFingerprints))].filter((sha) => !needed.has(sha));
}
