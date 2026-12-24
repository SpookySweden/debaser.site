/**
 * ANIMATE's Supabase server door (push 5): the `animate_*` tables and the private `animate` folder of migration
 * `20261206185736_animate_server.sql`. Row Level Security is the real lock; this only asks for what the rules allow. Used when
 * `NEXT_PUBLIC_ANIMATE_DATA_SOURCE` says `supabase` (`animate-source.ts`).
 *
 * - Every call first checks that this browser is still signed in as this door's person (another tab may have switched accounts), and every
 *   row says whose it is, so one person's work can never be filed or read as another's. Signed out, or a guest: SERVER_WORDS.signedOut.
 * - Lists are read to the end, never cut at the database's 1000 rows: a version missing from a list would look deleted, and its files with it.
 * - Uploads keep under the folder's own limit (300 files and 500 MB a minute), so a big first save waits instead of being refused.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { isFingerprint, SERVER_FILE_MAX, SERVER_TYPES } from './server-copy';
import {
  filePath,
  manifestPath,
  paletteFactsOk,
  SERVER_WORDS,
  type AnimateServerRepository,
  type PaletteFacts,
  type ProjectChange,
  type ProjectFacts,
  type Saved,
  type ServerPalette,
  type ServerProject,
  type ServerShare,
  type ServerVersion,
} from './server-repository';

const BUCKET = 'animate';
const PAGE = 1000;
/** A little under the folder's limit, over a little more than its minute. */
const PACE = { files: 280, bytes: 450 * 1024 * 1024, ms: 62_000 } as const;

const PROJECT_COLUMNS = 'id, local_id, name, width, height, frames, fps, pixel, created_at, updated_at, head_version, total_bytes, thumb_path, binned_at';
const VERSION_COLUMNS = 'id, project, created_at, kept, bytes, files, manifest_path';
const PALETTE_COLUMNS = 'id, name, colours, source, position, starred, updated_at';
// Never token_hash: the page has no use for it.
const SHARE_COLUMNS = 'id, project, version, is_on, allow_download, created_at, updated_at, opens';

type ProjectRow = { id: string; local_id: string; name: string; width: number; height: number; frames: number; fps: number; pixel: boolean; created_at: string; updated_at: string; head_version: string | null; total_bytes: number; thumb_path: string | null; binned_at: string | null };
type VersionRow = { id: string; project: string; created_at: string; kept: boolean; bytes: number; files: number; manifest_path: string };
type PaletteRow = { id: string; name: string; colours: string[]; source: string | null; position: number; starred: boolean; updated_at: string };
type ShareRow = { id: string; project: string; version: string | null; is_on: boolean; allow_download: boolean; created_at: string; updated_at: string; opens: number };

/** One spelling of a moment, as the mock door's, so two can be compared as text. */
const moment = (value: string): string => new Date(value).toISOString();

const toProject = (row: ProjectRow): ServerProject => ({
  id: row.id,
  localId: row.local_id,
  name: row.name,
  width: row.width,
  height: row.height,
  frames: row.frames,
  fps: row.fps,
  pixel: row.pixel,
  createdAt: moment(row.created_at),
  updatedAt: moment(row.updated_at),
  headVersion: row.head_version,
  totalBytes: Number(row.total_bytes),
  thumbPath: row.thumb_path,
  binnedAt: row.binned_at === null ? null : moment(row.binned_at),
});
const toVersion = (row: VersionRow): ServerVersion => ({ id: row.id, project: row.project, createdAt: moment(row.created_at), kept: row.kept, bytes: Number(row.bytes), files: row.files, manifestPath: row.manifest_path });
const toPalette = (row: PaletteRow): ServerPalette => ({ id: row.id, name: row.name, colours: row.colours, source: row.source, position: row.position, starred: row.starred, updatedAt: moment(row.updated_at) });
const toShare = (row: ShareRow): ServerShare => ({ id: row.id, project: row.project, version: row.version, isOn: row.is_on, allowDownload: row.allow_download, createdAt: moment(row.created_at), updatedAt: moment(row.updated_at), opens: Number(row.opens) });

const failed: Saved<never> = { ok: false, why: SERVER_WORDS.failed };
const gone: Saved<never> = { ok: false, why: SERVER_WORDS.gone };
const refused = (what: string): Saved<never> => ({ ok: false, why: `THE SERVER REFUSED THAT ${what}` });

