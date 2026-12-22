'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from 'react';
import { cycleAt } from '../../lib/backdrops/cyclical/cycle';
import {
  actWord,
  cleanName,
  fOfScale,
  homeAction,
  homeLines,
  homeNow,
  inHome,
  NAME_MOST,
  previewLine,
  REDEALT,
  SEED_LINE,
  SWATCH_START,
  SWATCHES,
  timelineMarks,
  visitedWorld,
  type Home,
} from '../../lib/backdrops/cyclical/home-arrival';
import { HOME_STORE } from '../../lib/backdrops/cyclical/home-store';
import { LAYOUT_VERSION } from '../../lib/backdrops/cyclical/layout';
import { backToNow, CALM, momentAt, sandboxNow, scrubTo, setSandbox, simNow, subscribeToSandbox } from '../../lib/backdrops/cyclical/sandbox';
import { backdropMeters, fireBackdropAction, pictureAt, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { PLATE_ON_BLACK, PLATE_ON_BLACK_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { siteHidden, siteHiddenOnServer, subscribeToSiteHidden } from '../../lib/ui/site-hidden';
import RoomCornerKeys from '../RoomCornerKeys';
import { openSandbox } from './SandboxStrip';

/**
 * The corner keys (LIFE-LAYER.md §15.1): TIMELINE first, the one he lands on. Each on its own black plate: OMEGA's sky can be
 * bright behind them (a sun, a nebula), where the rooms' bare keys sit over a darker picture.
 */
const KEYS = ['timeline', 'entropy', 'life', 'lines', 'home'] as const;
type Key = (typeof KEYS)[number];

/** What a key shows until its part is built (§15.2: "LIFE: COMING" rather than inventing a figure). */
const COMING: Record<'entropy' | 'life' | 'lines', string> = {
  entropy: 'ENTROPY: COMING. WHERE MORE COULD BE WRITTEN WILL SHOW HERE AS LIGHT',
  life: 'LIFE: COMING. WHERE LIFE WILL IGNITE AND GREEN WILL SHOW HERE',
  lines: 'LINES: COMING. THE LINEAGES THAT CAME THROUGH THE LAST BOUNCE WILL SHOW HERE',
};

const MARKS = timelineMarks();

/** What each corner key does, on hover (EXPLAIN). */
const KEY_EXPLAIN: Record<Key, string> = {
  timeline: 'SHOWS THE TIMELINE: A SCALE THROUGH HOME\'S WHOLE CYCLE, TO DRAG AND SEE HOW IT WILL LOOK, AND ITS SEED',
  entropy: 'WILL SHOW WHERE MORE COULD BE WRITTEN IN HOME, AS LIGHT; FOR NOW IT SAYS WHAT IS COMING',
  life: 'WILL SHOW WHERE LIFE WILL IGNITE AND GREEN IN HOME; FOR NOW IT SAYS WHAT IS COMING',
  lines: 'WILL SHOW THE LINEAGES THAT CAME THROUGH THE LAST BOUNCE INTO HOME; FOR NOW IT SAYS WHAT IS COMING',
  home: 'YOUR HOME WORLD: ITS NAME, OR WITH NONE PICKED, HOW TO PICK ONE (ANY WORLD WILL DO)',
};

/**
 * HOME ARRIVAL (LIFE-LAYER.md §15, card 1b; Luke, 2026-12-12): inside HOME, before you start, a description of it from its own
 * facts, a TIMELINE scale to slide through how it will look (the seed shown, not slid), corner keys in the rooms' kind, and
 * the pick: the world flown to, `MAKE THIS HOME?`, a name and a colour. The name is drawn by the sky above the planet
 * (`drawHomeLabel`, told by `homeAction`). Kept in this browser only (`home-store.ts`). Not under 640 wide (the phone's
 * layout comes in its own pass). Type and plates only: nothing drawn.
 */
export default function HomeArrival({ minutes }: { minutes: number }) {
  const meters = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters);
  const sandbox = useSyncExternalStore(subscribeToSandbox, sandboxNow, () => CALM);
  // With the windows out (not put away by HIDE WINDOW or SANDBOX) it steps aside: it would sit over the top bar.
  const windowsAway = useSyncExternalStore(subscribeToSiteHidden, siteHidden, siteHiddenOnServer);
  const here = inHome(meters);
  const [saved, setSaved] = useState<Home | null | undefined>(undefined);
  const [key, setKey] = useState<Key>('timeline');
  const [naming, setNaming] = useState<{ system: number; planet: number } | null>(null);
  const [name, setName] = useState('');
  const [colour, setColour] = useState(SWATCH_START);
  const [real, setReal] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const box = useRef<HTMLElement | null>(null);
  const scale = useRef<HTMLDivElement>(null);

  useEffect(() => {
    box.current = document.body;
    let live = true;
    HOME_STORE.of()
      .load()
      .then((home) => live && setSaved(home));
    return () => {
      live = false;
    };
  }, []);

  const now = saved === undefined ? null : homeNow(saved, LAYOUT_VERSION);
  const home = now?.home ?? null;

  // The sky is told the home whenever it changes, and again every two seconds (a sky started again forgets it): out in the
  // cosmos too, for N1's word (`HOME · <NAME>`, card 1b-2).
  useEffect(() => {
    if (now === null) return;
    const send = () => fireBackdropAction('cyclical', homeAction(home === null ? null : { system: home.system, planet: home.planet, name: home.name, colour: home.colour }));
    send();
    const timer = window.setInterval(send, 2000);
    return () => window.clearInterval(timer);
  }, [now === null, home?.system, home?.planet, home?.name, home?.colour]); // eslint-disable-line react-hooks/exhaustive-deps

  // The moment shown, five times a second while inside HOME.
  useEffect(() => {
    if (!here) return;
    const tick = () => setReal(pictureAt() ?? Date.now());
    tick();
    const timer = window.setInterval(tick, 200);
    return () => window.clearInterval(timer);
  }, [here]);

  if (!here || !windowsAway || now === null || real === 0) return null;
  const f = cycleAt(simNow(sandbox.clock, real), minutes).f;
  const liveF = cycleAt(simNow(CALM.clock, real), minutes).f;
  const shownF = preview ?? f;
  const visited = visitedWorld(meters);

  const keep = async (next: Home) => {
    await HOME_STORE.of().save(next);
    setSaved(next);
    setNaming(null);
  };
  /** The scale dragged: the sandbox's clock to that moment of this cycle, shown as a preview until it is let go. */
  const scrub = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = scale.current?.getBoundingClientRect();
    if (rect === undefined || rect.width <= 0) return;
    const at = fOfScale((event.clientX - rect.left) / rect.width);
    setPreview(at);
    const clock = sandboxNow().clock;
    setSandbox({ ...sandboxNow(), clock: scrubTo(clock, Date.now(), momentAt(clock, Date.now(), minutes, at)) });
  };
  const letGo = () => {
    setPreview(null);
    setSandbox({ ...sandboxNow(), clock: backToNow(sandboxNow().clock, Date.now(), minutes) });
  };

  const lines = homeLines(meters, shownF);
  // PREVIEW against the live moment (the shared clock), so a dragged scale reads PREVIEW, and so does the glide back to NOW.
  const words = previewLine(shownF, liveF);
  const keyWord = (k: Key) => (k === 'home' && home === null ? 'PICK ONE' : k.toUpperCase());

  return (
    <>
      <div className="home-arrival-keys z-sky-label max-sm:hidden" data-home-keys="">
        <RoomCornerKeys box={box}>
          {KEYS.map((k) => (
            <button key={k} type="button" className={`whitespace-nowrap ${key === k ? PLATE_ON_BLACK_PRESSED : `${PLATE_ON_BLACK} bg-hardware`}`} aria-pressed={key === k} onClick={() => setKey(k)} data-home-key={k} {...explain(KEY_EXPLAIN[k])}>
              {keyWord(k)}
            </button>
          ))}
        </RoomCornerKeys>
      </div>
      <div className="home-arrival z-sky-label frame bg-hardware text-label max-sm:hidden" data-home-arrival="" data-sandbox-keep="">
        {home === null && lines.map((line) => (
          <div key={line.text} data-home-line={line.from}>
            {line.text}
          </div>
        ))}
        {now.state === 'redealt' && <div data-home-redealt="">{REDEALT}</div>}
        {key === 'timeline' && (
          <>
            {sandbox.on ? (
              <div
                ref={scale}
                className="home-scale"
                data-home-scale=""
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  scrub(event);
                }}
                onPointerMove={(event) => {
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) scrub(event);
                }}
                onPointerUp={letGo}
                onPointerCancel={letGo}
              >
                {MARKS.map((mark) => (
                  <span key={mark.word} className="home-mark" style={{ left: `${mark.f * 100}%` }} title={mark.word} />
                ))}
                <span className="home-here" style={{ left: `${shownF * 100}%` }} />
              </div>
            ) : (
              <button type="button" className={PLATE_ON_BLACK} onClick={openSandbox} data-home-start="" data-explain="OPENS SANDBOX ON YOUR OWN CLOCK, AN HOUR A SECOND, SO THE SCALE BELOW CAN TAKE YOUR HOME THROUGH ITS WHOLE CYCLE">
                [ START ]
              </button>
            )}
            <div className="text-ink-bar" data-home-preview="">
              {words ?? 'NOW'} · {actWord(shownF)}
            </div>
            <div className="time-scale" data-home-seed="">
              {SEED_LINE}
            </div>
          </>
        )}
        {(key === 'entropy' || key === 'life' || key === 'lines') && <div data-home-coming={key}>{COMING[key]}</div>}
        {key === 'home' && home !== null && naming === null && (
          <>
            <div data-home-name="">
              HOME · <span style={{ color: `var(--dye-${SWATCHES[home.colour]?.dye ?? 'moon-ink'})` }}>{home.name}</span>
            </div>
            <button type="button" className={PLATE_ON_BLACK} onClick={() => {
                setName(home.name);
                setColour(home.colour);
                setNaming({ system: home.system, planet: home.planet });
              }} data-home-rename="" data-explain="CHANGES YOUR HOME'S NAME AND ITS COLOUR; THE WORLD STAYS THE SAME">
              [ RENAME ]
            </button>
          </>
        )}
        {key === 'home' && home === null && naming === null && (
          visited === null ? (
            <div data-home-pick="">CLICK A WORLD TO FLY TO IT, THEN MAKE IT HOME. ANY WORLD WILL DO</div>
          ) : (
            <div data-home-plate="">
              MAKE THIS HOME?{' '}
              <button type="button" className={PLATE_ON_BLACK} onClick={() => {
                  setName(now.name);
                  setColour(now.colour);
                  setNaming(visited);
                }} data-home-yes="" data-explain="MAKES THE WORLD YOU FLEW TO YOUR HOME, THEN ASKS ITS NAME AND COLOUR. KEPT IN THIS BROWSER ONLY">
                [ YES ]
              </button>{' '}
              <button type="button" className={PLATE_ON_BLACK} onClick={() => setKey('timeline')} data-home-not-yet="" data-explain="LEAVES THIS WORLD UNPICKED AND GOES BACK TO THE TIMELINE; ANY WORLD CAN BE PICKED LATER">
                [ NOT YET ]
              </button>
            </div>
          )
        )}
        {key === 'home' && naming !== null && (
          <form
            data-home-naming=""
            onSubmit={(event) => {
              event.preventDefault();
              const clean = cleanName(name);
              if (clean !== '') void keep({ system: naming.system, planet: naming.planet, layout: LAYOUT_VERSION, name: clean, colour });
            }}
          >
            <input
              className="home-name-input text-label"
              value={name}
              maxLength={NAME_MOST}
              onChange={(event) => setName(cleanName(event.target.value) + (event.target.value.endsWith(' ') ? ' ' : ''))}
              aria-label="THE NAME OF YOUR HOME"
              placeholder="NAME IT"
              autoFocus
              data-home-input=""
            />
            <div className="home-swatches" role="radiogroup" aria-label="ITS COLOUR">
              {SWATCHES.map((swatch, k) => (
                <button
                  key={swatch.id}
                  type="button"
                  role="radio"
                  aria-checked={colour === k}
                  aria-label={swatch.id.toUpperCase()}
                  className={colour === k ? 'home-swatch home-swatch-on' : 'home-swatch'}
                  style={{ background: `var(--dye-${swatch.dye})` }}
                  onClick={() => setColour(k)}
                  data-home-swatch={swatch.id}
                  data-explain={`WRITES YOUR HOME'S NAME IN ${swatch.id.toUpperCase()}'S COLOUR, OVER THE PLANET AND IN THIS PANEL`}
                />
              ))}
            </div>
            <button type="submit" className={PLATE_ON_BLACK} data-home-keep="" data-explain="KEEPS THE NAME AND COLOUR IN THIS BROWSER; THE NAME THEN SHOWS OVER YOUR PLANET">
              [ KEEP ]
            </button>
          </form>
        )}
      </div>
    </>
  );
}
