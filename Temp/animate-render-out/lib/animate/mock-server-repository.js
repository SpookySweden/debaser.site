"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.memoryShelf = memoryShelf;
exports.browserShelf = browserShelf;
exports.createMockServerRepository = createMockServerRepository;
exports.createMockShareVisitor = createMockShareVisitor;
/**
 * ANIMATE's mock server door (push 5): the server copy kept in this browser's own IndexedDB (or in memory for a Node check), so local dev
 * and the checks never touch a database. It keeps the migration's rules where they matter to the page: every path in the owner's own
 * folder and one of their own projects, named by fingerprint or as a version's manifest; 64 MB a file; only the folder's file types; a
 * file is never replaced; a NEARLY FULL server refuses new files (`setFull`, for the checks).
 */
const server_copy_1 = require("./server-copy");
const server_repository_1 = require("./server-repository");
function memoryShelf() {
    const map = new Map();
    return {
        async get(key) {
            return map.get(key);
        },
        async put(key, value) {
            map.set(key, value);
        },
        async del(key) {
            map.delete(key);
        },
        async keys(prefix) {
            return [...map.keys()].filter((key) => key.startsWith(prefix));
        },
    };
}
const MOCK_DB = 'debaser-animate-server-mock';
function browserShelf() {
    let opening = null;
    const db = () => (opening ?? (opening = new Promise((resolve, reject) => {
        const request = indexedDB.open(MOCK_DB, 1);
        request.onupgradeneeded = () => request.result.createObjectStore('kv');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    })));
    const run = async (mode, work) => {
        const tx = (await db()).transaction('kv', mode);
        const request = work(tx.objectStore('kv'));
        return new Promise((resolve, reject) => {
            tx.oncomplete = () => resolve(request.result);
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
        });
    };
    return {
        get: (key) => run('readonly', (s) => s.get(key)),
        put: async (key, value) => {
            await run('readwrite', (s) => s.put(value, key));
        },
        del: async (key) => {
            await run('readwrite', (s) => s.delete(key));
        },
        keys: async (prefix) => (await run('readonly', (s) => s.getAllKeys(IDBKeyRange.bound(prefix, `${prefix}￿`)))).map(String),
    };
}
const PATH = /^[0-9A-Za-z_-]+\/[0-9a-f-]{36}\/(files\/[0-9a-f]{64}|versions\/[0-9a-f-]{36}\.json)$/;
const gone = { ok: false, why: server_repository_1.SERVER_WORDS.gone };
function createMockServerRepository(owner, shelf = typeof indexedDB !== 'undefined' ? browserShelf() : memoryShelf(), now = () => new Date()) {
    let full = false;
    const projectKey = (id) => `p/${owner}/${id}`;
    const versionKey = (id) => `v/${owner}/${id}`;
    const paletteKey = (id) => `pal/${owner}/${id}`;
    const refusedPalette = { ok: false, why: 'THE SERVER REFUSED THAT PALETTE' };
    const fileKey = (path) => `f/${path}`;
    const at = () => now().toISOString();
    const mine = async (id) => (await shelf.get(projectKey(id)));
    const allowedPath = async (path) => {
        if (!PATH.test(path) || path.split('/')[0] !== owner)
            return false;
        return (await mine(path.split('/')[1])) !== undefined;
    };
    const store = async (path, blob, type) => {
        if (!(await allowedPath(path)))
            return { ok: false, why: 'THE SERVER REFUSED THAT FILE' };
        if (full)
            return { ok: false, why: server_repository_1.SERVER_WORDS.full };
        if (blob.size > server_copy_1.SERVER_FILE_MAX)
            return { ok: false, why: server_repository_1.SERVER_WORDS.tooBig };
        if (!server_copy_1.SERVER_TYPES.includes(type))
            return { ok: false, why: 'THE SERVER REFUSED THAT KIND OF FILE' };
        if ((await shelf.get(fileKey(path))) !== undefined)
            return { ok: true, value: true };
        await shelf.put(fileKey(path), { blob, type, at: at() });
        return { ok: true, value: true };
    };
    return {
        kind: 'mock',
        owner,
        setFull(value) {
            full = value;
        },
        async listProjects() {
            const rows = await Promise.all((await shelf.keys(`p/${owner}/`)).map((key) => shelf.get(key)));
            return { ok: true, value: rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) };
        },
        async upsertProject(facts) {
            const rows = await Promise.all((await shelf.keys(`p/${owner}/`)).map((key) => shelf.get(key)));
            const found = rows.find((row) => row.localId === facts.localId);
            const when = at();
            const row = found
                ? { ...found, ...facts, updatedAt: when }
                : { id: crypto.randomUUID(), ...facts, createdAt: when, updatedAt: when, headVersion: null, totalBytes: 0, thumbPath: null, binnedAt: null };
            await shelf.put(projectKey(row.id), row);
            return { ok: true, value: row };
        },
        async changeProject(id, change) {
            const row = await mine(id);
            if (!row)
                return gone;
            if (change.headVersion != null) {
                const head = (await shelf.get(versionKey(change.headVersion)));
                if (!head || head.project !== id)
                    return { ok: false, why: 'THE SERVER REFUSED THAT VERSION' };
            }
            const next = { ...row, ...change, updatedAt: at() };
            await shelf.put(projectKey(id), next);
            return { ok: true, value: next };
        },
        async deleteProject(id) {
            if (!(await mine(id)))
                return gone;
            for (const key of await shelf.keys(`v/${owner}/`)) {
                const version = (await shelf.get(key));
                if (version.project === id)
                    await shelf.del(key);
            }
            await shelf.del(projectKey(id));
            return { ok: true, value: true };
        },
        async listVersions(project) {
            const rows = [];
            for (const key of await shelf.keys(`v/${owner}/`)) {
                const version = (await shelf.get(key));
                if (version.project === project)
                    rows.push(version);
            }
            return { ok: true, value: rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
        },
        async addVersion(project, id, manifest, facts) {
            const path = (0, server_repository_1.manifestPath)(owner, project, id);
            const put = await store(path, manifest, 'application/json');
            if (!put.ok)
                return put;
            const version = { id, project, createdAt: at(), kept: facts.kept, bytes: facts.bytes, files: facts.files, manifestPath: path };
            await shelf.put(versionKey(id), version);
            return { ok: true, value: version };
        },
        async keepVersion(id, kept) {
            const version = (await shelf.get(versionKey(id)));
            if (!version)
                return gone;
            const next = { ...version, kept };
            await shelf.put(versionKey(id), next);
            return { ok: true, value: next };
        },
        async deleteVersion(version) {
            await shelf.del(versionKey(version.id));
            await shelf.del(fileKey(version.manifestPath));
            const row = await mine(version.project);
            if (row && row.headVersion === version.id)
                await shelf.put(projectKey(row.id), { ...row, headVersion: null });
            return { ok: true, value: true };
        },
        async listFiles(project) {
            const prefix = fileKey(`${owner}/${project}/files/`);
            return { ok: true, value: new Set((await shelf.keys(prefix)).map((key) => key.slice(prefix.length))) };
        },
        async putFile(project, fingerprint, blob, type) {
            if (!(0, server_copy_1.isFingerprint)(fingerprint))
                return { ok: false, why: 'THE SERVER REFUSED THAT FILE' };
            return store((0, server_repository_1.filePath)(owner, project, fingerprint), blob, type);
        },
        async readFile(path) {
            if (path.split('/')[0] !== owner)
                return gone;
            const file = (await shelf.get(fileKey(path)));
            return file ? { ok: true, value: file.blob } : gone;
        },
        async deleteFiles(project, fingerprints) {
            for (const sha of fingerprints)
                if ((0, server_copy_1.isFingerprint)(sha))
                    await shelf.del(fileKey((0, server_repository_1.filePath)(owner, project, sha)));
            return { ok: true, value: true };
        },
        async listPalettes() {
            const rows = await Promise.all((await shelf.keys(`pal/${owner}/`)).map((key) => shelf.get(key)));
            return { ok: true, value: rows.sort((a, b) => a.position - b.position) };
        },
        async addPalette(facts) {
            if (!(0, server_repository_1.paletteFactsOk)(facts))
                return refusedPalette;
            const row = { id: crypto.randomUUID(), ...facts, colours: [...facts.colours], updatedAt: at() };
            await shelf.put(paletteKey(row.id), row);
            return { ok: true, value: row };
        },
        async changePalette(id, change) {
            const row = (await shelf.get(paletteKey(id)));
            if (!row)
                return gone;
            if (!(0, server_repository_1.paletteFactsOk)(change))
                return refusedPalette;
            const next = { ...row, ...change, updatedAt: at() };
            await shelf.put(paletteKey(id), next);
            return { ok: true, value: next };
        },
        async deletePalette(id) {
            await shelf.del(paletteKey(id));
            return { ok: true, value: true };
        },
        async getShare(project) {
            const rows = (await Promise.all((await shelf.keys(`sh/${owner}/`)).map((key) => shelf.get(key)))).filter((row) => row.project === project);
            rows.sort((a, b) => Number(b.isOn) - Number(a.isOn) || b.createdAt.localeCompare(a.createdAt));
            return { ok: true, value: rows[0] === undefined ? null : publicShare(rows[0]) };
        },
        async makeShare(project, version, tokenHash, files) {
            if (!/^[0-9a-f]{64}$/.test(tokenHash) || !(await shareFits(project, version, files)))
                return refusedShare;
            for (const key of await shelf.keys(`sh/${owner}/`)) {
                const row = (await shelf.get(key));
                if (row.tokenHash === tokenHash)
                    return refusedShare;
                if (row.project === project && row.isOn)
                    await shelf.put(key, { ...row, isOn: false, updatedAt: at() });
            }
            const when = at();
            const row = { id: crypto.randomUUID(), project, version, isOn: true, allowDownload: false, createdAt: when, updatedAt: when, opens: 0, tokenHash, owner };
            await shelf.put(shareKey(row.id), row);
            await shelf.put(shareFilesKey(row.id), [...new Set(files)]);
            return { ok: true, value: publicShare(row) };
        },
        async updateShare(id, version, files) {
            const row = (await shelf.get(shareKey(id)));
            if (!row)
                return gone;
            if (!(await shareFits(row.project, version, files)))
                return refusedShare;
            const next = { ...row, version, updatedAt: at() };
            await shelf.put(shareKey(id), next);
            await shelf.put(shareFilesKey(id), [...new Set(files)]);
            return { ok: true, value: publicShare(next) };
        },
        async changeShare(id, change) {
            const row = (await shelf.get(shareKey(id)));
            if (!row)
                return gone;
            if (change.isOn === true && !row.isOn) {
                for (const key of await shelf.keys(`sh/${owner}/`)) {
                    const other = (await shelf.get(key));
                    if (other.id !== id && other.project === row.project && other.isOn)
                        return refusedShare;
                }
            }
            const next = { ...row, ...change, updatedAt: at() };
            await shelf.put(shareKey(id), next);
            return { ok: true, value: publicShare(next) };
        },
    };
    /** The share rules: your project, a version of that same project, every path inside that project's own folder. */
    async function shareFits(project, version, files) {
        if (!(await mine(project)))
            return false;
        const row = (await shelf.get(versionKey(version)));
        if (!row || row.project !== project)
            return false;
        return files.every((path) => PATH.test(path) && path.startsWith(`${owner}/${project}/`));
    }
    function shareKey(id) {
        return `sh/${owner}/${id}`;
    }
}
const refusedShare = { ok: false, why: 'THE SERVER REFUSED THAT LINK' };
const shareFilesKey = (id) => `shf/${id}`;
const publicShare = (stored) => ({
    id: stored.id,
    project: stored.project,
    version: stored.version,
    isOn: stored.isOn,
    allowDownload: stored.allowDownload,
    createdAt: stored.createdAt,
    updatedAt: stored.updatedAt,
    opens: stored.opens,
});
/**
 * The visitor's door in this browser (mock): what `animate_share_open` and the "shared animate files readable" rule do on the server.
 * A wrong, short or turned-off link answers null; past 60 opens a minute or 600 an hour, 'busy'; a file is readable only while an on link
 * lists it.
 */
