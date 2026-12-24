"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HISTORY_DATA_SOURCE = void 0;
exports.playsRepository = playsRepository;
exports.keptInBrowser = keptInBrowser;
const client_1 = require("../supabase/client");
const browser_plays_1 = require("./browser-plays");
const supabase_plays_1 = require("./supabase-plays");
const types_1 = require("./types");
function readSource(value) {
    return value === undefined || value.trim().length === 0 ? undefined : value.trim();
}
/**
 * The account's table when `NEXT_PUBLIC_HISTORY_DATA_SOURCE=supabase`, or, with that unset, when profiles are on Supabase
 * (HISTORY lives on the account, as letters do); otherwise the mock site's copy in this browser.
 */
const REQUESTED = readSource(process.env.NEXT_PUBLIC_HISTORY_DATA_SOURCE) ?? readSource(process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE);
exports.HISTORY_DATA_SOURCE = REQUESTED === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
const MOCK_KEY = 'debaser.plays.mock.v1';
const VISITOR_KEY = 'debaser.plays.browser.v1';
/** The mock site stands in for an account: it keeps more than a visitor's browser does. */
const MOCK_MAX = 3000;
let account = null;
let browser = null;
let mock = null;
/** The account's log for a signed-in person on the real site; the browser's own for anybody else, or the mock site. */
function playsRepository(signedIn) {
    if (exports.HISTORY_DATA_SOURCE === 'mock')
        return (mock ?? (mock = (0, browser_plays_1.createBrowserPlays)(MOCK_KEY, MOCK_MAX)));
    const client = (0, client_1.getSupabaseBrowserClient)();
    if (signedIn && client !== null)
        return (account ?? (account = (0, supabase_plays_1.createSupabasePlays)(client)));
    return (browser ?? (browser = (0, browser_plays_1.createBrowserPlays)(VISITOR_KEY, types_1.BROWSER_MAX)));
}
/** True when the log is kept in this browser only (the window says so). */
function keptInBrowser(signedIn) {
    return exports.HISTORY_DATA_SOURCE === 'supabase' && !signedIn;
}
