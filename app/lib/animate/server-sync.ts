/**
 * Keeping a project on the server and opening it back (push 5). A save sends only the parts the server hasn't got, then the version's
 * manifest, then points the project at it, but only while the project's newest version is still one this browser knows: somebody else's
 * newer work is never pushed out (SERVER_WORDS.newer). Versions past the newest 10 that aren't KEPT fall out, with the files only they listed.
 * Opening a version builds an ordinary project file (`project-file.ts`), so it comes back through the same reader as a saved file.
 */
import { buildServerCopy, CopyMemory, filesOnlyIn, gunzip, manifestFingerprints, projectFileName, readManifest, versionsToDrop, type CopyReaders, type ServerManifest, type ServerPart } from './server-copy';
import type { AnimateServerRepository, ProjectFacts, Saved, ServerProject, ServerVersion } from './server-repository';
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

const factsOf = (project: Project): ProjectFacts => ({
  localId: project.id,
  name: project.name.slice(0, 80) || 'UNTITLED',
  width: project.width,
  height: project.height,
  frames: project.frames,
  fps: Math.max(1, Math.min(120, Math.round(project.fps))),
  pixel: project.pixel !== undefined,
});

/** Sends the parts the server hasn't got. */
async function sendParts(repo: AnimateServerRepository, project: string, parts: Map<string, ServerPart>): Promise<Saved<{ sent: number; bytes: number }>> {
  const present = await repo.listFiles(project);
  if (!present.ok) return present;
  const missing = [...parts.entries()].filter(([sha]) => !present.value.has(sha));
  let bytes = 0;
  for (let i = 0; i < missing.length; i += SENDING_AT_ONCE) {
    const batch = missing.slice(i, i + SENDING_AT_ONCE);
    const put = await Promise.all(
      batch.map(async ([sha, part]): Promise<Saved<true>> => {
        const blob = await part.pack();
        if (blob === null) return { ok: false, why: SERVER_WORDS.failed };
        bytes += blob.size;
        return repo.putFile(project, sha, blob, part.type);
      }),
    );
    const refused = put.find((one) => !one.ok);
    if (refused && !refused.ok) return refused;
  }
  return { ok: true, value: { sent: missing.length, bytes } };
}

const bytesOf = (manifest: ServerManifest): number => Object.values(manifest.files).reduce((sum, file) => sum + file.bytes, 0);

/** The parts, then the version that lists them. */
async function addCopy(repo: AnimateServerRepository, project: string, versionId: string, copy: { manifest: ServerManifest; parts: Map<string, ServerPart> }, kept: boolean): Promise<Saved<{ version: ServerVersion; sent: number; bytes: number }>> {
  const sent = await sendParts(repo, project, copy.parts);
  if (!sent.ok) return sent;
  const version = await repo.addVersion(project, versionId, new Blob([JSON.stringify(copy.manifest)], { type: 'application/json' }), {
    kept,
    bytes: bytesOf(copy.manifest),
    files: manifestFingerprints(copy.manifest).length,
  });
  if (!version.ok) return version;
  // Another browser clearing out old versions may have taken a part that was there a moment ago. From here on it sees this version.
  const again = await sendParts(repo, project, copy.parts);
  if (!again.ok) return again;
  return { ok: true, value: { version: version.value, sent: sent.value.sent + again.value.sent, bytes: sent.value.bytes + again.value.bytes } };
}

export type SaveOptions = {
  kept?: boolean;
  now?: number;
  /** Is this version of the project one this browser saved or opened? The server's newest must be, or the save is refused (SERVER_WORDS.newer). */
  knows?: (version: string) => boolean;
  /** What earlier saves already read, so this one reads only what has changed since. */
  memory?: CopyMemory;
  /** Told the new version's id just before the project is pointed at it. */
  onPointing?: (version: string) => Promise<void>;
};

/**
 * One version of a project, kept on the server. `kept`: a KEPT version (Ctrl+S, KEEP THIS VERSION) never falls out. When the project's newest
 * version is one this browser doesn't know, nothing is written: the newer work stays the newest.
 */
