"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.showOrder = showOrder;
exports.showCluesFromDetails = showCluesFromDetails;
exports.offerableEpisodes = offerableEpisodes;
exports.episodeNumberOf = episodeNumberOf;
exports.followsOn = followsOn;
exports.loneEpisodeAllowed = loneEpisodeAllowed;
const SHORT_MINUTES = 15;
/** A short cartoon made in one of these is not a "western" one: those mostly tell one story. */
const NOT_WESTERN = ['ja', 'ko', 'zh', 'cn'];
const ANY_GENRES = /^(reality|talk|news|game[ -]?show)$/;
const ANY_SHOW_TYPES = /^(reality|talk show|news)$/;
const ANY_KEYWORDS = /^(anthology( series)?|game[ -]?show)$/;
/** All a plain sitcom's genres may be: with drama, crime or mystery beside it, the story may run on. */
const SITCOM_GENRES = ['comedy', 'family', 'kids', 'animation'];
const words = (list) => (list ?? []).map((word) => word.trim().toLowerCase());
function showOrder(clues) {
    if (clues.format === 'audiobook')
        return 'story';
    if (clues.choice)
        return clues.choice;
    // The source's own label.
    if (clues.itunesType === 'serial')
        return 'story';
    if (clues.itunesType === 'episodic')
        return 'any';
    const type = (clues.tmdbShowType ?? '').trim().toLowerCase();
    if (type === 'miniseries')
        return 'story';
    const genres = words(clues.genres);
    const keywords = words(clues.keywords);
    if (ANY_SHOW_TYPES.test(type) || genres.some((genre) => ANY_GENRES.test(genre)) || keywords.some((word) => ANY_KEYWORDS.test(word)))
        return 'any';
    // Short western cartoons.
    const has = (...names) => names.some((name) => genres.includes(name));
    const language = (clues.language ?? '').trim().toLowerCase().split('-')[0];
    const minutes = clues.episodeMinutes ?? 0;
    if (has('animation') && has('comedy', 'kids', 'family') && minutes > 0 && minutes <= SHORT_MINUTES && language !== '' && !NOT_WESTERN.includes(language))
        return 'any';
    // Plain sitcoms.
    if (keywords.includes('sitcom') && genres.length > 0 && genres.every((genre) => SITCOM_GENRES.includes(genre)))
        return 'any';
    return 'story';
}
/** A KINO show's clues, from TMDB's details as the site keeps them. */
function showCluesFromDetails(details, more = {}) {
    return {
        tmdbShowType: details.showType ?? null,
        genres: details.genres,
        keywords: details.keywords ?? null,
        episodeMinutes: details.runtimeMinutes ?? details.lastEpisodeMinutes ?? null,
        language: details.language ?? null,
        ...more,
    };
}
/**
 * Which episodes may be offered, from the show's whole list in story order (first episode first).
 *
 * Story: one only. A show not started: the first. Started: the first unplayed one after the furthest played, so nothing
 * skipped on purpose comes back and nothing is offered from further on. All of it heard: none.
 * Any: every unplayed one.
 *
 * The list must start at the show's real beginning. A list that doesn't (a feed holding only its newest episodes, a lone
 * video called "Episode 7") can't offer a story show nobody has started: pass `fromStart: false`.
 */
function offerableEpisodes(order, episodes, fromStart = true) {
    if (order === 'any')
        return episodes.filter((episode) => !episode.played);
    let furthest = -1;
    episodes.forEach((episode, at) => {
        if (episode.played)
            furthest = at;
    });
    if (furthest < 0 && !fromStart)
        return [];
    const next = episodes.slice(furthest + 1).find((episode) => !episode.played);
    return next ? [next] : [];
}
/** Where a title names its episode number ("Episode 7", "Part 2", "Ep. 3", "S01E04"). */
const episodeIn = (title) => title.match(/\bs\d{1,2}\s?e(\d{1,4})\b/i) ?? title.match(/(?:\b(?:episode|ep|part|chapter)(?![a-z])\.?\s*#?|#)(\d{1,4})\b/i);
/** The episode number a title names, or null. */
function episodeNumberOf(title) {
    const match = episodeIn(title);
    return match ? Number(match[1]) : null;
}
/** The season a title names ("S03E01", "Season 3"), or null: season 3's first episode is not the show's first. */
function seasonNumberOf(title) {
    const match = title.match(/\bs(\d{1,2})\s?e\d{1,4}\b/i) ?? title.match(/\b(?:season|series)\s*(\d{1,2})\b/i);
    return match ? Number(match[1]) : null;
}
/**
 * Is `title` the very next one after `after` in the same numbered series: the same words before the number, the same
 * season, and the number one higher. For a series nothing gives a list of (one maker's numbered videos).
 */
function followsOn(after, title) {
    const read = (text) => {
        const match = episodeIn(text);
        return match ? { before: text.slice(0, match.index).trim().toLowerCase(), season: seasonNumberOf(text), number: Number(match[1]) } : null;
    };
    const one = read(after);
    const two = read(title);
    return one !== null && two !== null && one.before === two.before && one.season === two.season && two.number === one.number + 1;
}
/**
 * A single thing with no list of its show around it. A story show nobody has started: not offered when its title says it
 * is a later episode. A show already started is not judged here: which one is next needs the list.
 */
function loneEpisodeAllowed(order, title, started) {
    if (order === 'any' || started)
        return true;
    if ((seasonNumberOf(title) ?? 1) > 1)
        return false;
    const number = episodeNumberOf(title);
    return number === null || number <= 1;
}
