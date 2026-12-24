"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CHOICE_WORDS = exports.serverRefusal = exports.toolsRefusal = exports.NOT_YET_REFUSAL = exports.LIVE_REFUSAL = exports.JOB_CHOICES = exports.TOOL_PLATFORMS = exports.FILE_PLATFORMS = void 0;
exports.isFilePlatform = isFilePlatform;
exports.isToolPlatform = isToolPlatform;
exports.downloadPlan = downloadPlan;
exports.safeFileName = safeFileName;
const media_servers_1 = require("./media-servers");
/** The platforms whose own files are fetched in push 2. */
exports.FILE_PLATFORMS = ['internet_archive', 'podcast', 'openverse', 'audiobooks', 'peertube', 'wikimedia_commons', 'books', 'standard_ebooks'];
function isFilePlatform(value) {
    return typeof value === 'string' && exports.FILE_PLATFORMS.includes(value);
}
const READING = ['paper', 'news', 'longread', 'tech'];
/** Made by yt-dlp on the server (push 3); the name a refusal gives when the tools are missing. */
exports.TOOL_PLATFORMS = { youtube: 'YOUTUBE', vimeo: 'VIMEO', twitch: 'TWITCH' };
function isToolPlatform(value) {
    return typeof value === 'string' && Object.prototype.hasOwnProperty.call(exports.TOOL_PLATFORMS, value);
}
/** What a tool platform's video comes down as: the video (up to 1080p, MP4), its sound as it is, or its sound as MP3. */
exports.JOB_CHOICES = ['video', 'audio', 'mp3'];
exports.LIVE_REFUSAL = "THIS ONE CAN'T BE DOWNLOADED: IT'S LIVE.";
exports.NOT_YET_REFUSAL = "THIS ONE CAN'T BE DOWNLOADED THROUGH THE SITE YET.";
const toolsRefusal = (name) => `DOWNLOADS FROM ${name} AREN'T SET UP ON THIS SERVER YET.`;
exports.toolsRefusal = toolsRefusal;
const serverRefusal = (label) => `DOWNLOADS FROM ${label} AREN'T SWITCHED ON YET.`;
exports.serverRefusal = serverRefusal;
/** What one kind of item comes down as on a platform that keeps every kind (the Internet Archive, Commons, Openverse). */
function choiceOfKind(kind) {
    if (kind === 'video')
        return 'video';
    if (kind === 'audio')
        return 'audio';
    if (kind === 'image')
        return 'image';
    if (kind === 'text')
        return 'book';
    return 'file';
}
function downloadPlan(item) {
    const { platform, kind } = item;
    if (READING.includes(platform))
        return { kind: 'none' };
    if (item.live === true)
        return { kind: 'refused', why: exports.LIVE_REFUSAL };
    if (isToolPlatform(platform))
        return { kind: 'job', choices: [...exports.JOB_CHOICES] };
    // KINO is a film's card, not a file: its WATCH key lists the ways to watch it.
    if (platform === 'kino')
        return { kind: 'none' };
    switch (platform) {
        case 'internet_archive':
        case 'wikimedia_commons':
            return { kind: 'file', choices: [choiceOfKind(kind)] };
        case 'openverse':
            return { kind: 'file', choices: [kind === 'image' ? 'image' : 'audio'] };
        case 'podcast':
        case 'audiobooks':
            return { kind: 'file', choices: ['audio'] };
        case 'peertube':
            return { kind: 'file', choices: ['video'] };
        case 'books':
        case 'standard_ebooks':
            return { kind: 'file', choices: ['book'] };
        default:
            break;
    }
    if ((0, media_servers_1.isMediaServerId)(platform)) {
        const server = (0, media_servers_1.mediaServer)(platform);
        if (server)
            return { kind: 'refused', why: (0, exports.serverRefusal)(server.label) };
    }
    // IPFS copies and shadow-library books (their own pass-throughs), and anything new: said plainly, never a broken key.
    return { kind: 'refused', why: exports.NOT_YET_REFUSAL };
}
/** The words on a choice's key. */
exports.CHOICE_WORDS = { video: 'VIDEO', audio: 'AUDIO', mp3: 'MP3', image: 'PICTURE', book: 'BOOK', file: 'FILE' };
/**
 * A file name a computer will take: the title's letters, numbers, spaces and a few marks, at most 120 characters, then the
 * extension. Nothing that could make a path (`/`, `\`, `..`), a device name or a hidden file.
 */
function safeFileName(title, extension) {
    const ext = /^[a-z0-9]{1,5}$/i.test(extension) ? extension.toLowerCase() : 'bin';
    const base = title
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^A-Za-z0-9 ,'()&!_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^[.\s-]+/, '')
        .slice(0, 120)
        .trim();
    const safe = base === '' || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(base) ? 'download' : base;
    return `${safe}.${ext}`;
}