export async function saveToServer(repo: AnimateServerRepository, project: Project, readers: CopyReaders, options: SaveOptions = {}): Promise<Saved<ServerSaved>> {
  const savedAt = options.now ?? Date.now();
  const facts = factsOf(project);
  const found = await repo.projectOf(project.id);
  if (!found.ok) return found;
  const row = found.value === null ? await repo.upsertProject(facts) : { ok: true as const, value: found.value };
  if (!row.ok) return row;
  const head = row.value.headVersion;
  if (head !== null && options.knows !== undefined && !options.knows(head)) return { ok: false, why: SERVER_WORDS.newer };

  const copy = await buildServerCopy(project, readers, savedAt, options.memory);
  const versionId = crypto.randomUUID();
  const added = await addCopy(repo, row.value.id, versionId, copy, options.kept === true);
  if (!added.ok) return added;
  await options.onPointing?.(versionId);
  // Only while the newest is still the one looked at above: two browsers saving at once can't both move it.
  const pointed = await repo.changeProject(row.value.id, { ...facts, headVersion: versionId, totalBytes: bytesOf(copy.manifest) }, head);
  if (!pointed.ok) return pointed;

  options.memory?.manifests.set(versionId, copy.manifest);
  const dropped = await dropOldVersions(repo, pointed.value, options.memory);
  return { ok: true, value: { project: pointed.value, version: added.value.version, sent: added.value.sent, sentBytes: added.value.bytes, skipped: copy.parts.size - added.value.sent, dropped } };
}

/**
 * This browser's copy, put beside the newest version instead of over it: a KEPT older version, so opening somebody else's newer work loses
 * nothing. Not needed when it is just what one of `known` already holds. True when it is safe on the server either way.
 */
export async function keepAside(repo: AnimateServerRepository, row: ServerProject, project: Project, readers: CopyReaders, known: string[]): Promise<Saved<boolean>> {
  const copy = await buildServerCopy(project, readers, Date.now());
  const versions = await repo.listVersions(row.id);
  if (!versions.ok) return versions;
  const mine = manifestFingerprints(copy.manifest).sort().join();
  for (const version of versions.value.filter((v) => known.includes(v.id))) {
    const manifest = await readJson((path) => repo.readFile(path), version.manifestPath, readManifest);
    if (manifest !== null && manifestFingerprints(manifest).sort().join() === mine) return { ok: true, value: false };
  }
  const added = await addCopy(repo, row.id, crypto.randomUUID(), copy, true);
  return added.ok ? { ok: true, value: true } : added;
}

/** KEEP and UNKEEP. A version a link shows stays kept: let go, it would fall out one day and take the link with it. */
export async function keepOrLetGo(repo: AnimateServerRepository, version: ServerVersion, kept: boolean): Promise<Saved<ServerVersion>> {
  if (!kept) {
    const share = await repo.getShare(version.project);
    if (!share.ok) return share;
    if (share.value !== null && share.value.isOn && share.value.version === version.id) return { ok: false, why: SERVER_WORDS.linked };
  }
  return repo.keepVersion(version.id, kept);
}

/** Versions past the newest 10 that aren't KEPT go, with every file no staying version lists. A version that can't be read stays. */
export async function dropOldVersions(repo: AnimateServerRepository, project: ServerProject, memory: CopyMemory = new CopyMemory()): Promise<number> {
  // A version never changes once it is there, so its list is read once.
  const listOf = async (version: ServerVersion): Promise<ServerManifest | null> => {
    const manifest = memory.manifests.get(version.id) ?? (await readJson((path) => repo.readFile(path), version.manifestPath, readManifest));
    if (manifest !== null) memory.manifests.set(version.id, manifest);
    return manifest;
  };
  const versions = await repo.listVersions(project.id);
  if (!versions.ok) return 0;
  const past = versionsToDrop(versions.value, project.headVersion);
  if (past.length === 0) return 0;
  // Never the one a link shows, however it came to be unkept.
  const share = await repo.getShare(project.id);
  if (!share.ok) return 0;
  const linked = share.value !== null && share.value.isOn ? share.value.version : null;
  const drop = past.filter((v) => v.id !== linked);
  if (drop.length === 0) return 0;
  const dropIds = new Set(drop.map((v) => v.id));
  const staying: ServerManifest[] = [];
  for (const version of versions.value.filter((v) => !dropIds.has(v.id))) {
    const manifest = await listOf(version);
    if (manifest === null) return 0; // Can't tell what a staying version needs: remove nothing.
    staying.push(manifest);
  }
  const dropped: ServerManifest[] = [];
  let gone = 0;
  for (const version of drop) {
    const manifest = await listOf(version);
    // One that would not go keeps its files.
    if (!(await repo.deleteVersion(version)).ok) {
      if (manifest === null) return 0;
      staying.push(manifest);
      continue;
    }
    gone += 1;
    memory.manifests.delete(version.id);
    if (manifest !== null) dropped.push(manifest);
  }
  if (filesOnlyIn(dropped, staying).length === 0) return gone;
  // Looked at once more, just before anything is removed: a version another browser has added meanwhile keeps its files too.
  const seen = new Set(versions.value.map((v) => v.id));
  const now = await repo.listVersions(project.id);
  if (!now.ok) return gone;
  for (const version of now.value.filter((v) => !seen.has(v.id))) {
    const manifest = await listOf(version);
    if (manifest === null) return gone;
    staying.push(manifest);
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
