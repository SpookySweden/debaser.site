"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TAG_PALETTE = exports.TAG_MARK_PALETTE = exports.STARTER_TAGS = exports.TAG_NAMESPACES = void 0;
exports.tagNamespace = tagNamespace;
exports.tagToken = tagToken;
exports.groupByNamespace = groupByNamespace;
exports.normaliseTagLabel = normaliseTagLabel;
exports.tagKey = tagKey;
exports.tagsAreSimilar = tagsAreSimilar;
exports.canonicalTagLabel = canonicalTagLabel;
exports.tagColour = tagColour;
exports.collectTagLabels = collectTagLabels;
exports.makeUserTag = makeUserTag;
exports.buildTagVocabulary = buildTagVocabulary;
/** The namespaces in the order a list reads them: what it is about, then the rest. */
exports.TAG_NAMESPACES = ['theme', 'warn', 'user', 'filed'];
function tagNamespace(tag) {
    if (tag.kind === 'category')
        return 'theme';
    if (tag.kind === 'content')
        return 'warn';
    if (tag.kind === 'source')
        return 'filed';
    // A starter tag picked before R1130-45 was stored as a typed one: it reads as what the chooser lists it under
    // (R1201-03). Only the reading changes; what is stored stays.
    const label = normaliseTagLabel(tag.label);
    if (exports.STARTER_TAGS.includes(label))
        return STARTER_NAMESPACES[tagKey(label)] ?? 'theme';
    return 'user';
}
/** How a tag is written in a list: `theme:design`, lowercase and unambiguous. */
function tagToken(tag) {
    return `${tagNamespace(tag)}:${tagKey(tag.label)}`;
}
/**
 * The same tags folded into their namespaces, empty ones left out.
 *
 * Generic over the tag type so the board's own vocabulary options (`TagOption`, which carries a
 * count) fold by the same rule as the tags on a post - one function, so the filter panel and the
 * chooser cannot group the same board two ways.
 */
