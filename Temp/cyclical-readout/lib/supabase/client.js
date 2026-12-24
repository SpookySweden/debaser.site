"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSupabaseConfigured = void 0;
exports.supabaseAuthStorageKey = supabaseAuthStorageKey;
exports.getSupabaseBrowserClient = getSupabaseBrowserClient;
const supabase_js_1 = require("@supabase/supabase-js");
const lost_account_1 = require("../auth/lost-account");
/**
 * Supabase client helper.
 *
 * The env vars already exist in `.env.local`
 * (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`), so once the
 * `forum_threads` / `forum_comments` tables and their RLS policies are created
 * the only switch that flips the board over is:
 *
 *   NEXT_PUBLIC_FORUM_DATA_SOURCE=supabase
 *
 * (see app/lib/forum/repository.ts).
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
exports.isSupabaseConfigured = SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;
let browserClient = null;
/** Where supabase-js keeps the signed-in session in this browser's storage, by its own default naming. */
function supabaseAuthStorageKey() {
    if (!exports.isSupabaseConfigured)
        return null;
    return `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`;
}
// Before any client exists: it would wipe a dead session on its first failed refresh, and with it who they were.
if (typeof window !== 'undefined' && exports.isSupabaseConfigured)
    (0, lost_account_1.parkLostSession)(supabaseAuthStorageKey());
/** Returns null when the project env vars are missing, so callers can fall back. */
function getSupabaseBrowserClient() {
    if (!exports.isSupabaseConfigured)
        return null;
    if (browserClient)
        return browserClient;
    browserClient = (0, supabase_js_1.createClient)(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
        },
    });
    return browserClient;
}
