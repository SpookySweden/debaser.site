"use strict";
/**
 * The site's colour themes, as data.
 *
 * A theme is a name and a map of the `@theme` token names to hexes - nothing else. It is deliberately
 * *not* a stylesheet per theme: the tokens are what every component already asks for (`bg-sun`,
 * `text-ena`), so a theme is the set of values behind those names and switching one is a matter of
 * writing different values onto `<html>`. No component learns that themes exist, and none writes a hex.
 *
 * `DEFAULT_THEME` is the bright theme, the site as it was until 2026-10-22, and its id is still
 * `default` because browsers have it stored. What a visitor who never chose gets is `FALLBACK_THEME`
 * (the dark one) - see below.
 *
 * The contrast floors are the same for every theme and are held by `Temp/check-themes.cjs`: an ink and
 * the surface it sits on must clear 4.5:1, whichever theme is on. A theme that cannot do that is not a
 * theme, it is an unreadable site - so the check runs the arithmetic over every one of them rather
 * than trusting that a dark palette was chosen carefully.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.THEME_TOKEN_NAMES = exports.THEMES = exports.FALLBACK_THEME = exports.OBSERVATORY_THEME = exports.EDITORIAL_THEME = exports.SIGNAL_THEME = exports.CLEMENTINE_THEME = exports.TIGERBREAD_CHARRED_THEME = exports.TIGERBREAD_TOASTED_THEME = exports.TIGERBREAD_CRUMB_THEME = exports.OVERDRIVE_GLITCH_THEME = exports.OVERDRIVE_BLAZE_THEME = exports.OVERDRIVE_VOLT_THEME = exports.OVERDRIVE_EMBER_THEME = exports.MARMALADE_MOSS_THEME = exports.MARMALADE_MAGMA_THEME = exports.MARMALADE_KIWI_THEME = exports.MARMALADE_NECTARINE_THEME = exports.MARMALADE_PISTACHIO_THEME = exports.MARMALADE_PEACH_THEME = exports.SHERBET_MINT_THEME = exports.SHERBET_NIGHT_THEME = exports.SHERBET_PINK_THEME = exports.DARK_THEME = exports.DEFAULT_THEME = exports.DYES = void 0;
exports.themeById = themeById;
/**
 * The nine dyes of the "Dyacid Dyes" swatch (docs/design.md), each named once.
 *
 * A theme below says which dye plays which part; it never writes a hex of its own. So changing a dye here
 * changes it in every part it plays, in both themes, and in the stylesheet's copy (`app/theme/tokens.css`,
 * rewritten by `npm run tokens -- --write`). A tenth colour starts here too, and `Temp/check-themes.cjs`
 * holds every theme to this list.
 */
exports.DYES = {
    black: '#000000',
    nigrosine: '#1a1525',
    royalBlue: '#1d3ca6',
    daffodil: '#fff000',
    flavine: '#e1ff00',
    brilliantPink: '#ff00a0',
    rose: '#e6004c',
    emerald: '#28c745',
    white: '#ffffff',
    // The SHERBET swatch (coolors.co/ffb7e6-ffa1c5-ff9da2-ff987f-ff9368-67dca9-b149aa-c5ff3f), worn only by
    // the third template. Every one is light except Orchid, so SHERBET's words still borrow Black, Nigrosine
    // and Royal Blue from the dyes above: Orchid words read on White (4.77:1), not on its own pastels (3:1).
    candy: '#ffb7e6',
    carnation: '#ffa1c5',
    salmon: '#ff9da2',
    coral: '#ff987f',
    tangerine: '#ff9368',
    mint: '#67dca9',
    orchid: '#b149aa',
    lime: '#c5ff3f',
    // The cover card's grey (SPEC-music-queues.md, Luke 2026-11-03): the screen of a room while a song plays, a look
    // of its own in every theme - still retro, a greyish ground with coloured words.
    ash: '#3d3c44',
    // The stream queue's titles (Luke, 2026-11-02): red, green and blue as words, each a shade that reads on
    // its theme's window. The dyes themselves fail as words somewhere (Royal Blue 1.9:1 and Rose 3.8:1 on
    // Nigrosine, Emerald 2:1 on Flavine), so the light windows take the deep pair and the dark ones the light pair.
    deepRed: '#8c0027',
    deepGreen: '#0b521b',
    lightRed: '#ff5c7a',
    lightBlue: '#7ea6ff',
    // The reader's papers (SPEC-reader.md, Luke 2026-11-11): reading colours chosen for long reading, worn only by the
    // reader-* tokens. A warm off-White page with Nigrosine words, Nigrosine with a soft lilac-White (less glare than
    // Pure White for hours of reading), and sepia: a cream page with deep brown words.
    vellum: '#faf8f2',
    moonInk: '#e6e1ee',
    sepiaPaper: '#f4ecd8',
    sepiaInk: '#4b3826',
    // The MARMALADE swatch (SPEC-themes-marmalade.md, Luke 2026-11-16), worn only by the MARMALADE, OVERDRIVE and TIGERBREAD
    // templates and CLEMENTINE: orange and green for Luke's partner, pastels, neons and bread. MOSS also borrows SHERBET's Lime.
    // MARMALADE, light: pastel peaches and pistachios, the stronger NECTARINE and KIWI, and the deep links and chips that read on them.
    peach: '#ffd8bd',
    nectar: '#ffc59e',
    apricot: '#ffa463',
    burntOrange: '#a8420b',
    honeydew: '#c9efbf',
    spearmint: '#8fe39a',
    sage: '#a7dc9c',
    forest: '#14572b',
    pistachio: '#d5f1c6',
    pistachioDeep: '#bfe7ac',
    rust: '#8f3500',
    leaf: '#2a6e37',
    nectarine: '#ffc8a0',
    nectarineDeep: '#ffb683',
    papaya: '#ff9550',
    greengage: '#b7f0a6',
    fern: '#8fe08a',
    kiwi: '#c2f2ad',
    kiwiDeep: '#aae894',
    // MARMALADE, dark: MAGMA and MOSS, whose windows are coloured rather than black.
    magma: '#351405',
    magmaGlow: '#5e2509',
    magmaDeep: '#250d03',
    moss: '#08231a',
    mossGlow: '#1a5232',
    mossDeep: '#04150c',
    // OVERDRIVE (and the neons the darks share): near-black windows tinted toward each theme, off-White words, and neons kept
    // short of full strength (58-75% saturation) so a vibrance-boosted screen pushes them to neon without clipping (SPEC-themes-marmalade.md).
    cream: '#fff0e3',
    mintWhite: '#eafff1',
    lilacWhite: '#f5f1ff',
    emberBlack: '#150e0a',
    emberGlow: '#3d1f0d',
    emberDesk: '#1e130c',
    emberDither: '#26180f',
    voltBlack: '#0a130e',
    voltGlow: '#123e23',
    voltDesk: '#0c1a12',
    voltDither: '#112318',
    blazeBlack: '#0e0b16',
    blazeGlow: '#22194a',
    blazeDither: '#16112a',
    glitchGlow: '#173d2a',
    neonOrange: '#ff8d45',
    neonGreen: '#5df28c',
    cyan: '#45f0ff',
    magenta: '#ff6ad5',
    amber: '#ffc98e',
    kumquat: '#ffa057',
    gold: '#f6c35e',
    // TIGERBREAD: the cream crumb, the crust and its crackle, toasted and charred.
    crumb: '#fbefd9',
    crumbDeep: '#f2ddb9',
    crustInk: '#2a1607',
    crust: '#8a390a',
    crumbQuiet: '#55331a',
    toast: '#76370f',
    golden: '#e9a34e',
    butter: '#f6d08f',
    wheat: '#f0c062',
    crustOrange: '#ee9152',
    crustShadow: '#3a1f0c',
    crustDesk: '#b5622a',
    crackle: '#5c2b0f',
    toasted: '#341709',
    toastedGlow: '#6b3a19',
    charcoalDesk: '#2a160b',
    toastedPale: '#ffb38a',
    // CLEMENTINE: the whole fruit, its pith and its leaves.
    clementine: '#ffa74b',
    clementineLight: '#ffb76b',
    pith: '#ffd09a',
    leafDark: '#0c3f1b',
    leafGreen: '#17592a',
    limeLeaf: '#b7f06a',
    pithWhite: '#fff3d6',
    // SIGNAL / BROADCAST (SPEC-media-redesign.md phase 5, DESIGN.md piece 4): a receiver's phosphor. A green-black ground, pale
    // green words, a mid green for lines. Amber, cyan, neon green and magenta are borrowed from the OVERDRIVE dyes above.
    signalGround: '#030705',
    signalInk: '#b8ffd0',
    signalLine: '#2a8f4c',
    // EDITORIAL / INDEX (Luke, 2026-12-16; SPEC-media-redesign.md phase 5): a printed index. Warm off-white paper and a paler sheet,
    // near-black ink, one deep red, and a few quiet tints of the paper for rows, keys and the desk. Worn only by EDITORIAL.
    editorialPaper: '#f4eee1',
    editorialSheet: '#faf6ec',
    editorialShade: '#e8dfca',
    editorialRow: '#ede5d3',
    editorialDesk: '#e2d8c2',
    editorialDeskDot: '#d9cdb3',
    editorialInk: '#1b1410',
    editorialQuiet: '#57463a',
    editorialRed: '#951b14',
    editorialCoral: '#d8654f',
    editorialBuff: '#ead59f',
    editorialStraw: '#f3e4ba',
    // ARCHIVE / OBSERVATORY (Luke, 2026-12-16; SPEC-media-redesign.md phase 5): a record room at night. Deep blue-blacks from the desk up
    // to the row under the pointer, the blue its thin frames are ruled in, and a paler blue for quiet words. Its pale ink and its gold are
    // dyes the site has already (Moon Ink, Gold). Worn only by OBSERVATORY.
    observatoryDesk: '#04070f',
    observatoryPaper: '#0b1224',
    observatoryPanel: '#111a33',
    observatoryPointed: '#1c2a55',
    observatoryBar: '#2e3f73',
    observatoryLine: '#6379bd',
    observatoryQuiet: '#9ab8ff',
};
/**
 * A template with options: one row in the picker, and once it is on, its options listed under it.
 * Each option is still a whole theme with its own id, so storing, booting and applying one is the same
 * as for a template with no options.
 */
