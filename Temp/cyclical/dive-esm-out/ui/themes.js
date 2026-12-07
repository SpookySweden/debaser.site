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
/**
 * The nine dyes of the "Dyacid Dyes" swatch (docs/design.md), each named once.
 *
 * A theme below says which dye plays which part; it never writes a hex of its own. So changing a dye here
 * changes it in every part it plays, in both themes, and in the stylesheet's copy (`app/theme/tokens.css`,
 * rewritten by `npm run tokens -- --write`). A tenth colour starts here too, and `Temp/check-themes.cjs`
 * holds every theme to this list.
 */
export const DYES = {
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
};
/**
 * A template with options: one row in the picker, and once it is on, its options listed under it.
 * Each option is still a whole theme with its own id, so storing, booting and applying one is the same
 * as for a template with no options.
 */
/** The reader's papers and highlight colours: the same in every theme (see `ThemeTokens`). */
const READER_TOKENS = {
    'reader-light-paper': DYES.vellum,
    'reader-light-ink': DYES.nigrosine,
    'reader-dark-paper': DYES.nigrosine,
    'reader-dark-ink': DYES.moonInk,
    'reader-sepia-paper': DYES.sepiaPaper,
    'reader-sepia-ink': DYES.sepiaInk,
    'mark-yellow': DYES.daffodil,
    'mark-pink': DYES.brilliantPink,
    'mark-green': DYES.emerald,
    'mark-blue': DYES.lightBlue,
    'mark-red': DYES.lightRed,
};
/**
 * The bright theme: Flavine windows on the pink desktop. It was the site's only look until the
 * readability pass made the dark theme the fallback; its id stays `default` so a reader who picked it
 * keeps it.
 */
