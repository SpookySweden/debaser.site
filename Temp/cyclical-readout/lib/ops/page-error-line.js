"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MOST = void 0;
exports.cleanWords = cleanWords;
exports.pagePath = pagePath;
exports.browserName = browserName;
exports.readLine = readLine;
/** The most of each, in characters. */
exports.MOST = { piece: 80, message: 300, stack: 1500, where: 800 };
/**
 * Words fit for the log: one line, with nothing in it that could name a person or repeat what one typed. Addresses lose
 * their query and hash first (they hold searches and tokens), then come the things that are somebody's: an e-mail or internet
 * address, an id, a key. Every pattern is bounded, so no words anybody sends can keep the server busy.
 */
function cleanWords(words, most) {
    return (words
        .slice(0, most * 4)
        .split(/[\r\n]+/)
        .map((row) => row.trim())
        .filter((row) => row !== '')
        .join(' | ')
        .replace(/(\/[^\s?#"'()<>]{0,300})[?#][^\s"'()<>]*/g, '$1')
        // What a browser quotes back when it could not read something as JSON: a stored thing, or a typed one. Elsewhere a quoted
        // sentence goes and one quoted word of code stays.
        .replace(/JSON/.test(words) ? /"[^]*"/ : /"[^"\s]*\s[^"]*"/g, '"..."')
        .replace(/[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63})+/g, '<address>')
        .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b|\b(?:[\da-f]{1,4}:){4,}[\da-f:]*/gi, '<address>')
        .replace(/\b[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}\b|\b[\da-f]{24,}\b|\b\d{8,}\b/gi, '<id>')
        // A key or a token: long, with small letters, capitals and digits all in it.
        .replace(/\b(?=[\w-]{0,200}\d)(?=[\w-]{0,200}[a-z])(?=[\w-]{0,200}[A-Z])[\w-]{20,}(?:\.[\w-]+)*/g, '<key>')
        // Control characters, and the unseen ones that turn a line round or hide in it.
        .replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ')
        .replace(/\p{Cf}/gu, '')
        .replace(/ {2,}/g, ' ')
        .trim()
        .slice(0, most));
}
/**
 * The page's address in the site's own words: the first word (the phone's pages have two), and the two kinds of page that stand
 * under another one. What a link carries after them is somebody's id or a share link's secret, so it is only a star.
 */
function pagePath(pathname) {
    const parts = pathname.split('/').filter((part) => part !== '').slice(0, 6);
    const own = parts[0] === 'm' ? 2 : 1;
    return `/${parts.map((part, n) => (/^[a-z-]{1,24}$/.test(part) && (n < own || part === 'share' || part === 'book') ? part : '*')).join('/')}`;
}
const BROWSERS = [
    // Edge and Opera call themselves Chrome too, and Chrome calls itself Safari: the narrower name first.
    ['Edge', /\bEdg(?:A|iOS)?\/(\d+)/],
    ['Opera', /\bOPR\/(\d+)/],
    ['Firefox', /\b(?:Firefox|FxiOS)\/(\d+)/],
    ['Chrome', /(?:Chrome|\bCriOS)\/(\d+)/],
    ['Safari', /\bVersion\/(\d+).*Safari/],
];
/** The browser's name and version from what it calls itself: "Chrome 143". */
function browserName(agent) {
    for (const [name, look] of BROWSERS) {
        const version = look.exec(agent)?.[1];
        if (version !== undefined)
            return `${name} ${version}`;
    }
    return 'Other 0';
}
const KINDS = {
    piece: (value) => typeof value === 'string' && value !== '',
    message: (value) => typeof value === 'string' && value !== '',
    stack: (value) => typeof value === 'string',
    where: (value) => typeof value === 'string',
    path: (value) => typeof value === 'string',
    after: (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0,
    signedIn: (value) => value === null || typeof value === 'boolean',
    sky: (value) => typeof value === 'string' && /^[a-z]{1,24}$/.test(value),
    browser: (value) => typeof value === 'string' && /^[A-Z][a-z]{1,11} \d{1,4}$/.test(value),
    window: (value) => typeof value === 'string' && /^\d{1,5}x\d{1,5}$/.test(value),
};
/** The line a page sent, cleaned again, or null when it is anything else: a field missing, one too many, or of another kind. */
function readLine(text) {
    let sent;
    try {
        sent = JSON.parse(text);
    }
    catch {
        return null;
    }
    if (typeof sent !== 'object' || sent === null || Array.isArray(sent))
        return null;
    const names = Object.keys(KINDS);
    if (Object.keys(sent).length !== names.length)
        return null;
    const line = sent;
    if (!names.every((name) => Object.prototype.hasOwnProperty.call(line, name) && KINDS[name](line[name])))
        return null;
    return {
        piece: cleanWords(line.piece, exports.MOST.piece),
        message: cleanWords(line.message, exports.MOST.message),
        stack: cleanWords(line.stack, exports.MOST.stack),
        where: cleanWords(line.where, exports.MOST.where),
        path: pagePath(line.path),
        after: Math.round(line.after * 10) / 10,
        signedIn: line.signedIn,
        sky: line.sky,
        browser: line.browser,
        window: line.window,
    };
}