/** The reader's papers and highlight colours: the same in every theme (see `ThemeTokens`). */
const READER_TOKENS = {
    'reader-light-paper': exports.DYES.vellum,
    'reader-light-ink': exports.DYES.nigrosine,
    'reader-dark-paper': exports.DYES.nigrosine,
    'reader-dark-ink': exports.DYES.moonInk,
    'reader-sepia-paper': exports.DYES.sepiaPaper,
    'reader-sepia-ink': exports.DYES.sepiaInk,
    'mark-yellow': exports.DYES.daffodil,
    'mark-pink': exports.DYES.brilliantPink,
    'mark-green': exports.DYES.emerald,
    'mark-blue': exports.DYES.lightBlue,
    'mark-red': exports.DYES.lightRed,
};
/**
 * The bright theme: Flavine windows on the pink desktop. It was the site's only look until the
 * readability pass made the dark theme the fallback; its id stays `default` so a reader who picked it
 * keeps it.
 */
exports.DEFAULT_THEME = {
    id: 'default',
    label: 'DEBASER',
    note: 'FLAVINE WINDOWS ON PINK.',
    scheme: 'light',
    tokens: {
        ink: exports.DYES.black,
        // On the default theme the two inks are the same colour. They are still separate tokens, because
        // a theme that needs them to differ must not have to invent one - see `DARK_THEME`.
        'ink-plate': exports.DYES.black,
        // White, and White again: on the default theme the bar ink and the field ink coincide, exactly as
        // `ink` and `ink-plate` do. The tokens are not merged for the same reason - the dark theme needs
        // them apart, and a bar is a bar in either theme.
        'ink-bar': exports.DYES.white,
        // Royal Blue, the same hex `ena` carries: the two inks below are the *brand* ink and the *quiet*
        // ink, and neither is allowed to be a surface's value. Both are the default theme's existing
        // colours, so a reader who never picks a theme sees exactly what they saw before.
        'accent-ink': exports.DYES.royalBlue,
        'ink-quiet': exports.DYES.nigrosine,
        paper: exports.DYES.white,
        chrome: exports.DYES.nigrosine,
        'chrome-dark': exports.DYES.flavine,
        // Black, and the same Black the default theme has always drawn its panels in - so this token moves
        // nothing here. It exists for the dark theme, where `ink` becomes White and a panel that borrowed it
        // would be a pale screen with Daffodil readouts on it.
        hardware: exports.DYES.black,
        ena: exports.DYES.royalBlue,
        'ena-deep': exports.DYES.nigrosine,
        sun: exports.DYES.daffodil,
        // The pointed-at row is the plate's Daffodil here, exactly the `hover:bg-sun` it used to be.
        pointed: exports.DYES.daffodil,
        'pointed-quiet': exports.DYES.daffodil,
        'sun-pale': exports.DYES.flavine,
        ice: exports.DYES.flavine,
        'ice-pale': exports.DYES.flavine,
        bubble: exports.DYES.brilliantPink,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.brilliantPink,
        'focus-ring-accent': exports.DYES.royalBlue,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.deepRed,
        'queue-now-ink': exports.DYES.deepGreen,
        'queue-next-ink': exports.DYES.royalBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.emerald,
        'acid-pale': exports.DYES.flavine,
        // The desktop as it has always been: Brilliant Pink with Nigrosine dithered through it. These two
        // are what `globals.css` used to hold as literals, so the default theme is pixel-identical.
        desktop: exports.DYES.brilliantPink,
        'desktop-dither': exports.DYES.nigrosine,
        // Royal Blue, which is what the three native controls on this site asked for before it was a token.
        accent: exports.DYES.royalBlue,
    },
};
/**
 * The dark theme, and since 2026-10-22 the one a visitor who never chose gets (`FALLBACK_THEME`).
 *
 * Nine colours and no grey is what makes this hard. A dark site usually leans on a grey to be *quiet*
 * in, and there is no grey here; what it has instead is Nigrosine, which is already the desktop's own
 * tile colour and light enough for Pure White to sit on at 17.83:1. So the field becomes Nigrosine,
 * and the two furniture surfaces invert onto the darks.
 *
 * The split ink is the whole trick: **`ink` is Pure White so prose reads on the dark field, and
 * `ink-plate` stays Black** so a label on a Daffodil plate is 17.72:1 rather than the 1.19:1 that
 * white on Daffodil would be. A dark theme that changed one ink would be a dark theme with unreadable
 * buttons, which is why the token pair exists at all.
 *
 * **This theme is a night desktop, not a dark page.** Everything the reader stands on goes dark - the
 * field, the tile behind the windows, the scrollbar's trough, the native controls' own accent - while
 * everything that is *furniture in front of* the reader keeps its dye. A title bar is still Royal Blue, a
 * plate is still Daffodil, and the ink on those is `ink-bar`/`ink-plate`, which do not move. The one
 * thing this theme cannot express, and it is a limit of nine colours rather than of the code: the light
 * theme has two field tones (White and Flavine) and this one has one, so a panel that was *pale* is now
 * the same Nigrosine as the page it sits on and is told apart by its bevel alone.
 */
