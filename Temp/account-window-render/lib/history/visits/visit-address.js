"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.visitAddress = visitAddress;
exports.siteOfAddress = siteOfAddress;
exports.hostOfAddress = hostOfAddress;
exports.neverBroughtIn = neverBroughtIn;
exports.siteUnder = siteUnder;
const never_sites_1 = require("./never-sites");
/**
 * An address as HISTORY may keep it (SPEC-bring-your-history.md, "Never brought in, in any case"). Pure.
 *
 * The same rules as the database's `visit_address` (migration 20261217161318): no `#` part, no name or password, no
 * `?` parts that carry keys or sign-in codes, nothing on this computer or the home network, no bare number or dotless name. The browser
 * applies them first so a line that will be refused is counted as "could not be read" without leaving the machine;
 * the database applies them again, and is the lock. On top of those, sign-in, bank and payment sites (the extension's
 * `sites.js` list) are never brought in.
 */
const SECRET_PART = /(token|code|key|secret|session|sid|auth|sig|pass|pwd|otp|ticket|state|nonce|credential|email|phone|jwt|saml)/;
/** The address cleaned, or null when it may not be kept. */
function visitAddress(address) {
    if (typeof address !== 'string')
        return null;
    let v = address.split('#')[0];
    // A space or line break anywhere is refused here (the database is looser; this side is stricter, which is safe).
    if (v.length < 9 || v.length > 8000 || /\s/.test(v) || !/^https?:\/\/[^/?@\s]+([/?]|$)/.test(v))
        return null;
    const host = /^https?:\/\/([^/:?]+)/.exec(v)?.[1]?.toLowerCase();
    if (host === undefined || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) || /^[0-9.]+$/.test(host) || /\.(local|lan|home|internal|localhost|test|arpa|ts\.net)$/.test(host))
        return null;
    const mark = v.indexOf('?');
    if (mark !== -1) {
        const kept = v
            .slice(mark + 1)
            .split('&')
            .filter((part) => part !== '' && !SECRET_PART.test(part.split('=')[0].toLowerCase()));
        v = v.slice(0, mark) + (kept.length === 0 ? '' : `?${kept.join('&')}`);
    }
    if (v.length > 2000)
        v = v.split('?')[0];
    return v.length <= 2000 ? v : null;
}
/** The site a line is filed under: its host without `www.` (as the database files it). */
function siteOfAddress(address) {
    return (/^https?:\/\/([^/:?]+)/.exec(address)?.[1] ?? '').toLowerCase().replace(/^www\./, '');
}
/**
 * The host a saved address REALLY goes to, for FORGET's Watch Later delete: the URL's own hostname, so a name or password in front of the host
 * (`https://youtube.com:80@evil.com/`, which goes to evil.com, or `https://evil.com:x@youtube.com/`, which goes to youtube.com) and a trailing dot
 * (`youtube.com.`) cannot make a line look like another site. Empty when the address does not parse. `siteOfAddress` (the log's filing) is not this.
 */
function hostOfAddress(address) {
    try {
        return new URL(address).hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
    }
    catch {
        return '';
    }
}
/** True for sign-in, bank and payment sites: the same test as the extension's `neverFramed`. */
function neverBroughtIn(address) {
    let url;
    try {
        url = new URL(address);
    }
    catch {
        return true;
    }
    const host = url.hostname.toLowerCase().replace(/\.$/, '');
    if (never_sites_1.NEVER_NAMES.some((name) => host === name || host.endsWith(`.${name}`)))
        return true;
    const path = url.pathname.toLowerCase();
    return never_sites_1.NEVER_HOSTS.some((entry) => {
        const slash = entry.indexOf('/');
        return slash === -1 ? host === entry : host === entry.slice(0, slash) && (path === entry.slice(slash) || path.startsWith(`${entry.slice(slash)}/`));
    });
}
/** True when `site` is `rule` or a name under it (a rule on youtube.com covers music.youtube.com). */
function siteUnder(site, rule) {
    return site === rule || site.endsWith(`.${rule}`);
}
