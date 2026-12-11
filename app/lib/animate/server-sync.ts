/**
 * Keeping a project on the server and opening it back (push 5). A save sends only the parts the server hasn't got, then the version's
 * manifest, then points the project at it; versions past the newest 10 that aren't KEPT fall out, with the files only they listed.
 * Opening a version builds an ordinary project file (`project-file.ts`), so it comes back through the same reader as a saved file.
 */
import { buildServerCopy, filesOnlyIn, gunzip, manifestFingerprints, projectFileName, readManifest, versionsToDrop, type CopyReaders, type ServerManifest } from './server-copy';
import type { AnimateServerRepository, Saved, ServerProject, ServerVersion } from './server-repository';
import { filePath, SERVER_WORDS } from './server-repository';
import { zipParts, type ZipEntry } from './zip';
import type { Project } from './types';

export type ServerSaved = { project: ServerProject; version: ServerVersion; sent: number; sentBytes: number; skipped: number; dropped: number };

const SENDING_AT_ONCE = 4;
const FETCHING_AT_ONCE = 6;

/** Reads one file of the server copy: an owner's door, or a visitor's on a share link. */
export type ReadServerFile = (path: string) => Promise<Saved<Blob>>;

async function readJson<T>(readFile: ReadServerFile, path: string, read: (raw: unknown) => T | null): Promise<T | null> {
  const got = await readFile(path);
  if (!got.ok) return null;
  try {
    return read(JSON.parse(await got.value.text()));
  } catch {
    return null;
  }
}

/** One version of a project, kept on the server. `kept`: a KEPT version (Ctrl+S, KEEP THIS VERSION) never falls out. */
export async function saveToServer(repo: AnimateServerRepository, project: Project, readers: CopyReaders, options: { kept?: boolean; now?: number } = {}): Promise<Saved<ServerSaved>> {
  const savedAt = options.now ?? Date.now();
  const { manifest, parts } = await buildServerCopy(project, readers, savedAt);

  const row = await repo.upsertProject({
    localId: project.id,
    name: project.name.slice(0, 80) || 'UNTITLED',
    width: project.width,
    height: project.height,
    frames: project.frames,
    fps: Math.max(1, Math.min(120, Math.round(project.fps))),
    pixel: project.pixel !== undefined,
  });
  if (!row.ok) return row;
  const present = await repo.listFiles(row.value.id);
  if (!present.ok) return present;

  const missing = [...parts.entries()].filter(([sha]) => !present.value.has(sha));
  let sentBytes = 0;
  for (let i = 0; i < missing.length; i += SENDING_AT_ONCE) {
    const batch = await Promise.all(missing.slice(i, i + SENDING_AT_ONCE).map(([sha, part]) => repo.putFile(row.value.id, sha, part.blob, part.type)));
    const refused = batch.find((put) => !put.ok);
    if (refused && !refused.ok) return refused;
    sentBytes += missing.slice(i, i + SENDING_AT_ONCE).reduce((sum, [, part]) => sum + part.blob.size, 0);
  }

  const versionId = crypto.randomUUID();
  const bytes = Object.values(manifest.files).reduce((sum, file) => sum + file.bytes, 0);
  const added = await repo.addVersion(row.value.id, versionId, new Blob([JSON.stringify(manifest)], { type: 'application/json' }), {
    kept: options.kept === true,
    bytes,
    files: manifestFingerprints(manifest).length,
  });
  if (!added.ok) return added;
  const pointed = await repo.changeProject(row.value.id, { headVersion: versionId, totalBytes: bytes });
  if (!pointed.ok) return pointed;

  const dropped = await dropOldVersions(repo, pointed.value);
  return { ok: true, value: { project: pointed.value, version: added.value, sent: missing.length, sentBytes, skipped: parts.size - missing.length, dropped } };
}

/** Versions past the newest 10 that aren't KEPT go, with every file no staying version lists. A version that can't be read stays. */
export async function dropOldVersions(repo: AnimateServerRepository, project: ServerProject): Promise<number> {
  const versions = await repo.listVersions(project.id);
  if (!versions.ok) return 0;
  const drop = versionsToDrop(versions.value, project.headVersion);
  if (drop.length === 0) return 0;
  const dropIds = new Set(drop.map((v) => v.id));
  const staying: ServerManifest[] = [];
  for (const version of versions.value.filter((v) => !dropIds.has(v.id))) {
    const manifest = await readJson((path) => repo.readFile(path), version.manifestPath, readManifest);
    if (manifest === null) return 0; // Can't tell what a staying version needs: remove nothing.
    staying.push(manifest);
  }
  const dropped: ServerManifest[] = [];
  let gone = 0;
  for (const version of drop) {
    const manifest = await readJson((path) => repo.readFile(path), version.manifestPath, readManifest);
    // One that would not go keeps its files.
    if (!(await repo.deleteVersion(version)).ok) {
      if (manifest === null) return 0;
      staying.push(manifest);
      continue;
    }
    gone += 1;
    if (manifest !== null) dropped.push(manifest);
  }
  const orphans = filesOnlyIn(dropped, staying);
  if (orphans.length > 0) await repo.deleteFiles(project.id, orphans);
  return gone;
}

