"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.laterWithoutSite = exports.MOCK_MOST = exports.EMPTY_STATE = void 0;
exports.readyLine = readyLine;
exports.addVisits = addVisits;
exports.addLater = addLater;
exports.setRule = setRule;
const visit_address_1 = require("./visit-address");
exports.EMPTY_STATE = { visits: [], rules: [], next: 1 };
/** The mock site's cap (the database's is 500,000 per person). */
exports.MOCK_MOST = 50000;
const DAY = 86400000;
const SINCE = Date.parse('2000-01-01T00:00:00Z');
const dayStart = (at) => Math.floor(at / DAY) * DAY;
const squash = (text, max) => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, max) : '');
/** One line made fit for keeping, or null when it may not be (counted as "could not be read"). */
function readyLine(line, now) {
    const address = (0, visit_address_1.visitAddress)(line.address);
    if (address === null || (0, visit_address_1.neverBroughtIn)(address))
        return null;
    if (line.source !== 'youtube' && line.source !== 'youtube-music' && line.source !== 'browser')
        return null;
    if (!Number.isFinite(line.at) || line.at < SINCE || line.at > now + DAY)
        return null;
    return {
        source: line.source,
        browser: squash(line.browser ?? '', 60),
        address,
        site: (0, visit_address_1.siteOfAddress)(address),
        title: squash(line.title, 300),
        maker: squash(line.maker, 100),
        // Whole seconds: the same watch read from Takeout's JSON (with milliseconds) and its HTML (without) is one line.
        at: Math.floor(line.at / 1000) * 1000,
        dayOnly: line.dayOnly === true,
    };
}
/** The lines added to the state: what came in, what was already there, what was refused. */
function addVisits(state, lines, now) {
    const visits = [...state.visits];
    let next = state.next;
    const result = { added: 0, had: 0, refused: 0 };
    for (const line of lines) {
        const ready = readyLine(line, now);
        if (ready === null) {
            result.refused += 1;
            continue;
        }
        if (state.rules.some((rule) => rule.rule === 'forget' && (0, visit_address_1.siteUnder)(ready.site, rule.site))) {
            result.refused += 1;
            continue;
        }
        const day = dayStart(ready.at);
        const sameDay = (visit) => visit.address === ready.address && Date.parse(visit.visitedAt) >= day && Date.parse(visit.visitedAt) < day + DAY;
        if (ready.dayOnly) {
            if (visits.some(sameDay)) {
                result.had += 1;
                continue;
            }
        }
        else {
            for (let at = visits.length - 1; at >= 0; at -= 1)
                if (visits[at].dayOnly && sameDay(visits[at]))
                    visits.splice(at, 1);
        }
        const visitedAt = new Date(ready.at).toISOString();
        if (visits.some((visit) => visit.address === ready.address && visit.visitedAt === visitedAt)) {
            result.had += 1;
            continue;
        }
        if (visits.length >= exports.MOCK_MOST)
            throw new Error('history is full');
        visits.push({ id: String(next), source: ready.source, browser: ready.browser, address: ready.address, site: ready.site, title: ready.title, maker: ready.maker, visitedAt, dayOnly: ready.dayOnly });
        next += 1;
        result.added += 1;
    }
    return { state: { ...state, visits, next }, result };
}
/** Watch Later lines in: one per address (a line taken away stays a marker, so it never comes back), none from a forgotten site. */
function addLater(rows, lines, rules) {
    const kept = [...rows];
    const result = { added: 0, had: 0, refused: 0 };
    for (const line of lines) {
        const address = (0, visit_address_1.visitAddress)(line.address);
        if (address === null || !address.startsWith('https://') || (0, visit_address_1.neverBroughtIn)(address)) {
            result.refused += 1;
            continue;
        }
        // The refusal and FORGET's delete read the host by ONE rule (hostOfAddress), so what is refused is exactly what a delete would take.
        const site = (0, visit_address_1.hostOfAddress)(address);
        if (rules.some((rule) => rule.rule === 'forget' && (0, visit_address_1.siteUnder)(site, rule.site))) {
            result.refused += 1;
            continue;
        }
        if (kept.some((row) => row.address === address)) {
            result.had += 1;
            continue;
        }
        kept.push({ address, addedAt: line.addedAt, removed: false });
        result.added += 1;
    }
    return { rows: kept, result };
}
/** FORGET THIS SITE takes that site's Watch Later lines too. */
const laterWithoutSite = (rows, site) => rows.filter((row) => !(0, visit_address_1.siteUnder)((0, visit_address_1.hostOfAddress)(row.address), site));
exports.laterWithoutSite = laterWithoutSite;
/** FORGET THIS SITE or DON'T LEARN FROM THIS SITE: the rule is kept, and for FORGET the site's lines (and its sub-sites') go. */
function setRule(state, siteName, rule) {
    const site = siteName.trim().toLowerCase().replace(/^www\./, '');
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(site))
        throw new Error('not a site');
    const rules = [...state.rules.filter((each) => each.site !== site), { site, rule }];
    const kept = rule === 'forget' ? state.visits.filter((visit) => !(0, visit_address_1.siteUnder)(visit.site, site)) : state.visits;
    return { state: { ...state, rules, visits: kept }, gone: state.visits.length - kept.length };
}