function createMockShareVisitor(shelf = typeof indexedDB !== 'undefined' ? browserShelf() : memoryShelf(), now = () => new Date()) {
    const onShares = async () => (await Promise.all((await shelf.keys('sh/')).map((key) => shelf.get(key)))).filter((row) => row.isOn && row.version !== null);
    return {
        async open(token) {
            if (!server_repository_1.SHARE_TOKEN.test(token))
                return null;
            const hash = await (0, server_repository_1.shareTokenHash)(token);
            const share = (await onShares()).find((row) => row.tokenHash === hash);
            if (share === undefined || share.version === null)
                return null;
            const project = (await shelf.get(`p/${share.owner}/${share.project}`));
            const version = (await shelf.get(`v/${share.owner}/${share.version}`));
            if (!project || !version)
                return null;
            const t = now().getTime();
            const opens = ((await shelf.get(`sho/${share.id}`)) ?? []).filter((at) => at > t - 3600000);
            if (opens.filter((at) => at > t - 60000).length >= server_repository_1.SHARE_OPENS.minute || opens.length >= server_repository_1.SHARE_OPENS.hour)
                return 'busy';
            await shelf.put(`sho/${share.id}`, [...opens, t]);
            await shelf.put(`sh/${share.owner}/${share.id}`, { ...share, opens: share.opens + 1 });
            return { name: project.name, width: project.width, height: project.height, fps: project.fps, frames: project.frames, pixel: project.pixel, manifest: version.manifestPath, allowDownload: share.allowDownload };
        },
        async readFile(path) {
            for (const share of await onShares()) {
                const files = (await shelf.get(shareFilesKey(share.id))) ?? [];
                if (!files.includes(path))
                    continue;
                const file = (await shelf.get(`f/${path}`));
                return file ? { ok: true, value: file.blob } : gone;
            }
            return gone;
        },
    };
}
