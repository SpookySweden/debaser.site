"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isDeprecatedTag = isDeprecatedTag;
exports.displayTags = displayTags;
exports.deriveTags = deriveTags;
exports.mergeTags = mergeTags;
const tag_vocabulary_1 = require("./tag-vocabulary");
const tag_colours_1 = require("./tag-colours");
/** Describes what the content is about. */
const CATEGORY_RULES = [
    { id: 'cat-lore', label: 'LORE', pattern: /\blore\b|canon|mythos|backstory|archive/i },
    { id: 'cat-character', label: 'CHARACTER', pattern: /character|protagonist|antagonist|\bcast\b|silhouette/i },
    { id: 'cat-environment', label: 'ENVIRONMENT', pattern: /environment|landscape|architecture|\bmap\b|city/i },
    { id: 'cat-design', label: 'DESIGN', pattern: /design|concept|sheet|palette|sketch/i },
    { id: 'cat-continuity', label: 'CONTINUITY', pattern: /continuity|timeline|retcon|chapter|issue/i },
    { id: 'cat-mechanics', label: 'MECHANICS', pattern: /mechanic|\bstat\b|rules|system/i },
    { id: 'cat-theory', label: 'THEORY', pattern: /theory|headcanon|i think|maybe/i },
    { id: 'cat-question', label: 'QUESTION', pattern: /\?/ },
];
/** Worth warning about, so these stay. */
const CONTENT_RULES = [
    { id: 'content-spoiler', label: 'SPOILER', pattern: /spoiler/i },
];
/** Badge ids retired from the board; hidden on rows written by older builds. */
const DEPRECATED_TAG_IDS = new Set([
    'content-link',
    'content-media',
    'content-text-only',
    'content-long-read',
    'content-short',
]);
const DEFAULT_MAX_TAGS = 6;
function toTag(id, kind, label) {
    return { id, kind, label };
}
function collect(rule, kind, haystack) {
    return rule.pattern.test(haystack) ? toTag(rule.id, kind, rule.label) : null;
}
/** True for the retired housekeeping badges. */
function isDeprecatedTag(tag) {
    return tag.kind === 'source' || DEPRECATED_TAG_IDS.has(tag.id);
}
/** Tags as the board should show them: themes and spoilers, nothing else. */
function displayTags(tags) {
    return tags.filter((tag) => !isDeprecatedTag(tag));
}
/** Derives the theme badges for a post: up to three categories, then content warnings. */
function deriveTags({ text, maxTags = DEFAULT_MAX_TAGS }) {
    const haystack = text.trim();
    const categoryTags = CATEGORY_RULES.map((rule) => collect(rule, 'category', haystack))
        .filter((tag) => tag !== null)
        .slice(0, 3);
    const contentTags = CONTENT_RULES.map((rule) => collect(rule, 'content', haystack)).filter((tag) => tag !== null);
    const ordered = [...categoryTags, ...contentTags];
    const seen = new Set();
    const unique = [];
    for (const tag of ordered) {
        if (seen.has(tag.id))
            continue;
        seen.add(tag.id);
        unique.push(tag);
    }
    return unique.slice(0, maxTags);
}
/**
 * Combines the tags a poster picked with the automatic ones.
 *
 * Chosen tags come first (they are coloured badges), duplicates are dropped by
 * canonical key so picking LORE never doubles up with the derived LORE badge.
 */
function mergeTags(userLabels, autoTags, chosenColours = (0, tag_colours_1.readTagColours)()) {
    const merged = [];
    const seen = new Set();
    for (const label of userLabels) {
        const colour = chosenColours[(0, tag_vocabulary_1.tagKey)(label)];
        const tag = (0, tag_vocabulary_1.makeUserTag)(label, colour);
        const key = (0, tag_vocabulary_1.tagKey)(tag.label);
        if (key.length === 0 || seen.has(key))
            continue;
        seen.add(key);
        merged.push(tag);
    }
    for (const tag of autoTags) {
        const key = (0, tag_vocabulary_1.tagKey)(tag.label);
        if (key.length === 0 || seen.has(key))
            continue;
        seen.add(key);
        // A colour chosen for this label wins on theme tags too, so the badge on a
        // post is painted exactly like the badge in the picker.
        const colour = tag.colour ?? chosenColours[key];
        merged.push(colour === undefined ? tag : { ...tag, colour });
    }
    return merged;
}