export const DEFAULT_THEME = {
    id: 'default',
    label: 'DEBASER',
    note: 'FLAVINE WINDOWS ON PINK.',
    scheme: 'light',
    tokens: {
        ink: DYES.black,
        // On the default theme the two inks are the same colour. They are still separate tokens, because
        // a theme that needs them to differ must not have to invent one - see `DARK_THEME`.
        'ink-plate': DYES.black,
        // White, and White again: on the default theme the bar ink and the field ink coincide, exactly as
        // `ink` and `ink-plate` do. The tokens are not merged for the same reason - the dark theme needs
        // them apart, and a bar is a bar in either theme.
        'ink-bar': DYES.white,
        // Royal Blue, the same hex `ena` carries: the two inks below are the *brand* ink and the *quiet*
        // ink, and neither is allowed to be a surface's value. Both are the default theme's existing
        // colours, so a reader who never picks a theme sees exactly what they saw before.
        'accent-ink': DYES.royalBlue,
        'ink-quiet': DYES.nigrosine,
        paper: DYES.white,
        chrome: DYES.nigrosine,
        'chrome-dark': DYES.flavine,
        // Black, and the same Black the default theme has always drawn its panels in - so this token moves
        // nothing here. It exists for the dark theme, where `ink` becomes White and a panel that borrowed it
        // would be a pale screen with Daffodil readouts on it.
        hardware: DYES.black,
        ena: DYES.royalBlue,
        'ena-deep': DYES.nigrosine,
        sun: DYES.daffodil,
        // The pointed-at row is the plate's Daffodil here, exactly the `hover:bg-sun` it used to be.
        pointed: DYES.daffodil,
        'pointed-quiet': DYES.daffodil,
        'sun-pale': DYES.flavine,
        ice: DYES.flavine,
        'ice-pale': DYES.flavine,
        bubble: DYES.brilliantPink,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.brilliantPink,
        'focus-ring-accent': DYES.royalBlue,
        barred: DYES.rose,
        'queue-played-ink': DYES.deepRed,
        'queue-now-ink': DYES.deepGreen,
        'queue-next-ink': DYES.royalBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.emerald,
        'acid-pale': DYES.flavine,
        // The desktop as it has always been: Brilliant Pink with Nigrosine dithered through it. These two
        // are what `globals.css` used to hold as literals, so the default theme is pixel-identical.
        desktop: DYES.brilliantPink,
        'desktop-dither': DYES.nigrosine,
        // Royal Blue, which is what the three native controls on this site asked for before it was a token.
        accent: DYES.royalBlue,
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
export const DARK_THEME = {
    id: 'dark',
    label: 'NIGROSINE',
    // The default until 2026-12-01 (R1201-34: TIGERBREAD CRUMB since), so its tip no longer says so.
    note: 'DARK WINDOWS.',
    scheme: 'dark',
    tokens: {
        // White prose on the Nigrosine field: 17.83:1.
        ink: DYES.white,
        // Black on Daffodil (17.72:1), Emerald (9.35:1) and Rose (4.47:1) - the plates do not change, so
        // neither does the ink that reads on them.
        'ink-plate': DYES.black,
        // White as well, and it is not `paper` wearing another name: a bar is Royal Blue, Rose or Nigrosine
        // and none of those moves with the theme, so the ink on them must not either. This is the token that
        // makes a title bar, a chip and a forum row readable in both themes at once.
        'ink-bar': DYES.white,
        // Daffodil, and it is the dye this theme has to reach for: Royal Blue ink on this field is 1.91:1
        // (that is the fault this token was added for) and no blue in the palette is light enough to read
        // on Nigrosine. Daffodil is 15.04:1 here and 17.71:1 on a hardware panel, so a timestamp or a
        // "debaser.site" byline is legible wherever the field puts it.
        'accent-ink': DYES.daffodil,
        // Flavine, 16.08:1. Not White, because White is the field ink and a caption that is exactly the
        // prose colour is not a caption - and not a dark tone either, because a dark caption on a dark
        // field is the pair this token exists to stop.
        'ink-quiet': DYES.flavine,
        // The field prose is read on. Nigrosine, not Black: Black is the bevel, and a site with no grey
        // needs the two darks to stay distinct or every edge disappears.
        paper: DYES.nigrosine,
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
        chrome: DYES.black,
        'chrome-dark': DYES.black,
        // Black here too, and this is the token the dark theme actually needed: a readout printed on Black
        // keeps its inks - Emerald 11.90:1, Daffodil 19.56:1, Pure White 21:1 - so the player screens, the
        // scrims and the reverse-video chips look the same in this theme as in the other one. On this field
        // Nigrosine is a whisper away (1.28:1), so a panel drawn in `ena-deep` would read as a hole rather
        // than as an inset screen; Black is the surface that still reads as *drawn on*.
        hardware: DYES.black,
        ena: DYES.royalBlue,
        'ena-deep': DYES.black,
        // Daffodil and Flavine keep their jobs, but the *fields* they were used for go dark.
        sun: DYES.daffodil,
        // Royal Blue: the field's own inks read on it (White 9.34:1, Daffodil 7.87:1), where on Daffodil they
        // were 1.19:1 and 1:1. The cost, accepted: an Emerald or Brilliant Pink name - the GLOW row - is
        // 4.15:1 / 2.56:1 while its row is pointed at.
        pointed: DYES.royalBlue,
        // A read post rests on Black here (`chrome-dark`), so it lights up the same Royal Blue as any row.
        'pointed-quiet': DYES.royalBlue,
        'sun-pale': DYES.nigrosine,
        ice: DYES.nigrosine,
        'ice-pale': DYES.black,
        bubble: DYES.brilliantPink,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.brilliantPink,
        'focus-ring-accent': DYES.emerald,
        barred: DYES.rose,
        'queue-played-ink': DYES.lightRed,
        'queue-now-ink': DYES.emerald,
        'queue-next-ink': DYES.lightBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.emerald,
        'acid-pale': DYES.nigrosine,
        // The night desktop: the tile's fill is the field's own Nigrosine and its dither is Black, so the
        // largest surface on the site is the darkest thing on it and the texture is a black-on-nigrosine
        // whisper rather than a colour. It cannot be Black with a Nigrosine dither: the dither is what the
        // eye reads as texture, and Black under Nigrosine squares is 1.28:1 - a tile that reads as flat.
        desktop: DYES.nigrosine,
        'desktop-dither': DYES.black,
        // Daffodil, because Royal Blue is 1.91:1 against the field this theme sets and a checkbox nobody can
        // see is a checkbox that is not there. 15.04:1, and it is the dye every plate already wears.
        accent: DYES.daffodil,
    },
};
/**
 * SHERBET, the third template: the coolors swatch in `DYES`, in three options that each give its colours
 * different jobs. The pairs a reader reads were measured against the 4.5:1 floor (`npm run contrast`).
 */
const SHERBET = { label: 'SHERBET', note: 'PASTEL PINKS, MINT, ORCHID AND LIME.' };
/** Pink windows, Black words, Royal Blue links (5.85:1), coral plates, an Orchid desktop dithered in Carnation. */
export const SHERBET_PINK_THEME = {
    id: 'sherbet-pink',
    family: SHERBET,
    label: 'PINK',
    note: 'PINK WINDOWS ON ORCHID.',
    scheme: 'light',
    tokens: {
        ink: DYES.black,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        // Not Orchid: Orchid on Candy is 2.99:1. Royal Blue is 5.85:1 on the window, 4.96:1 on a panel.
        'accent-ink': DYES.royalBlue,
        'ink-quiet': DYES.nigrosine,
        paper: DYES.candy,
        chrome: DYES.nigrosine,
        'chrome-dark': DYES.carnation,
        hardware: DYES.black,
        // Orchid under White words, 4.77:1.
        ena: DYES.orchid,
        'ena-deep': DYES.nigrosine,
        sun: DYES.coral,
        // Salmon carries the field inks: Black 10.60:1, Royal Blue 4.71:1.
        pointed: DYES.salmon,
        'pointed-quiet': DYES.white,
        'sun-pale': DYES.carnation,
        ice: DYES.carnation,
        'ice-pale': DYES.carnation,
        bubble: DYES.mint,
        'bubble-pale': DYES.orchid,
        'focus-ring': DYES.royalBlue,
        'focus-ring-accent': DYES.royalBlue,
        barred: DYES.rose,
        'queue-played-ink': DYES.deepRed,
        'queue-now-ink': DYES.deepGreen,
        'queue-next-ink': DYES.royalBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.lime,
        'acid-pale': DYES.carnation,
        desktop: DYES.orchid,
        'desktop-dither': DYES.carnation,
        accent: DYES.royalBlue,
    },
};
/** Nigrosine windows, Candy words, lime links (15.07:1), mint plates, an Orchid desktop dithered in coral. */
export const SHERBET_NIGHT_THEME = {
    id: 'sherbet-night',
    family: SHERBET,
    label: 'NIGHT',
    note: 'DARK WINDOWS, PASTEL WORDS.',
    scheme: 'dark',
    tokens: {
        ink: DYES.candy,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.lime,
        'ink-quiet': DYES.mint,
        paper: DYES.nigrosine,
        chrome: DYES.black,
        'chrome-dark': DYES.black,
        hardware: DYES.black,
        ena: DYES.orchid,
        'ena-deep': DYES.black,
        sun: DYES.mint,
        // Royal Blue, as in NIGROSINE: Candy 5.85:1, lime 7.89:1, mint 5.51:1 on it.
        pointed: DYES.royalBlue,
        'pointed-quiet': DYES.royalBlue,
        'sun-pale': DYES.nigrosine,
        ice: DYES.nigrosine,
        'ice-pale': DYES.black,
        bubble: DYES.coral,
        'bubble-pale': DYES.orchid,
        'focus-ring': DYES.coral,
        'focus-ring-accent': DYES.lime,
        barred: DYES.rose,
        'queue-played-ink': DYES.lightRed,
        'queue-now-ink': DYES.emerald,
        'queue-next-ink': DYES.lightBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.lime,
        'acid-pale': DYES.nigrosine,
        desktop: DYES.orchid,
        'desktop-dither': DYES.coral,
        accent: DYES.lime,
    },
};
/** Mint windows, Black words, Royal Blue links (5.51:1), salmon plates, a tangerine desktop dithered in Candy. */
export const SHERBET_MINT_THEME = {
    id: 'sherbet-mint',
    family: SHERBET,
    label: 'MINT',
    note: 'MINT WINDOWS ON TANGERINE.',
    scheme: 'light',
    tokens: {
        ink: DYES.black,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.royalBlue,
        'ink-quiet': DYES.nigrosine,
        paper: DYES.mint,
        chrome: DYES.nigrosine,
        'chrome-dark': DYES.lime,
        hardware: DYES.black,
        ena: DYES.orchid,
        'ena-deep': DYES.nigrosine,
        sun: DYES.salmon,
        // Candy carries the field inks: Black 13.17:1, Royal Blue 5.85:1.
        pointed: DYES.candy,
        'pointed-quiet': DYES.white,
        'sun-pale': DYES.lime,
        ice: DYES.lime,
        'ice-pale': DYES.lime,
        bubble: DYES.tangerine,
        'bubble-pale': DYES.orchid,
        'focus-ring': DYES.royalBlue,
        'focus-ring-accent': DYES.royalBlue,
        barred: DYES.rose,
        'queue-played-ink': DYES.deepRed,
        'queue-now-ink': DYES.deepGreen,
        'queue-next-ink': DYES.royalBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.lime,
        'acid-pale': DYES.lime,
        desktop: DYES.tangerine,
        'desktop-dither': DYES.candy,
        accent: DYES.royalBlue,
    },
};
/** MARMALADE, a template of the MARMALADE swatch (SPEC-themes-marmalade.md). Every pair a reader reads clears 4.5:1. */
const MARMALADE = { label: 'MARMALADE', note: 'PASTEL PEACH AND PISTACHIO, TWO RICH DARKS.' };
/** Peach windows, Black words, Forest links, apricot plates, a sage desktop dithered in peach. */
export const MARMALADE_PEACH_THEME = {
    id: 'marmalade-peach',
    family: MARMALADE,
    label: 'PEACH',
    note: 'PEACH WINDOWS ON MINT.',
    scheme: 'light',
    tokens: {
        ink: DYES.black,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.forest,
        'ink-quiet': DYES.nigrosine,
        paper: DYES.peach,
        chrome: DYES.nigrosine,
        'chrome-dark': DYES.nectar,
        hardware: DYES.black,
        ena: DYES.burntOrange,
        'ena-deep': DYES.nigrosine,
        sun: DYES.apricot,
        pointed: DYES.honeydew,
        'pointed-quiet': DYES.white,
        'sun-pale': DYES.nectar,
        ice: DYES.nectar,
        'ice-pale': DYES.nectar,
        bubble: DYES.apricot,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.forest,
        'focus-ring-accent': DYES.forest,
        barred: DYES.rose,
        'queue-played-ink': DYES.deepRed,
        'queue-now-ink': DYES.deepGreen,
        'queue-next-ink': DYES.royalBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.spearmint,
        'acid-pale': DYES.nectar,
        desktop: DYES.sage,
        'desktop-dither': DYES.peach,
        accent: DYES.forest,
    },
};
/** Pistachio windows, Black words, Rust links, apricot plates, an apricot desktop dithered in pistachio. */
export const MARMALADE_PISTACHIO_THEME = {
    id: 'marmalade-pistachio',
    family: MARMALADE,
    label: 'PISTACHIO',
    note: 'PISTACHIO WINDOWS ON APRICOT.',
    scheme: 'light',
    tokens: {
        ink: DYES.black,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.rust,
        'ink-quiet': DYES.nigrosine,
        paper: DYES.pistachio,
        chrome: DYES.nigrosine,
        'chrome-dark': DYES.pistachioDeep,
        hardware: DYES.black,
        ena: DYES.leaf,
        'ena-deep': DYES.nigrosine,
        sun: DYES.apricot,
        pointed: DYES.peach,
        'pointed-quiet': DYES.white,
        'sun-pale': DYES.pistachioDeep,
        ice: DYES.pistachioDeep,
        'ice-pale': DYES.pistachioDeep,
        bubble: DYES.apricot,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.rust,
        'focus-ring-accent': DYES.rust,
        barred: DYES.rose,
        'queue-played-ink': DYES.deepRed,
        'queue-now-ink': DYES.deepGreen,
        'queue-next-ink': DYES.royalBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.spearmint,
        'acid-pale': DYES.pistachioDeep,
        desktop: DYES.apricot,
        'desktop-dither': DYES.pistachio,
        accent: DYES.rust,
    },
};
/** PEACH made stronger: nectarine windows, Forest links, papaya plates, a fern desktop. */
export const MARMALADE_NECTARINE_THEME = {
    id: 'marmalade-nectarine',
    family: MARMALADE,
    label: 'NECTARINE',
    note: 'STRONG PEACH ON FERN.',
    scheme: 'light',
    tokens: {
        ink: DYES.black,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.forest,
        'ink-quiet': DYES.nigrosine,
        paper: DYES.nectarine,
        chrome: DYES.nigrosine,
        'chrome-dark': DYES.nectarineDeep,
        hardware: DYES.black,
        ena: DYES.burntOrange,
        'ena-deep': DYES.nigrosine,
        sun: DYES.papaya,
        pointed: DYES.greengage,
        'pointed-quiet': DYES.white,
        'sun-pale': DYES.nectarineDeep,
        ice: DYES.nectarineDeep,
        'ice-pale': DYES.nectarineDeep,
        bubble: DYES.papaya,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.forest,
        'focus-ring-accent': DYES.forest,
        barred: DYES.rose,
        'queue-played-ink': DYES.deepRed,
        'queue-now-ink': DYES.deepGreen,
        'queue-next-ink': DYES.royalBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.spearmint,
        'acid-pale': DYES.nectarineDeep,
        desktop: DYES.fern,
        'desktop-dither': DYES.nectarine,
        accent: DYES.forest,
    },
};
/** PISTACHIO made stronger: kiwi windows, Rust links, papaya plates, a papaya desktop. */
export const MARMALADE_KIWI_THEME = {
    id: 'marmalade-kiwi',
    family: MARMALADE,
    label: 'KIWI',
    note: 'STRONG GREEN ON PAPAYA.',
    scheme: 'light',
    tokens: {
        ink: DYES.black,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.rust,
        'ink-quiet': DYES.nigrosine,
        paper: DYES.kiwi,
        chrome: DYES.nigrosine,
        'chrome-dark': DYES.kiwiDeep,
        hardware: DYES.black,
        ena: DYES.leaf,
        'ena-deep': DYES.nigrosine,
        sun: DYES.papaya,
        pointed: DYES.nectarine,
        'pointed-quiet': DYES.white,
        'sun-pale': DYES.kiwiDeep,
        ice: DYES.kiwiDeep,
        'ice-pale': DYES.kiwiDeep,
        bubble: DYES.papaya,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.rust,
        'focus-ring-accent': DYES.rust,
        barred: DYES.rose,
        'queue-played-ink': DYES.deepRed,
        'queue-now-ink': DYES.deepGreen,
        'queue-next-ink': DYES.royalBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.spearmint,
        'acid-pale': DYES.kiwiDeep,
        desktop: DYES.papaya,
        'desktop-dither': DYES.kiwi,
        accent: DYES.rust,
    },
};
/** Burnt orange-brown windows, Cream words, gold links, neon orange plates, a deeper magma desktop. */
export const MARMALADE_MAGMA_THEME = {
    id: 'marmalade-magma',
    family: MARMALADE,
    label: 'MAGMA',
    note: 'BURNT ORANGE WINDOWS, GOLD WORDS.',
    scheme: 'dark',
    tokens: {
        ink: DYES.cream,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.gold,
        'ink-quiet': DYES.amber,
        paper: DYES.magma,
        chrome: DYES.black,
        'chrome-dark': DYES.black,
        hardware: DYES.black,
        ena: DYES.black,
        'ena-deep': DYES.black,
        sun: DYES.neonOrange,
        pointed: DYES.magmaGlow,
        'pointed-quiet': DYES.magmaGlow,
        'sun-pale': DYES.magma,
        ice: DYES.magma,
        'ice-pale': DYES.black,
        bubble: DYES.neonOrange,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.neonOrange,
        'focus-ring-accent': DYES.neonGreen,
        barred: DYES.rose,
        'queue-played-ink': DYES.lightRed,
        'queue-now-ink': DYES.emerald,
        'queue-next-ink': DYES.lightBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.neonGreen,
        'acid-pale': DYES.magma,
        desktop: DYES.magmaDeep,
        'desktop-dither': DYES.magma,
        accent: DYES.gold,
    },
};
/** Forest-green windows, mint-White words, Lime links, neon green plates, a deeper moss desktop. */
export const MARMALADE_MOSS_THEME = {
    id: 'marmalade-moss',
    family: MARMALADE,
    label: 'MOSS',
    note: 'FOREST WINDOWS, LIME WORDS.',
    scheme: 'dark',
    tokens: {
        ink: DYES.mintWhite,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.lime,
        'ink-quiet': DYES.amber,
        paper: DYES.moss,
        chrome: DYES.black,
        'chrome-dark': DYES.black,
        hardware: DYES.black,
        ena: DYES.black,
        'ena-deep': DYES.black,
        sun: DYES.neonGreen,
        pointed: DYES.mossGlow,
        'pointed-quiet': DYES.mossGlow,
        'sun-pale': DYES.moss,
        ice: DYES.moss,
        'ice-pale': DYES.black,
        bubble: DYES.kumquat,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.kumquat,
        'focus-ring-accent': DYES.lime,
        barred: DYES.rose,
        'queue-played-ink': DYES.lightRed,
        'queue-now-ink': DYES.emerald,
        'queue-next-ink': DYES.lightBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.lime,
        'acid-pale': DYES.moss,
        desktop: DYES.mossDeep,
        'desktop-dither': DYES.moss,
        accent: DYES.lime,
    },
};
/** OVERDRIVE, a template of the MARMALADE swatch (SPEC-themes-marmalade.md). Every pair a reader reads clears 4.5:1. */
const OVERDRIVE = { label: 'OVERDRIVE', note: 'SLEEK BLACK WINDOWS, NEON WORDS.' };
/** Warm near-black windows, Cream words, neon orange links and plates, a near-flat desktop. */
export const OVERDRIVE_EMBER_THEME = {
    id: 'overdrive-ember',
    family: OVERDRIVE,
    label: 'EMBER',
    note: 'NEON ORANGE ON BLACK.',
    scheme: 'dark',
    tokens: {
        ink: DYES.cream,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.neonOrange,
        'ink-quiet': DYES.amber,
        paper: DYES.emberBlack,
        chrome: DYES.black,
        'chrome-dark': DYES.black,
        hardware: DYES.black,
        ena: DYES.burntOrange,
        'ena-deep': DYES.black,
        sun: DYES.neonOrange,
        pointed: DYES.emberGlow,
        'pointed-quiet': DYES.emberGlow,
        'sun-pale': DYES.emberBlack,
        ice: DYES.emberBlack,
        'ice-pale': DYES.black,
        bubble: DYES.neonOrange,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.neonOrange,
        'focus-ring-accent': DYES.neonGreen,
        barred: DYES.rose,
        'queue-played-ink': DYES.lightRed,
        'queue-now-ink': DYES.emerald,
        'queue-next-ink': DYES.lightBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.neonGreen,
        'acid-pale': DYES.emberBlack,
        desktop: DYES.emberDesk,
        'desktop-dither': DYES.emberDither,
        accent: DYES.neonOrange,
    },
};
/** Green near-black windows, mint-White words, neon green links and plates, kumquat captions. */
export const OVERDRIVE_VOLT_THEME = {
    id: 'overdrive-volt',
    family: OVERDRIVE,
    label: 'VOLT',
    note: 'NEON GREEN ON BLACK.',
    scheme: 'dark',
    tokens: {
        ink: DYES.mintWhite,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.neonGreen,
        'ink-quiet': DYES.kumquat,
        paper: DYES.voltBlack,
        chrome: DYES.black,
        'chrome-dark': DYES.black,
        hardware: DYES.black,
        ena: DYES.leaf,
        'ena-deep': DYES.black,
        sun: DYES.neonGreen,
        pointed: DYES.voltGlow,
        'pointed-quiet': DYES.voltGlow,
        'sun-pale': DYES.voltBlack,
        ice: DYES.voltBlack,
        'ice-pale': DYES.black,
        bubble: DYES.kumquat,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.kumquat,
        'focus-ring-accent': DYES.neonGreen,
        barred: DYES.rose,
        'queue-played-ink': DYES.lightRed,
        'queue-now-ink': DYES.emerald,
        'queue-next-ink': DYES.lightBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.neonGreen,
        'acid-pale': DYES.voltBlack,
        desktop: DYES.voltDesk,
        'desktop-dither': DYES.voltDither,
        accent: DYES.neonGreen,
    },
};
/** Blue near-black windows, lilac-White words, cyan links, neon orange plates. */
export const OVERDRIVE_BLAZE_THEME = {
    id: 'overdrive-blaze',
    family: OVERDRIVE,
    label: 'BLAZE',
    note: 'CYAN AND ORANGE ON BLACK.',
    scheme: 'dark',
    tokens: {
        ink: DYES.lilacWhite,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.cyan,
        'ink-quiet': DYES.kumquat,
        paper: DYES.blazeBlack,
        chrome: DYES.black,
        'chrome-dark': DYES.black,
        hardware: DYES.black,
        ena: DYES.burntOrange,
        'ena-deep': DYES.black,
        sun: DYES.neonOrange,
        pointed: DYES.blazeGlow,
        'pointed-quiet': DYES.blazeGlow,
        'sun-pale': DYES.blazeBlack,
        ice: DYES.blazeBlack,
        'ice-pale': DYES.black,
        bubble: DYES.neonOrange,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.neonOrange,
        'focus-ring-accent': DYES.neonGreen,
        barred: DYES.rose,
        'queue-played-ink': DYES.lightRed,
        'queue-now-ink': DYES.emerald,
        'queue-next-ink': DYES.lightBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.neonGreen,
        'acid-pale': DYES.blazeBlack,
        desktop: DYES.blazeBlack,
        'desktop-dither': DYES.blazeDither,
        accent: DYES.cyan,
    },
};
/** Green near-black windows, mint-White words, magenta links, neon green plates and captions. */
export const OVERDRIVE_GLITCH_THEME = {
    id: 'overdrive-glitch',
    family: OVERDRIVE,
    label: 'GLITCH',
    note: 'MAGENTA AND GREEN ON BLACK.',
    scheme: 'dark',
    tokens: {
        ink: DYES.mintWhite,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.magenta,
        'ink-quiet': DYES.neonGreen,
        paper: DYES.voltBlack,
        chrome: DYES.black,
        'chrome-dark': DYES.black,
        hardware: DYES.black,
        ena: DYES.leaf,
        'ena-deep': DYES.black,
        sun: DYES.neonGreen,
        pointed: DYES.glitchGlow,
        'pointed-quiet': DYES.glitchGlow,
        'sun-pale': DYES.voltBlack,
        ice: DYES.voltBlack,
        'ice-pale': DYES.black,
        bubble: DYES.magenta,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.magenta,
        'focus-ring-accent': DYES.neonGreen,
        barred: DYES.rose,
        'queue-played-ink': DYES.lightRed,
        'queue-now-ink': DYES.emerald,
        'queue-next-ink': DYES.lightBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.neonGreen,
        'acid-pale': DYES.voltBlack,
        desktop: DYES.voltBlack,
        'desktop-dither': DYES.voltDesk,
        accent: DYES.magenta,
    },
};
/** TIGERBREAD, a template of the MARMALADE swatch (SPEC-themes-marmalade.md). Every pair a reader reads clears 4.5:1. */
const TIGERBREAD = { label: 'TIGERBREAD', note: 'CRUMB, CRUST AND CHAR.' };
/** Cream crumb windows, crust-brown words and links, golden plates, the crust desktop with its crackle. */
export const TIGERBREAD_CRUMB_THEME = {
    id: 'tigerbread-crumb',
    family: TIGERBREAD,
    label: 'CRUMB',
    note: 'CREAM CRUMB ON CRACKLED CRUST.',
    scheme: 'light',
    tile: 'crackle',
    tokens: {
        ink: DYES.crustInk,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.crust,
        'ink-quiet': DYES.crumbQuiet,
        paper: DYES.crumb,
        chrome: DYES.crustShadow,
        'chrome-dark': DYES.crumbDeep,
        hardware: DYES.black,
        ena: DYES.toast,
        'ena-deep': DYES.nigrosine,
        sun: DYES.golden,
        pointed: DYES.butter,
        'pointed-quiet': DYES.white,
        'sun-pale': DYES.crumbDeep,
        ice: DYES.crumbDeep,
        'ice-pale': DYES.crumbDeep,
        bubble: DYES.crustOrange,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.crust,
        'focus-ring-accent': DYES.crust,
        barred: DYES.rose,
        'queue-played-ink': DYES.deepRed,
        'queue-now-ink': DYES.deepGreen,
        'queue-next-ink': DYES.royalBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.wheat,
        'acid-pale': DYES.crumbDeep,
        desktop: DYES.crustDesk,
        'desktop-dither': DYES.crackle,
        accent: DYES.crust,
    },
};
/** Toasted-brown windows, Crumb words, gold links, golden plates, on the crackled crust. */
export const TIGERBREAD_TOASTED_THEME = {
    id: 'tigerbread-toasted',
    family: TIGERBREAD,
    label: 'TOASTED',
    note: 'TOASTED WINDOWS ON THE CRUST.',
    scheme: 'dark',
    tile: 'crackle',
    tokens: {
        ink: DYES.crumb,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.gold,
        'ink-quiet': DYES.toastedPale,
        paper: DYES.toasted,
        chrome: DYES.black,
        'chrome-dark': DYES.black,
        hardware: DYES.black,
        ena: DYES.black,
        'ena-deep': DYES.black,
        sun: DYES.golden,
        pointed: DYES.toastedGlow,
        'pointed-quiet': DYES.crustInk,
        'sun-pale': DYES.toasted,
        ice: DYES.toasted,
        'ice-pale': DYES.black,
        bubble: DYES.crustOrange,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.crustOrange,
        'focus-ring-accent': DYES.wheat,
        barred: DYES.rose,
        'queue-played-ink': DYES.lightRed,
        'queue-now-ink': DYES.emerald,
        'queue-next-ink': DYES.lightBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.wheat,
        'acid-pale': DYES.toasted,
        desktop: DYES.crustDesk,
        'desktop-dither': DYES.crackle,
        accent: DYES.gold,
    },
};
/** Charcoal windows (EMBER's black), Crumb words, neon orange links, gold captions, a near-flat charcoal desktop. */
export const TIGERBREAD_CHARRED_THEME = {
    id: 'tigerbread-charred',
    family: TIGERBREAD,
    label: 'CHARRED',
    note: 'CHARCOAL AND GLOWING CRUST.',
    scheme: 'dark',
    tokens: {
        ink: DYES.crumb,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.neonOrange,
        'ink-quiet': DYES.gold,
        paper: DYES.emberBlack,
        chrome: DYES.black,
        'chrome-dark': DYES.black,
        hardware: DYES.black,
        ena: DYES.burntOrange,
        'ena-deep': DYES.black,
        sun: DYES.neonOrange,
        pointed: DYES.emberGlow,
        'pointed-quiet': DYES.emberGlow,
        'sun-pale': DYES.emberBlack,
        ice: DYES.emberBlack,
        'ice-pale': DYES.black,
        bubble: DYES.neonOrange,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.neonOrange,
        'focus-ring-accent': DYES.gold,
        barred: DYES.rose,
        'queue-played-ink': DYES.lightRed,
        'queue-now-ink': DYES.emerald,
        'queue-next-ink': DYES.lightBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.gold,
        'acid-pale': DYES.emberBlack,
        desktop: DYES.charcoalDesk,
        'desktop-dither': DYES.emberBlack,
        accent: DYES.neonOrange,
    },
};
/** Clementine windows, Black words, dark leaf links, lime-leaf plates, a leaf-green desktop dithered in clementine. */
export const CLEMENTINE_THEME = {
    id: 'clementine',
    label: 'CLEMENTINE',
    note: 'ORANGE WINDOWS, LEAF GREEN.',
    scheme: 'light',
    tokens: {
        ink: DYES.black,
        'ink-plate': DYES.black,
        'ink-bar': DYES.white,
        'accent-ink': DYES.leafDark,
        'ink-quiet': DYES.crustInk,
        paper: DYES.clementine,
        chrome: DYES.nigrosine,
        'chrome-dark': DYES.clementineLight,
        hardware: DYES.black,
        ena: DYES.leafGreen,
        'ena-deep': DYES.nigrosine,
        sun: DYES.limeLeaf,
        pointed: DYES.pith,
        'pointed-quiet': DYES.pithWhite,
        'sun-pale': DYES.clementineLight,
        ice: DYES.clementineLight,
        'ice-pale': DYES.clementineLight,
        bubble: DYES.pithWhite,
        'bubble-pale': DYES.rose,
        'focus-ring': DYES.leafDark,
        'focus-ring-accent': DYES.leafDark,
        barred: DYES.rose,
        'queue-played-ink': DYES.deepRed,
        'queue-now-ink': DYES.deepGreen,
        'queue-next-ink': DYES.royalBlue,
        'cover-card': DYES.ash,
        'cover-card-title': DYES.flavine,
        'cover-card-ink': DYES.candy,
        ...READER_TOKENS,
        acid: DYES.limeLeaf,
        'acid-pale': DYES.clementineLight,
        desktop: DYES.leafGreen,
        'desktop-dither': DYES.clementine,
        accent: DYES.leafDark,
    },
};
/**
 * The theme a visitor who never chose one gets: TIGERBREAD CRUMB since 2026-12-01 (R1201-34; Luke, of his own settings: "identify
 * these preferances and default them for all users", then "The look only" and "Everyone once"). It was the dark one (NIGROSINE)
 * from 2026-10-22 (SPEC-readability.md).
 *
 * The ids stay `default` and `dark` because they are what browsers have stored. The reset that puts everyone on this once is
 * the storage key's `.v3` (`./theme-slot.ts`). `app/theme/tokens.css`'s `@theme` block holds this theme's values (generated by
 * `npm run tokens -- --write`), so the first paint is already right.
 */
export const FALLBACK_THEME = TIGERBREAD_CRUMB_THEME;
/** The picker's order: the fallback first, so the list opens on what the site opens in (its family, TIGERBREAD, with it). */
export const THEMES = [
    TIGERBREAD_CRUMB_THEME,
    TIGERBREAD_TOASTED_THEME,
    TIGERBREAD_CHARRED_THEME,
    DARK_THEME,
    DEFAULT_THEME,
    SHERBET_PINK_THEME,
    SHERBET_NIGHT_THEME,
    SHERBET_MINT_THEME,
    MARMALADE_PEACH_THEME,
    MARMALADE_PISTACHIO_THEME,
    MARMALADE_NECTARINE_THEME,
    MARMALADE_KIWI_THEME,
    MARMALADE_MAGMA_THEME,
    MARMALADE_MOSS_THEME,
    OVERDRIVE_EMBER_THEME,
    OVERDRIVE_VOLT_THEME,
    OVERDRIVE_BLAZE_THEME,
    OVERDRIVE_GLITCH_THEME,
    CLEMENTINE_THEME,
];
export function themeById(id) {
    return THEMES.find((theme) => theme.id === id) ?? FALLBACK_THEME;
}
/** The token names, so the applier and the check walk the same list. */
export const THEME_TOKEN_NAMES = Object.keys(DEFAULT_THEME.tokens);
