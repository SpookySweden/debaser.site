"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readMockRules = exports.keepMockLater = exports.readMockLater = exports.HistoryPaused = void 0;
exports.visitsRepository = visitsRepository;
const client_1 = require("../../supabase/client");
const repository_1 = require("../repository");
const types_1 = require("./types");
Object.defineProperty(exports, "HistoryPaused", { enumerable: true, get: function () { return types_1.HistoryPaused; } });
const account_guards_1 = require("./account-guards");
const visits_core_1 = require("./visits-core");
/* --- the mock site's copy ------------------------------------------------------------------------- */
const MOCK_KEY = 'debaser.visits.mock.v1';
const MOCK_LATER = 'debaser.watch-later.mock.v1';
function readState() {
    try {
        const parsed = JSON.parse(window.localStorage.getItem(MOCK_KEY) ?? 'null');
        return parsed !== null && Array.isArray(parsed.visits) && Array.isArray(parsed.rules) ? parsed : visits_core_1.EMPTY_STATE;
    }
    catch {
        return visits_core_1.EMPTY_STATE;
    }
}
function keep(state) {
    try {
        window.localStorage.setItem(MOCK_KEY, JSON.stringify(state));
        return true;
    }
    catch {
        return false;
    }
}
/** Newest first, the way the account's index reads them. */
const newestFirst = (a, b) => Date.parse(b.visitedAt) - Date.parse(a.visitedAt) || Number(b.id) - Number(a.id);
function readLater() {
    try {
        const rows = JSON.parse(window.localStorage.getItem(MOCK_LATER) ?? '[]');
        return Array.isArray(rows) ? rows : [];
    }
    catch {
        return [];
    }
}
/** The mock site's Watch Later rows and site rules, shared with the WATCH LATER list (`../../watch-later/repository.ts`): one copy, two readers. */
const readMockLater = () => readLater();
exports.readMockLater = readMockLater;
const keepMockLater = (rows) => window.localStorage.setItem(MOCK_LATER, JSON.stringify(rows));
exports.keepMockLater = keepMockLater;
const readMockRules = () => readState().rules;
exports.readMockRules = readMockRules;
function createMockVisits(paused) {
    return {
        async add(lines) {
            if (await paused().catch(() => true))
                throw new types_1.HistoryPaused('history is paused');
            const { state, result } = (0, visits_core_1.addVisits)(readState(), lines, Date.now());
            if (!keep(state))
                throw new Error('could not keep');
            return result;
        },
        async addSaved(lines) {
            // Like the watches: a paused history takes nothing (one that cannot be read counts as paused), and a forgotten site is never taken again.
            if (await paused().catch(() => true))
                throw new types_1.HistoryPaused('history is paused');
            const { rows, result } = (0, visits_core_1.addLater)(readLater(), lines, readState().rules);
            window.localStorage.setItem(MOCK_LATER, JSON.stringify(rows));
            return result;
        },
        async list(limit) {
            return [...readState().visits].sort(newestFirst).slice(0, limit);
        },
        async count() {
            return readState().visits.length;
        },
        async remove(id) {
            const state = readState();
            return keep({ ...state, visits: state.visits.filter((visit) => visit.id !== id) });
        },
        async erase(source) {
            const state = readState();
            // YouTube's go with YouTube; what was saved by hand from another site stays until everything is erased.
            if (source === null)
                window.localStorage.removeItem(MOCK_LATER);
            else if (source === 'youtube')
                (0, exports.keepMockLater)(readLater().filter((row) => (row.source ?? 'youtube') !== 'youtube'));
            return keep({ ...state, visits: source === null ? [] : state.visits.filter((visit) => visit.source !== source) });
        },
        async rules() {
            return readState().rules;
        },
        async setRule(site, rule) {
            try {
                const { state, gone } = (0, visits_core_1.setRule)(readState(), site, rule);
                // The rule and the log first; Watch Later only once that is kept (both or neither).
                if (!keep(state))
                    return null;
                let later = 0;
                if (rule === 'forget') {
                    const before = readLater();
                    const after = (0, visits_core_1.laterWithoutSite)(before, state.rules[state.rules.length - 1].site);
                    window.localStorage.setItem(MOCK_LATER, JSON.stringify(after));
                    later = before.length - after.length;
                }
                return { gone, later: { gone: later, left: 0, incomplete: false } };
            }
            catch {
                return null;
            }
        },
        async clearRule(site) {
            const state = readState();
            return keep({ ...state, rules: state.rules.filter((rule) => rule.site !== site) });
        },
    };
}
/* --- the account's tables ------------------------------------------------------------------------- */
/** Rows asked for in one request (the server's own cap is a thousand). */
const PAGE = 1000;
const COLUMNS = 'id, source, browser, address, site, title, maker, visited_at, day_only';
function toVisit(row) {
    return {
        id: String(row.id),
        source: row.source,
        browser: String(row.browser ?? ''),
        address: String(row.address ?? ''),
        site: String(row.site ?? ''),
        title: String(row.title ?? ''),
        maker: String(row.maker ?? ''),
        visitedAt: String(row.visited_at),
        dayOnly: row.day_only === true,
    };
}
function createSupabaseVisits(client, paused) {
    return {
        async add(lines) {
            const total = { added: 0, had: 0, refused: 0 };
            for (let at = 0; at < lines.length; at += types_1.CHUNK) {
                const { data, error } = await client.rpc('user_visits_add', { p_lines: lines.slice(at, at + types_1.CHUNK).map((line) => ({ source: line.source, browser: line.browser ?? '', address: line.address, title: line.title, maker: line.maker, at: Math.floor(line.at / 1000) * 1000, dayOnly: line.dayOnly === true })) });
                if (error !== null) {
                    if (/paused/i.test(error.message))
                        throw new types_1.HistoryPaused('history is paused');
                    throw new Error('could not keep');
                }
                const said = data;
                total.added += said?.added ?? 0;
                total.had += said?.had ?? 0;
                total.refused += said?.refused ?? 0;
            }
            return total;
        },
        async addSaved(lines) {
            const { data } = await client.auth.getSession();
            const person = data.session?.user.id;
            if (!person)
                throw new Error('sign in first');
            // The table has no pause or site rule of its own, so both are kept here, before anything is written. Both reads fail closed: the
            // injected one (the site's own pause) and one made here from the database itself; either one saying "paused" or "cannot tell" stops it.
            if ((await paused().catch(() => true)) || (await (0, account_guards_1.pausedOrUnknown)(client)))
                throw new types_1.HistoryPaused('history is paused');
            const { data: ruled, error: ruleError } = await client.from('user_site_rules').select('site, rule').eq('rule', 'forget');
            if (ruleError !== null)
                throw new Error('could not keep');
            const rules = (ruled ?? []).map((row) => ({ site: String(row.site), rule: 'forget' }));
            const total = { added: 0, had: 0, refused: 0 };
            for (let at = 0; at < lines.length; at += types_1.CHUNK) {
                const allowed = (0, visits_core_1.addLater)([], lines.slice(at, at + types_1.CHUNK), rules);
                total.refused += allowed.result.refused;
                const chunk = allowed.rows.map((row) => ({ address: row.address, addedAt: row.addedAt }));
                if (chunk.length === 0)
                    continue;
                // ignoreDuplicates: a line already there, or taken away (its marker), is left exactly as it is.
                const { data: put, error } = await client
                    .from('watch_later')
                    .upsert(chunk.map((line) => ({ person, address: line.address, source: 'youtube', kind: 'video', added_at: new Date(line.addedAt).toISOString() })), { onConflict: 'person,address', ignoreDuplicates: true })
                    .select('address');
                if (error !== null)
                    throw new Error('could not keep');
                total.added += put?.length ?? 0;
                total.had += chunk.length - (put?.length ?? 0);
            }
            return total;
        },
        async list(limit) {
            // The server answers at most a thousand rows at a time (its own cap), so a longer read goes page by page, newest first.
            const want = Math.min(limit, types_1.MOST_LINES);
            const rows = [];
            while (rows.length < want) {
                const { data, error } = await client
                    .from('user_visits')
                    .select(COLUMNS)
                    .order('visited_at', { ascending: false })
                    .order('id', { ascending: false })
                    .range(rows.length, Math.min(rows.length + PAGE, want) - 1);
                if (error !== null)
                    throw new Error('could not read');
                const page = (data ?? []).map((row) => toVisit(row));
                rows.push(...page);
                if (page.length === 0)
                    break;
            }
            return rows;
        },
        async count() {
            const { count, error } = await client.from('user_visits').select('id', { count: 'exact', head: true });
            return error === null ? (count ?? 0) : 0;
        },
        async remove(id) {
            const { error } = await client.from('user_visits').delete().eq('id', id);
            return error === null;
        },
        async erase(source) {
            const { data } = await client.auth.getSession();
            const person = data.session?.user.id;
            if (!person)
                return false;
            const query = client.from('user_visits').delete().eq('person', person);
            const { error } = await (source === null ? query : query.eq('source', source));
            if (error !== null)
                return false;
            // YouTube's Watch Later lines go with YouTube, every line with everything; what was saved by hand from another site stays.
            if (source !== null && source !== 'youtube')
                return true;
            const later = client.from('watch_later').delete().eq('person', person);
            return (await (source === null ? later : later.eq('source', 'youtube'))).error === null;
        },
        async rules() {
            const { data, error } = await client.from('user_site_rules').select('site, rule').order('site');
            if (error !== null)
                throw new Error('could not read');
            return (data ?? []).map((row) => ({ site: String(row.site), rule: row.rule === 'forget' ? 'forget' : 'dont-learn' }));
        },
        async setRule(site, rule) {
            const { data, error } = await client.rpc('user_site_rule_set', { p_site: site, p_rule: rule });
            if (error !== null)
                return null;
            // The rule is saved and the log lines erased by now; what Watch Later does next is reported, never turned into a plain failure.
            const done = { gone: Number(data ?? 0), later: { gone: 0, left: 0, incomplete: false } };
            if (rule === 'forget') {
                // The rule's own delete covers the lines in the log only; the member may delete their own Watch Later rows, picked by HOST.
                const name = site.trim().toLowerCase().replace(/^www\./, '');
                if (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(name)) {
                    const { data: session } = await client.auth.getSession();
                    const person = session.session?.user.id;
                    if (person) {
                        done.later = await (0, account_guards_1.eraseLaterUnder)(client, person, name);
                    }
                }
            }
            return done;
        },
        async clearRule(site) {
            const { data } = await client.auth.getSession();
            const person = data.session?.user.id;
            if (!person)
                return false;
            const { error } = await client.from('user_site_rules').delete().eq('person', person).eq('site', site);
            return error === null;
        },
    };
}
let mock = null;
let account = null;
/** The lines brought in for this person: null for a visitor (it needs an account). `paused` is HISTORY's PAUSE, read when the mock site takes lines. */
function visitsRepository(signedIn, paused) {
    if (repository_1.HISTORY_DATA_SOURCE === 'mock')
        return (mock ?? (mock = createMockVisits(paused)));
    const client = (0, client_1.getSupabaseBrowserClient)();
    if (!signedIn || client === null)
        return null;
    return (account ?? (account = createSupabaseVisits(client, paused)));
}
