'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { artOnDisk } from '../../lib/ui/art/on-disk';
import { BLOCKS, PALETTES, PAPERS, recipeFrom, recipeText, TEXT_SIZES, type BlockId, type LensSettings, type Palette, type TextSize } from '../../lib/seeing/lenses/lens';
import { LENS_NAMES, type LensId } from '../../lib/seeing/lenses/names';
import { lensById } from '../../lib/seeing/lenses/registry';
import type { NewPages } from '../../lib/seeing/new-pages';
import { WAYS, type Way, type WayPick, type WayWhy } from '../../lib/seeing/way';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

type Props = {
  lens: LensId;
  settings: LensSettings;
  onSettings: (settings: LensSettings) => void;
  onLens: (lens: LensId) => void;
  newPages: NewPages;
  onNewPages: (next: NewPages) => void;
  /**
   * WAY (way.ts, decision 79): the way of seeing showing the page in front, the one picked for its site ('auto': AUTOMATIC), why, and whether
   * the house can be asked. Null on BROWSER's own pages, which are always the house's.
   */
  way?: { showing: Way; picked: WayPick; why: WayWhy; house: boolean } | null;
  onWay?: (pick: WayPick) => void;
  /** The list drawn open at first: only for Temp/check-seeing-render.cjs, which reads the settings in a server render. */
  opened?: boolean;
};

/** What each way key says while EXPLAIN is on, and why the page in front is shown the way it is. */
const WAY_WORDS: Record<WayPick, { what: string; why: string }> = {
  auto: { what: 'Shows each page of this site the best way this browser has, by itself.', why: 'Inside DEBASER where the extension can; the real page (extension 0.9.0 or newer) or a tab for sign-in pages and sites that stop themselves inside another.' },
  real: { what: 'Shows this site as itself in this tab, signed in as you, with BROWSER\'s bar over it.', why: 'Needs the DEBASER extension 0.9.0 or newer; until then the page shows the next best way, and says so.' },
  inside: { what: 'Shows this site inside DEBASER\'s own tab, from your own browser (OWN EYE), signed in as you.', why: 'Needs the DEBASER extension. Every lens reaches it through the extension.' },
  tab: { what: 'Opens this site in an ordinary tab of your own browser, with one big key.', why: 'Signed in as you, exactly as in your browser; BROWSER stays as you left it.' },
  house: { what: 'Shows this site as the server sees it: fetched by the house, never signed in, rebuilt through every lens.', why: 'To read a page without it seeing you. The house\'s eye is the owner\'s account only.' },
};
const WHY_WORDS: Record<WayWhy, string> = {
  picked: 'PICKED FOR THIS SITE',
  best: 'AUTOMATIC: THE BEST WAY THIS BROWSER HAS',
  'own-page': "BROWSER'S OWN PAGE",
  'needs-update': 'REAL PAGE NEEDS THE DEBASER EXTENSION 0.9.0 OR NEWER',
  'no-extension': 'AUTOMATIC: THERE IS NO DEBASER EXTENSION IN THIS BROWSER',
  add: 'THIS SITE IS NOT ADDED TO THE EXTENSION YET',
  'sign-in': 'A SIGN-IN, BANK OR PAYMENT PAGE OPENS ONLY IN A TAB',
  known: 'THIS SITE STOPS ITSELF INSIDE ANOTHER',
  'house-shut': "THE HOUSE'S EYE IS SHUT TO YOUR ACCOUNT",
};

