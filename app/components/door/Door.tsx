'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SIDE_A, SIDE_B } from '../../lib/disc/places';
import { Vinyl, type Ink } from '../../lib/disc/vinyl';
import { hush, useHeard } from '../../lib/door/hear';
import { NAME_MAX, PEOPLE, personCalled } from '../../lib/door/try-people';
import { comeIn, dyeFor, useSketch, walk, type Step } from '../../lib/door/try-store';
import { SongName } from '../AppleSong';
import Face, { dyeOf } from './Face';
import BackSheet from './BackSheet';
import { FaceLookUp, SongLookUp } from './LookUp';
import { stillAsked, useLately, useSeenHeight } from './use-door';
import { ASKS, Keys, NotNow, useStepBack, useWalk, Waits, WalkHead, WalkKey } from './walk';

/**
 * THE LABEL. The site's record lies there turning, the places going by on its rim, and its label is blank. One makes it
 * one's own: a name on the label, a face on it, a song that makes it turn. Then it becomes the record one turns from then on.
 */
const RIM = [...SIDE_A.filter((each) => !['alerts', 'search', 'profile'].includes(each.key)), ...SIDE_B.filter((each) => ['comic', 'arcade', 'lore'].includes(each.key))];
/** Turning round once: at rest, and with a song on, as a record does. */
const ROUND_MS = 70000;
const PLAYING_MS = 1800;
const IN_MS = 900;
/** How quickly the record goes where a step wants it. */
const SETTLE_MS = 90;
/** The record while one looks through pictures or songs on a phone: small, at the left, what is asked beside it. */
const SMALL = 62;
/** What the head takes of a phone's screen, in pixels: the steps alone, and with the name of the site. */
const HEAD = 60;
const HEAD_FIRST = 150;