type DatabaseError = { code?: string };
/** The database's own answer (a rule, a duplicate, a bad value), as against a call that never got there. */
const isRefusal = (error: DatabaseError): boolean => /^(23|42501)/.test(error.code ?? '');

type StorageFault = { status?: number; statusCode?: string; code?: string; message: string };
const faultIs = (fault: StorageFault, status: number, ...codes: string[]): boolean =>
  fault.status === status || fault.statusCode === String(status) || [fault.code, fault.statusCode].some((code) => code !== undefined && codes.includes(code));

/** A file that isn't there (or isn't yours to see: the folder answers both the same way). */
export const fileIsGone = (fault: StorageFault): boolean => faultIs(fault, 404, 'NoSuchKey') || /not found/i.test(fault.message);

/** Reads one file of the folder, trying once more when the call itself fell over. `fresh`: never from the browser's own cache. */
export async function readAnimateFile(client: SupabaseClient, path: string, fresh = false, rest: (ms: number) => Promise<void> = sleep): Promise<Saved<Blob>> {
  for (let attempt = 0; ; attempt += 1) {
    const { data, error } = await client.storage.from(BUCKET).download(path, {}, fresh ? { cache: 'no-store' } : undefined);
    if (data !== null) return { ok: true, value: data };
    if (error !== null && fileIsGone(error as StorageFault)) return gone;
    if (attempt === 1) return failed;
    await rest(400);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function inChunks<T>(list: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < list.length; i += size) chunks.push(list.slice(i, i + size));
  return chunks;
}

export type DoorClock = { now(): number; rest(ms: number): Promise<void> };

export function createSupabaseServerRepository(owner: string, client: SupabaseClient, clock: DoorClock = { now: () => Date.now(), rest: sleep }): AnimateServerRepository {
  const bucket = () => client.storage.from(BUCKET);
  const at = () => new Date(clock.now()).toISOString();

  /** Every call goes through here: only as this door's own person, and a call that falls over is a plain "no". */
  const asOwner = async <T>(work: () => Promise<Saved<T>>): Promise<Saved<T>> => {
    try {
      const { data } = await client.auth.getSession();
      const user = data.session?.user;
      if (user === undefined || user.id !== owner || user.is_anonymous === true) return { ok: false, why: SERVER_WORDS.signedOut };
      return await work();
    } catch {
      return failed;
    }
  };

  /** A whole list, however long. */
  const all = async <R>(read: (from: number, to: number) => PromiseLike<{ data: unknown; error: DatabaseError | null }>): Promise<R[] | null> => {
    const rows: R[] = [];
    for (;;) {
      const { data, error } = await read(rows.length, rows.length + PAGE - 1);
      if (error !== null) return null;
      const page = (data ?? []) as R[];
      rows.push(...page);
      if (page.length < PAGE) return rows;
    }
  };

  /* --- uploads, under the folder's limit --------------------------------------------------------------------------------------- */
  let recent: { at: number; bytes: number }[] = [];
  const paced = async (bytes: number): Promise<{ at: number; bytes: number }> => {
    for (;;) {
      const now = clock.now();
      recent = recent.filter((one) => one.at > now - PACE.ms);
      const total = recent.reduce((sum, one) => sum + one.bytes, 0);
      if (recent.length === 0 || (recent.length < PACE.files && total + bytes <= PACE.bytes)) {
        const mine = { at: now, bytes };
        recent.push(mine);
        return mine;
      }
      const oldest = Math.min(...recent.map((one) => one.at));
      await clock.rest(Math.max(50, oldest + PACE.ms - now + 1));
    }
  };

  const upload = async (path: string, blob: Blob, type: string): Promise<Saved<true>> => {
    if (blob.size > SERVER_FILE_MAX) return { ok: false, why: SERVER_WORDS.tooBig };
    if (!(SERVER_TYPES as readonly string[]).includes(type)) return refused('KIND OF FILE');
    const slot = await paced(blob.size);
    // The blob's own type is what the folder sees (supabase-js leaves `contentType` out for a blob).
    const { error } = await bucket().upload(path, blob.type === type ? blob : new Blob([blob], { type }), { contentType: type, upsert: false });
    slot.at = clock.now();
    if (error === null) return { ok: true, value: true };
    const fault = error as StorageFault;
    // Already there: a file's name is its own fingerprint, so it is the same file.
    if (faultIs(fault, 409, 'KeyAlreadyExists', 'ResourceAlreadyExists') || /already exists/i.test(fault.message)) return { ok: true, value: true };
    if (faultIs(fault, 413, 'EntityTooLarge')) return { ok: false, why: SERVER_WORDS.tooBig };
    if (faultIs(fault, 415, 'InvalidMimeType')) return refused('KIND OF FILE');
    if (faultIs(fault, 403, 'AccessDenied') || /row-level security/i.test(fault.message)) {
      // Refused by the folder's rule: full (or its reading too old), or not a file of yours.
      const allowed = await client.rpc('animate_upload_allowed');
      return allowed.error === null && allowed.data === false ? { ok: false, why: SERVER_WORDS.full } : refused('FILE');
    }
    return failed;
  };

  /* --- one row at a time --------------------------------------------------------------------------------------------------------- */
  const changed = <R, T>({ data, error }: { data: unknown; error: DatabaseError | null }, read: (row: R) => T, what: string): Saved<T> => {
    if (error !== null) return isRefusal(error) ? refused(what) : failed;
    return data === null ? gone : { ok: true, value: read(data as R) };
  };

  /** A link's version is the project's own, and every file it lists is in the project's own folder. */
  const shareFits = async (project: string, version: string, files: string[]): Promise<Saved<true>> => {
    const own = new RegExp('^(files/[0-9a-f]{64}|versions/[0-9a-f-]{36}[.]json)$');
    const folder = `${owner}/${project}/`;
    if (!files.every((path) => path.startsWith(folder) && own.test(path.slice(folder.length)))) return refused('LINK');
    const { data, error } = await client.from('animate_versions').select('id').eq('id', version).eq('project', project).eq('owner', owner).maybeSingle();
    if (error !== null) return isRefusal(error) ? refused('LINK') : failed;
    return data === null ? refused('LINK') : { ok: true, value: true };
  };

  const addShareFiles = async (share: string, files: string[]): Promise<boolean> => {
    for (const chunk of inChunks([...new Set(files)], 500)) {
      const { error } = await client.from('animate_share_files').upsert(chunk.map((path) => ({ share, path, owner })), { onConflict: 'share,path', ignoreDuplicates: true });
      if (error !== null) return false;
    }
    return true;
  };

  return {
    kind: 'supabase',
    owner,

    listProjects: () =>
      asOwner(async () => {
        const rows = await all<ProjectRow>((from, to) => client.from('animate_projects').select(PROJECT_COLUMNS).eq('owner', owner).order('updated_at', { ascending: false }).order('id').range(from, to));
        return rows === null ? failed : { ok: true, value: rows.map(toProject) };
      }),

    projectOf: (localId: string) =>
      asOwner(async () => {
        const { data, error } = await client.from('animate_projects').select(PROJECT_COLUMNS).eq('local_id', localId).eq('owner', owner).maybeSingle();
        return error !== null ? failed : { ok: true, value: data === null ? null : toProject(data as ProjectRow) };
      }),

    upsertProject: (facts: ProjectFacts) =>
      asOwner(async () => {
        const row = { owner, local_id: facts.localId, name: facts.name, width: facts.width, height: facts.height, frames: facts.frames, fps: facts.fps, pixel: facts.pixel, updated_at: at() };
        return changed<ProjectRow, ServerProject>(await client.from('animate_projects').upsert(row, { onConflict: 'owner,local_id' }).select(PROJECT_COLUMNS).single(), toProject, 'PROJECT');
      }),

    changeProject: (id: string, change: ProjectChange, expectedHead?: string | null) =>
      asOwner(async () => {
        const row = Object.fromEntries(
          Object.entries({
            name: change.name,
            width: change.width,
            height: change.height,
            frames: change.frames,
            fps: change.fps,
            pixel: change.pixel,
            head_version: change.headVersion,
            total_bytes: change.totalBytes,
            thumb_path: change.thumbPath,
            binned_at: change.binnedAt,
          }).filter(([, value]) => value !== undefined),
        );
        // The newest version is part of what is asked for, so the database itself lets only one of two browsers move it.
        const mine = client.from('animate_projects').update({ ...row, updated_at: at() }).eq('id', id).eq('owner', owner);
        const still = expectedHead === undefined ? mine : expectedHead === null ? mine.is('head_version', null) : mine.eq('head_version', expectedHead);
        const done = changed<ProjectRow, ServerProject>(await still.select(PROJECT_COLUMNS).maybeSingle(), toProject, change.headVersion != null ? 'VERSION' : 'PROJECT');
        if (done.ok || done.why !== SERVER_WORDS.gone || expectedHead === undefined) return done;
        // No row back: moved by somebody else, or really gone.
        const { data } = await client.from('animate_projects').select('id').eq('id', id).eq('owner', owner).maybeSingle();
        return data === null ? gone : { ok: false, why: SERVER_WORDS.newer };
      }),

    deleteProject: (id: string) =>
      asOwner(async () => changed<{ id: string }, true>(await client.from('animate_projects').delete().eq('id', id).eq('owner', owner).select('id').maybeSingle(), () => true, 'PROJECT')),

    listVersions: (project: string) =>
      asOwner(async () => {
        const rows = await all<VersionRow>((from, to) => client.from('animate_versions').select(VERSION_COLUMNS).eq('project', project).eq('owner', owner).order('created_at', { ascending: false }).order('id').range(from, to));
        return rows === null ? failed : { ok: true, value: rows.map(toVersion) };
      }),

    addVersion: (project, id, manifest, facts) =>
      asOwner(async () => {
        const path = manifestPath(owner, project, id);
        const put = await upload(path, manifest, 'application/json');
        if (!put.ok) return put;
        const { data, error } = await client
          .from('animate_versions')
          .insert({ id, project, owner, kept: facts.kept, bytes: facts.bytes, files: facts.files, manifest_path: path })
          .select(VERSION_COLUMNS)
          .single();
        if (error === null) return { ok: true, value: toVersion(data as VersionRow) };
        // Refused outright: the manifest goes too. A call that may have landed leaves it, so no row ever points at a missing one.
        if (!isRefusal(error)) return failed;
        await bucket().remove([path]);
        return refused('VERSION');
      }),

    keepVersion: (id, kept) =>
      asOwner(async () => changed<VersionRow, ServerVersion>(await client.from('animate_versions').update({ kept }).eq('id', id).eq('owner', owner).select(VERSION_COLUMNS).maybeSingle(), toVersion, 'VERSION')),

    deleteVersion: (version) =>
      asOwner(async () => {
        // The row first (the project's newest version clears itself), so a row never points at a missing manifest.
        const { error } = await client.from('animate_versions').delete().eq('id', version.id).eq('owner', owner);
        if (error !== null) return failed;
        await bucket().remove([manifestPath(owner, version.project, version.id)]);
        return { ok: true, value: true };
      }),

    listFiles: (project) =>
      asOwner(async () => {
        const found = new Set<string>();
        for (let offset = 0; ; offset += PAGE) {
          const { data, error } = await bucket().list(`${owner}/${project}/files`, { limit: PAGE, offset, sortBy: { column: 'name', order: 'asc' } });
          if (error !== null) return failed;
          for (const file of data) if (isFingerprint(file.name)) found.add(file.name);
          if (data.length < PAGE) return { ok: true, value: found };
        }
      }),

    putFile: (project, fingerprint, blob, type) => asOwner(async () => (isFingerprint(fingerprint) ? upload(filePath(owner, project, fingerprint), blob, type) : refused('FILE'))),

    readFile: (path) => asOwner(async () => (path.split('/')[0] === owner ? readAnimateFile(client, path, false, clock.rest) : gone)),

    deleteFiles: (project, fingerprints) =>
      asOwner(async () => {
        for (const chunk of inChunks(fingerprints.filter(isFingerprint), 500)) {
          const { error } = await bucket().remove(chunk.map((sha) => filePath(owner, project, sha)));
          if (error !== null) return failed;
        }
        return { ok: true, value: true };
      }),

    listPalettes: () =>
      asOwner(async () => {
        const rows = await all<PaletteRow>((from, to) => client.from('animate_palettes').select(PALETTE_COLUMNS).eq('owner', owner).order('position').order('id').range(from, to));
        return rows === null ? failed : { ok: true, value: rows.map(toPalette) };
      }),

    addPalette: (facts: PaletteFacts) =>
      asOwner(async () => {
        if (!paletteFactsOk(facts)) return refused('PALETTE');
        const { name, colours, source, position, starred } = facts;
        return changed<PaletteRow, ServerPalette>(await client.from('animate_palettes').insert({ owner, name, colours, source, position, starred }).select(PALETTE_COLUMNS).single(), toPalette, 'PALETTE');
      }),

    changePalette: (id: string, change: Partial<PaletteFacts>) =>
      asOwner(async () => {
        if (!paletteFactsOk(change)) return refused('PALETTE');
        return changed<PaletteRow, ServerPalette>(
          await client.from('animate_palettes').update({ ...change, updated_at: at() }).eq('id', id).eq('owner', owner).select(PALETTE_COLUMNS).maybeSingle(),
          toPalette,
          'PALETTE',
        );
      }),

    deletePalette: (id: string) =>
      asOwner(async () => {
        const { error } = await client.from('animate_palettes').delete().eq('id', id).eq('owner', owner);
        return error === null ? { ok: true, value: true } : failed;
      }),

    getShare: (project: string) =>
      asOwner(async () => {
        const { data, error } = await client
          .from('animate_shares')
          .select(SHARE_COLUMNS)
          .eq('project', project)
          .eq('owner', owner)
          .order('is_on', { ascending: false })
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (error !== null) return failed;
        return { ok: true, value: data === null ? null : toShare(data as ShareRow) };
      }),

    makeShare: (project: string, version: string, tokenHash: string, files: string[]) =>
      asOwner(async () => {
        if (!/^[0-9a-f]{64}$/.test(tokenHash)) return refused('LINK');
        const fits = await shareFits(project, version, files);
        if (!fits.ok) return fits;
        // Made off, given its files, then switched with the old one: the old link works until the new one is whole.
        const made = changed<ShareRow, ServerShare>(
          await client.from('animate_shares').insert({ owner, project, version, token_hash: `\\x${tokenHash}`, is_on: false }).select(SHARE_COLUMNS).single(),
          toShare,
          'LINK',
        );
        if (!made.ok) return made;
        const drop = async (): Promise<Saved<never>> => {
          await client.from('animate_shares').delete().eq('id', made.value.id).eq('owner', owner);
          return failed;
        };
        if (!(await addShareFiles(made.value.id, files))) return drop();
        const off = await client.from('animate_shares').update({ is_on: false, updated_at: at() }).eq('project', project).eq('owner', owner).eq('is_on', true);
        if (off.error !== null) return drop();
        return changed<ShareRow, ServerShare>(
          await client.from('animate_shares').update({ is_on: true, updated_at: at() }).eq('id', made.value.id).eq('owner', owner).select(SHARE_COLUMNS).maybeSingle(),
          toShare,
          'LINK',
        );
      }),

    updateShare: (id: string, version: string, files: string[]) =>
      asOwner(async () => {
        const row = await client.from('animate_shares').select('project').eq('id', id).eq('owner', owner).maybeSingle();
        if (row.error !== null) return failed;
        if (row.data === null) return gone;
        const fits = await shareFits((row.data as { project: string }).project, version, files);
        if (!fits.ok) return fits;
        // The new version's files are listed before the link points at it, and the old one's taken off after, so the link never breaks.
        if (!(await addShareFiles(id, files))) return failed;
        const next = changed<ShareRow, ServerShare>(
          await client.from('animate_shares').update({ version, updated_at: at() }).eq('id', id).eq('owner', owner).select(SHARE_COLUMNS).maybeSingle(),
          toShare,
          'LINK',
        );
        if (!next.ok) return next;
        const listed = await all<{ path: string }>((from, to) => client.from('animate_share_files').select('path').eq('share', id).order('path').range(from, to));
        if (listed === null) return failed;
        const wanted = new Set(files);
        for (const chunk of inChunks(listed.map((one) => one.path).filter((path) => !wanted.has(path)), 20)) {
          const { error } = await client.from('animate_share_files').delete().eq('share', id).in('path', chunk);
          if (error !== null) return failed;
        }
        return next;
      }),

    changeShare: (id: string, change: { isOn?: boolean; allowDownload?: boolean }) =>
      asOwner(async () => {
        const row = { ...(change.isOn === undefined ? {} : { is_on: change.isOn }), ...(change.allowDownload === undefined ? {} : { allow_download: change.allowDownload }), updated_at: at() };
        return changed<ShareRow, ServerShare>(await client.from('animate_shares').update(row).eq('id', id).eq('owner', owner).select(SHARE_COLUMNS).maybeSingle(), toShare, 'LINK');
      }),
  };
}
