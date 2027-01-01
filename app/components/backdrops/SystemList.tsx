'use client';

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent } from 'react';
import { marksNow, subscribeToMarks } from '../../lib/backdrops/marks';
import { fireBackdropAction } from '../../lib/backdrops/runtime';
import { pickerWanted, subscribeToWorldsAway, worldsAway } from '../../lib/backdrops/system-away';
import { PICKER_ON, WORLD_HUSH, WORLD_MOON, WORLD_OVER, WORLD_PICK, type SystemSays } from '../../lib/backdrops/system-list';
import { explain } from '../../lib/ui/explain';

/** How often the address's asking is said again until the sky answers (its thread may still be starting). */
const AGAIN_MS = 700;
const say = (action: string): void => fireBackdropAction('cyclical', action);
const over = (p: number) => ({
  onPointerEnter: () => say(WORLD_OVER + p),
  onPointerLeave: () => say(`${WORLD_OVER}-2`),
  onFocus: () => say(WORLD_OVER + p),
  onBlur: () => say(`${WORLD_OVER}-2`),
});
/** A press made with the pointer gives the page its keys back (the arrows, + and -, ESC fly the sky from the bare page). */
const press = (action: string) => (event: MouseEvent<HTMLButtonElement>): void => {
  say(action);
  if (event.detail > 0) event.currentTarget.blur();
};
/** The list's keys, in order; a card's own ones, without its moons'. */
const keysIn = (box: HTMLElement): HTMLElement[] => [...box.querySelectorAll<HTMLElement>('[data-system-key]')];
const cardsIn = (box: HTMLElement): HTMLElement[] => keysIn(box).filter((key) => key.dataset.systemKey !== 'moon' && !(key as HTMLButtonElement).disabled);

const pickedIn = (box: HTMLElement): HTMLElement | null => box.querySelector<HTMLElement>('[aria-current="true"]');
/** So many moons' letters stand in a row. */
const MOONS_A_ROW = 7;

/**
 * THE PICKER's list (docs/lanes/picker/REPORT.md): the sun one is at and its worlds, as keys at the left, over the corner's words and behind every window. What is in it is the sky's to say
 * (`../../lib/backdrops/cyclical/system-says.ts`); a press goes there, pointing at one rings it in the sky. Its room is kept from the moment a sun is followed, before it is seen, so that the view settles once.
 * What is said of the one picked has a place of its own at the foot, as large as the largest of them needs: a press moves no card.
 * Short of room its second lines go first (the picked one keeps its own), then it scrolls. L goes into it from the bare page; up, down and Enter there; L or ESC gives the keys back.
 */
