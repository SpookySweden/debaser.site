"use strict";
/**
 * VidSrc embed URLs: browser-safe, no server imports. The server-side availability checker is in vidsrc.ts.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.vidsrcMovieEmbed = vidsrcMovieEmbed;
exports.vidsrcTvEmbed = vidsrcTvEmbed;
exports.isVidsrcEmbedUrl = isVidsrcEmbedUrl;
const VIDSRC_HOST = 'vidsrc.sh';
/** A VidSrc embed URL for a movie. */
function vidsrcMovieEmbed(tmdbId) {
    return `https://${VIDSRC_HOST}/embed/movie/${tmdbId}`;
}
/** A VidSrc embed URL for a TV episode. Omitting season/episode shows VidSrc's own season picker. */
function vidsrcTvEmbed(tmdbId, season, episode) {
    if (season !== undefined && episode !== undefined) {
        return `https://${VIDSRC_HOST}/embed/tv/${tmdbId}/${season}/${episode}`;
    }
    return `https://${VIDSRC_HOST}/embed/tv/${tmdbId}`;
}
const VIDSRC_EMBED_PATTERN = /^https:\/\/vidsrc\.sh\/embed\/(?:movie|tv)\/[1-9][0-9]{0,9}(?:\/[1-9][0-9]{0,4}\/[1-9][0-9]{0,4})?$/;
/** Whether a URL is a valid VidSrc embed: https on vidsrc.sh, the exact embed path shape, nothing else. */
function isVidsrcEmbedUrl(url) {
    return typeof url === 'string' && VIDSRC_EMBED_PATTERN.test(url);
}