exports.DARK_THEME = {
    id: 'dark',
    label: 'NIGROSINE',
    // The default until 2026-12-01 (R1201-34: TIGERBREAD CRUMB since), so its tip no longer says so.
    note: 'DARK WINDOWS.',
    scheme: 'dark',
    tokens: {
        // White prose on the Nigrosine field: 17.83:1.
        ink: exports.DYES.white,
        // Black on Daffodil (17.72:1), Emerald (9.35:1) and Rose (4.47:1) - the plates do not change, so
        // neither does the ink that reads on them.
        'ink-plate': exports.DYES.black,
        // White as well, and it is not `paper` wearing another name: a bar is Royal Blue, Rose or Nigrosine
        // and none of those moves with the theme, so the ink on them must not either. This is the token that
        // makes a title bar, a chip and a forum row readable in both themes at once.
        'ink-bar': exports.DYES.white,
        // Daffodil, and it is the dye this theme has to reach for: Royal Blue ink on this field is 1.91:1
        // (that is the fault this token was added for) and no blue in the palette is light enough to read
        // on Nigrosine. Daffodil is 15.04:1 here and 17.71:1 on a hardware panel, so a timestamp or a
        // "debaser.site" byline is legible wherever the field puts it.
        'accent-ink': exports.DYES.daffodil,
        // Flavine, 16.08:1. Not White, because White is the field ink and a caption that is exactly the
        // prose colour is not a caption - and not a dark tone either, because a dark caption on a dark
        // field is the pair this token exists to stop.
        'ink-quiet': exports.DYES.flavine,
        // The field prose is read on. Nigrosine, not Black: Black is the bevel, and a site with no grey
        // needs the two darks to stay distinct or every edge disappears.
        paper: exports.DYES.nigrosine,
        // The disabled plate. Pale, read in the field ink - and that is the only pair that holds in both
        // themes. A *dark* plate was tried first, because "disabled" reads as pressed in, but the ink that
        // goes on a dark field (`paper`) flips lightness between themes and so cannot be fixed:
        // Pure White on Nigrosine is 17.83:1 in the default and Nigrosine on Black is 1.18:1 here, so no
        // single dark surface works for both. `chrome-dark` is pale in both (Flavine, then Royal Blue) and
        // this theme's `ink` is White, so the pair holds at 9.34:1. The plate is *faded* rather than
        // *pressed in*, which is the trade the palette forces and the check is what found.
        // (2026-10-22, SPEC-readability.md) Both are Black now, under White at 21:1: they were Royal Blue
        // while this theme was a night copy of the bright one, which painted every read post on the board
        // blue. In the Gnorp look colour is kept for accents, so "dealt with" is the one dark deeper than
        // the window instead.
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        // Black here too, and this is the token the dark theme actually needed: a readout printed on Black
        // keeps its inks - Emerald 11.90:1, Daffodil 19.56:1, Pure White 21:1 - so the player screens, the
        // scrims and the reverse-video chips look the same in this theme as in the other one. On this field
        // Nigrosine is a whisper away (1.28:1), so a panel drawn in `ena-deep` would read as a hole rather
        // than as an inset screen; Black is the surface that still reads as *drawn on*.
        hardware: exports.DYES.black,
        ena: exports.DYES.royalBlue,
        'ena-deep': exports.DYES.black,
        // Daffodil and Flavine keep their jobs, but the *fields* they were used for go dark.
        sun: exports.DYES.daffodil,
        // Royal Blue: the field's own inks read on it (White 9.34:1, Daffodil 7.87:1), where on Daffodil they
        // were 1.19:1 and 1:1. The cost, accepted: an Emerald or Brilliant Pink name - the GLOW row - is
        // 4.15:1 / 2.56:1 while its row is pointed at.
        pointed: exports.DYES.royalBlue,
        // A read post rests on Black here (`chrome-dark`), so it lights up the same Royal Blue as any row.
        'pointed-quiet': exports.DYES.royalBlue,
        'sun-pale': exports.DYES.nigrosine,
        ice: exports.DYES.nigrosine,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.brilliantPink,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.brilliantPink,
        'focus-ring-accent': exports.DYES.emerald,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.emerald,
        'acid-pale': exports.DYES.nigrosine,
        // The night desktop: the tile's fill is the field's own Nigrosine and its dither is Black, so the
        // largest surface on the site is the darkest thing on it and the texture is a black-on-nigrosine
        // whisper rather than a colour. It cannot be Black with a Nigrosine dither: the dither is what the
        // eye reads as texture, and Black under Nigrosine squares is 1.28:1 - a tile that reads as flat.
        desktop: exports.DYES.nigrosine,
        'desktop-dither': exports.DYES.black,
        // Daffodil, because Royal Blue is 1.91:1 against the field this theme sets and a checkbox nobody can
        // see is a checkbox that is not there. 15.04:1, and it is the dye every plate already wears.
        accent: exports.DYES.daffodil,
    },
};
/**
 * SHERBET, the third template: the coolors swatch in `DYES`, in three options that each give its colours
 * different jobs. The pairs a reader reads were measured against the 4.5:1 floor (`npm run contrast`).
 */
