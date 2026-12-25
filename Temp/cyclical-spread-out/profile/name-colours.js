"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SITE_COLOUR_LABEL = exports.LOW_CONTRAST_NAME_COLOURS = exports.NAME_COLOURS_THAT_GLOW = exports.NAME_COLOURS_THAT_READ = exports.DEFAULT_NAME_COLOUR = exports.NAME_COLOURS = void 0;
exports.nameColourContrast = nameColourContrast;
exports.nameColourDark = nameColourDark;
exports.inkOnNameColour = inkOnNameColour;
exports.isNameColour = isNameColour;
exports.profileNameColour = profileNameColour;
exports.nameColourLabel = nameColourLabel;
exports.nameColourPairLabel = nameColourPairLabel;
exports.nameColourWords = nameColourWords;
exports.nameColourWearsEdge = nameColourWearsEdge;
exports.nameOnThemes = nameOnThemes;
exports.nameColourHex = nameColourHex;
const colour_1 = require("../ui/colour");
const themes_1 = require("../ui/themes");
exports.NAME_COLOURS = [
    { id: 'black', label: 'BLACK', hex: '#000000', dark: '#ffffff', darkLabel: 'WHITE' },
    { id: 'nigrosine', label: 'NIGROSINE', hex: '#1a1525', dark: '#e1ff00', darkLabel: 'FLAVINE' },
    { id: 'royal-blue', label: 'ROYAL BLUE', hex: '#1d3ca6', dark: '#fff000', darkLabel: 'DAFFODIL' },
    { id: 'emerald', label: 'EMERALD', hex: '#28c745', dark: '#28c745' },
    // A lighter shade of itself where the field is dark: Rose is 3.79:1 on Nigrosine and 4.47:1 on the Black strip.
    { id: 'rose', label: 'ROSE', hex: '#e6004c', dark: '#ff4d7a' },
    { id: 'brilliant-pink', label: 'BRILLIANT PINK', hex: '#ff00a0', dark: '#ff00a0' },
    { id: 'flavine', label: 'FLAVINE', hex: '#e1ff00', dark: '#e1ff00' },
    { id: 'daffodil', label: 'DAFFODIL YELLOW', hex: '#fff000', dark: '#fff000' },
    /*
     * The second batch (Luke, 2026-11-07: "create more username colours ... every option has adaptability to themes even
     * if it changes the colour"). Each is one hue in two shades, a deep one for the bright themes and a light one for the
     * dark themes, so the same name fits both. Added at the end, and the stored values above stay as they are.
     */
    { id: 'red', label: 'RED', hex: '#960d0d', dark: '#ff6b6b' },
    { id: 'orange', label: 'ORANGE', hex: '#7d3400', dark: '#ff9368' },
    { id: 'gold', label: 'GOLD', hex: '#5f4600', dark: '#ffc83d' },
    { id: 'brown', label: 'BROWN', hex: '#5c3a1a', dark: '#d9a066' },
    { id: 'green', label: 'GREEN', hex: '#0a5519', dark: '#67dca9' },
    { id: 'teal', label: 'TEAL', hex: '#005050', dark: '#4fe0d8' },
    { id: 'sky', label: 'SKY', hex: '#004a85', dark: '#6fc3ff' },
    { id: 'violet', label: 'VIOLET', hex: '#5a189a', dark: '#c9a0ff' },
    { id: 'orchid', label: 'ORCHID', hex: '#7d1f76', dark: '#f08cdf' },
];
/** The default: usernames are drawn in the page's own black. */
exports.DEFAULT_NAME_COLOUR = '';
/**
 * The surfaces a name is read on, per theme.
 *
 * A username is printed on the paper of a post card and on the Flavine field a panel is read on, so those
 * are the two backgrounds the arithmetic below asks about in the light theme. Flavine is the stricter of
 * the two, which is why a swatch can pass on a post and still be hard to find in a list. The dark theme
 * has one field tone (see `app/lib/ui/themes.ts`), so it is one background - and it is asked about with the
 * swatch's *dark* value, because that is what a reader in that theme actually sees.
 */
const FIELD_TONES = {
    light: ['#ffffff', '#e1ff00'],
    dark: ['#1a1525'],
};
/**
 * How well a swatch reads as a name: the worst of *both* themes, as a ratio from 1 to 21.
 *
 * The worst rather than the light theme's own number, because a name is the one ink on this site that an
 * account chooses and everybody else then reads. A swatch that is legible in one theme and invisible in
 * the other is not a colour - it is a theme-dependent accident, and the demo account's Royal Blue name
 * measured 1.91:1 on the dark field before this. A colour that is not on the swatch (a caller passing a
 * hex straight through) is judged on the light field alone, which is what the old arithmetic did.
 */
function nameColourContrast(hex) {
    const swatch = exports.NAME_COLOURS.find((colour) => colour.hex === hex);
    const values = swatch === undefined ? { light: [hex], dark: [] } : { light: [hex], dark: [swatch.dark] };
    return Math.min(...FIELD_TONES.light.flatMap((tone) => values.light.map((value) => (0, colour_1.contrastRatio)(value, tone))), ...FIELD_TONES.dark.flatMap((tone) => values.dark.map((value) => (0, colour_1.contrastRatio)(value, tone))));
}
/**
 * The value a stored swatch is drawn in where the field is dark.
 *
 * `undefined` for a colour that is not on the swatch, which leaves `ProfileName` with the one value a
 * caller gave it - the same behaviour as before this pair existed.
 */
