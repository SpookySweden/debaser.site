'use client';

import { useCallback, useRef, useState } from 'react';
import DiscFoot from '../../../disc/DiscFoot';
import Books from './Books';
import Essays from './Essays';
import FindRead from './FindRead';
import { keepPart, keptNow } from './kept';
import News from './News';
import Papers from './Papers';
import Sideways from './Sideways';
import { behind, useSteps } from './steps';
import { useHeld } from './use-held';
import { NOT_THE_LIST, useTurns } from './use-turns';

export type ReadPart = 'news' | 'essays' | 'books' | 'papers';
const PARTS: readonly { id: ReadPart; label: string; explain: string }[] = [
  { id: 'news', label: 'NEWS', explain: 'Shows the newest headlines.' },
  { id: 'essays', label: 'ESSAYS', explain: 'Shows long reads, and new research.' },
  { id: 'books', label: 'BOOKS', explain: 'Shows books that open here.' },
  { id: 'papers', label: 'OLD PAPERS', explain: 'Shows newspapers of this day long ago, and old magazines.' },
];
const isPart = (value: string | undefined): value is ReadPart => PARTS.some((each) => each.id === value);

/** READ: four ways of reading, each set as one looks for that: by the hour, by what it is about, by its name, by its face. */
export default function ReadView({ chosen, onDoors }: { /** Come in by the three doors just now: back leads to them. */ chosen: boolean; onDoors: () => void }) {
  const [part, setPart] = useState<ReadPart>(() => {
    const kept = keptNow().parts.read;
    return isPart(kept) ? kept : 'news';
  });
  const [today] = useState(() => Date.now());
  // (Back from the reader: FIND is as it was left, with its words.)
  const [found, setFound] = useHeld<string | null>('read:find', null);
  const [back] = useState(() => ({ chosen: behind() > (found === null ? 0 : 1), finding: found !== null && behind() > 0 }));
  const [finding, setOpen] = useState(back.finding);
  const setFinding = (on: boolean) => {
    setOpen(on);
    setFound(on ? '' : null);
  };
  const deep = chosen || back.chosen ? 1 : 0;
  const top = useRef<HTMLDivElement>(null);
  useSteps(deep + (finding ? 1 : 0), () => (finding ? setFinding(false) : onDoors()));
  const list = useRef<HTMLDivElement>(null);
  const put = useCallback((to: ReadPart) => {
    setPart(to);
    keepPart('read', to);
  }, []);
  const { turn, aim } = useTurns(top, PARTS, part, put);
  return (
    <div ref={top} className="way way-read">
      <nav className="way-parts" aria-label="What to read">
        {PARTS.map((each) => (
          <button key={each.id} type="button" aria-pressed={part === each.id} onClick={() => turn(each.id)} data-explain={`${each.explain} Touch another word for the others.`}>
            {each.label}
          </button>
        ))}
      </nav>
      <div ref={list} className="way-goes">
        {part === 'news' ? <News today={today} /> : part === 'essays' ? <Essays /> : part === 'books' ? <Books /> : <Papers today={today} />}
      </div>
      <Sideways slides={list} within=".disc-page" but={NOT_THE_LIST} aim={aim} />
      {finding ? <FindRead part={part} today={today} had={found ?? ''} onTyped={setFound} /> : null}
      <DiscFoot
        stays
        left={
          <button type="button" className="disc-foot-word disc-foot-line disc-foot-left" onClick={() => (finding ? setFinding(false) : onDoors())} data-explain={finding ? 'Goes back to the list, where you were.' : 'Watch, read or listen: choose again.'}>
            {finding ? '‹ BACK' : 'READ ▾'}
          </button>
        }
        right={
          <button type="button" className="disc-foot-word disc-foot-line" onClick={() => setFinding(true)} data-explain="Looks for something to read, by its name or a word in it.">
            FIND
          </button>
        }
      />
    </div>
  );
}