const SHERBET = { label: 'SHERBET', note: 'PASTEL PINKS, MINT, ORCHID AND LIME.' };
/** Pink windows, Black words, Royal Blue links (5.85:1), coral plates, an Orchid desktop dithered in Carnation. */
exports.SHERBET_PINK_THEME = {
    id: 'sherbet-pink',
    family: SHERBET,
    label: 'PINK',
    note: 'PINK WINDOWS ON ORCHID.',
    scheme: 'light',
    tokens: {
        ink: exports.DYES.black,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        // Not Orchid: Orchid on Candy is 2.99:1. Royal Blue is 5.85:1 on the window, 4.96:1 on a panel.
        'accent-ink': exports.DYES.royalBlue,
        'ink-quiet': exports.DYES.nigrosine,
        paper: exports.DYES.candy,
        chrome: exports.DYES.nigrosine,
        'chrome-dark': exports.DYES.carnation,
        hardware: exports.DYES.black,
        // Orchid under White words, 4.77:1.
        ena: exports.DYES.orchid,
        'ena-deep': exports.DYES.nigrosine,
        sun: exports.DYES.coral,
        // Salmon carries the field inks: Black 10.60:1, Royal Blue 4.71:1.
        pointed: exports.DYES.salmon,
        'pointed-quiet': exports.DYES.white,
        'sun-pale': exports.DYES.carnation,
        ice: exports.DYES.carnation,
        'ice-pale': exports.DYES.carnation,
        bubble: exports.DYES.mint,
        'bubble-pale': exports.DYES.orchid,
        'focus-ring': exports.DYES.royalBlue,
        'focus-ring-accent': exports.DYES.royalBlue,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.deepRed,
        'queue-now-ink': exports.DYES.deepGreen,
        'queue-next-ink': exports.DYES.royalBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.lime,
        'acid-pale': exports.DYES.carnation,
        desktop: exports.DYES.orchid,
        'desktop-dither': exports.DYES.carnation,
        accent: exports.DYES.royalBlue,
    },
};
/** Nigrosine windows, Candy words, lime links (15.07:1), mint plates, an Orchid desktop dithered in coral. */
exports.SHERBET_NIGHT_THEME = {
    id: 'sherbet-night',
    family: SHERBET,
    label: 'NIGHT',
    note: 'DARK WINDOWS, PASTEL WORDS.',
    scheme: 'dark',
    tokens: {
        ink: exports.DYES.candy,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.lime,
        'ink-quiet': exports.DYES.mint,
        paper: exports.DYES.nigrosine,
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        hardware: exports.DYES.black,
        ena: exports.DYES.orchid,
        'ena-deep': exports.DYES.black,
        sun: exports.DYES.mint,
        // Royal Blue, as in NIGROSINE: Candy 5.85:1, lime 7.89:1, mint 5.51:1 on it.
        pointed: exports.DYES.royalBlue,
        'pointed-quiet': exports.DYES.royalBlue,
        'sun-pale': exports.DYES.nigrosine,
        ice: exports.DYES.nigrosine,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.coral,
        'bubble-pale': exports.DYES.orchid,
        'focus-ring': exports.DYES.coral,
        'focus-ring-accent': exports.DYES.lime,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.lime,
        'acid-pale': exports.DYES.nigrosine,
        desktop: exports.DYES.orchid,
        'desktop-dither': exports.DYES.coral,
        accent: exports.DYES.lime,
    },
};
/** Mint windows, Black words, Royal Blue links (5.51:1), salmon plates, a tangerine desktop dithered in Candy. */
exports.SHERBET_MINT_THEME = {
    id: 'sherbet-mint',
    family: SHERBET,
    label: 'MINT',
    note: 'MINT WINDOWS ON TANGERINE.',
    scheme: 'light',
    tokens: {
        ink: exports.DYES.black,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.royalBlue,
        'ink-quiet': exports.DYES.nigrosine,
        paper: exports.DYES.mint,
        chrome: exports.DYES.nigrosine,
        'chrome-dark': exports.DYES.lime,
        hardware: exports.DYES.black,
        ena: exports.DYES.orchid,
        'ena-deep': exports.DYES.nigrosine,
        sun: exports.DYES.salmon,
        // Candy carries the field inks: Black 13.17:1, Royal Blue 5.85:1.
        pointed: exports.DYES.candy,
        'pointed-quiet': exports.DYES.white,
        'sun-pale': exports.DYES.lime,
        ice: exports.DYES.lime,
        'ice-pale': exports.DYES.lime,
        bubble: exports.DYES.tangerine,
        'bubble-pale': exports.DYES.orchid,
        'focus-ring': exports.DYES.royalBlue,
        'focus-ring-accent': exports.DYES.royalBlue,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.deepRed,
        'queue-now-ink': exports.DYES.deepGreen,
        'queue-next-ink': exports.DYES.royalBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.lime,
        'acid-pale': exports.DYES.lime,
        desktop: exports.DYES.tangerine,
        'desktop-dither': exports.DYES.candy,
        accent: exports.DYES.royalBlue,
    },
};
/** MARMALADE, a template of the MARMALADE swatch (SPEC-themes-marmalade.md). Every pair a reader reads clears 4.5:1. */
const MARMALADE = { label: 'MARMALADE', note: 'PASTEL PEACH AND PISTACHIO, TWO RICH DARKS.' };
/** Peach windows, Black words, Forest links, apricot plates, a sage desktop dithered in peach. */
exports.MARMALADE_PEACH_THEME = {
    id: 'marmalade-peach',
    family: MARMALADE,
    label: 'PEACH',
    note: 'PEACH WINDOWS ON MINT.',
    scheme: 'light',
    tokens: {
        ink: exports.DYES.black,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.forest,
        'ink-quiet': exports.DYES.nigrosine,
        paper: exports.DYES.peach,
        chrome: exports.DYES.nigrosine,
        'chrome-dark': exports.DYES.nectar,
        hardware: exports.DYES.black,
        ena: exports.DYES.burntOrange,
        'ena-deep': exports.DYES.nigrosine,
        sun: exports.DYES.apricot,
        pointed: exports.DYES.honeydew,
        'pointed-quiet': exports.DYES.white,
        'sun-pale': exports.DYES.nectar,
        ice: exports.DYES.nectar,
        'ice-pale': exports.DYES.nectar,
        bubble: exports.DYES.apricot,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.forest,
        'focus-ring-accent': exports.DYES.forest,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.deepRed,
        'queue-now-ink': exports.DYES.deepGreen,
        'queue-next-ink': exports.DYES.royalBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.spearmint,
        'acid-pale': exports.DYES.nectar,
        desktop: exports.DYES.sage,
        'desktop-dither': exports.DYES.peach,
        accent: exports.DYES.forest,
    },
};
/** Pistachio windows, Black words, Rust links, apricot plates, an apricot desktop dithered in pistachio. */
exports.MARMALADE_PISTACHIO_THEME = {
    id: 'marmalade-pistachio',
    family: MARMALADE,
    label: 'PISTACHIO',
    note: 'PISTACHIO WINDOWS ON APRICOT.',
    scheme: 'light',
    tokens: {
        ink: exports.DYES.black,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.rust,
        'ink-quiet': exports.DYES.nigrosine,
        paper: exports.DYES.pistachio,
        chrome: exports.DYES.nigrosine,
        'chrome-dark': exports.DYES.pistachioDeep,
        hardware: exports.DYES.black,
        ena: exports.DYES.leaf,
        'ena-deep': exports.DYES.nigrosine,
        sun: exports.DYES.apricot,
        pointed: exports.DYES.peach,
        'pointed-quiet': exports.DYES.white,
        'sun-pale': exports.DYES.pistachioDeep,
        ice: exports.DYES.pistachioDeep,
        'ice-pale': exports.DYES.pistachioDeep,
        bubble: exports.DYES.apricot,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.rust,
        'focus-ring-accent': exports.DYES.rust,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.deepRed,
        'queue-now-ink': exports.DYES.deepGreen,
        'queue-next-ink': exports.DYES.royalBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.spearmint,
        'acid-pale': exports.DYES.pistachioDeep,
        desktop: exports.DYES.apricot,
        'desktop-dither': exports.DYES.pistachio,
        accent: exports.DYES.rust,
    },
};
/** PEACH made stronger: nectarine windows, Forest links, papaya plates, a fern desktop. */
exports.MARMALADE_NECTARINE_THEME = {
    id: 'marmalade-nectarine',
    family: MARMALADE,
    label: 'NECTARINE',
    note: 'STRONG PEACH ON FERN.',
    scheme: 'light',
    tokens: {
        ink: exports.DYES.black,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.forest,
        'ink-quiet': exports.DYES.nigrosine,
        paper: exports.DYES.nectarine,
        chrome: exports.DYES.nigrosine,
        'chrome-dark': exports.DYES.nectarineDeep,
        hardware: exports.DYES.black,
        ena: exports.DYES.burntOrange,
        'ena-deep': exports.DYES.nigrosine,
        sun: exports.DYES.papaya,
        pointed: exports.DYES.greengage,
        'pointed-quiet': exports.DYES.white,
        'sun-pale': exports.DYES.nectarineDeep,
        ice: exports.DYES.nectarineDeep,
        'ice-pale': exports.DYES.nectarineDeep,
        bubble: exports.DYES.papaya,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.forest,
        'focus-ring-accent': exports.DYES.forest,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.deepRed,
        'queue-now-ink': exports.DYES.deepGreen,
        'queue-next-ink': exports.DYES.royalBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.spearmint,
        'acid-pale': exports.DYES.nectarineDeep,
        desktop: exports.DYES.fern,
        'desktop-dither': exports.DYES.nectarine,
        accent: exports.DYES.forest,
    },
};
/** PISTACHIO made stronger: kiwi windows, Rust links, papaya plates, a papaya desktop. */
exports.MARMALADE_KIWI_THEME = {
    id: 'marmalade-kiwi',
    family: MARMALADE,
    label: 'KIWI',
    note: 'STRONG GREEN ON PAPAYA.',
    scheme: 'light',
    tokens: {
        ink: exports.DYES.black,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.rust,
        'ink-quiet': exports.DYES.nigrosine,
        paper: exports.DYES.kiwi,
        chrome: exports.DYES.nigrosine,
        'chrome-dark': exports.DYES.kiwiDeep,
        hardware: exports.DYES.black,
        ena: exports.DYES.leaf,
        'ena-deep': exports.DYES.nigrosine,
        sun: exports.DYES.papaya,
        pointed: exports.DYES.nectarine,
        'pointed-quiet': exports.DYES.white,
        'sun-pale': exports.DYES.kiwiDeep,
        ice: exports.DYES.kiwiDeep,
        'ice-pale': exports.DYES.kiwiDeep,
        bubble: exports.DYES.papaya,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.rust,
        'focus-ring-accent': exports.DYES.rust,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.deepRed,
        'queue-now-ink': exports.DYES.deepGreen,
        'queue-next-ink': exports.DYES.royalBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.spearmint,
        'acid-pale': exports.DYES.kiwiDeep,
        desktop: exports.DYES.papaya,
        'desktop-dither': exports.DYES.kiwi,
        accent: exports.DYES.rust,
    },
};
/** Burnt orange-brown windows, Cream words, gold links, neon orange plates, a deeper magma desktop. */
exports.MARMALADE_MAGMA_THEME = {
    id: 'marmalade-magma',
    family: MARMALADE,
    label: 'MAGMA',
    note: 'BURNT ORANGE WINDOWS, GOLD WORDS.',
    scheme: 'dark',
    tokens: {
        ink: exports.DYES.cream,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.gold,
        'ink-quiet': exports.DYES.amber,
        paper: exports.DYES.magma,
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        hardware: exports.DYES.black,
        ena: exports.DYES.black,
        'ena-deep': exports.DYES.black,
        sun: exports.DYES.neonOrange,
        pointed: exports.DYES.magmaGlow,
        'pointed-quiet': exports.DYES.magmaGlow,
        'sun-pale': exports.DYES.magma,
        ice: exports.DYES.magma,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.neonOrange,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.neonOrange,
        'focus-ring-accent': exports.DYES.neonGreen,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.neonGreen,
        'acid-pale': exports.DYES.magma,
        desktop: exports.DYES.magmaDeep,
        'desktop-dither': exports.DYES.magma,
        accent: exports.DYES.gold,
    },
};
/** Forest-green windows, mint-White words, Lime links, neon green plates, a deeper moss desktop. */
exports.MARMALADE_MOSS_THEME = {
    id: 'marmalade-moss',
    family: MARMALADE,
    label: 'MOSS',
    note: 'FOREST WINDOWS, LIME WORDS.',
    scheme: 'dark',
    tokens: {
        ink: exports.DYES.mintWhite,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.lime,
        'ink-quiet': exports.DYES.amber,
        paper: exports.DYES.moss,
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        hardware: exports.DYES.black,
        ena: exports.DYES.black,
        'ena-deep': exports.DYES.black,
        sun: exports.DYES.neonGreen,
        pointed: exports.DYES.mossGlow,
        'pointed-quiet': exports.DYES.mossGlow,
        'sun-pale': exports.DYES.moss,
        ice: exports.DYES.moss,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.kumquat,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.kumquat,
        'focus-ring-accent': exports.DYES.lime,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.lime,
        'acid-pale': exports.DYES.moss,
        desktop: exports.DYES.mossDeep,
        'desktop-dither': exports.DYES.moss,
        accent: exports.DYES.lime,
    },
};
/** OVERDRIVE, a template of the MARMALADE swatch (SPEC-themes-marmalade.md). Every pair a reader reads clears 4.5:1. */
const OVERDRIVE = { label: 'OVERDRIVE', note: 'SLEEK BLACK WINDOWS, NEON WORDS.' };
/** Warm near-black windows, Cream words, neon orange links and plates, a near-flat desktop. */
exports.OVERDRIVE_EMBER_THEME = {
    id: 'overdrive-ember',
    family: OVERDRIVE,
    label: 'EMBER',
    note: 'NEON ORANGE ON BLACK.',
    scheme: 'dark',
    tokens: {
        ink: exports.DYES.cream,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.neonOrange,
        'ink-quiet': exports.DYES.amber,
        paper: exports.DYES.emberBlack,
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        hardware: exports.DYES.black,
        ena: exports.DYES.burntOrange,
        'ena-deep': exports.DYES.black,
        sun: exports.DYES.neonOrange,
        pointed: exports.DYES.emberGlow,
        'pointed-quiet': exports.DYES.emberGlow,
        'sun-pale': exports.DYES.emberBlack,
        ice: exports.DYES.emberBlack,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.neonOrange,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.neonOrange,
        'focus-ring-accent': exports.DYES.neonGreen,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.neonGreen,
        'acid-pale': exports.DYES.emberBlack,
        desktop: exports.DYES.emberDesk,
        'desktop-dither': exports.DYES.emberDither,
        accent: exports.DYES.neonOrange,
    },
};
/** Green near-black windows, mint-White words, neon green links and plates, kumquat captions. */
exports.OVERDRIVE_VOLT_THEME = {
    id: 'overdrive-volt',
    family: OVERDRIVE,
    label: 'VOLT',
    note: 'NEON GREEN ON BLACK.',
    scheme: 'dark',
    tokens: {
        ink: exports.DYES.mintWhite,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.neonGreen,
        'ink-quiet': exports.DYES.kumquat,
        paper: exports.DYES.voltBlack,
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        hardware: exports.DYES.black,
        ena: exports.DYES.leaf,
        'ena-deep': exports.DYES.black,
        sun: exports.DYES.neonGreen,
        pointed: exports.DYES.voltGlow,
        'pointed-quiet': exports.DYES.voltGlow,
        'sun-pale': exports.DYES.voltBlack,
        ice: exports.DYES.voltBlack,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.kumquat,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.kumquat,
        'focus-ring-accent': exports.DYES.neonGreen,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.neonGreen,
        'acid-pale': exports.DYES.voltBlack,
        desktop: exports.DYES.voltDesk,
        'desktop-dither': exports.DYES.voltDither,
        accent: exports.DYES.neonGreen,
    },
};
/** Blue near-black windows, lilac-White words, cyan links, neon orange plates. */
exports.OVERDRIVE_BLAZE_THEME = {
    id: 'overdrive-blaze',
    family: OVERDRIVE,
    label: 'BLAZE',
    note: 'CYAN AND ORANGE ON BLACK.',
    scheme: 'dark',
    tokens: {
        ink: exports.DYES.lilacWhite,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.cyan,
        'ink-quiet': exports.DYES.kumquat,
        paper: exports.DYES.blazeBlack,
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        hardware: exports.DYES.black,
        ena: exports.DYES.burntOrange,
        'ena-deep': exports.DYES.black,
        sun: exports.DYES.neonOrange,
        pointed: exports.DYES.blazeGlow,
        'pointed-quiet': exports.DYES.blazeGlow,
        'sun-pale': exports.DYES.blazeBlack,
        ice: exports.DYES.blazeBlack,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.neonOrange,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.neonOrange,
        'focus-ring-accent': exports.DYES.neonGreen,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.neonGreen,
        'acid-pale': exports.DYES.blazeBlack,
        desktop: exports.DYES.blazeBlack,
        'desktop-dither': exports.DYES.blazeDither,
        accent: exports.DYES.cyan,
    },
};
/** Green near-black windows, mint-White words, magenta links, neon green plates and captions. */
exports.OVERDRIVE_GLITCH_THEME = {
    id: 'overdrive-glitch',
    family: OVERDRIVE,
    label: 'GLITCH',
    note: 'MAGENTA AND GREEN ON BLACK.',
    scheme: 'dark',
    tokens: {
        ink: exports.DYES.mintWhite,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.magenta,
        'ink-quiet': exports.DYES.neonGreen,
        paper: exports.DYES.voltBlack,
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        hardware: exports.DYES.black,
        ena: exports.DYES.leaf,
        'ena-deep': exports.DYES.black,
        sun: exports.DYES.neonGreen,
        pointed: exports.DYES.glitchGlow,
        'pointed-quiet': exports.DYES.glitchGlow,
        'sun-pale': exports.DYES.voltBlack,
        ice: exports.DYES.voltBlack,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.magenta,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.magenta,
        'focus-ring-accent': exports.DYES.neonGreen,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.neonGreen,
        'acid-pale': exports.DYES.voltBlack,
        desktop: exports.DYES.voltBlack,
        'desktop-dither': exports.DYES.voltDesk,
        accent: exports.DYES.magenta,
    },
};
/** TIGERBREAD, a template of the MARMALADE swatch (SPEC-themes-marmalade.md). Every pair a reader reads clears 4.5:1. */
const TIGERBREAD = { label: 'TIGERBREAD', note: 'CRUMB, CRUST AND CHAR.' };
/** Cream crumb windows, crust-brown words and links, golden plates, the crust desktop with its crackle. */
exports.TIGERBREAD_CRUMB_THEME = {
    id: 'tigerbread-crumb',
    family: TIGERBREAD,
    label: 'CRUMB',
    note: 'CREAM CRUMB ON CRACKLED CRUST.',
    scheme: 'light',
    tile: 'crackle',
    tokens: {
        ink: exports.DYES.crustInk,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.crust,
        'ink-quiet': exports.DYES.crumbQuiet,
        paper: exports.DYES.crumb,
        chrome: exports.DYES.crustShadow,
        'chrome-dark': exports.DYES.crumbDeep,
        hardware: exports.DYES.black,
        ena: exports.DYES.toast,
        'ena-deep': exports.DYES.nigrosine,
        sun: exports.DYES.golden,
        pointed: exports.DYES.butter,
        'pointed-quiet': exports.DYES.white,
        'sun-pale': exports.DYES.crumbDeep,
        ice: exports.DYES.crumbDeep,
        'ice-pale': exports.DYES.crumbDeep,
        bubble: exports.DYES.crustOrange,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.crust,
        'focus-ring-accent': exports.DYES.crust,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.deepRed,
        'queue-now-ink': exports.DYES.deepGreen,
        'queue-next-ink': exports.DYES.royalBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.wheat,
        'acid-pale': exports.DYES.crumbDeep,
        desktop: exports.DYES.crustDesk,
        'desktop-dither': exports.DYES.crackle,
        accent: exports.DYES.crust,
    },
};
/** Toasted-brown windows, Crumb words, gold links, golden plates, on the crackled crust. */
exports.TIGERBREAD_TOASTED_THEME = {
    id: 'tigerbread-toasted',
    family: TIGERBREAD,
    label: 'TOASTED',
    note: 'TOASTED WINDOWS ON THE CRUST.',
    scheme: 'dark',
    tile: 'crackle',
    tokens: {
        ink: exports.DYES.crumb,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.gold,
        'ink-quiet': exports.DYES.toastedPale,
        paper: exports.DYES.toasted,
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        hardware: exports.DYES.black,
        ena: exports.DYES.black,
        'ena-deep': exports.DYES.black,
        sun: exports.DYES.golden,
        pointed: exports.DYES.toastedGlow,
        'pointed-quiet': exports.DYES.crustInk,
        'sun-pale': exports.DYES.toasted,
        ice: exports.DYES.toasted,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.crustOrange,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.crustOrange,
        'focus-ring-accent': exports.DYES.wheat,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.wheat,
        'acid-pale': exports.DYES.toasted,
        desktop: exports.DYES.crustDesk,
        'desktop-dither': exports.DYES.crackle,
        accent: exports.DYES.gold,
    },
};
/** Charcoal windows (EMBER's black), Crumb words, neon orange links, gold captions, a near-flat charcoal desktop. */
exports.TIGERBREAD_CHARRED_THEME = {
    id: 'tigerbread-charred',
    family: TIGERBREAD,
    label: 'CHARRED',
    note: 'CHARCOAL AND GLOWING CRUST.',
    scheme: 'dark',
    tokens: {
        ink: exports.DYES.crumb,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.neonOrange,
        'ink-quiet': exports.DYES.gold,
        paper: exports.DYES.emberBlack,
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        hardware: exports.DYES.black,
        ena: exports.DYES.burntOrange,
        'ena-deep': exports.DYES.black,
        sun: exports.DYES.neonOrange,
        pointed: exports.DYES.emberGlow,
        'pointed-quiet': exports.DYES.emberGlow,
        'sun-pale': exports.DYES.emberBlack,
        ice: exports.DYES.emberBlack,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.neonOrange,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.neonOrange,
        'focus-ring-accent': exports.DYES.gold,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.gold,
        'acid-pale': exports.DYES.emberBlack,
        desktop: exports.DYES.charcoalDesk,
        'desktop-dither': exports.DYES.emberBlack,
        accent: exports.DYES.neonOrange,
    },
};
/** Clementine windows, Black words, dark leaf links, lime-leaf plates, a leaf-green desktop dithered in clementine. */
exports.CLEMENTINE_THEME = {
    id: 'clementine',
    label: 'CLEMENTINE',
    note: 'ORANGE WINDOWS, LEAF GREEN.',
    scheme: 'light',
    tokens: {
        ink: exports.DYES.black,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.leafDark,
        'ink-quiet': exports.DYES.crustInk,
        paper: exports.DYES.clementine,
        chrome: exports.DYES.nigrosine,
        'chrome-dark': exports.DYES.clementineLight,
        hardware: exports.DYES.black,
        ena: exports.DYES.leafGreen,
        'ena-deep': exports.DYES.nigrosine,
        sun: exports.DYES.limeLeaf,
        pointed: exports.DYES.pith,
        'pointed-quiet': exports.DYES.pithWhite,
        'sun-pale': exports.DYES.clementineLight,
        ice: exports.DYES.clementineLight,
        'ice-pale': exports.DYES.clementineLight,
        bubble: exports.DYES.pithWhite,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.leafDark,
        'focus-ring-accent': exports.DYES.leafDark,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.deepRed,
        'queue-now-ink': exports.DYES.deepGreen,
        'queue-next-ink': exports.DYES.royalBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.limeLeaf,
        'acid-pale': exports.DYES.clementineLight,
        desktop: exports.DYES.leafGreen,
        'desktop-dither': exports.DYES.clementine,
        accent: exports.DYES.leafDark,
    },
};
/** SIGNAL / BROADCAST: pale-green words on a green-black receiver, amber captions, cyan links, neon-green plates, scanlines over everything. */
exports.SIGNAL_THEME = {
    id: 'signal',
    label: 'SIGNAL',
    note: 'BROADCAST GREEN ON BLACK, WITH SCANLINES.',
    scheme: 'dark',
    tokens: {
        ink: exports.DYES.signalInk,
        'ink-plate': exports.DYES.black,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.cyan,
        'ink-quiet': exports.DYES.amber,
        paper: exports.DYES.voltBlack,
        chrome: exports.DYES.black,
        'chrome-dark': exports.DYES.black,
        hardware: exports.DYES.black,
        ena: exports.DYES.leaf,
        'ena-deep': exports.DYES.black,
        sun: exports.DYES.neonGreen,
        pointed: exports.DYES.voltGlow,
        'pointed-quiet': exports.DYES.voltGlow,
        'sun-pale': exports.DYES.voltBlack,
        ice: exports.DYES.voltBlack,
        'ice-pale': exports.DYES.black,
        bubble: exports.DYES.amber,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.amber,
        'focus-ring-accent': exports.DYES.neonGreen,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.neonGreen,
        'queue-next-ink': exports.DYES.cyan,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.neonGreen,
        'acid-pale': exports.DYES.voltBlack,
        desktop: exports.DYES.signalGround,
        'desktop-dither': exports.DYES.voltBlack,
        accent: exports.DYES.neonGreen,
    },
};
/**
 * EDITORIAL / INDEX: a printed catalogue. Warm off-white paper, near-black ink, one deep red for every key, link and title, and
 * thin rules (`globals.css`); no scanlines, no glow. The plates are pale straw with near-black words, so the red stays the one accent.
 */
