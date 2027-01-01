'use client';

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { SIDE_A, SIDE_B } from '../../lib/disc/places';
import { Vinyl, type Ink } from '../../lib/disc/vinyl';
import { NAME_MAX } from '../../lib/door/try-people';
import { comeIn } from '../../lib/door/try-store';
import { dyeOf } from './Face';
import KeepSheet from './KeepSheet';
import { stillAsked, useLately, useName, useSeenHeight } from './use-door';

/**
 * Sketch A, THE LABEL. The site's record lies there turning, the places going by on its rim, and its label is blank. One writes
 * one's name on it, and it is one's own: it spins up and becomes the record one turns from then on.
 */
const RIM = [...SIDE_A.filter((each) => !['alerts', 'search', 'profile'].includes(each.key)), ...SIDE_B.filter((each) => ['comic', 'arcade', 'lore'].includes(each.key))];
const MINE = 'daffodil';
/** Turning round once, at rest, and how long coming in takes. */
const ROUND_MS = 70000;
const IN_MS = 900;
/** What the name of the site takes of a phone's screen, over the record. */
const TITLE = 108;

const inkOf = (name: string): Ink => {
  const n = Number.parseInt(window.getComputedStyle(document.documentElement).getPropertyValue(name).trim().slice(1), 16) || 0;
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

type Lies = { x: number; y: number; R: number };

export default function DoorA({ phone }: { phone: boolean }) {
  const { typed, type, name, taken, ready } = useName();
  const lately = useLately();
  const seen = useSeenHeight();
  const [back, setBack] = useState(false);
  const [going, setGoing] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const record = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const gone = useRef<number | null>(null);

  // The record is drawn by the same hand as the one inside, so that the one can become the other.
  useLayoutEffect(() => {
    const at = canvas.current;
    const inside = record.current;
    if (at === null || inside === null) return;
    const vinyl = Vinyl.on(at);
    const light = document.documentElement.dataset.scheme === 'light';
    const paper = inkOf('--color-paper');
    const dye = inkOf(`--dye-${MINE}`);
    const field_ = light ? dye : paper;
    const white = inkOf('--dye-white');
    const black = inkOf('--dye-black');
    const still = stillAsked();
    let frame = 0;
    let turned = 0;
    let before = performance.now();
    let here: Lies | null = null;
    const draw = (now: number) => {
      const w = box.current?.clientWidth ?? 0;
      const h = box.current?.clientHeight ?? 0;
      const low = h < 560;
      const free = h - (foot.current?.offsetHeight ?? 0);
      const rest: Lies = w > h ? { x: w * 0.68, y: h / 2, R: h * 0.56 } : low ? { x: w / 2, y: free / 2, R: w * 0.76 } : { x: w / 2, y: TITLE + w * 0.76, R: w * 0.76 };
      // Where the record lies inside (geometry.ts), on a phone: this one goes there.
      const deck: Lies = phone ? { x: w / 2, y: h * 0.77, R: Math.min(w * 0.645, h * 0.4) } : { x: w / 2, y: h / 2, R: h * 2 };
      const t = gone.current === null ? 0 : Math.min(1, (now - gone.current) / (still ? 1 : IN_MS));
      const go = t * t * (3 - 2 * t);
      const want = { x: rest.x + (deck.x - rest.x) * go, y: rest.y + (deck.y - rest.y) * go, R: rest.R + (deck.R - rest.R) * go };
      // (The keyboard coming up moves it without a jump.)
      const near = gone.current !== null || here === null ? 1 : Math.min(1, (now - before) / 70);
      const lies: Lies = here === null ? want : { x: here.x + (want.x - here.x) * near, y: here.y + (want.y - here.y) * near, R: here.R + (want.R - here.R) * near };
      here = lies;
      const rush = Math.sin(Math.PI * t);
      if (!still) turned += ((now - before) / ROUND_MS) * Math.PI * 2 * (1 + rush * 42);
      before = now;
      vinyl?.size(w, h, 2, black, white);
      vinyl?.draw({ x: lies.x, y: lies.y, radius: lies.R, rim: turned, record: turned, fieldA: field_, fieldB: field_, lightA: dye, lightB: dye, mix: 0, paper, page: 0, face: 1, rush });
      inside.style.transform = `translate(${lies.x}px, ${lies.y}px) scale(${lies.R / rest.R})`;
      inside.style.setProperty('--door-R', `${rest.R}px`);
      inside.style.setProperty('--door-turn', `${turned}rad`);
      inside.style.setProperty('--door-out', `${1 - go}`);
      frame = window.requestAnimationFrame(draw);
    };
    draw(performance.now());
    return () => {
      window.cancelAnimationFrame(frame);
      vinyl?.release();
    };
  }, [phone]);

  useEffect(() => {
    if (!phone) field.current?.focus();
  }, [phone]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready || going) return;
    field.current?.blur();
    setGoing(true);
    gone.current = performance.now();
    window.setTimeout(() => comeIn({ name, dye: MINE, picture: null, words: '', song: null, kept: false }), stillAsked() ? 20 : IN_MS);
  };

  return (
    <div ref={box} className="door door-a" role="dialog" aria-modal="true" aria-label="Come in" style={{ ...dyeOf(MINE), height: seen ?? undefined }} data-going={going || undefined} data-low={(seen !== null && seen < 560) || undefined}>
      <canvas ref={canvas} className="door-vinyl" aria-hidden="true" />
      <div ref={record} className="door-record">
        <div className="door-rim" aria-hidden="true">
          {RIM.map((each, index) => (
            <span key={each.key} style={{ transform: `rotate(${index / RIM.length}turn) translateY(calc(var(--door-R) * -0.9)) translate(-50%, -50%)` }}>
              {each.label}
            </span>
          ))}
        </div>
      </div>
      <form className="door-a-form" onSubmit={submit} noValidate>
        <LabelAt record={record}>
          <label htmlFor="door-name">{name === '' ? 'WRITE YOUR NAME' : 'THIS IS'}</label>
          <input
            ref={field}
            id="door-name"
            value={typed}
            onChange={(event) => type(event.target.value)}
            maxLength={NAME_MAX}
            autoComplete="nickname"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            data-long={[...name].length > 9 || undefined}
            data-door-name
          />
        </LabelAt>
        <div className="door-title">
          <h1>DEBASER</h1>
          <p>A comic and its people.</p>
        </div>
        <div ref={foot} className="door-foot">
          <p className="door-lately" aria-live="off">
            <strong>{lately.who}</strong> {lately.words}
          </p>
          <DoorKeys name={name} taken={taken?.name ?? null} ready={ready} onBack={() => setBack(true)} />
        </div>
      </form>
      {back ? <KeepSheet way="back" name={taken?.name ?? ''} onClose={() => setBack(false)} onDone={(called) => comeIn({ name: called, dye: taken?.dye ?? MINE, picture: taken?.picture ?? null, words: taken?.words ?? '', song: taken?.song ?? null, kept: true })} /> : null}
    </div>
  );
}

