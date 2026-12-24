"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newShareToken = newShareToken;
exports.shareUrl = shareUrl;
exports.tokenFor = tokenFor;
exports.makeShareLink = makeShareLink;
exports.updateShareLink = updateShareLink;
/**
 * SHARE LINK (SPEC-pixel-mode.md "SHARE LINK", push 5 stage D), the owner's side. One link per drawing, debaser.site/animate/share/<secret>:
 * the secret is 32 random bytes (43 letters); the server keeps only its SHA-256, so the link itself lives in the browser that made it (to
 * copy again) and NEW LINK makes a fresh one anywhere. A shared version is marked KEPT, so the 10-version clean-up never breaks a live link.
 */
const server_repository_1 = require("./server-repository");
const server_sync_1 = require("./server-sync");
const KEY = 'debaser.animate.share-links';
function newShareToken() {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    let text = '';
    for (const byte of bytes)
        text += String.fromCharCode(byte);
    return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function shareUrl(token, origin) {
    return `${origin}/animate/share/${token}`;
}
function readTokens() {
    try {
        const raw = localStorage.getItem(KEY);
        const stored = raw === null ? null : JSON.parse(raw);
        return stored !== null && typeof stored === 'object' ? stored : {};
    }
    catch {
        return {};
    }
}
/** The link's secret, if this browser made it. */
function tokenFor(shareId) {
    const token = readTokens()[shareId];
    return typeof token === 'string' ? token : null;
}
function rememberToken(shareId, token) {
    try {
        localStorage.setItem(KEY, JSON.stringify({ ...readTokens(), [shareId]: token }));
    }
    catch {
        // Shown now; NEW LINK makes another if it's lost.
    }
}
/** The version kept for good, and every path it needs, for the link's file list. */
async function prepare(repo, version) {
    if (!version.kept) {
        const kept = await repo.keepVersion(version.id, true);
        if (!kept.ok)
            return kept;
    }
    const manifest = await (0, server_sync_1.readServerManifest)((path) => repo.readFile(path), version.manifestPath);
    if (manifest === null)
        return { ok: false, why: 'THAT VERSION IS GONE FROM THE SERVER' };
    return { ok: true, value: (0, server_sync_1.versionPaths)(version.manifestPath, manifest) };
}
/** SHARE LINK and NEW LINK: a fresh link to this version; any older link of the project goes off. */
async function makeShareLink(repo, project, version) {
    const paths = await prepare(repo, version);
    if (!paths.ok)
        return paths;
    const token = newShareToken();
    const made = await repo.makeShare(project.id, version.id, await (0, server_repository_1.shareTokenHash)(token), paths.value);
    if (!made.ok)
        return made;
    rememberToken(made.value.id, token);
    return { ok: true, value: { share: made.value, token } };
}
/** UPDATE LINK: the same link now shows this (newer) version. */
async function updateShareLink(repo, share, version) {
    const paths = await prepare(repo, version);
    if (!paths.ok)
        return paths;
    return repo.updateShare(share.id, version.id, paths.value);
}
