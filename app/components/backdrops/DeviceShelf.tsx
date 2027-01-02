'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ageWords } from '../../lib/backdrops/cyclical/cosmology';
import { CYCLE_EPOCH, universeMs } from '../../lib/backdrops/cyclical/cycle';
import { endsOutlasted, energyAt, goesOn, KEPT_AS, ownAt, paceToOutlast, PAST_THE_TURN, RATES, readHeld, readKept, stands, universesLeft, yearsLeft, type Held } from '../../lib/backdrops/cyclical/device';
import { DEVICE_READING, DEVICE_SAYS, isDeviceAnswer, WHERE } from '../../lib/backdrops/cyclical/device-switch';
import { cycleMs, sandboxNow, scrubTo, setSandbox, simNow, watching, type SimClock } from '../../lib/backdrops/cyclical/sandbox';
import { backdropMeters, fireBackdropAction, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { nextBackdropScene } from '../../lib/backdrops/scene-road';
import { PLATE_ON_BLACK, PLATE_ON_BLACK_PRESSED } from '../../lib/ui/controls';
import SpriteSlot from '../SpriteSlot';

/**
 * THE DEVICE in SANDBOX's strip (`?device=1`; its law: `device.ts`, its sky: `device-live.ts`): a row under the keys, shown by `[ DEVICE ]`. It keeps the one record there is, in this browser only, and is the only one that
 * writes it: the sky is told it each second and answers when asked. The device's own picture is a slot: a drawing, never code.
 */

/** How long `[ SEE IT OUTLAST THE END ]` takes, from wherever the universe is to past the next one's first suns; and no quicker than this many times LIVE, or the next opening would go by unseen (`dive.ts` draws none faster than 100). */
const OUTLAST = { ms: 45_000, most: 90 };
const RATE_WORDS: Readonly<Record<string, string>> = { '0.001': '1/1000', '0.01': '1/100', '0.1': '1/10', '1': 'AS OUTSIDE', '10': 'x10' };

const load = (): Held | null => {
  try {
    return readKept(window.localStorage.getItem(KEPT_AS));
  } catch {
    return null;
  }
};
/** Written to this browser; false: it refused. */
const write = (held: Held | null): boolean => {
  try {
    if (held === null) window.localStorage.removeItem(KEPT_AS);
    else window.localStorage.setItem(KEPT_AS, JSON.stringify(held));
    return true;
  } catch {
    return false;
  }
};
const tell = (held: Held | null): void => fireBackdropAction('cyclical', DEVICE_SAYS.held + JSON.stringify(held));
/** Asks the sky for something, and waits for its answer. */
async function ask(word: string): Promise<{ held: Held | null; why: string }> {
  const answer = nextBackdropScene();
  fireBackdropAction('cyclical', word);
  const said = await answer;
  return isDeviceAnswer(said) ? { held: readHeld(said.device), why: said.why } : { held: null, why: 'THE SKY DID NOT ANSWER. TRY AGAIN' };
}

/** `0.9`, `3.4`, `120`. */
const few = (n: number): string => (n >= 1000 ? Math.round(n).toLocaleString('en-US') : n >= 10 ? n.toFixed(0) : n >= 1 ? n.toFixed(1) : n.toPrecision(1));

/** `shown`: its row is open; shut, what is protected goes on all the same. */
export default function DeviceShelf({ shown, clock, real, minutes }: { shown: boolean; clock: SimClock; real: number; minutes: number }) {
  const [held, setHeld] = useState<Held | null>(load);
  const heldRef = useRef(held);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  /** `[ LET GO ]` was pressed once. */
  const [sure, setSure] = useState(false);
  const meters = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters);
  const where = meters.find((meter) => meter.id === DEVICE_READING)?.value ?? WHERE.outside;
  const sim = simNow(clock, real);
  const length = cycleMs(minutes);

  /** The one way the record changes: here, in the browser, and in the sky. */
  const keep = useCallback((next: Held | null) => {
    heldRef.current = next;
    setHeld(next);
    if (!write(next)) setWord('THIS BROWSER WOULD NOT KEEP IT: IT LASTS UNTIL THE PAGE IS CLOSED');
    tell(next);
  }, []);

  // ITS CLOCK. Each time the universe's own clock is another (paused, quicker, dragged, home again), what has gone by within is written down by the old one, and it goes on by the new: nothing within moves for a drag.
  const before = useRef<SimClock | null>(null);
  useEffect(() => {
    const was = before.current;
    before.current = clock;
    const now = heldRef.current;
    if (now === null || now.state === 'laid' || was === clock) return;
    const at = universeMs(Date.now());
    const from = was === null ? now.at : simNow(was, at);
    keep(goesOn(was === null ? { ...now, runs: false } : now, from, { to: simNow(clock, at), runs: clock.own }));
  }, [clock, keep]);
  // SANDBOX shut: it stands where it is.
  useEffect(
    () => () => {
      const now = heldRef.current;
      const was = before.current;
      if (now === null || now.state === 'laid' || was === null) return;
      const at = simNow(was, universeMs(Date.now()));
      const still = goesOn(now, at, { runs: false });
      write(still);
      tell(still);
    },
    [],
  );
  // Told again each second (a sky begun again knows nothing), and written down.
  useEffect(() => {
    tell(heldRef.current);
    const timer = window.setInterval(() => {
      const now = heldRef.current;
      tell(now);
      const was = before.current;
      if (now !== null && now.state !== 'laid' && was !== null) write(goesOn(now, simNow(was, universeMs(Date.now())), {}));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const own = held === null ? 0 : ownAt(held, sim);
  const n = Math.floor((sim - CYCLE_EPOCH) / length);
  const f = (sim - CYCLE_EPOCH) / length - n;
  const sameCount = held === null || held.minutes === minutes;
  const home = held !== null && sameCount && n === held.n;

  // ITS SUN HAS BURNT OUT: the shell opens, as it is.
  const over = held !== null && held.state === 'sealed' && !stands(held, own);
  useEffect(() => {
    if (!over) return;
    const now = heldRef.current;
    if (now === null) return;
    setWord(`THE SUN OF ${now.name} HAS BURNT OUT, AND WITH ITS LIGHT THE SHELL WENT`);
    keep(home ? { ...goesOn(now, simNow(sandboxNow().clock, universeMs(Date.now())), { rate: 1 }), state: 'open' } : null);
  }, [over, home, keep]);
  // Let go in its own universe, it goes with that one.
  const ended = held !== null && held.state === 'open' && !home;
  useEffect(() => {
    if (ended) keep(null);
  }, [ended, keep]);

  const run = async (act: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setSure(false);
    setWord('');
    try {
      await act();
    } finally {
      setBusy(false);
    }
  };
  const seal = () =>
    run(async () => {
      const said = await ask(DEVICE_SAYS.seal);
      if (said.held === null) return setWord(said.why);
      const at = universeMs(Date.now());
      before.current = sandboxNow().clock;
      keep(goesOn({ ...said.held, runs: sandboxNow().clock.own }, said.held.at, { to: simNow(sandboxNow().clock, at) }));
    });
  const say = (word: string) => run(async () => setWord((await ask(word)).why));
  /** What was seen within since is newer in the sky's record than in this one: taken over as one comes out. */
  const go = (word: string) =>
    run(async () => {
      const said = await ask(word);
      const now = heldRef.current;
      if (said.held !== null && now !== null) keep({ ...now, kept: said.held.kept, place: said.held.place, pattern: said.held.pattern });
      setWord(said.why);
    });
  /** The universe run on to its end, through it, and on into the next one past its first suns. */
  const outlast = () => {
    const at = universeMs(Date.now());
    const from = simNow(sandboxNow().clock, at);
    const to = CYCLE_EPOCH + (Math.floor((from - CYCLE_EPOCH) / length) + 1 + PAST_THE_TURN) * length;
    fireBackdropAction('cyclical', DEVICE_SAYS.inside);
    setWord('');
    setSandbox({ ...sandboxNow(), clock: { own: true, anchorReal: at, anchorSim: from, speed: Math.min(OUTLAST.most, (to - from) / OUTLAST.ms), paused: false, watch: { to }, glide: null, pace: 0, world: 0, length } });
  };
  /** The universe after its own (or the one there is, past that) as far on as this one is, and there, where its pattern has grown. */
  const ahead = () =>
    run(async () => {
      const now = heldRef.current;
      if (now === null) return;
      const at = universeMs(Date.now());
      const here = sandboxNow().clock;
      const to = now.state === 'laid' && now.into !== undefined ? now.into : Math.max(n, now.n + 1);
      // (Where its first suns shine, and not yet the end: a third of the way on, if it is not there now.)
      if (n !== to || f < 0.3 || f > 0.6) setSandbox({ ...sandboxNow(), clock: scrubTo(here, at, CYCLE_EPOCH + (to + 0.34) * length) });
      await new Promise((done) => setTimeout(done, 250));
      const said = await ask(DEVICE_SAYS.ahead);
      if (said.held !== null && heldRef.current !== null && heldRef.current.state !== 'laid') keep({ ...heldRef.current, kept: said.held.kept, place: said.held.place, pattern: said.held.pattern });
      setWord(said.why);
    });
  const layDown = () => {
    const now = heldRef.current;
    if (now === null) return;
    setSure(false);
    keep({ ...goesOn(now, sim, { runs: false }), state: 'laid', into: n });
    setWord(`LAID DOWN IN UNIVERSE ${n.toLocaleString('en-US')}: IT GROWS THERE, IN YOUR SANDBOX ALONE`);
  };
  const letGo = () => {
    if (!sure) return setSure(true);
    setSure(false);
    const now = heldRef.current;
    if (now === null) return;
    const open = now.state === 'sealed' && home && f < 0.85;
    keep(open ? { ...goesOn(now, sim, { rate: 1 }), state: 'open' } : null);
    setWord(open ? `${now.name} IS A PART OF ITS UNIVERSE AGAIN, AS OLD AS IT HAS BECOME` : `${now.name} IS LET GO`);
  };

  if (!shown) return null;
  const key = (id: string, label: string, explain: string, act: () => void, on = false) => (
    <button key={id} type="button" className={on ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK} onClick={act} disabled={busy} data-sandbox-key={`device-${id}`} data-explain={explain}>
      {label}
    </button>
  );
  const inside = where === WHERE.within || where === WHERE.alone;
  const sealed = held !== null && held.state === 'sealed';
  const energy = held === null ? 0 : energyAt(held, own);
  const left = held === null ? 0 : universesLeft(held, own);
  const ends = held === null || !sameCount ? 0 : endsOutlasted(held, sim);

  return (
    <div className="sandbox-scenes" data-device-shelf="" data-device-state={held?.state ?? 'none'} data-device-where={where}>
      <div className="sandbox-row">
        <SpriteSlot src="/assets/sprites/omega-device.png" alt="" width={24} height={24} title="THE DEVICE: waits for its drawing (assets/sprites/omega-device.png)" />
        <span className="text-ink-bar">DEVICE</span>
        {(held === null || held.state !== 'sealed') && [
          key('find', '[ FIND ONE ]', 'TAKES YOU TO A SUN WITH WORLDS AND MUCH OF ITS LIFE BEFORE IT, NEAR WHERE YOU ARE', () => void say(DEVICE_SAYS.find)),
          key('seal', '[ PROTECT THIS SYSTEM ]', 'CLOSES A SHELL ROUND THE SUN YOU ARE AT AND ITS WORLDS: LIGHT COMES IN, NOTHING GOES OUT, AND NOTHING THAT HAPPENS OUTSIDE CAN TOUCH IT, NOT EVEN THE END', () => void seal()),
        ]}
        {sealed && [
          inside
            ? key('out', '[ OUTSIDE ]', 'OUT ABOVE THE MAP OF THE UNIVERSE THERE IS NOW: WHAT YOU PROTECTED IS NOT ON IT', () => void go(DEVICE_SAYS.outside))
            : key('in', '[ INSIDE ]', 'INTO THE SHELL, TO WHAT YOU PROTECTED', () => void go(DEVICE_SAYS.inside)),
          key('outlast', '[ SEE IT OUTLAST THE END ]', 'RUNS THE UNIVERSE ON TO ITS END, THROUGH IT, AND INTO THE NEXT ONE IN ABOUT 45 SECONDS, SEEN FROM WITHIN. ANY PRESS OR KEY STOPS IT', outlast, watching(clock, real)),
          key('ahead', '[ LOOK AHEAD ]', 'INTO THE NEXT UNIVERSE, TO WHERE ITS PATTERN WOULD GROW AGAIN: THE SAME WORLDS IN THE SAME ORDER, AT ANOTHER SIZE. DRAG THE STRIP THROUGH ITS HOUR', () => void ahead()),
          key('let-go', sure ? '[ SURE? ]' : '[ LET GO ]', 'OPENS THE SHELL. IN ITS OWN UNIVERSE IT IS A PART OF IT AGAIN; AFTER THAT ONE HAS ENDED IT IS GONE. IT ASKS ONCE MORE FIRST', letGo),
        ]}
        {held !== null && held.state !== 'sealed' && key('forget', sure ? '[ SURE? ]' : '[ FORGET ]', 'THIS ROW FORGETS IT. IT ASKS ONCE MORE FIRST', letGo)}
        {held !== null && held.state === 'laid' && key('visit', '[ GO TO IT ]', 'TO WHERE ITS PATTERN GROWS', () => void ahead())}
        <span className="text-ink-bar" role="status" data-device-word="">
          {word !== '' ? word : held === null ? 'NOTHING PROTECTED YET · KEPT IN THIS BROWSER ONLY' : ''}
        </span>
      </div>
      {sealed && (
        <div className="sandbox-row" data-device-says="">
          <span className="text-ink-bar">{held.name}</span>
          <span className="text-ink-bar" data-device-energy={energy.toFixed(4)} data-explain="WHAT ITS SUN HAS LEFT TO BURN. THE LIGHT THAT CANNOT LEAVE THE SHELL IS WHAT HOLDS IT UP, SO IT STANDS EXACTLY AS LONG AS THAT SUN SHINES">
            ENERGY {(energy * 100).toFixed(energy < 0.1 ? 1 : 0)}%
            <span className="sandbox-frame-bar" data-over={energy < 0.1 ? 'true' : 'false'}>
              <span style={{ width: `${(energy * 100).toFixed(0)}%` }} />
            </span>
          </span>
          <span className={left < 1 - f ? 'sandbox-short' : 'text-ink-bar'} data-device-lasts="">
            {ageWords(yearsLeft(held, own))} WITHIN = {few(left)} {few(left) === '1.0' ? 'UNIVERSE' : 'UNIVERSES'} OUTSIDE
          </span>
          <span className="text-ink-bar">ITS CLOCK</span>
          {RATES.map((rate) => key(`rate-${rate}`, RATE_WORDS[String(rate)], rate === 1 ? 'WITHIN, TIME GOES AS IT DOES OUTSIDE' : rate < 1 ? 'SLOWER THAN OUTSIDE: IT LASTS LONGER OUT THERE, AND AS MANY YEARS ARE LIVED WITHIN' : 'QUICKER THAN OUTSIDE: MORE IS LIVED WITHIN BEFORE THE UNIVERSE ENDS, AND IT IS SOONER OVER', () => keep(goesOn(held, sim, { rate })), rate === held.rate))}
          <span className="text-ink-bar" data-device-ends={ends}>
            {!sameCount ? 'THE CYCLE KNOB HAS BEEN TURNED SINCE: ITS UNIVERSE IS NOT IN THIS COUNT' : ends > 0 ? `IT HAS OUTLASTED ${ends.toLocaleString('en-US')} ${ends === 1 ? 'END' : 'ENDS'}` : left < 1 - f ? `AT THIS CLOCK IT GOES BEFORE THE UNIVERSE DOES: ${RATE_WORDS[String(paceToOutlast(held, own, f))]} WOULD OUTLAST IT` : 'IT WILL OUTLAST THIS UNIVERSE'}
          </span>
        </div>
      )}
      {where === WHERE.ahead && held !== null && (
        <div className="sandbox-row" data-device-ahead="">
          <span className="text-ink-bar">
            UNIVERSE {n.toLocaleString('en-US')}, MINUTE {Math.floor(f * minutes)} OF {minutes}: AS IT WOULD BE IF NOBODY TOUCHED IT · DRAG THE STRIP THROUGH ITS HOUR
          </span>
          {sealed && key('lay', '[ LAY IT DOWN HERE ]', 'GIVES THE SHELL UP AND LAYS ITS PATTERN INTO THIS UNIVERSE: FROM NOW ON IT GROWS HERE, IN YOUR SANDBOX ALONE', layDown)}
        </div>
      )}
    </div>
  );
}