exports.EDITORIAL_THEME = {
    id: 'editorial',
    label: 'EDITORIAL',
    note: 'INK AND DEEP RED ON PAPER.',
    scheme: 'light',
    tokens: {
        ink: exports.DYES.editorialInk,
        'ink-plate': exports.DYES.editorialInk,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.editorialRed,
        'ink-quiet': exports.DYES.editorialQuiet,
        paper: exports.DYES.editorialPaper,
        chrome: exports.DYES.editorialInk,
        'chrome-dark': exports.DYES.editorialShade,
        hardware: exports.DYES.editorialInk,
        ena: exports.DYES.editorialRed,
        'ena-deep': exports.DYES.editorialInk,
        sun: exports.DYES.editorialBuff,
        pointed: exports.DYES.editorialRow,
        'pointed-quiet': exports.DYES.editorialRow,
        'sun-pale': exports.DYES.editorialSheet,
        ice: exports.DYES.editorialSheet,
        'ice-pale': exports.DYES.editorialShade,
        bubble: exports.DYES.editorialCoral,
        'bubble-pale': exports.DYES.editorialRed,
        'focus-ring': exports.DYES.editorialRed,
        'focus-ring-accent': exports.DYES.editorialRed,
        barred: exports.DYES.editorialRed,
        'queue-played-ink': exports.DYES.deepRed,
        'queue-now-ink': exports.DYES.deepGreen,
        'queue-next-ink': exports.DYES.royalBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.editorialStraw,
        'acid-pale': exports.DYES.editorialSheet,
        desktop: exports.DYES.editorialDesk,
        'desktop-dither': exports.DYES.editorialDeskDot,
        accent: exports.DYES.editorialRed,
    },
};
/**
 * ARCHIVE / OBSERVATORY: an observatory's record room at night. Deep blue-black paper, pale ink, gold for every key and title, cool
 * blue for what is quiet and for the keyboard's ring. Its rules and MEDIA's card frames are thin and blue (`globals.css`);
 * nothing glows and nothing is drawn. `acid` is the pale ink, not gold: a gold key turns to it under the pointer.
 */