/** One version's manifest, or null when it can't be read. */
export function readServerManifest(readFile: ReadServerFile, path: string): Promise<ServerManifest | null> {
  return readJson(readFile, path, readManifest);
}

export type VersionParts = { manifest: ServerManifest; project: Project; planes: Map<string, Uint8Array>; assets: Map<string, Uint8Array> };

/** Every path one version needs: its manifest and every file it lists (what a SHARE LINK lets a visitor read). */
export function versionPaths(manifestPath: string, manifest: ServerManifest): string[] {
  const [owner, project] = manifestPath.split('/');
  return [manifestPath, ...Object.keys(manifest.files).map((sha) => filePath(owner, project, sha))];
}

/**
 * One server version, read back: the project with its drawings, and the bytes of every plane and asset it has. The owner and project come
 * from the manifest's own path (owner/project/versions/id.json), so a visitor on a share link reads it the same way as its owner.
 */
export async function readVersionParts(readFile: ReadServerFile, manifestPath: string): Promise<Saved<VersionParts>> {
  const manifest = await readJson(readFile, manifestPath, readManifest);
  if (manifest === null) return { ok: false, why: 'THAT VERSION IS GONE FROM THE SERVER' };
  const [owner, projectId] = manifestPath.split('/');
  const blobs = new Map<string, Blob>();
  const waiting = [...new Set([manifest.head, ...Object.values(manifest.drawings), ...Object.values(manifest.planes), ...Object.values(manifest.assets)])];
  // A part that isn't there any more is left out; one that could not be fetched stops the opening, or the next save would drop it for good.
  let trouble = false;
  const fetching = async () => {
    for (let sha = waiting.pop(); sha !== undefined && !trouble; sha = waiting.pop()) {
      const got = await readFile(filePath(owner, projectId, sha));
      if (got.ok) blobs.set(sha, got.value);
      else if (got.why !== SERVER_WORDS.gone) trouble = true;
    }
  };
  await Promise.all(Array.from({ length: FETCHING_AT_ONCE }, fetching));
  if (trouble) return { ok: false, why: 'COULD NOT FETCH THAT FROM THE SERVER: TRY AGAIN' };
  const part = async (sha: string): Promise<Uint8Array | null> => {
    const blob = blobs.get(sha);
    if (blob === undefined) return null;
    return manifest.files[sha]?.type === 'application/gzip' ? gunzip(blob) : new Uint8Array(await blob.arrayBuffer());
  };
  const missing: Saved<never> = { ok: false, why: 'PART OF THAT VERSION IS MISSING ON THE SERVER' };
  const decoder = new TextDecoder();
  try {
    const headBytes = await part(manifest.head);
    if (headBytes === null) return missing;
    const head = JSON.parse(decoder.decode(headBytes)) as Project;
    const drawings: Project['drawings'] = {};
    for (const [id, sha] of Object.entries(manifest.drawings)) {
      const bytes = await part(sha);
      if (bytes === null) return missing;
      drawings[id] = JSON.parse(decoder.decode(bytes));
    }
    const planes = new Map<string, Uint8Array>();
    for (const [key, sha] of Object.entries(manifest.planes)) {
      const bytes = await part(sha);
      if (bytes !== null) planes.set(key, bytes);
    }
    const assets = new Map<string, Uint8Array>();
    for (const [id, sha] of Object.entries(manifest.assets)) {
      const bytes = await part(sha);
      if (bytes !== null) assets.set(id, bytes);
    }
    return { ok: true, value: { manifest, project: { ...head, drawings }, planes, assets } };
  } catch {
    return missing;
  }
}

/** A server version as a project file (a ZIP `readProjectFile` opens), or why not. */
export async function projectFileFromServer(repo: AnimateServerRepository, version: ServerVersion): Promise<Saved<Blob>> {
  const parts = await readVersionParts((path) => repo.readFile(path), version.manifestPath);
  if (!parts.ok) return parts;
  const entries: ZipEntry[] = [{ name: 'project.json', bytes: new TextEncoder().encode(JSON.stringify(parts.value.project)) }];
  for (const [key, bytes] of parts.value.planes) entries.push({ name: projectFileName('plane', key), bytes });
  for (const [id, bytes] of parts.value.assets) entries.push({ name: projectFileName('asset', id), bytes });
  return { ok: true, value: new Blob(zipParts(entries), { type: 'application/zip' }) };
}
