"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fileIsGone = void 0;
exports.readAnimateFile = readAnimateFile;
exports.createSupabaseServerRepository = createSupabaseServerRepository;
const server_copy_1 = require("./server-copy");
const server_repository_1 = require("./server-repository");
const BUCKET = 'animate';
const PAGE = 1000;
/** A little under the folder's limit, over a little more than its minute. */
const PACE = { files: 280, bytes: 450 * 1024 * 1024, ms: 62_000 };
const PROJECT_COLUMNS = 'id, local_id, name, width, height, frames, fps, pixel, created_at, updated_at, head_version, total_bytes, thumb_path, binned_at';
const VERSION_COLUMNS = 'id, project, created_at, kept, bytes, files, manifest_path';
const PALETTE_COLUMNS = 'id, name, colours, source, position, starred, updated_at';
// Never token_hash: the page has no use for it.
const SHARE_COLUMNS = 'id, project, version, is_on, allow_download, created_at, updated_at, opens';
/** One spelling of a moment, as the mock door's, so two can be compared as text. */
const moment = (value) => new Date(value).toISOString();
const toProject = (row) => ({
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
const toVersion = (row) => ({ id: row.id, project: row.project, createdAt: moment(row.created_at), kept: row.kept, bytes: Number(row.bytes), files: row.files, manifestPath: row.manifest_path });
const toPalette = (row) => ({ id: row.id, name: row.name, colours: row.colours, source: row.source, position: row.position, starred: row.starred, updatedAt: moment(row.updated_at) });
const toShare = (row) => ({ id: row.id, project: row.project, version: row.version, isOn: row.is_on, allowDownload: row.allow_download, createdAt: moment(row.created_at), updatedAt: moment(row.updated_at), opens: Number(row.opens) });
const failed = { ok: false, why: server_repository_1.SERVER_WORDS.failed };
const gone = { ok: false, why: server_repository_1.SERVER_WORDS.gone };
const refused = (what) => ({ ok: false, why: `THE SERVER REFUSED THAT ${what}` });
/** The database's own answer (a rule, a duplicate, a bad value), as against a call that never got there. */
const isRefusal = (error) => /^(23|42501)/.test(error.code ?? '');
const faultIs = (fault, status, ...codes) => fault.status === status || fault.statusCode === String(status) || [fault.code, fault.statusCode].some((code) => code !== undefined && codes.includes(code));
/** A file that isn't there (or isn't yours to see: the folder answers both the same way). */
const fileIsGone = (fault) => faultIs(fault, 404, 'NoSuchKey') || /not found/i.test(fault.message);
exports.fileIsGone = fileIsGone;
/** Reads one file of the folder, trying once more when the call itself fell over. `fresh`: never from the browser's own cache. */
async function readAnimateFile(client, path, fresh = false, rest = sleep) {
    for (let attempt = 0;; attempt += 1) {
        const { data, error } = await client.storage.from(BUCKET).download(path, {}, fresh ? { cache: 'no-store' } : undefined);
        if (data !== null)
            return { ok: true, value: data };
        if (error !== null && (0, exports.fileIsGone)(error))
            return gone;
        if (attempt === 1)
            return failed;
        await rest(400);
    }
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
function inChunks(list, size) {
    const chunks = [];
    for (let i = 0; i < list.length; i += size)
        chunks.push(list.slice(i, i + size));
    return chunks;
}
function createSupabaseServerRepository(owner, client, clock = { now: () => Date.now(), rest: sleep }) {
    const bucket = () => client.storage.from(BUCKET);
    const at = () => new Date(clock.now()).toISOString();
    /** Every call goes through here: only as this door's own person, and a call that falls over is a plain "no". */
    const asOwner = async (work) => {
        try {
            const { data } = await client.auth.getSession();
            const user = data.session?.user;
            if (user === undefined || user.id !== owner || user.is_anonymous === true)
                return { ok: false, why: server_repository_1.SERVER_WORDS.signedOut };
            return await work();
        }
        catch {
            return failed;
        }
    };
    /** A whole list, however long. */
    const all = async (read) => {
        const rows = [];
        for (;;) {
            const { data, error } = await read(rows.length, rows.length + PAGE - 1);
            if (error !== null)
                return null;
            const page = (data ?? []);
            rows.push(...page);
            if (page.length < PAGE)
                return rows;
        }
    };
    /* --- uploads, under the folder's limit --------------------------------------------------------------------------------------- */
    let recent = [];
    const paced = async (bytes) => {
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
    const upload = async (path, blob, type) => {
        if (blob.size > server_copy_1.SERVER_FILE_MAX)
            return { ok: false, why: server_repository_1.SERVER_WORDS.tooBig };
        if (!server_copy_1.SERVER_TYPES.includes(type))
            return refused('KIND OF FILE');
        const slot = await paced(blob.size);
        // The blob's own type is what the folder sees (supabase-js leaves `contentType` out for a blob).
        const { error } = await bucket().upload(path, blob.type === type ? blob : new Blob([blob], { type }), { contentType: type, upsert: false });
        slot.at = clock.now();
        if (error === null)
            return { ok: true, value: true };
        const fault = error;
        // Already there: a file's name is its own fingerprint, so it is the same file.
        if (faultIs(fault, 409, 'KeyAlreadyExists', 'ResourceAlreadyExists') || /already exists/i.test(fault.message))
            return { ok: true, value: true };
        if (faultIs(fault, 413, 'EntityTooLarge'))
            return { ok: false, why: server_repository_1.SERVER_WORDS.tooBig };
        if (faultIs(fault, 415, 'InvalidMimeType'))
            return refused('KIND OF FILE');
        if (faultIs(fault, 403, 'AccessDenied') || /row-level security/i.test(fault.message)) {
            // Refused by the folder's rule: full (or its reading too old), or not a file of yours.
            const allowed = await client.rpc('animate_upload_allowed');
            return allowed.error === null && allowed.data === false ? { ok: false, why: server_repository_1.SERVER_WORDS.full } : refused('FILE');
        }
        return failed;
    };
    /* --- one row at a time --------------------------------------------------------------------------------------------------------- */
    const changed = ({ data, error }, read, what) => {
        if (error !== null)
            return isRefusal(error) ? refused(what) : failed;
        return data === null ? gone : { ok: true, value: read(data) };
    };
    /** A link's version is the project's own, and every file it lists is in the project's own folder. */
    const shareFits = async (project, version, files) => {
        const own = new RegExp('^(files/[0-9a-f]{64}|versions/[0-9a-f-]{36}[.]json)$');
        const folder = `${owner}/${project}/`;
        if (!files.every((path) => path.startsWith(folder) && own.test(path.slice(folder.length))))
            return refused('LINK');
        const { data, error } = await client.from('animate_versions').select('id').eq('id', version).eq('project', project).eq('owner', owner).maybeSingle();
        if (error !== null)
            return isRefusal(error) ? refused('LINK') : failed;
        return data === null ? refused('LINK') : { ok: true, value: true };
    };
    const addShareFiles = async (share, files) => {
        for (const chunk of inChunks([...new Set(files)], 500)) {
            const { error } = await client.from('animate_share_files').upsert(chunk.map((path) => ({ share, path, owner })), { onConflict: 'share,path', ignoreDuplicates: true });
            if (error !== null)
                return false;
        }
        return true;
    };
    return {
        kind: 'supabase',
        owner,
        listProjects: () => asOwner(async () => {
            const rows = await all((from, to) => client.from('animate_projects').select(PROJECT_COLUMNS).eq('owner', owner).order('updated_at', { ascending: false }).order('id').range(from, to));
            return rows === null ? failed : { ok: true, value: rows.map(toProject) };
        }),
        upsertProject: (facts) => asOwner(async () => {
            const row = { owner, local_id: facts.localId, name: facts.name, width: facts.width, height: facts.height, frames: facts.frames, fps: facts.fps, pixel: facts.pixel, updated_at: at() };
            return changed(await client.from('animate_projects').upsert(row, { onConflict: 'owner,local_id' }).select(PROJECT_COLUMNS).single(), toProject, 'PROJECT');
        }),
        changeProject: (id, change) => asOwner(async () => {
            const row = Object.fromEntries(Object.entries({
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
            }).filter(([, value]) => value !== undefined));
            return changed(await client.from('animate_projects').update({ ...row, updated_at: at() }).eq('id', id).eq('owner', owner).select(PROJECT_COLUMNS).maybeSingle(), toProject, change.headVersion != null ? 'VERSION' : 'PROJECT');
        }),
        deleteProject: (id) => asOwner(async () => changed(await client.from('animate_projects').delete().eq('id', id).eq('owner', owner).select('id').maybeSingle(), () => true, 'PROJECT')),
        listVersions: (project) => asOwner(async () => {
            const rows = await all((from, to) => client.from('animate_versions').select(VERSION_COLUMNS).eq('project', project).eq('owner', owner).order('created_at', { ascending: false }).order('id').range(from, to));
            return rows === null ? failed : { ok: true, value: rows.map(toVersion) };
        }),
        addVersion: (project, id, manifest, facts) => asOwner(async () => {
            const path = (0, server_repository_1.manifestPath)(owner, project, id);
            const put = await upload(path, manifest, 'application/json');
            if (!put.ok)
                return put;
            const { data, error } = await client
                .from('animate_versions')
                .insert({ id, project, owner, kept: facts.kept, bytes: facts.bytes, files: facts.files, manifest_path: path })
                .select(VERSION_COLUMNS)
                .single();
            if (error === null)
                return { ok: true, value: toVersion(data) };
            // Refused outright: the manifest goes too. A call that may have landed leaves it, so no row ever points at a missing one.
            if (!isRefusal(error))
                return failed;
            await bucket().remove([path]);
            return refused('VERSION');
        }),
        keepVersion: (id, kept) => asOwner(async () => changed(await client.from('animate_versions').update({ kept }).eq('id', id).eq('owner', owner).select(VERSION_COLUMNS).maybeSingle(), toVersion, 'VERSION')),
        deleteVersion: (version) => asOwner(async () => {
            // The row first (the project's newest version clears itself), so a row never points at a missing manifest.
            const { error } = await client.from('animate_versions').delete().eq('id', version.id).eq('owner', owner);
            if (error !== null)
                return failed;
            await bucket().remove([(0, server_repository_1.manifestPath)(owner, version.project, version.id)]);
            return { ok: true, value: true };
        }),
        listFiles: (project) => asOwner(async () => {
            const found = new Set();
            for (let offset = 0;; offset += PAGE) {
                const { data, error } = await bucket().list(`${owner}/${project}/files`, { limit: PAGE, offset, sortBy: { column: 'name', order: 'asc' } });
                if (error !== null)
                    return failed;
                for (const file of data)
                    if ((0, server_copy_1.isFingerprint)(file.name))
                        found.add(file.name);
                if (data.length < PAGE)
                    return { ok: true, value: found };
            }
        }),
        putFile: (project, fingerprint, blob, type) => asOwner(async () => ((0, server_copy_1.isFingerprint)(fingerprint) ? upload((0, server_repository_1.filePath)(owner, project, fingerprint), blob, type) : refused('FILE'))),
        readFile: (path) => asOwner(async () => (path.split('/')[0] === owner ? readAnimateFile(client, path, false, clock.rest) : gone)),
        deleteFiles: (project, fingerprints) => asOwner(async () => {
            for (const chunk of inChunks(fingerprints.filter(server_copy_1.isFingerprint), 500)) {
                const { error } = await bucket().remove(chunk.map((sha) => (0, server_repository_1.filePath)(owner, project, sha)));
                if (error !== null)
                    return failed;
            }
            return { ok: true, value: true };
        }),
        listPalettes: () => asOwner(async () => {
            const rows = await all((from, to) => client.from('animate_palettes').select(PALETTE_COLUMNS).eq('owner', owner).order('position').order('id').range(from, to));
            return rows === null ? failed : { ok: true, value: rows.map(toPalette) };
        }),
        addPalette: (facts) => asOwner(async () => {
            if (!(0, server_repository_1.paletteFactsOk)(facts))
                return refused('PALETTE');
            const { name, colours, source, position, starred } = facts;
            return changed(await client.from('animate_palettes').insert({ owner, name, colours, source, position, starred }).select(PALETTE_COLUMNS).single(), toPalette, 'PALETTE');
        }),
        changePalette: (id, change) => asOwner(async () => {
            if (!(0, server_repository_1.paletteFactsOk)(change))
                return refused('PALETTE');
            return changed(await client.from('animate_palettes').update({ ...change, updated_at: at() }).eq('id', id).eq('owner', owner).select(PALETTE_COLUMNS).maybeSingle(), toPalette, 'PALETTE');
        }),
        deletePalette: (id) => asOwner(async () => {
            const { error } = await client.from('animate_palettes').delete().eq('id', id).eq('owner', owner);
            return error === null ? { ok: true, value: true } : failed;
        }),
        getShare: (project) => asOwner(async () => {
            const { data, error } = await client
                .from('animate_shares')
                .select(SHARE_COLUMNS)
                .eq('project', project)
                .eq('owner', owner)
                .order('is_on', { ascending: false })
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle();
            if (error !== null)
                return failed;
            return { ok: true, value: data === null ? null : toShare(data) };
        }),
        makeShare: (project, version, tokenHash, files) => asOwner(async () => {
            if (!/^[0-9a-f]{64}$/.test(tokenHash))
                return refused('LINK');
            const fits = await shareFits(project, version, files);
            if (!fits.ok)
                return fits;
            // Made off, given its files, then switched with the old one: the old link works until the new one is whole.
            const made = changed(await client.from('animate_shares').insert({ owner, project, version, token_hash: `\\x${tokenHash}`, is_on: false }).select(SHARE_COLUMNS).single(), toShare, 'LINK');
            if (!made.ok)
                return made;
            const drop = async () => {
                await client.from('animate_shares').delete().eq('id', made.value.id).eq('owner', owner);
                return failed;
            };
            if (!(await addShareFiles(made.value.id, files)))
                return drop();
            const off = await client.from('animate_shares').update({ is_on: false, updated_at: at() }).eq('project', project).eq('owner', owner).eq('is_on', true);
            if (off.error !== null)
                return drop();
            return changed(await client.from('animate_shares').update({ is_on: true, updated_at: at() }).eq('id', made.value.id).eq('owner', owner).select(SHARE_COLUMNS).maybeSingle(), toShare, 'LINK');
        }),
        updateShare: (id, version, files) => asOwner(async () => {
            const row = await client.from('animate_shares').select('project').eq('id', id).eq('owner', owner).maybeSingle();
            if (row.error !== null)
                return failed;
            if (row.data === null)
                return gone;
            const fits = await shareFits(row.data.project, version, files);
            if (!fits.ok)
                return fits;
            // The new version's files are listed before the link points at it, and the old one's taken off after, so the link never breaks.
            if (!(await addShareFiles(id, files)))
                return failed;
            const next = changed(await client.from('animate_shares').update({ version, updated_at: at() }).eq('id', id).eq('owner', owner).select(SHARE_COLUMNS).maybeSingle(), toShare, 'LINK');
            if (!next.ok)
                return next;
            const listed = await all((from, to) => client.from('animate_share_files').select('path').eq('share', id).order('path').range(from, to));
            if (listed === null)
                return failed;
            const wanted = new Set(files);
            for (const chunk of inChunks(listed.map((one) => one.path).filter((path) => !wanted.has(path)), 20)) {
                const { error } = await client.from('animate_share_files').delete().eq('share', id).in('path', chunk);
                if (error !== null)
                    return failed;
            }
            return next;
        }),
        changeShare: (id, change) => asOwner(async () => {
            const row = { ...(change.isOn === undefined ? {} : { is_on: change.isOn }), ...(change.allowDownload === undefined ? {} : { allow_download: change.allowDownload }), updated_at: at() };
            return changed(await client.from('animate_shares').update(row).eq('id', id).eq('owner', owner).select(SHARE_COLUMNS).maybeSingle(), toShare, 'LINK');
        }),
    };
}
