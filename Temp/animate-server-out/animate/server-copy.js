"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isFingerprint = exports.SERVER_TYPES = exports.SERVER_STEADY_MS = exports.SERVER_PEN_REST_MS = exports.SERVER_SAVE_GAP_MS = exports.SERVER_VERSIONS_KEPT = exports.SERVER_FILE_MAX = void 0;
exports.fingerprint = fingerprint;
exports.gunzip = gunzip;
exports.sniffType = sniffType;
exports.projectHead = projectHead;
exports.buildServerCopy = buildServerCopy;
exports.readManifest = readManifest;
exports.manifestFingerprints = manifestFingerprints;
exports.projectFileName = projectFileName;
exports.serverSaveDue = serverSaveDue;
exports.versionsToDrop = versionsToDrop;
exports.filesOnlyIn = filesOnlyIn;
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
const planes_1 = require("./planes");
const project_1 = require("./project");
exports.SERVER_FILE_MAX = 64 * 1024 * 1024;
/** The newest this many versions of a project that aren't KEPT stay; every KEPT one stays. */
exports.SERVER_VERSIONS_KEPT = 10;
exports.SERVER_SAVE_GAP_MS = 60_000;
exports.SERVER_PEN_REST_MS = 2_000;
exports.SERVER_STEADY_MS = 180_000;
/** What the bucket takes (the migration's allowed_mime_types). Anything else goes up gzipped. */
exports.SERVER_TYPES = [
    'application/json', 'application/gzip', 'image/png', 'image/jpeg', 'image/webp', 'image/gif',
    'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4', 'audio/flac',
];
const FINGERPRINT = /^[0-9a-f]{64}$/;
const isFingerprint = (value) => FINGERPRINT.test(value);
exports.isFingerprint = isFingerprint;
async function fingerprint(bytes) {
    const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function gzip(bytes) {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Blob([await new Response(stream).arrayBuffer()], { type: 'application/gzip' });
}
async function gunzip(blob) {
    const stream = blob.stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
}
/** The type a picture or sound is stored as, from its first bytes when the browser didn't say. Null: it goes up gzipped. */
function sniffType(head, said) {
    if (exports.SERVER_TYPES.includes(said) && said !== 'application/json' && said !== 'application/gzip')
        return said;
    const text = (from, n) => String.fromCharCode(...head.slice(from, from + n));
    if (head[0] === 0x89 && text(1, 3) === 'PNG')
        return 'image/png';
    if (head[0] === 0xff && head[1] === 0xd8)
        return 'image/jpeg';
    if (text(0, 4) === 'GIF8')
        return 'image/gif';
    if (text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP')
        return 'image/webp';
    if (text(0, 4) === 'RIFF' && text(8, 4) === 'WAVE')
        return 'audio/wav';
    if (text(0, 3) === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0))
        return 'audio/mpeg';
    if (text(0, 4) === 'OggS')
        return 'audio/ogg';
    if (text(0, 4) === 'fLaC')
        return 'audio/flac';
    if (text(4, 4) === 'ftyp')
        return 'audio/mp4';
    if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3)
        return 'audio/webm';
    return null;
}
/** The project without its drawings: what `project.json` holds besides them. */
function projectHead(project) {
    return { ...project, drawings: {} };
}
function assetIds(project, drawings) {
    const ids = new Set();
    if (project.audio !== null)
        ids.add(project.audio.assetId);
    for (const drawing of drawings) {
        for (const plane of ['line', 'colour'])
            for (const op of drawing.planes[plane])
                if (op.kind === 'image')
                    ids.add(op.assetId);
    }
    return [...ids];
}
/**
 * A project as server parts: the manifest and every part it lists, by fingerprint. The drawings no cel uses are left behind, as in the
 * project file. A plane or asset whose picture can't be read is left out of the manifest (the browser copy still has it).
 */
