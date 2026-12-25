'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { inkOn } from '../../lib/animate/colours';
import { getEngine } from '../../lib/animate/engine';
import { lospecSlug, lospecUrl, readCoolorsLink, readLospecJson } from '../../lib/animate/palette-formats';
import { paletteFromPixels } from '../../lib/animate/palette-from-picture';
import { deletePalette, keepPalette, loadLibrary, markUsed, movePalette, renamePalette, shownOrder, swatchesOf, toggleStar, uniqueSwatches, useLibrary } from '../../lib/animate/palette-library';
import { STARTER_PALETTES } from '../../lib/animate/palette-starters';
import { planeKey } from '../../lib/animate/planes';
import { useStudio } from '../../lib/animate/store';
import type { PlaneName, Swatch } from '../../lib/animate/types';
import { PLATE_MEDIUM, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

const HOW_MANY = [4, 8, 16, 32, 64] as const;
/** The biggest side a picture is read at; bigger ones are read at this size without blending, so no new colours appear. */
const PICTURE_SIDE = 1024;

/** Loads a palette into the strip (one undo step) and remembers it for the next new pixel project. */
function loadIntoStrip(swatches: Swatch[], from: string): void {
  const clean = uniqueSwatches(swatches);
  if (clean.length === 0) return;
  const engine = getEngine();
  engine.edit('PALETTE', (project) => ({ ...project, palette: clean }));
  markUsed(clean);
  engine.notify(`${from}: ${clean.length} COLOURS`);
}

function Strip({ swatches, label }: { swatches: Swatch[]; label: string }) {
  return (
    <span role="img" aria-label={`${label}: ${swatches.length} colours`} className="flex min-w-0 flex-1 flex-wrap">
      {swatches.slice(0, 64).map((swatch) => (
        <span key={swatch.colour} className="inline-block h-3 w-3" style={{ backgroundColor: swatch.colour }} />
      ))}
    </span>
  );
}

function Heading({ children }: { children: string }) {
  return <h3 className="mb-1 mt-3 border-t-line border-ink pt-2 text-title">{children}</h3>;
}

/** Every opaque pixel of every drawing in the project, read from its planes (for FROM THIS DRAWING). */
async function drawingPixels(): Promise<Uint8ClampedArray> {
  const engine = getEngine();
  const { width, height, drawings } = engine.project;
  const parts: Uint8ClampedArray[] = [];
  let total = 0;
  for (const id of Object.keys(drawings)) {
    for (const plane of ['line', 'colour'] as PlaneName[]) {
      if (drawings[id].planes[plane].length === 0) continue;
      const canvas = await engine.planes.open(planeKey(id, plane));
      const data = canvas.getContext('2d', { willReadFrequently: true })?.getImageData(0, 0, width, height).data;
      if (data === undefined) continue;
      parts.push(data);
      total += data.length;
      if (total > 64 * 1024 * 1024) break;
    }
  }
  const all = new Uint8ClampedArray(total);
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

async function picturePixels(file: File): Promise<Uint8ClampedArray | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, PICTURE_SIDE / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx === null) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    return ctx.getImageData(0, 0, w, h).data;
  } catch {
    return null;
  }
}

type Found = { name: string; swatches: Swatch[]; from: string };

/**
 * PALETTES (SPEC-pixel-mode.md): MY PALETTES first, then the STARTERS, then the places a palette can come from: Lospec by name or link, a
 * coolors link, a picture, this drawing. One press loads a palette into the strip; KEEP saves it to MY PALETTES.
 */