function groupByNamespace(items) {
    return exports.TAG_NAMESPACES.map((namespace) => ({
        namespace,
        items: items.filter((item) => item.namespace === namespace),
    })).filter((group) => group.items.length > 0);
}
/** Pre-made tags that ship with the archive. */
exports.STARTER_TAGS = [
    'LORE',
    'CHARACTER',
    'ENVIRONMENT',
    'DESIGN',
    'PALETTE',
    'LINEART',
    'CONTINUITY',
    'MECHANICS',
    'THEORY',
    'QUESTION',
    'FEEDBACK',
    'SPOILER',
];
const MAX_TAG_LENGTH = 24;
/** Casing, separators, punctuation and spacing are all flattened here. */
function normaliseTagLabel(raw) {
    return raw
        .replace(/[_\-/]+/g, ' ')
        .replace(/[^A-Za-z0-9 ]+/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toUpperCase()
        .slice(0, MAX_TAG_LENGTH)
        .trim();
}
function tagKey(raw) {
    return normaliseTagLabel(raw).toLowerCase().replace(/\s+/g, '-');
}
function stem(key) {
    return key.length > 3 && key.endsWith('s') ? key.slice(0, -1) : key;
}
function levenshtein(a, b) {
    const rows = a.length + 1;
    const columns = b.length + 1;
    let previous = Array.from({ length: columns }, (_unused, index) => index);
    for (let row = 1; row < rows; row += 1) {
        const current = [row];
        for (let column = 1; column < columns; column += 1) {
            const substitution = previous[column - 1] + (a[row - 1] === b[column - 1] ? 0 : 1);
            current[column] = Math.min(previous[column] + 1, current[column - 1] + 1, substitution);
        }
        previous = current;
    }
    return previous[columns - 1];
}
/** True when two labels are decidedly the same tag. */
function tagsAreSimilar(a, b) {
    const keyA = tagKey(a);
    const keyB = tagKey(b);
    if (keyA.length === 0 || keyB.length === 0)
        return keyA === keyB;
    if (keyA === keyB)
        return true;
    if (stem(keyA) === stem(keyB))
        return true;
    if (keyA.length >= 5 && keyB.length >= 5)
        return levenshtein(keyA, keyB) <= 1;
    return false;
}
/** Reuses an existing label whenever the new one is decidedly similar to it. */
function canonicalTagLabel(raw, existing) {
    const label = normaliseTagLabel(raw);
    const match = existing.find((candidate) => tagsAreSimilar(label, candidate));
    return match === undefined ? label : normaliseTagLabel(match);
}
/**
 * The palette a tag's colour comes from: sixteen hues, one weight.
 *
 * Every entry is the same saturation and lightness - `hsl(n * 22.5deg, 42%, 38%)`, written out - so
 * the set reads as a palette rather than sixteen opinions: two tags a step apart in hue are equally
 * strong, and no single tag shouts. Hue is the only thing that changes, which is the whole trick.
 *
 * They are this dark on purpose. A colour that *fills* a chip has to be pale enough to write on; a
 * colour that *marks* one - the small key drawn in front of a tag's label, see TagBadge - has to be
 * dark enough to see, so the same palettes that looked like confetti as fills look like a control
 * panel's chart legend as keys. `markColour` (app/lib/ui/colour.ts) clamps a colour chosen in the
 * picker to the same weight, so a tag coloured before this rule existed still comes out as a
 * recognisable mark.
 */
exports.TAG_MARK_PALETTE = [
    '#8a3838',
    '#8a5738',
    '#8a7538',
    '#7f8a38',
    '#618a38',
    '#428a38',
    '#388a4d',
    '#388a6b',
    '#388a8a',
    '#386b8a',
    '#384d8a',
    '#42388a',
    '#61388a',
    '#7f388a',
    '#8a3875',
    '#8a3857',
];
/** The automatic colour source: a tag's own label picks from this set by hash. */
exports.TAG_PALETTE = exports.TAG_MARK_PALETTE;
function hashKey(key) {
    let hash = 2166136261;
    for (let index = 0; index < key.length; index += 1) {
        hash ^= key.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}
/** Deterministic colour for a tag: same tag in, same colour out. */
function tagColour(raw) {
    // Hash the plural-stemmed key so `LORES` and `LORE` can never drift apart
    // into two colours even if an old row still holds the plural spelling.
    const key = stem(tagKey(raw));
    if (key.length === 0)
        return exports.TAG_PALETTE[0];
    return exports.TAG_PALETTE[hashKey(key) % exports.TAG_PALETTE.length];
}
/** Every tag label already used on the board, for folding new spellings onto. */
function collectTagLabels(threads) {
    const labels = new Set();
    for (const thread of threads) {
        for (const tag of thread.tags)
            labels.add(normaliseTagLabel(tag.label));
        for (const comment of thread.comments) {
            for (const tag of comment.tags)
                labels.add(normaliseTagLabel(tag.label));
        }
    }
    return [...labels];
}
/** Builds the coloured badge record stored on a post. */
function makeUserTag(raw, colour) {
    const label = normaliseTagLabel(raw);
    // A starter tag the chooser lists under `theme:` stays a theme tag when a poster picks it (R1130-45).
    const theme = exports.STARTER_TAGS.includes(label) && STARTER_NAMESPACES[tagKey(raw)] === undefined;
    return {
        id: `${theme ? 'cat' : 'user'}-${tagKey(raw)}`,
        kind: theme ? 'category' : 'user',
        label,
        ...(colour === undefined ? {} : { colour }),
    };
}
/** Starter tags whose namespace is not the theme one. They have no kind until somebody uses them. */
const STARTER_NAMESPACES = { spoiler: 'warn' };
/** Starter tags plus everything already in use, most used first. */
function buildTagVocabulary(threads, chosenColours = {}) {
    const counts = new Map();
    const tally = (tag) => {
        if (tag.kind === 'source' || tag.kind === 'content')
            return;
        const key = tagKey(tag.label);
        if (key.length === 0)
            return;
        const current = counts.get(key);
        const colour = tag.colour ?? current?.colour;
        counts.set(key, {
            label: normaliseTagLabel(tag.label),
            count: current === undefined ? 1 : current.count + 1,
            // One post filing it as a theme is enough: those from before R1130-45 hold a picked theme tag as `user:`.
            namespace: current?.namespace === 'theme' ? 'theme' : tagNamespace(tag),
            ...(colour === undefined ? {} : { colour }),
        });
    };
    for (const thread of threads) {
        thread.tags.forEach(tally);
        for (const comment of thread.comments)
            comment.tags.forEach(tally);
    }
    const options = new Map();
    for (const label of exports.STARTER_TAGS) {
        const key = tagKey(label);
        const colour = chosenColours[key] ?? counts.get(key)?.colour;
        options.set(key, {
            label: normaliseTagLabel(label),
            key,
            count: counts.get(key)?.count ?? 0,
            starter: true,
            // A starter tag that nobody has used yet has no kind to read a namespace off, so the one that
            // is not a theme is named here - a warning is a warning whether or not a post carries it.
            namespace: counts.get(key)?.namespace ?? STARTER_NAMESPACES[key] ?? 'theme',
            ...(colour === undefined ? {} : { colour }),
        });
    }
    for (const [key, value] of counts) {
        const existing = options.get(key);
        const colour = chosenColours[key] ?? value.colour;
        options.set(key, existing === undefined
            ? {
                label: value.label,
                key,
                count: value.count,
                starter: false,
                namespace: value.namespace,
                ...(colour === undefined ? {} : { colour }),
            }
            : { ...existing, count: value.count, namespace: value.namespace, ...(colour === undefined ? {} : { colour }) });
    }
    return [...options.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}