/** What each lens key says while EXPLAIN is on. */
const LENS_WORDS: Record<LensId, { what: string; why: string }> = {
  standard: { what: 'Shows the page as its makers sent it, wearing nothing of your theme.', why: 'The plain page, to come back to after any other lens.' },
  reader: { what: 'Shows only the main words and pictures, in reading order, on a paper and size you choose.', why: 'For reading a long page without menus, adverts and clutter.' },
  watchers: { what: 'Shows the page as it was sent, with the outside companies that were on it listed beside it, and what was refused.', why: 'To see who else is on a page: facts about the page, never about people. Only through the house\'s eye.' },
  xray: { what: 'Outlines the parts of the page by kind and lists what the page is made of beside it.', why: 'To see how a page is built; rest on a part to name it.' },
  lowfi: { what: 'Shows the page as if on an old screen: a few colours, blocky pictures and scanlines.', why: 'For fun, or a calmer page; pick the colours under the lens keys.' },
  dye: { what: 'Moves every colour on the page to the nearest colour of your theme, pictures included.', why: 'To read any site in the colours of your own DEBASER theme.' },
  glass: { what: 'Makes the page\'s background clear, so your moving background shows through behind the words.', why: 'For the look of it; each line of words keeps a solid strip so it stays readable. Only through the house\'s eye.' },
  custom: { what: 'Your own lens, made from the building blocks shown under the lens keys.', why: 'Mix the blocks you want, then copy the recipe to send to somebody. Only through the house\'s eye.' },
};
const BLOCK_WORDS: Record<BlockId, string> = {
  words: 'Leaves only the words of the page.',
  pictures: 'Leaves only the pictures of the page.',
  links: 'Leaves only the links of the page.',
  invert: 'Turns light colours dark and dark ones light.',
  mono: 'Takes all colour out of the page, leaving greys.',
  contrast: 'Makes the page much stronger in contrast, for easier reading.',
  recolour: 'Sets the page in your theme\'s colours.',
  nomenus: 'Hides the page\'s menus and navigation bars.',
  noforms: 'Hides the page\'s forms and boxes to type in.',
  large: 'Makes the words of the page larger.',
};
const PALETTE_WORDS: Record<Palette, string> = {
  theme: 'your theme\'s own colours',
  mono: 'black and white with greys',
  terminal: 'an old green terminal\'s colours',
  amber: 'an old amber screen\'s colours',
  '1-bit': 'two colours only, like the first computers',
};

const on = (pressed: boolean): string => (pressed ? `${PLATE_PRESSED} cursor-pointer` : PLATE);

/** The lens key's magnifying glass (`mark-lens` in app/lib/ui/art/slots.ts), Luke's drawing, shown at 16px; until it lands, words alone. */
const LENS_MARK_SRC = '/assets/icons/lens.png';
const LENS_MARK_DRAWN = artOnDisk(LENS_MARK_SRC);

/**
 * The lenses behind one key (Luke, 2026-11-28: "collapse lenses into an expandable pop up menu with a magnifying glass icon"): the key names
 * the lens in front; pressed, a list opens over the page (never pushing anything) with the eight lenses, NEW PAGES and the settings of the
 * lens in front. Picking a lens closes it, as do Escape, a press outside it and a press into the page OWN EYE frames. Alt+L still turns to
 * the next lens without opening it.
 */
