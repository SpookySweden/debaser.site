"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.signedOutClient = signedOutClient;
exports.createSupabaseShareVisitor = createSupabaseShareVisitor;
/**
 * A SHARE LINK's visitor on the live database (push 5): the public key and no session, whoever is looking, so a link shows everyone exactly
 * the same thing. It opens through `animate_share_open` (which needs the whole secret) and reads only files a link that is on lists (the
 * folder's "shared animate files readable" rule). Nothing it reads is kept in the browser's cache, so a link turned off leaves nothing.
 */
const supabase_js_1 = require("@supabase/supabase-js");
const server_repository_1 = require("./server-repository");
const supabase_server_repository_1 = require("./supabase-server-repository");
/** A client that never holds or picks up a sign-in. `fetch`: a stand-in, for the check. */
function signedOutClient(url, key, given) {
    return (0, supabase_js_1.createClient)(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'debaser.animate.visitor' },
        ...(given === undefined ? {} : { global: { fetch: given } }),
    });
}
function createSupabaseShareVisitor(client) {
    return {
        async open(token) {
            if (!server_repository_1.SHARE_TOKEN.test(token))
                return null;
            const { data, error } = await client.rpc('animate_share_open', { token });
            // Not the same as a link that is off: the page says it could not be opened.
            if (error !== null)
                throw new Error('the link could not be opened');
            if (data === null)
                return null;
            const open = data;
            if (open.busy === true)
                return 'busy';
            return { name: open.name, width: open.width, height: open.height, fps: open.fps, frames: open.frames, pixel: open.pixel, manifest: open.manifest, allowDownload: open.allow_download };
        },
        async readFile(path) {
            try {
                return await (0, supabase_server_repository_1.readAnimateFile)(client, path, true);
            }
            catch {
                return { ok: false, why: server_repository_1.SERVER_WORDS.failed };
            }
        },
    };
}