/** The label in the middle of the record: it stays upright while the record turns, and moves with it. */
function LabelAt({ record, children }: { record: React.RefObject<HTMLDivElement | null>; children: React.ReactNode }) {
  const label = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    let frame = 0;
    const follow = () => {
      if (label.current !== null && record.current !== null) {
        label.current.style.transform = record.current.style.transform;
        label.current.style.setProperty('--door-R', record.current.style.getPropertyValue('--door-R'));
      }
      frame = window.requestAnimationFrame(follow);
    };
    follow();
    return () => window.cancelAnimationFrame(frame);
  }, [record]);
  return (
    <div ref={label} className="door-label-at">
      <div className="door-label">{children}</div>
    </div>
  );
}

/** The one thing to press, and under it the way for who has been here before. Both doors end in it. */
export function DoorKeys({ name, taken, ready, onBack }: { name: string; taken: string | null; ready: boolean; onBack: () => void }) {
  return (
    <>
      {taken !== null ? (
        <p className="door-note" role="alert">
          {taken} is somebody here already. Is that you?
        </p>
      ) : null}
      {taken !== null ? (
        <button type="button" className="door-go" onClick={onBack} data-door-thats-me data-explain="Shows the ways to come back as yourself.">
          YES, THAT IS ME
        </button>
      ) : (
        <button type="submit" className="door-go" aria-disabled={!ready} data-door-go data-explain="Comes in under the name written above.">
          {name === '' ? 'COME IN' : `COME IN AS ${name}`}
        </button>
      )}
      <p className="door-small">We keep your name and what you post. No e-mail, no password.</p>
      <button type="button" className="door-word" onClick={onBack} data-door-before data-explain="For somebody who already has a name here.">
        I HAVE BEEN HERE BEFORE
      </button>
    </>
  );
}
