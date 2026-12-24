"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SERVER_WORDS = exports.manifestPath = exports.filePath = exports.SHARE_OPENS = exports.SHARE_TOKEN = exports.PALETTE_COLOUR = void 0;
exports.paletteFactsOk = paletteFactsOk;
exports.shareTokenHash = shareTokenHash;
/** The table's own shape rules, so both doors refuse the same palettes. */
exports.PALETTE_COLOUR = /^#[0-9a-f]{6}$/;
function paletteFactsOk(facts) {
    if (facts.name !== undefined && (facts.name.length < 1 || facts.name.length > 60))
        return false;
    if (facts.colours !== undefined && (facts.colours.length < 1 || facts.colours.length > 256 || !facts.colours.every((c) => exports.PALETTE_COLOUR.test(c))))
        return false;
    return true;
}
/** A link's secret: 32 random bytes as 43 base64url letters (what animate_share_open accepts). */
exports.SHARE_TOKEN = /^[A-Za-z0-9_-]{43}$/;
/** The link's secret as the table keeps it: SHA-256 of its letters, as 64 hex letters. */
async function shareTokenHash(token) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
/** The rate limit on opening one link (animate_share_open): 60 a minute, 600 an hour. */
exports.SHARE_OPENS = { minute: 60, hour: 600 };
const filePath = (owner, project, fingerprint) => `${owner}/${project}/files/${fingerprint}`;
exports.filePath = filePath;
const manifestPath = (owner, project, version) => `${owner}/${project}/versions/${version}.json`;
exports.manifestPath = manifestPath;
/** The words the person sees when the server can't take a save. Their work is still in this browser. */
exports.SERVER_WORDS = {
    full: 'THE SERVER IS NEARLY FULL: YOUR WORK IS SAFE IN THIS BROWSER, SAVE A FILE TOO',
    failed: 'COULD NOT KEEP IT ON THE SERVER: YOUR WORK IS SAFE IN THIS BROWSER',
    signedOut: 'SIGN IN TO KEEP IT ON THE SERVER',
    gone: 'THAT IS GONE FROM THE SERVER',
    tooBig: 'ONE PART IS OVER 64 MB, SO THE SERVER CAN\'T TAKE IT: SAVE A FILE',
};
