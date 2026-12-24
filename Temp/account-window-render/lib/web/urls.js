"use strict";
/**
 * URL rules WEB shares between the server (safe-fetch, adapters) and the page (which re-checks every
 * link, thumbnail and player address before it draws one). Pure functions; no fetching here, so a
 * browser file may import this one.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSafeIdentifier = isSafeIdentifier;
exports.isAllowedUrl = isAllowedUrl;
exports.buildUrl = buildUrl;
/** An identifier safe to put in a URL path or query: starts alphanumeric, then [A-Za-z0-9._-]. */
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
function isSafeIdentifier(value, maxLength = 200) {
    return typeof value === 'string' && value.length <= maxLength && IDENTIFIER.test(value);
}
/** True for an https URL whose host is exactly one of `allowedHosts`. */
function isAllowedUrl(value, allowedHosts) {
    if (typeof value !== 'string')
        return false;
    let url;
    try {
        url = new URL(value);
    }
    catch {
        return false;
    }
    return (url.protocol === 'https:' &&
        url.username === '' &&
        url.password === '' &&
        url.port === '' &&
        allowedHosts.includes(url.hostname.toLowerCase()));
}
/**
 * An https URL on an allow-listed host, built from fixed path segments and validated identifiers.
 * Path segments are percent-encoded; query values go through URLSearchParams.
 */
function buildUrl(host, pathSegments, query = []) {
    const url = new URL(`https://${host}/`);
    url.pathname = `/${pathSegments.map(encodeURIComponent).join('/')}`;
    for (const [key, value] of query)
        url.searchParams.append(key, value);
    return url.toString();
}
