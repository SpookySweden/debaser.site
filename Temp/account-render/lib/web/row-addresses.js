"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startingEmbed = startingEmbed;
exports.withEnglishSubtitles = withEnglishSubtitles;
exports.rowAddresses = rowAddresses;
const hosts_1 = require("./hosts");
const urls_1 = require("./urls");
/** An https URL on one of `hosts`, with exactly the path shape given, and `query` (default: none) and no fragment. */
function shaped(value, hosts, path, query = '') {
    if (!(0, urls_1.isAllowedUrl)(value, hosts))
        return null;
    const url = new URL(value);
    const queryFits = typeof query === 'string' ? url.search === query : query.test(url.search);
    return queryFits && url.hash === '' && path.test(url.pathname) ? value : null;
}
/**
 * The platforms whose player starts by itself when asked with `?autoplay=1`: each documents the flag;
 * PeerTube was watched starting at once on 2026-10-31. One that ignores it just shows its own button.
 */
const AUTOPLAY_PLATFORMS = ['youtube', 'peertube', 'internet_archive', 'vimeo'];
/**
 * A checked player address, asked to start at once: the reader has already pressed PLAY on our row, so
 * the platform's own big play button would be a second press for the same thing (Luke, 2026-10-31). Only
 * the one fixed flag is added, after `rowAddresses` has checked the address; a platform not listed is
 * framed as it was.
 *
 * `audio`: the row's language (`contentLanguage`). When it is known and isn't English, the players that take a
 * setting are asked to start with English subtitles (SPEC-subtitles.md, Luke 2026-11-03); their own CC menus
 * stay as they are, and a video with no English subtitles simply starts without.
 */
function startingEmbed(embed, platform, audio = null) {
    const subtitled = withEnglishSubtitles(embed, platform, audio);
    // Twitch's player must be told which site embeds it (`parent`, its documented rule; SPEC-live-streams.md): this page's own
    // host, added only here, after `rowAddresses` has checked the address. `autoplay` is Twitch's own flag.
    if (platform === 'twitch') {
        const url = new URL(subtitled);
        url.searchParams.set('parent', typeof window === 'undefined' ? 'debaser.site' : window.location.hostname);
        url.searchParams.set('autoplay', 'true');
        return url.toString();
    }
    if (!AUTOPLAY_PLATFORMS.includes(platform))
        return subtitled;
    const url = new URL(subtitled);
    url.searchParams.set('autoplay', '1');
    return url.toString();
}
/** A checked player address asking for English subtitles from the start when `audio` is known and isn't English (`startingEmbed`); else as it was. */
function withEnglishSubtitles(embed, platform, audio) {
    const subtitles = audio !== null && audio.split('-')[0] !== 'en' ? ENGLISH_SUBTITLES[platform] : undefined;
    if (subtitles === undefined)
        return embed;
    const url = new URL(embed);
    for (const [name, value] of subtitles)
        url.searchParams.set(name, value);
    return url.toString();
}
/** Each platform's documented way to ask its player for English subtitles from the start. */
const ENGLISH_SUBTITLES = {
    youtube: [['cc_load_policy', '1'], ['cc_lang_pref', 'en']],
    vimeo: [['texttrack', 'en']],
    peertube: [['subtitle', 'en']],
};
/**
 * The addresses a row may use, each re-checked against its platform's allow-list and path shapes.
 * Anything that fails is null, and the row draws no link, picture or player for it. Pure, so
 * `scripts/check-web-internet-archive.cjs` holds it against hostile items.
 */
function rowAddresses(item, extra = {}) {
    const allow = hosts_1.PLATFORM_HOSTS[item.platform];
    if (!allow)
        return { link: null, thumb: null, embed: null, licence: null };
    const more = extra[item.platform] ?? [];
    const hosts = (narrow) => (more.length === 0 ? (narrow ?? allow.hosts) : [...(narrow ?? allow.hosts), ...more]);
    return {
        link: shaped(item.url, hosts(allow.pageHosts), allow.pagePath),
        thumb: shaped(item.thumbnailUrl, hosts(allow.thumbHosts), allow.thumbPath),
        embed: shaped(item.embedUrl, hosts(allow.embedHosts), allow.embedPath, allow.embedQueryPattern ?? allow.embedQuery ?? ''),
        licence: (0, urls_1.isAllowedUrl)(item.licenseUrl, allow.linkHosts) ? item.licenseUrl : null,
    };
}
