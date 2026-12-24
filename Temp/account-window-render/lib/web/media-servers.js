"use strict";
/**
 * The media servers WEB reads: Luke's own and his friends' (SPEC-media-servers.md). THIS IS THE FILE TO EDIT.
 *
 * Each server publishes a list file of what it holds; the hourly WEB update reads it and the titles show in
 * the /web stream, one entry per title however many servers hold it, with a SERVER button for each. Videos
 * play straight from the server's own player: the site never stores, copies or passes on a video.
 *
 * One entry per server:
 * - `id`: ours, lowercase letters, digits and `_`, starting with a letter. Part of every saved row: never change a
 *   server's id.
 * - `label`: the name on its button, in capitals.
 * - `base`: the server's https address, nothing after the host. Every list, picture and player address the
 *   site uses for this server must be on this host; anything else in its list file is dropped.
 * - `listPath`: `'*'`, the usual choice since 2026-11-07 (Luke: no list needed, and no waiting for the hourly update): the server plays
 *   any title by its TMDB number, so every film or show a /media search finds on TMDB gets a button for it at once (wildcard-search.ts). Each
 *   server is asked first, and a 404 from its player page means no button. Or the path of a list file on that host, for
 *   a server that lists what it holds: that shows only those titles, and also its own videos TMDB doesn't know, after the next hourly update.
 * - `play`: the server's player page for a film, an episode of a show, (optional) a whole show, and (optional)
 *   one of its own videos with no TMDB number. `{tmdb}`, `{season}`, `{episode}` and `{id}` are filled in with
 *   checked values only.
 * - `unsandboxed: true` (optional, after `play`): its player loads with no sandbox, for a player page that refuses
 *   to start in one (Luke, 2026-11-01). It still gets no referrer. Leave it out unless a server needs it: without
 *   the sandbox, that server's page can open pop-ups and send the whole debaser.site tab to another page.
 *
 * Adding a server here has the next hourly update read its list. Servers are not SOURCE choices in the /web search
 * (Luke, 2026-11-02): their titles show in every search. A show listed as a whole (no season and episode) is offered
 * every season and episode TMDB lists for it (media-titles.ts `withTmdbEpisodes`). The friend's side of it is in docs/media-server-setup.md.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.WILDCARD_LIST_PATH = exports.MEDIA_SERVER_IDS = exports.MEDIA_SERVERS = void 0;
exports.isMediaServerId = isMediaServerId;
exports.mediaServer = mediaServer;
exports.serverListText = serverListText;
exports.playerSandbox = playerSandbox;
exports.isWildcardServer = isWildcardServer;
exports.serverHost = serverHost;
exports.mediaServerForUrl = mediaServerForUrl;
// The slots: one line per friend between the two markers. Fill one with the program, or copy this shape and change the
// id, name and address (docs/media-server-fill-in.md is what to ask each friend for):
//   { id: 'friend_1', label: 'FRIEND 1', base: 'https://media.friend.example', listPath: '/debaser/list.json', play: { movie: '/debaser/play/movie/{tmdb}', tv: '/debaser/play/tv/{tmdb}/{season}/{episode}', series: '/debaser/play/tv/{tmdb}', other: '/debaser/play/item/{id}' } },
// The "Debaser Servers" program on Luke's desktop (tools/server-editor/) rewrites the lines between the two
// SERVERS markers, one server per line in exactly this shape. Edit by hand in the same shape, or use the program.
// Typed as a plain list (not `as const`) so an empty list still builds; an id is then any string, checked by
// `isMediaServerId` at run time.
exports.MEDIA_SERVERS = [
    // SERVERS-START
    { id: 'luke_server', label: 'LUKE’S SERVER', base: 'https://media.debaser.site', listPath: '*', play: { movie: '/debaser/play/movie/{tmdb}', tv: '/debaser/play/tv/{tmdb}/{season}/{episode}', series: '/debaser/play/tv/{tmdb}' }, unsandboxed: true },
    // SERVERS-END
];
/** The servers' ids, for code that only needs to know whether a word names one. */
exports.MEDIA_SERVER_IDS = exports.MEDIA_SERVERS.map((server) => server.id);
function isMediaServerId(value) {
    return typeof value === 'string' && exports.MEDIA_SERVER_IDS.includes(value);
}
function mediaServer(id) {
    return exports.MEDIA_SERVERS.find((server) => server.id === id);
}
/**
 * The server list as one line of text per server, in order: what `/api/web/media/servers-version` hashes, so the
 * desktop program (which builds the same text from what it saved) can tell when the live site runs its list.
 * Change this and DebaserServers.cs `ListText` together.
 */
function serverListText(servers = exports.MEDIA_SERVERS) {
    // The switch is added only when on, so a list without it keeps the fingerprint it always had.
    return servers.map((s) => [s.id, s.label, s.base, s.listPath, s.play.movie, s.play.tv, s.play.other ?? '', s.play.series ?? '', ...(s.unsandboxed === true ? ['unsandboxed'] : [])].join('|') + '\n').join('');
}
/** The sandbox a server's player frame gets: scripts on its own origin only, or none for an `unsandboxed` server. */
function playerSandbox(server) {
    return server.unsandboxed === true ? undefined : 'allow-scripts allow-same-origin';
}
/** `listPath` for a server with no list file: it plays any title by its TMDB number. */
exports.WILDCARD_LIST_PATH = '*';
function isWildcardServer(server) {
    return server.listPath === exports.WILDCARD_LIST_PATH;
}
/** A server's host (`placeholder-server1.xyz`). */
function serverHost(server) {
    return new URL(server.base).hostname;
}
/**
 * The configured media server an https URL belongs to (matched by host), or undefined. A room plays a server's own
 * player page with this server's sandbox (`playerSandbox`); the match also proves the url is still one of the
 * configured servers' (bridges.ts `isMediaServerEmbed`), so a de-configured server's old queue link stops playing.
 */
function mediaServerForUrl(url, servers = exports.MEDIA_SERVERS) {
    let parsed;
    try {
        parsed = new URL(url);
    }
    catch {
        return undefined;
    }
    if (parsed.protocol !== 'https:' || parsed.port !== '' || parsed.username !== '' || parsed.password !== '')
        return undefined;
    return servers.find((server) => serverHost(server) === parsed.hostname);
}