export default function SeeingLenses({ lens, settings, onSettings, onLens, newPages, onNewPages, way = null, onWay, opened = false }: Props) {
  const { reader, palette, recipe } = settings;
  const [pasting, setPasting] = useState<string | null>(null);
  const [open, setOpen] = useState(opened);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      if (!(event.target instanceof Node && box.current?.contains(event.target))) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    // A press into a framed page never reaches this document: the window losing focus to it says so.
    const left = () => setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape);
    window.addEventListener('blur', left);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('blur', left);
    };
  }, [open]);
  const sizeBy = (by: -1 | 1) => TEXT_SIZES.find((size) => size === reader.size + by);
  const toSize = (size: TextSize | undefined) => {
    if (size !== undefined) onSettings({ ...settings, reader: { ...reader, size } });
  };
  const inFront = LENS_NAMES.find((each) => each.id === lens)?.label ?? lens.toUpperCase();
  return (
    <span ref={box} className="relative inline-flex shrink-0" data-seeing-lenses>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen(!open)}
        className={open ? `${PLATE_PRESSED} cursor-pointer` : PLATE}
        // The key shows only the lens in front (no "LENS:", so the address row fits: the coordinator's default, 2026-12-01); its name
        // for a screen reader still says it is the lens.
        aria-label={`Lens: ${inFront}`}
        data-seeing-lens-key={lens}
        {...explain('Opens the list of lenses over the page: pick one to see the page through it. The key names the lens in front.', 'The list also holds NEW PAGES and the settings of the lens in front. Alt+L turns to the next lens without opening it.', 'A LENS CHANGES HOW THE PAGE LOOKS HERE, NEVER THE PAGE ITSELF.')}
      >
        [ {LENS_MARK_DRAWN ? (
          // The file as drawn (32x32, k=2): the optimiser would resample it and blur it.
          <Image src={LENS_MARK_SRC} alt="" width={16} height={16} unoptimized loading="eager" className="inline-block size-4 rounded-none align-middle" />
        ) : null} {inFront} ▾ ]
      </button>
      {open ? (
      <div className="frame absolute right-0 top-full z-40 mt-1 flex w-96 max-w-screen flex-col max-sm:w-72 gap-2 bg-paper p-2 text-label text-ink" data-seeing-lens-list>
      {way !== null && onWay !== undefined ? (
        // The ways of seeing, folded into the lens (Luke, 2026-11-28: "hook all three states into one as the main lense", "always
        // automatically using the best option with it still being selectable in every case"). A pick is this site's, in this browser.
        <span className="flex flex-col gap-1" data-seeing-way={way.picked} data-seeing-way-showing={way.showing}>
          <span className="flex flex-wrap items-center gap-1" role="group" aria-label="Way">
            WAY:
            {[{ id: 'auto' as const, label: 'AUTOMATIC' }, ...WAYS]
              .filter((each) => each.id !== 'house' || way.house || way.picked === 'house')
              .map(({ id, label }) => (
                <button key={id} type="button" aria-pressed={way.picked === id} onClick={() => {
                    setOpen(false);
                    onWay(id);
                  }} className={on(way.picked === id)} data-seeing-way-key={id} {...explain(WAY_WORDS[id].what, WAY_WORDS[id].why, id === 'auto' ? undefined : 'REMEMBERED FOR THIS SITE, IN THIS BROWSER. AUTOMATIC FORGETS IT.')}>
                  [ {label} ]
                </button>
              ))}
          </span>
          <span className="text-ink-quiet" data-seeing-way-why={way.why}>
            NOW: {WAYS.find((each) => each.id === way.showing)?.label} ({WHY_WORDS[way.why]})
          </span>
        </span>
      ) : null}
      <span className="flex flex-wrap items-center gap-1" role="group" aria-label="Lens">
        {LENS_NAMES.map(({ id, label }) => {
          const built = lensById(id) !== null;
          return (
            <button key={id} type="button" aria-pressed={lens === id} disabled={!built} title={built ? undefined : 'Not built yet'} onClick={() => {
                setOpen(false);
                onLens(id);
              }} className={on(lens === id)} {...explain(LENS_WORDS[id].what, LENS_WORDS[id].why, 'A LENS CHANGES HOW THE PAGE LOOKS HERE, NEVER THE PAGE ITSELF.')}>
              [ {label} ]
            </button>
          );
        })}
        {/* Which lens a page opens in when none was chosen for its site (Luke, 2026-11-28: "Everybody, with a switch (Recommended)"). */}
        <button
          type="button"
          onClick={() => onNewPages(newPages === 'theme' ? 'standard' : 'theme')}
          className={PLATE}
          data-seeing-new-pages={newPages}
          {...explain(
            newPages === 'theme'
              ? 'New pages open dyed in your theme\'s colours. Press to have them open as their makers made them (STANDARD) instead.'
              : 'New pages open as their makers made them (STANDARD). Press to have them open dyed in your theme\'s colours instead.',
            'A lens you pick for a site is remembered for that site and wins over this. Games open in STANDARD either way. Kept in this browser.',
          )}
        >
          [ NEW PAGES: {newPages === 'theme' ? 'YOUR THEME' : 'STANDARD'} ]
        </button>
      </span>
      {lens === 'reader' ? (
        <span className="flex flex-wrap items-center gap-1" role="group" aria-label="Reader">
          {PAPERS.map((paper) => (
            <button key={paper} type="button" aria-pressed={reader.paper === paper} aria-label={`Paper: ${paper}`} onClick={() => onSettings({ ...settings, reader: { ...reader, paper } })} className={on(reader.paper === paper)} {...explain(paper === 'theme' ? 'Sets READER on your theme\'s own paper and ink.' : `Sets READER on the book reader's ${paper} paper.`, 'Pick the paper that is easiest on your eyes.')}>
              [ {paper.toUpperCase()} ]
            </button>
          ))}
          <button type="button" aria-label="Smaller words" disabled={sizeBy(-1) === undefined} onClick={() => toSize(sizeBy(-1))} className={PLATE} {...explain('Makes READER\'s words a step smaller.', 'Six sizes; your choice is remembered.')}>
            [ A− ]
          </button>
          <button type="button" aria-label="Larger words" disabled={sizeBy(1) === undefined} onClick={() => toSize(sizeBy(1))} className={PLATE} {...explain('Makes READER\'s words a step larger.', 'Six sizes; your choice is remembered.')}>
            [ A+ ]
          </button>
        </span>
      ) : null}
      {lens === 'lowfi' ? (
        <span className="flex flex-wrap items-center gap-1" role="group" aria-label="Palette">
          {PALETTES.map((each) => (
            <button key={each} type="button" aria-pressed={palette === each} onClick={() => onSettings({ ...settings, palette: each })} className={on(palette === each)} {...explain(`Sets LOW-FI in ${PALETTE_WORDS[each]}.`, 'LOW-FI paints the page in a few colours, like an old screen.')}>
              [ {each === 'theme' ? 'YOURS' : each.toUpperCase()} ]
            </button>
          ))}
        </span>
      ) : null}
      {lens === 'custom' ? (
        <span className="flex flex-wrap items-center gap-1" role="group" aria-label="Recipe">
          {BLOCKS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={recipe.includes(id)} onClick={() => onSettings({ ...settings, recipe: recipe.includes(id) ? recipe.filter((each) => each !== id) : BLOCKS.map((block) => block.id).filter((each) => each === id || recipe.includes(each)) })} className={on(recipe.includes(id))} {...explain(`${BLOCK_WORDS[id]} Press to put it in your recipe or take it out.`, 'CUSTOM wears every block that is pressed in, all at once.')}>
              [ {label} ]
            </button>
          ))}
          <button type="button" title="Copy the recipe, to send to somebody" onClick={() => void navigator.clipboard?.writeText(recipeText(recipe)).catch(() => undefined)} className={PLATE} {...explain('Copies your CUSTOM recipe as a short line of words.', 'Send it to somebody, who pastes it with PASTE RECIPE to wear the same lens.')}>
            [ COPY RECIPE ]
          </button>
          <button type="button" aria-expanded={pasting !== null} onClick={() => setPasting(pasting === null ? '' : null)} className={PLATE} {...explain('Opens a box to paste a recipe somebody sent you.', 'A recipe is the line COPY RECIPE makes; pasting one sets CUSTOM to it.')}>
            [ PASTE RECIPE ]
          </button>
          {pasting !== null ? (
            <form
              className="flex items-center gap-1"
              onSubmit={(event) => {
                event.preventDefault();
                const read = recipeFrom(pasting);
                if (read === null) return;
                onSettings({ ...settings, recipe: read });
                setPasting(null);
              }}
            >
              <input value={pasting} onChange={(event) => setPasting(event.target.value)} aria-label="Recipe" placeholder="SEE:words+recolour" maxLength={220} spellCheck={false} className={FIELD_TIGHT} />
              <button type="submit" disabled={recipeFrom(pasting) === null} className={PLATE} {...explain('Sets CUSTOM to the recipe pasted in the box.', 'It only works once the box holds a recipe it can read.')}>
                [ USE ]
              </button>
            </form>
          ) : null}
        </span>
      ) : null}
      </div>
      ) : null}
    </span>
  );
}