exports.OBSERVATORY_THEME = {
    id: 'observatory',
    label: 'OBSERVATORY',
    note: 'PALE INK AND GOLD ON MIDNIGHT BLUE.',
    scheme: 'dark',
    tokens: {
        ink: exports.DYES.moonInk,
        'ink-plate': exports.DYES.observatoryDesk,
        'ink-bar': exports.DYES.white,
        'accent-ink': exports.DYES.gold,
        'ink-quiet': exports.DYES.observatoryQuiet,
        paper: exports.DYES.observatoryPaper,
        chrome: exports.DYES.observatoryDesk,
        'chrome-dark': exports.DYES.observatoryPanel,
        hardware: exports.DYES.observatoryDesk,
        ena: exports.DYES.observatoryBar,
        'ena-deep': exports.DYES.observatoryDesk,
        sun: exports.DYES.gold,
        pointed: exports.DYES.observatoryPointed,
        'pointed-quiet': exports.DYES.observatoryPointed,
        'sun-pale': exports.DYES.observatoryPaper,
        ice: exports.DYES.observatoryPaper,
        'ice-pale': exports.DYES.observatoryPanel,
        bubble: exports.DYES.observatoryQuiet,
        'bubble-pale': exports.DYES.rose,
        'focus-ring': exports.DYES.observatoryQuiet,
        'focus-ring-accent': exports.DYES.moonInk,
        barred: exports.DYES.rose,
        'queue-played-ink': exports.DYES.lightRed,
        'queue-now-ink': exports.DYES.emerald,
        'queue-next-ink': exports.DYES.lightBlue,
        'cover-card': exports.DYES.ash,
        'cover-card-title': exports.DYES.flavine,
        'cover-card-ink': exports.DYES.candy,
        ...READER_TOKENS,
        acid: exports.DYES.moonInk,
        'acid-pale': exports.DYES.observatoryPanel,
        desktop: exports.DYES.observatoryDesk,
        'desktop-dither': exports.DYES.observatoryPanel,
        accent: exports.DYES.gold,
    },
};
/**
 * The theme a visitor who never chose one gets: OBSERVATORY since 2026-12-25 (Luke, 2026-12-25: "make my accounts 'sweden' site preferances the default now"). No key moved
 * this time, so a theme somebody picked stays theirs. It was TIGERBREAD CRUMB from 2026-12-01 (R1201-34; Luke, of his own settings: "identify
 * these preferances and default them for all users", then "The look only" and "Everyone once"). It was the dark one (NIGROSINE)
 * from 2026-10-22 (SPEC-readability.md).
 *
 * The ids stay `default` and `dark` because they are what browsers have stored. The reset that puts everyone on this once is
 * the storage key's `.v3` (`./theme-slot.ts`). `app/theme/tokens.css`'s `@theme` block holds this theme's values (generated by
 * `npm run tokens -- --write`), so the first paint is already right.
 */