export default function SystemList({ hidden, words: worded }: { hidden: boolean; /** Whether the corner's words are there, which it stands over. */ words: boolean }) {
  const marks = useSyncExternalStore(subscribeToMarks, marksNow, () => null);
  const away = useSyncExternalStore(subscribeToWorldsAway, worldsAway, () => false);
  const box = useRef<HTMLElement>(null);
  const now = marks?.system, answered = now !== undefined, hush = hidden || away;
  useEffect(() => {
    if (answered || !pickerWanted()) return;
    say(PICKER_ON);
    const timer = window.setInterval(() => say(PICKER_ON), AGAIN_MS);
    return () => window.clearInterval(timer);
  }, [answered]);
  // (Said again as another system comes: the sky may not have been there to hear it.)
  const k = now?.k ?? -1;
  useEffect(() => {
    if (answered) say(WORLD_HUSH + (hush ? '1' : '0'));
  }, [answered, hush, k]);
  // (Gone, the last one stands while it fades.)
  const [last, setLast] = useState<SystemSays | null>(null);
  const there = now !== undefined && now.k >= 0 && !hush;
  if (there && now !== last) setLast(now);
  const says = there ? now : last;
  const up = there && now.up;
  useLayoutEffect(() => {
    const list = box.current;
    if (list === null) return;
    const lay = () => {
      const words = document.querySelector('[data-cyclical-readout]')?.getBoundingClientRect();
      if (words !== undefined && words.height > 0) list.style.setProperty('--system-foot', `${Math.round(window.innerHeight - words.top)}px`);
      else list.style.removeProperty('--system-foot');
      const home = document.querySelector('[data-home-arrival]')?.getBoundingClientRect();
      if (home !== undefined && home.height > 0) list.style.setProperty('--system-head', `${Math.round(home.bottom)}px`);
      else list.style.removeProperty('--system-head');
      list.dataset.tight = 'no';
      if (list.scrollHeight > list.clientHeight + 1) list.dataset.tight = 'yes';
      if (list.scrollHeight > list.clientHeight + 1) list.dataset.scrolls = '';
      else delete list.dataset.scrolls;
    };
    lay();
    const words = document.querySelector('[data-cyclical-readout]');
    const watch = new ResizeObserver(lay);
    if (words !== null) watch.observe(words);
    window.addEventListener('resize', lay);
    return () => {
      watch.disconnect();
      window.removeEventListener('resize', lay);
    };
  }, [says, worded]);
  useEffect(() => {
    if (!up) return;
    const key = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'l' || event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target !== document.body) return;
      // (Heard last, as V and W are: a window that took it keeps it.)
      window.setTimeout(() => {
        const list = box.current;
        if (event.defaultPrevented || list === null) return;
        (pickedIn(list) ?? cardsIn(list)[0])?.focus();
      }, 0);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [up]);
  const inList = (event: ReactKeyboardEvent<HTMLElement>) => {
    const list = box.current, at = document.activeElement as HTMLElement | null;
    if (list === null || at === null || event.ctrlKey || event.metaKey || event.altKey) return;
    const by = event.key;
    if (by === 'Escape' || by.toLowerCase() === 'l') at.blur();
    else if (by === 'ArrowDown' || by === 'ArrowUp') {
      const cards = cardsIn(list), card = at.closest('[data-system-card]')?.querySelector<HTMLElement>('[data-system-key]') ?? at;
      const from = cards.indexOf(card);
      (from < 0 ? pickedIn(list) : cards[Math.max(0, Math.min(cards.length - 1, from + (by === 'ArrowDown' ? 1 : -1)))])?.focus();
    } else if (by === 'ArrowRight' || by === 'ArrowLeft') {
      // (The moons are those of the world picked: right from any card goes in to them, left from the first of them back to its card.)
      const moons = keysIn(list).filter((key) => key.dataset.systemKey === 'moon'), to = moons.indexOf(at) + (by === 'ArrowRight' ? 1 : -1);
      if (to < 0) { if (moons.includes(at)) pickedIn(list)?.focus(); } else moons[Math.min(moons.length - 1, to)]?.focus();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  };
  if (says === null || says === undefined) return null;
  const one = says.worlds.find((world) => world.p === says.picked);
  const rows = Math.ceil(Math.max(0, ...says.worlds.map((world) => world.moons.length)) / MOONS_A_ROW);
  return (
    <nav ref={box} className="system-list z-sky-corner frame bg-hardware max-sm:hidden" aria-label="THE WORLDS OF THIS SUN" data-system-list="" data-up={up ? 'yes' : 'no'} data-room={there ? '' : undefined} data-sandbox-keep="" inert={!up} onKeyDown={inList}>
      <div className="system-card" data-system-card="sun">
        <button type="button" className="system-key" data-system-key="sun" aria-current={says.picked < 0 ? 'true' : undefined} onClick={press(`${WORLD_PICK}-1`)} {...over(-1)} {...explain('Back out to the sun and all its worlds together.', 'PRESS ONE OF ITS WORLDS TO GO THERE')}>
          <span className="system-name">{says.name}</span>
          <span className="system-line">{says.line}</span>
        </button>
      </div>
      {says.worlds.map((world) => {
        const picked = world.p === says.picked;
        return (
          <div key={world.p} className="system-card" data-system-card={world.p}>
            <button type="button" className="system-key" data-system-key="world" disabled={world.still} aria-current={picked ? 'true' : undefined} onClick={press(WORLD_PICK + world.p)} {...over(world.p)} {...explain('Goes to this world and stays beside it as it goes round.', 'POINT AT IT TO SEE WHERE IT IS IN THE SKY')}>
              <span className="system-name">{world.name}</span>
              <span className="system-line">{world.line}</span>
            </button>
          </div>
        );
      })}
      {says.worlds.length === 0 ? null : (
        <div className="system-more" data-system-more="" style={{ '--moon-rows': rows } as CSSProperties}>
          {one === undefined ? (
            <>
              <div>PRESS A WORLD TO GO THERE</div>
              <div>L: BY THE KEYBOARD</div>
            </>
          ) : (
            <>
              {one.facts.map((fact) => (
                <div key={fact.label} className="system-fact">
                  <span>{fact.label}</span>
                  <span>{fact.text}</span>
                </div>
              ))}
              {one.moons.length === 0 ? null : (
                <>
                  <div>{one.moons.length === 1 ? 'ITS MOON' : 'ITS MOONS'}</div>
                  <div className="system-moons">
                    {one.moons.map(({ m, letter }) => (
                      <button key={m} type="button" className="system-moon" data-system-key="moon" aria-pressed={says.moon === m} aria-label={`MOON ${letter}`} onClick={press(WORLD_MOON + m)} {...explain('Steps back until all its moons are in sight, and rings this one.', 'PRESS IT AGAIN TO TAKE THE RING AWAY')}>
                        {letter}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </nav>
  );
}