const inkOf = (name: string): Ink => {
  const n = Number.parseInt(window.getComputedStyle(document.documentElement).getPropertyValue(name).trim().slice(1), 16) || 0;
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

type Lies = { x: number; y: number; R: number };

/** Where the record lies at a step. On a phone it makes room for what one looks through. */
function restOf(step: Step, w: number, h: number, panel: number): Lies {
  // On a desktop it makes room as well: what one looks through is large.
  if (w > h) return step === 'face' || step === 'song' ? { x: w * 0.83, y: h / 2, R: Math.min(h * 0.44, w * 0.25) } : { x: w * 0.78, y: h / 2, R: h * 0.56 };
  const low = h < 560;
  if (step === 'name') return low ? { x: w / 2, y: HEAD + (h - panel - HEAD) / 2, R: w * 0.7 } : { x: w / 2, y: HEAD_FIRST + w * 0.7, R: w * 0.7 };
  if (step === 'key') return { x: w / 2, y: HEAD + (h - panel - HEAD) / 2, R: Math.max(40, Math.min(w * 0.42, (h - panel - HEAD) / 2 - 8)) };
  return { x: SMALL + 12, y: low ? -90 : HEAD + SMALL + 4, R: SMALL };
}

export default function Door({ phone, onAway, onIn }: { phone: boolean; /** The last step is done. */ onIn: () => void; /** Back to the page one was reading, where there is one. */ onAway?: () => void }) {
  const { draft, step, name, taken, ready, at, on } = useWalk();
  const over = useStepBack(at, onAway !== undefined);
  const lately = useLately();
  const heard = useHeard();
  const seen = useSeenHeight();
  const [back, setBack] = useState(false);
  const [going, setGoing] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const record = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const gone = useRef<number | null>(null);
  const dye = dyeFor(name);
  const now = useRef({ step, playing: false, dye });
  useLayoutEffect(() => {
    now.current = { step, playing: heard !== null, dye };
  });

  // The record is drawn by the same hand as the one inside, so that the one can become the other.
  useLayoutEffect(() => {
    const on_ = canvas.current;
    if (on_ === null) return;
    const vinyl = Vinyl.on(on_);
    const light = document.documentElement.dataset.scheme === 'light';
    const paper = inkOf('--color-paper');
    const white = inkOf('--dye-white');
    const black = inkOf('--dye-black');
    const still = stillAsked();
    let worn = { dye: '', ink: paper };
    let frame = 0;
    let turned = 0;
    let speed = 0;
    let before = performance.now();
    let here: Lies | null = null;
    const draw = (time: number) => {
      const w = box.current?.clientWidth ?? 0;
      const h = box.current?.clientHeight ?? 0;
      const passed = Math.min(250, time - before);
      const rest = restOf(now.current.step, w, h, panel.current?.offsetHeight ?? 0);
      if (worn.dye !== now.current.dye) worn = { dye: now.current.dye, ink: inkOf(`--dye-${now.current.dye}`) };
      // Where the record lies inside (geometry.ts), on a phone: this one goes there.
      const deck: Lies = phone ? { x: w / 2, y: h * 0.77, R: Math.min(w * 0.645, h * 0.4) } : { x: w / 2, y: h / 2, R: h * 2 };
      const t = gone.current === null ? 0 : Math.min(1, (time - gone.current) / (still ? 1 : IN_MS));
      const go = t * t * (3 - 2 * t);
      const want = { x: rest.x + (deck.x - rest.x) * go, y: rest.y + (deck.y - rest.y) * go, R: rest.R + (deck.R - rest.R) * go };
      const near = here === null || still ? 1 : t > 0 ? Math.max(go, 1 - Math.exp(-passed / SETTLE_MS)) : 1 - Math.exp(-passed / SETTLE_MS);
      const from = here ?? want;
      const lies: Lies = { x: from.x + (want.x - from.x) * near, y: from.y + (want.y - from.y) * near, R: from.R + (want.R - from.R) * near };
      here = lies;
      const rush = Math.sin(Math.PI * t);
      // It takes up speed as a record does when the song begins, and loses it again.
      const wanted = still ? 0 : (Math.PI * 2) / (now.current.playing ? PLAYING_MS : ROUND_MS);
      speed += (wanted - speed) * (1 - Math.exp(-passed / 400));
      turned += passed * speed * (1 + rush * 20);
      before = time;
      // On a phone it is drawn only as far down as it is seen: a browser may leave out a drawing that is mostly covered.
      const down = w > h || gone.current !== null ? h : Math.min(h, panel.current?.offsetTop ?? h);
      vinyl?.size(w, down, 2, black, white);
      const field_ = light ? worn.ink : paper;
      vinyl?.draw({ x: lies.x, y: lies.y, radius: lies.R, rim: turned, record: turned, fieldA: field_, fieldB: field_, lightA: worn.ink, lightB: worn.ink, mix: 0, paper, page: 0, face: 1, rush });
      for (const each of [record.current, label.current]) {
        if (each === null) continue;
        each.style.transform = `translate(${lies.x}px, ${lies.y}px)`;
        each.style.setProperty('--door-R', `${lies.R}px`);
        each.style.setProperty('--door-turn', `${turned}rad`);
        each.style.setProperty('--door-out', `${(1 - go) * (lies.R < 120 ? 0 : 1)}`);
      }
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

  // With accounts behind it the door goes when the key has worked and everything is kept.
  const { which, arrived } = useSketch();

  const goIn = () => {
    hush();
    over();
    setGoing(true);
    gone.current = performance.now();
    // (Never at once: the walk's own step back has to be gone first.)
    window.setTimeout(() => {
      if (which !== 'real') comeIn();
      onIn();
    }, stillAsked() ? 200 : IN_MS);
  };

  useEffect(() => {
    if (which !== 'real' || arrived !== true || gone.current !== null) return;
    const timer = window.setTimeout(() => goIn(), 0);
    return () => window.clearTimeout(timer);
  });

  return (
    <div ref={box} className="door door-a" role="dialog" aria-modal="true" aria-label="Come in" style={{ ...dyeOf(dye), height: seen ?? undefined }} data-step={step} data-going={going || undefined} data-low={(seen !== null && seen < 560) || undefined}>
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
      <div ref={label} className="door-record">
        <div className="door-label" data-face={step !== 'name' || undefined}>
          {step === 'name' ? (
            <form
              className="door-label-form"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                if (ready) field.current?.blur();
                on();
              }}
            >
              <label htmlFor="door-name">{name === '' ? ASKS.name.asks : 'I AM'}</label>
              <input ref={field} id="door-name" value={draft.name} onChange={(event) => walk({ name: event.target.value })} maxLength={NAME_MAX} autoComplete="nickname" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="next" data-long={[...name].length > 9 || undefined} data-door-name />
            </form>
          ) : (
            <Face of={{ name, dye, picture: draft.picture }} large />
          )}
        </div>
      </div>
      <div className="door-head">
        {step === 'name' ? (
          <div className="door-title">
            <h1>DEBASER</h1>
            <p>A comic and its people.</p>
          </div>
        ) : null}
        <WalkHead at={at} />
      </div>
      <div ref={panel} className="door-panel">
        {step === 'name' ? null : <h2 className="door-asks">{ASKS[step].asks}</h2>}
        {step === 'song' ? <p className="door-chosen">{draft.song === null ? 'Touch one and you hear it.' : <SongName title={draft.song.title} src={draft.song.hear} cut />}</p> : null}
        {step === 'face' ? <FaceLookUp taken={draft.picture} onTake={(picture) => walk({ picture })} /> : null}
        {step === 'song' ? <SongLookUp taken={draft.song} onTake={(song) => walk({ song })} /> : null}
        <div className="door-foot">
          <Waits />
          {step === 'name' && onAway === undefined && lately !== null ? (
            <p className="door-lately" aria-live="off">
              <strong>{lately.who}</strong> {lately.words}
            </p>
          ) : null}
          {step === 'key' ? <Keys way="new" onDone={goIn} /> : <WalkKey step={step} name={name} taken={taken?.name ?? null} ready={ready} onOn={on} onBack={() => setBack(true)} />}
          {step === 'name' ? (
            <button type="button" className="door-word" onClick={() => setBack(true)} data-door-before data-explain="For somebody who already has a name here.">
              I HAVE BEEN HERE BEFORE
            </button>
          ) : null}
          {step === 'name' && onAway !== undefined ? (
            <NotNow
              onAway={() => {
                over();
                onAway();
              }}
            />
          ) : null}
        </div>
      </div>
      {back ? <BackSheet who={which === 'real' ? null : (personCalled(name) ?? PEOPLE[0])} onClose={() => setBack(false)} /> : null}
    </div>
  );
}