function nameColourDark(hex) {
    return exports.NAME_COLOURS.find((colour) => colour.hex === hex)?.dark;
}
/**
 * The ink that reads on a field *filled* with this colour: Black or Pure White, whichever stands further
 * from it. A directory row lights up in its account's name colour under the pointer, and the words on it
 * then need the opposite ink - White becomes Black, and so do the bright dyes (Brilliant Pink is 5.6:1
 * against Black and 3.8:1 against White). Returned as the dye's token so the page keeps one source.
 */
function inkOnNameColour(hex) {
    return (0, colour_1.contrastRatio)(hex, '#000000') >= (0, colour_1.contrastRatio)(hex, '#ffffff') ? 'var(--dye-black)' : 'var(--dye-white)';
}
/** What WCAG asks of body text. The words are here so the numbers below are not a mystery. */
const READABLE = 4.5;
/**
 * The palette, split by what the arithmetic says rather than by what somebody remembered.
 *
 * The picker used to hand-write a list of four swatches as "hard to read on the white pages", and the
 * arithmetic disagrees with it: eleven of the sixteen sit below the line on at least one of the two
 * surfaces, and two of the four it named are not even the worst of them. So both groups are computed
 * here, once, and the picker draws them as two rows - `INK` (a name the page cannot swallow) and
 * `GLOW` (a name the page shows through, which is a taste and not a fault).
 *
 * **`INK` means "in both themes" now.** The number behind the split is the worst of the light field and
 * the dark one (see `nameColourContrast`), so a swatch whose dark counterpart does not read is a `GLOW`
 * whatever it does on a white page. Black, Nigrosine and Royal Blue come through because they are
 * restated as Pure White, Flavine and Daffodil where the field is dark - so the row a reader picks "a
 * name that reads" from is a row that reads wherever the site is read.
 */
exports.NAME_COLOURS_THAT_READ = exports.NAME_COLOURS.filter((colour) => nameColourContrast(colour.hex) >= READABLE);
exports.NAME_COLOURS_THAT_GLOW = exports.NAME_COLOURS.filter((colour) => nameColourContrast(colour.hex) < READABLE);
/**
 * Swatches that are hard to read on the page's white/grey panels: the `GLOW` row, by definition.
 *
 * Kept as a list of hexes because it is what the picker's own marker asked for, and derived from the
 * arithmetic so it cannot drift away from the two rows it names.
 */
exports.LOW_CONTRAST_NAME_COLOURS = exports.NAME_COLOURS_THAT_GLOW.map((colour) => colour.hex);
function isNameColour(hex) {
    return exports.NAME_COLOURS.some((colour) => colour.hex === hex);
}
/** The stored swatch hex, or undefined for a profile that never picked one. */
function profileNameColour(profile) {
    const chosen = profile?.nameColour;
    if (chosen === undefined || chosen.length === 0)
        return undefined;
    return isNameColour(chosen) ? chosen : undefined;
}
function nameColourLabel(hex) {
    return exports.NAME_COLOURS.find((colour) => colour.hex === hex)?.label ?? 'DEFAULT';
}
/** What the editor calls having no colour of your own: the name takes the theme's own ink. */
exports.SITE_COLOUR_LABEL = 'SITE COLOUR';
/**
 * A swatch's honest name: both of the colours it draws, bright themes first (`BLACK / WHITE`). The same choice
 * is a different colour on a dark theme, so a name that gave only one of them would be wrong on the other.
 */
function nameColourPairLabel(colour) {
    return colour.darkLabel === undefined ? colour.label : `${colour.label} / ${colour.darkLabel}`;
}
/** A stored value in words, for a reader who will not recognise a hex. Off the swatch it can only be repeated. */
function nameColourWords(hex) {
    if (hex.length === 0)
        return exports.SITE_COLOUR_LABEL;
    const swatch = exports.NAME_COLOURS.find((colour) => colour.hex === hex);
    return swatch === undefined ? hex : nameColourPairLabel(swatch);
}
/**
 * Whether a name in this colour wears the dark edge on a bright theme: the GLOW colours, which would otherwise fade into the
 * window. Each letter gets a hard one-pixel outline of `--color-hardware`, as lettering in a pixel game has (`.name-edge` in
 * globals.css), and the letter inside takes its dark reading, the shade made to be read against dark. It was a dark strip
 * behind the whole name from 2026-11-06 until Luke asked for "a border instead of a bar" (2026-11-14).
 */
function nameColourWearsEdge(hex) {
    return exports.NAME_COLOURS_THAT_GLOW.some((colour) => colour.hex === hex);
}
/** One choice ('' for the site colour) on every theme, so the editor can show it as each reader will see it. */
function nameOnThemes(hex) {
    const swatch = exports.NAME_COLOURS.find((colour) => colour.hex === hex);
    return themes_1.THEMES.map((theme) => {
        const field = theme.tokens['sun-pale'];
        const ink = theme.tokens.ink;
        const edge = theme.scheme === 'light' && nameColourWearsEdge(hex) ? theme.tokens.hardware : null;
        const value = swatch === undefined ? ink : theme.scheme === 'dark' || edge !== null ? swatch.dark : swatch.hex;
        const readable = edge === null ? (0, colour_1.contrastRatio)(value, field) >= READABLE : (0, colour_1.contrastRatio)(edge, field) >= READABLE && (0, colour_1.contrastRatio)(value, edge) >= READABLE;
        return { id: theme.id, label: theme.label, field, ink, value, edge, readable };
    });
}
/** The swatch hex for one of the sixteen by name, e.g. `green` -> `#008000`. */
function nameColourHex(id) {
    return exports.NAME_COLOURS.find((colour) => colour.id === id)?.hex;
}