async function buildServerCopy(project, readers, savedAt) {
    const parts = new Map();
    const files = {};
    const encoder = new TextEncoder();
    const addJson = async (value) => {
        const bytes = encoder.encode(JSON.stringify(value));
        const sha = await fingerprint(bytes);
        if (!parts.has(sha)) {
            const blob = await gzip(bytes);
            parts.set(sha, { blob, type: 'application/gzip' });
            files[sha] = { bytes: blob.size, type: 'application/gzip' };
        }
        return sha;
    };
    const addBlob = async (blob, fallbackType) => {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const sha = await fingerprint(bytes);
        if (!parts.has(sha)) {
            const type = sniffType(bytes.slice(0, 16), blob.type || fallbackType);
            const stored = type === null ? await gzip(bytes) : new Blob([bytes], { type });
            const storedType = type ?? 'application/gzip';
            parts.set(sha, { blob: stored, type: storedType });
            files[sha] = { bytes: stored.size, type: storedType };
        }
        return sha;
    };
    const unused = new Set((0, project_1.unusedDrawings)(project));
    const kept = Object.values(project.drawings).filter((drawing) => !unused.has(drawing.id));
    const head = await addJson(projectHead(project));
    const drawings = {};
    const planes = {};
    for (const drawing of kept) {
        drawings[drawing.id] = await addJson(drawing);
        for (const plane of ['line', 'colour']) {
            if (drawing.planes[plane].length === 0)
                continue;
            const key = (0, planes_1.planeKey)(drawing.id, plane);
            const blob = await readers.plane(key);
            if (blob !== null)
                planes[key] = await addBlob(blob, 'image/png');
        }
    }
    const assets = {};
    for (const id of assetIds(project, kept)) {
        const blob = await readers.asset(id);
        if (blob !== null)
            assets[id] = await addBlob(blob, '');
    }
    return { manifest: { format: 1, localId: project.id, name: project.name, savedAt, head, drawings, planes, assets, files }, parts };
}
/** A manifest read back, or null when it isn't one. */
function readManifest(raw) {
    if (typeof raw !== 'object' || raw === null)
        return null;
    const m = raw;
    if (m.format !== 1 || typeof m.localId !== 'string' || typeof m.head !== 'string' || !(0, exports.isFingerprint)(m.head))
        return null;
    for (const map of [m.drawings, m.planes, m.assets]) {
        if (typeof map !== 'object' || map === null || !Object.values(map).every((v) => typeof v === 'string' && (0, exports.isFingerprint)(v)))
            return null;
    }
    if (typeof m.files !== 'object' || m.files === null || !Object.keys(m.files).every(exports.isFingerprint))
        return null;
    return m;
}
/** Every fingerprint a manifest needs. */
function manifestFingerprints(manifest) {
    return [...new Set([manifest.head, ...Object.values(manifest.drawings), ...Object.values(manifest.planes), ...Object.values(manifest.assets)])];
}
/** The ZIP entry name each part has in a project file (`project-file.ts`), so a server version opens through the same reader. */
function projectFileName(kind, key) {
    return kind === 'plane' ? `planes/${(0, planes_1.planeFile)(key)}` : `assets/${key}`;
}
/**
 * Is a server version due? Only when the project changed since the last one, at least a minute after it, and once the pen has rested 2 s
 * (or after 3 minutes of steady drawing). Ctrl+S and leaving the page don't ask this.
 */
function serverSaveDue(state, now) {
    if (state.changedAt === null || state.changedAt <= state.lastServerAt)
        return false;
    if (now - state.lastServerAt < exports.SERVER_SAVE_GAP_MS)
        return false;
    if (now - state.penAt >= exports.SERVER_PEN_REST_MS)
        return true;
    return state.firstChangeAt !== null && now - state.firstChangeAt >= exports.SERVER_STEADY_MS;
}
/** The versions that fall out: past the newest SERVER_VERSIONS_KEPT that aren't KEPT. Never the head. */
function versionsToDrop(versions, head, keep = exports.SERVER_VERSIONS_KEPT) {
    const unkept = versions.filter((v) => !v.kept && v.id !== head).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const room = Math.max(0, keep - (versions.some((v) => v.id === head && !v.kept) ? 1 : 0));
    return unkept.slice(room);
}
/** The fingerprints only the dropped manifests list: safe to remove. */
function filesOnlyIn(dropped, staying) {
    const needed = new Set(staying.flatMap(manifestFingerprints));
    return [...new Set(dropped.flatMap(manifestFingerprints))].filter((sha) => !needed.has(sha));
}
