/**
 * Keeping a project on the server and opening it back (push 5). A save sends only the parts the server hasn't got, then the version's
 * manifest, then points the project at it; versions past the newest 10 that aren't KEPT fall out, with the files only they listed.
 * Opening a version builds an ordinary project file (`project-file.ts`), so it comes back through the same reader as a saved file.
 */
import { buildServerCopy, filesOnlyIn, gunzip, manifestFingerprints, projectFileName, readManifest, versionsToDrop, type CopyReaders, type ServerManifest } from './server-copy';
import type { AnimateServerRepository, Saved, ServerProject, ServerVersion } from './server-repository';
import { filePath } from './server-repository';
import { zipParts, type ZipEntry } from './zip';
import type { Project } from './types';

export type ServerSaved = { project: ServerProject; version: ServerVersion; sent: number; sentBytes: number; skipped: number; dropped: number };

const SENDING_AT_ONCE = 4;

async function readJson<T>(repo: AnimateServerRepository, path: string, read: (raw: unknown) => T | null): Promise<T | null> {
  const got = await repo.readFile(path);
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
    const manifest = await readJson(repo, version.manifestPath, readManifest);
    if (manifest === null) return 0; // Can't tell what a staying version needs: remove nothing.
    staying.push(manifest);
  }
  const dropped: ServerManifest[] = [];
  for (const version of drop) {
    const manifest = await readJson(repo, version.manifestPath, readManifest);
    if (manifest !== null) dropped.push(manifest);
    await repo.deleteVersion(version);
  }
  const orphans = filesOnlyIn(dropped, staying);
  if (orphans.length > 0) await repo.deleteFiles(project.id, orphans);
  return drop.length;
}

/** A server version as a project file (a ZIP `readProjectFile` opens), or why not. */
export async function projectFileFromServer(repo: AnimateServerRepository, version: ServerVersion): Promise<Saved<Blob>> {
  const manifest = await readJson(repo, version.manifestPath, readManifest);
  if (manifest === null) return { ok: false, why: 'THAT VERSION IS GONE FROM THE SERVER' };
  const owner = version.manifestPath.split('/')[0];
  const part = async (sha: string): Promise<Uint8Array | null> => {
    const got = await repo.readFile(filePath(owner, version.project, sha));
    if (!got.ok) return null;
    return manifest.files[sha]?.type === 'application/gzip' ? gunzip(got.value) : new Uint8Array(await got.value.arrayBuffer());
  };
  const decoder = new TextDecoder();
  const headBytes = await part(manifest.head);
  if (headBytes === null) return { ok: false, why: 'PART OF THAT VERSION IS MISSING ON THE SERVER' };
  const head = JSON.parse(decoder.decode(headBytes)) as Project;
  const drawings: Project['drawings'] = {};
  for (const [id, sha] of Object.entries(manifest.drawings)) {
    const bytes = await part(sha);
    if (bytes === null) return { ok: false, why: 'PART OF THAT VERSION IS MISSING ON THE SERVER' };
    drawings[id] = JSON.parse(decoder.decode(bytes));
  }
  const entries: ZipEntry[] = [{ name: 'project.json', bytes: new TextEncoder().encode(JSON.stringify({ ...head, drawings })) }];
  for (const [key, sha] of Object.entries(manifest.planes)) {
    const bytes = await part(sha);
    if (bytes !== null) entries.push({ name: projectFileName('plane', key), bytes });
  }
  for (const [id, sha] of Object.entries(manifest.assets)) {
    const bytes = await part(sha);
    if (bytes !== null) entries.push({ name: projectFileName('asset', id), bytes });
  }
  return { ok: true, value: new Blob(zipParts(entries), { type: 'application/zip' }) };
}