export default function AnimatePaletteLibrary() {
  const palettes = useLibrary((state) => state.palettes);
  const serverOn = useStudio((state) => state.serverState !== 'off' && state.serverState !== 'signedOut');
  const strip = useStudio((state) => state.project.palette);
  const [stripName, setStripName] = useState('');
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  // Where the colours below come from: a link, a picture or this drawing (one at a time), and the name typed to keep them under.
  const [source, setSource] = useState<{ link?: Found; picture?: { url: string; data: Uint8ClampedArray; name: string }; drawing?: Uint8ClampedArray } | null>(null);
  const [typedName, setTypedName] = useState<string | null>(null);
  const [howMany, setHowMany] = useState<number>(16);
  const picture = source?.picture ?? null;
  const drawing = source?.drawing ?? null;
  const show = (next: typeof source) => {
    setSource(next);
    setTypedName(null);
  };
  const file = useRef<HTMLInputElement>(null);

  useEffect(loadLibrary, []);
  useEffect(() => () => (picture === null ? undefined : URL.revokeObjectURL(picture.url)), [picture]);

  // A picture or this drawing is re-picked whenever HOW MANY changes.
  const found = useMemo<Found | null>(() => {
    if (picture !== null) return { name: picture.name, swatches: swatchesOf(paletteFromPixels(picture.data, howMany)), from: 'FROM A PICTURE' };
    if (drawing !== null) return { name: 'FROM THIS DRAWING', swatches: swatchesOf(paletteFromPixels(drawing, howMany)), from: 'FROM THIS DRAWING' };
    return source?.link ?? null;
  }, [picture, drawing, howMany, source]);
  const foundName = typedName ?? found?.name.toUpperCase().slice(0, 32) ?? '';

  const engine = getEngine();
  const shown = shownOrder(palettes);

  const fetchLink = async () => {
    const text = link.trim();
    if (text === '') return;
    const coolors = readCoolorsLink(text);
    if (coolors !== null) {
      show({ link: { name: 'COOLORS', swatches: coolors, from: 'COOLORS' } });
      return;
    }
    const slug = lospecSlug(text);
    if (slug === null) {
      engine.notify('THAT IS NOT A LOSPEC NAME OR LINK, OR A COOLORS LINK', true);
      return;
    }
    setBusy(true);
    try {
      const answer = await fetch(lospecUrl(slug));
      const read = answer.ok ? readLospecJson(await answer.json()) : null;
      if (read === null) engine.notify(`LOSPEC HAS NO PALETTE CALLED ${slug.toUpperCase()}`, true);
      else show({ link: { name: read.name || slug, swatches: read.swatches, from: read.author ? `LOSPEC, BY ${read.author.toUpperCase()}` : 'LOSPEC' } });
    } catch {
      engine.notify('LOSPEC DID NOT ANSWER. TRY AGAIN LATER.', true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-animate-palettes>
      <Heading>MY PALETTES</Heading>
      {serverOn && <p className="mb-1 text-key" data-animate-palettes-server>KEPT ON THE SERVER TOO: THEY FOLLOW YOU TO ANY BROWSER YOU SIGN IN ON.</p>}
      {shown.length === 0 && <p className="mb-1 text-key">NONE KEPT YET. KEEP THE STRIP, A STARTER OR ONE YOU FIND BELOW.</p>}
      <ul className="flex flex-col gap-1">
        {shown.map((palette, index) => (
          <li key={palette.id} className="flex flex-wrap items-center gap-x-1" data-animate-my-palette={palette.name}>
            {renaming?.id === palette.id ? (
              <input
                aria-label="New name"
                value={renaming.name}
                autoFocus
                maxLength={32}
                onChange={(event) => setRenaming({ id: palette.id, name: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    renamePalette(palette.id, renaming.name);
                    setRenaming(null);
                  } else if (event.key === 'Escape') setRenaming(null);
                }}
                onBlur={() => setRenaming(null)}
                className="w-32 border-line border-ink bg-paper px-1 text-key"
              />
            ) : (
              <button type="button" className={PLATE_MEDIUM} onClick={() => loadIntoStrip(palette.swatches, palette.name)} {...explain(`Loads ${palette.name} into the strip.`, 'UNDO brings the old strip back.')}>
                [ {palette.name} ]
              </button>
            )}
            <Strip swatches={palette.swatches} label={palette.name} />
            <button type="button" className={palette.starred ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={palette.starred} onClick={() => toggleStar(palette.id)} {...explain(palette.starred ? 'Takes the star off.' : 'Stars it: starred palettes stay at the top.', 'For the ones you use most.')}>
              [ STAR ]
            </button>
            <button type="button" className={PLATE_MEDIUM} disabled={index === 0 || shown[index - 1].starred !== palette.starred} aria-label={`Move ${palette.name} up`} onClick={() => movePalette(palette.id, -1)} {...explain('Moves it one place up.', 'Starred ones stay above the rest.')}>
              [ UP ]
            </button>
            <button type="button" className={PLATE_MEDIUM} disabled={index === shown.length - 1 || shown[index + 1].starred !== palette.starred} aria-label={`Move ${palette.name} down`} onClick={() => movePalette(palette.id, 1)} {...explain('Moves it one place down.', 'Starred ones stay above the rest.')}>
              [ DOWN ]
            </button>
            <button type="button" className={PLATE_MEDIUM} aria-label={`Rename ${palette.name}`} onClick={() => setRenaming({ id: palette.id, name: palette.name })} {...explain('Gives it a new name; ENTER keeps it.', 'ESCAPE leaves the old name.')}>
              [ RENAME ]
            </button>
            <button
              type="button"
              className={PLATE_MEDIUM}
              aria-label={`Delete ${palette.name}`}
              onClick={() => {
                if (window.confirm(`Delete the palette ${palette.name}? This cannot be undone.`)) deletePalette(palette.id);
              }}
              {...explain('Deletes it from MY PALETTES, after asking.', 'The strip and your drawings keep their colours.')}
            >
              [ DELETE ]
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-1 flex flex-wrap items-center gap-x-1">
        <input aria-label="Name for the strip" placeholder="NAME" maxLength={32} value={stripName} onChange={(event) => setStripName(event.target.value)} className="w-32 border-line border-ink bg-paper px-1 text-key" />
        <button
          type="button"
          className={PLATE_MEDIUM}
          disabled={strip.length === 0}
          data-animate-keep-strip
          onClick={() => {
            keepPalette(stripName, strip);
            markUsed(strip);
            setStripName('');
          }}
          {...explain('Keeps the strip as it is now in MY PALETTES.', 'Kept in this browser, and on the server when you are signed in; a new pixel project opens with it.')}
        >
          [ KEEP THE STRIP ]
        </button>
      </div>

      <Heading>STARTERS</Heading>
      <div className="flex flex-col gap-1">
        {STARTER_PALETTES.map((starter) => (
          <div key={starter.id} className="flex items-center gap-x-1">
            <button type="button" className={PLATE_MEDIUM} data-animate-starter={starter.id} onClick={() => loadIntoStrip(swatchesOf(starter.colours), starter.name.toUpperCase())} {...explain(`Loads ${starter.name}${starter.author ? `, by ${starter.author}` : ''}, into the strip (${starter.colours.length} colours).`, 'From Lospec. UNDO brings the old strip back.')}>
              [ {starter.name.toUpperCase()} ]
            </button>
            <Strip swatches={swatchesOf(starter.colours)} label={starter.name} />
          </div>
        ))}
      </div>

      <Heading>FIND ONE</Heading>
      <div className="flex flex-wrap items-center gap-x-1">
        <input
          aria-label="Lospec name or link, or coolors link"
          placeholder="LOSPEC NAME OR LINK, OR COOLORS LINK"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void fetchLink();
          }}
          className="min-w-0 flex-1 border-line border-ink bg-paper px-1 text-key"
        />
        <button type="button" className={PLATE_MEDIUM} disabled={busy || link.trim() === ''} data-animate-palette-get onClick={() => void fetchLink()} {...explain('Gets that palette from Lospec, or reads the colours from a coolors link.', 'lospec.com has thousands, by name: "endesga 32", "sweetie 16".')}>
          [ {busy ? 'GETTING' : 'GET'} ]
        </button>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-1">
        <button type="button" className={PLATE_MEDIUM} onClick={() => file.current?.click()} {...explain('Picks the colours out of a picture of yours.', 'All in this browser: the picture is not sent anywhere.')}>
          [ FROM A PICTURE ]
        </button>
        <button
          type="button"
          className={PLATE_MEDIUM}
          data-animate-palette-drawing
          onClick={() => {
            void drawingPixels().then((data) => show({ drawing: data }));
          }}
          {...explain('Picks out the colours this project uses.', 'Every drawing on every frame.')}
        >
          [ FROM THIS DRAWING ]
        </button>
        <input
          ref={file}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-label="Picture to pick a palette from"
          data-animate-palette-picture
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = '';
            if (chosen === undefined) return;
            void picturePixels(chosen).then((data) => {
              if (data === null) engine.notify('THAT PICTURE COULD NOT BE READ', true);
              else show({ picture: { url: URL.createObjectURL(chosen), data, name: chosen.name.replace(/\.[^.]+$/, '') } });
            });
          }}
        />
      </div>
      {(picture !== null || drawing !== null) && (
        <div role="group" aria-label="How many colours" className="mt-1 flex flex-wrap items-center gap-x-1">
          <span>HOW MANY</span>
          {HOW_MANY.map((n) => (
            <button key={n} type="button" className={howMany === n ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={howMany === n} data-animate-how-many={n} onClick={() => setHowMany(n)} {...explain(`Picks at most ${n} colours.`, 'A picture with fewer colours gives exactly the ones it has.')}>
              [ {n} ]
            </button>
          ))}
        </div>
      )}
      {found !== null && (
        <div className="mt-2 flex gap-2 border-line border-ink p-2" data-animate-found={found.swatches.length}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the person's own picture, a blob: address, shown beside the colours picked from it */}
          {picture !== null && <img src={picture.url} alt="The picture the colours come from" className="h-24 w-24 shrink-0 object-contain" style={{ imageRendering: 'pixelated' }} />}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span>
              {found.from}: {found.swatches.length} COLOURS
            </span>
            <div className="grid grid-cols-8 gap-1">
              {found.swatches.map((swatch) => (
                <span key={swatch.colour} title={swatch.name} className="flex h-6 w-6 items-center justify-center border-line border-ink" style={{ backgroundColor: swatch.colour, color: inkOn(swatch.colour) }} />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-1">
              <button type="button" className={PLATE_MEDIUM} data-animate-found-use onClick={() => loadIntoStrip(found.swatches, found.from)} {...explain('Loads these colours into the strip.', 'UNDO brings the old strip back.')}>
                [ USE ]
              </button>
              <input aria-label="Name to keep it under" maxLength={32} value={foundName} onChange={(event) => setTypedName(event.target.value)} className="w-32 border-line border-ink bg-paper px-1 text-key" />
              <button
                type="button"
                className={PLATE_MEDIUM}
                data-animate-found-keep
                onClick={() => {
                  keepPalette(foundName, found.swatches);
                  engine.notify(`KEPT ${foundName.toUpperCase() || 'IT'} IN MY PALETTES`);
                }}
                {...explain('Keeps these colours in MY PALETTES under that name.', 'Kept in this browser, and on the server when you are signed in.')}
              >
                [ KEEP ]
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