exports.FALLBACK_THEME = exports.OBSERVATORY_THEME;
/** The picker's order: the fallback first, so the list opens on what the site opens in. */
exports.THEMES = [
    exports.OBSERVATORY_THEME,
    exports.TIGERBREAD_CRUMB_THEME,
    exports.TIGERBREAD_TOASTED_THEME,
    exports.TIGERBREAD_CHARRED_THEME,
    exports.DARK_THEME,
    exports.DEFAULT_THEME,
    exports.SHERBET_PINK_THEME,
    exports.SHERBET_NIGHT_THEME,
    exports.SHERBET_MINT_THEME,
    exports.MARMALADE_PEACH_THEME,
    exports.MARMALADE_PISTACHIO_THEME,
    exports.MARMALADE_NECTARINE_THEME,
    exports.MARMALADE_KIWI_THEME,
    exports.MARMALADE_MAGMA_THEME,
    exports.MARMALADE_MOSS_THEME,
    exports.OVERDRIVE_EMBER_THEME,
    exports.OVERDRIVE_VOLT_THEME,
    exports.OVERDRIVE_BLAZE_THEME,
    exports.OVERDRIVE_GLITCH_THEME,
    exports.CLEMENTINE_THEME,
    exports.SIGNAL_THEME,
    exports.EDITORIAL_THEME,
];
function themeById(id) {
    return exports.THEMES.find((theme) => theme.id === id) ?? exports.FALLBACK_THEME;
}
/** The token names, so the applier and the check walk the same list. */
exports.THEME_TOKEN_NAMES = Object.keys(exports.DEFAULT_THEME.tokens);
