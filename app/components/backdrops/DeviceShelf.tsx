'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { ageWords } from '../../lib/backdrops/cyclical/cosmology';
import { endsOutlasted, energyAt, ownAt, paceToOutlast, RATES, STEP_YEARS, universesLeft, yearsLeft } from '../../lib/backdrops/cyclical/device';
import { ahead, cross, deviceMinutes, devicePage, find, isRunning, layDown, letGo, NO_DEVICE, outlast, seal, setRate, startDevice, subscribeToDevice, universeAt } from '../../lib/backdrops/cyclical/device-store';
import { DEVICE_READING, WHERE } from '../../lib/backdrops/cyclical/device-switch';
import { simNow, type SimClock } from '../../lib/backdrops/cyclical/sandbox';
import { backdropMeters, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { PLATE_ON_BLACK, PLATE_ON_BLACK_PRESSED } from '../../lib/ui/controls';
import SpriteSlot from '../SpriteSlot';

/**
 * THE DEVICE in SANDBOX's strip (`?device=1`): its row, shown by `[ DEVICE ]`. What is kept and what the keys do: `device-store.ts`; its law: `device.ts`; its sky: `device-live.ts`. What it has left is said in years, large. The
 * device's own picture is a slot: a drawing, never code.
 */
const RATE_WORDS: Readonly<Record<string, string>> = { '0.001': '1/1000', '0.01': '1/100', '0.1': '1/10', '1': 'AS OUTSIDE', '10': 'x10' };
/** `0.9`, `3.4`, `120`. */
const few = (n: number): string => (n >= 1000 ? Math.round(n).toLocaleString('en-US') : n >= 10 ? n.toFixed(0) : n >= 1 ? n.toFixed(1) : n.toPrecision(1));

function Key({ id, label, explain, act, on = false, busy }: { id: string; label: string; explain: string; act: () => void; on?: boolean; busy: boolean }) {
  const explainProps = { 'data-explain': explain };
  return (
    <button type="button" className={on ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK} onClick={act} disabled={busy} data-sandbox-key={`device-${id}`} {...explainProps}>
      {label}
    </button>
  );
}

/** `shown`: its row is open; shut, what is protected goes on all the same. */
export default function DeviceShelf({ shown, clock, real, minutes }: { shown: boolean; clock: SimClock; real: number; minutes: number }) {
  const { held, word, busy, sure } = useSyncExternalStore(subscribeToDevice, devicePage, () => NO_DEVICE);
  const meters = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters);
  useEffect(() => deviceMinutes(minutes), [minutes]);
  useEffect(startDevice, []);
  if (!shown) return null;

  const where = meters.find((meter) => meter.id === DEVICE_READING)?.value ?? WHERE.outside;
  const inside = where === WHERE.within || where === WHERE.alone;
  const sim = simNow(clock, real);
  const { n, f } = universeAt(sim, minutes);
  const sealed = held !== null && held.state === 'sealed';
  const own = held === null ? 0 : ownAt(held, sim);
  const energy = held === null ? 0 : energyAt(held, own);
  const left = held === null ? 0 : universesLeft(held, own);
  const counted = held !== null && held.minutes === minutes;
  const ends = counted ? endsOutlasted(held, sim) : 0;

  return (
    <div className="sandbox-scenes" data-device-shelf="" data-device-state={held?.state ?? 'none'} data-device-where={where}>
      <div className="sandbox-row">
        <SpriteSlot src="/assets/sprites/omega-device.png" alt="" width={24} height={24} title="THE DEVICE: waits for its drawing (assets/sprites/omega-device.png)" />
        <span className="text-ink-bar">DEVICE</span>
        {!sealed && (
          <>
            <Key id="find" label="[ FIND ONE ]" explain="TAKES YOU TO A SUN WITH WORLDS AND MUCH OF ITS LIFE BEFORE IT, NEAR WHERE YOU ARE" act={() => void find()} busy={busy} />
            <Key id="seal" label="[ PROTECT THIS SYSTEM ]" explain="CLOSES A SHELL ROUND THE SUN YOU ARE AT AND ITS WORLDS: LIGHT COMES IN, NOTHING GOES OUT, AND NOTHING THAT HAPPENS OUTSIDE CAN TOUCH IT, NOT EVEN THE END" act={() => void seal()} busy={busy} />
          </>
        )}
        {sealed && (
          <>
            {inside ? (
              <Key id="out" label="[ OUTSIDE ]" explain="OUT ABOVE THE MAP OF THE UNIVERSE THERE IS NOW: WHAT YOU PROTECTED IS NOT ON IT" act={() => void cross('outside')} busy={busy} />
            ) : (
              <Key id="in" label="[ INSIDE ]" explain="INTO THE SHELL, TO WHAT YOU PROTECTED" act={() => void cross('inside')} busy={busy} />
            )}
            <Key id="outlast" label="[ SEE IT OUTLAST THE END ]" explain="RUNS THE UNIVERSE ON TO ITS END, THROUGH THE BLACK, AND INTO THE NEXT ONE IN ABOUT A MINUTE, SEEN FROM WITHIN. ANY PRESS OR KEY STOPS IT" act={outlast} on={isRunning()} busy={busy} />
            <Key id="ahead" label="[ LOOK AHEAD ]" explain="INTO THE NEXT UNIVERSE, TO WHERE ITS PATTERN WOULD GROW AGAIN: THE SAME WORLDS IN THE SAME ORDER, AT ANOTHER SIZE. DRAG THE STRIP THROUGH ITS HOUR" act={() => void ahead()} busy={busy} />
          </>
        )}
        {held !== null && !sealed && <Key id="visit" label="[ GO TO IT ]" explain={held.state === 'open' ? 'TO WHERE IT STANDS, IN THE UNIVERSE YOU LET IT INTO' : 'TO WHERE ITS PATTERN GROWS'} act={() => void ahead()} busy={busy} />}
        {held !== null && (
          <Key
            id="let-go"
            label={sure ? '[ SURE? ]' : sealed ? '[ LET IT IN HERE ]' : '[ FORGET ]'}
            explain={sealed ? 'OPENS THE SHELL AT THE MOMENT THE STRIP STANDS AT, IN THIS UNIVERSE: FROM THEN ON IT IS A PART OF IT, AND HAS BEEN EVER SINCE. THE EARLIER YOU LET IT IN, THE MORE OF ITS SUN HAS BURNT BY NOW. IT ASKS ONCE MORE FIRST' : 'THIS ROW FORGETS IT. IT ASKS ONCE MORE FIRST'}
            act={letGo}
            busy={busy}
          />
        )}
        <span className="text-ink-bar" role="status" data-device-word="">
          {word !== '' ? word : held === null ? 'NOTHING PROTECTED YET · KEPT IN THIS BROWSER ONLY' : ''}
        </span>
      </div>
      {held !== null && sealed && (
        <div className="sandbox-row" data-device-says="">
          <span className={`text-headline ${energy < 0.1 ? 'sandbox-short' : 'text-ink-bar'}`} data-device-years="">
            {ageWords(yearsLeft(held, own))} LEFT
          </span>
          <span className="text-ink-bar" data-device-energy={energy.toFixed(4)} data-explain="WHAT ITS SUN HAS LEFT TO BURN. THE LIGHT THAT CANNOT LEAVE THE SHELL IS WHAT HOLDS IT UP, SO IT STANDS EXACTLY AS LONG AS THAT SUN SHINES">
            {held.name} · ENERGY {(energy * 100).toFixed(energy < 0.1 ? 1 : 0)}%
            <span className="sandbox-frame-bar" data-over={energy < 0.1 ? 'true' : 'false'}>
              <span style={{ width: `${(energy * 100).toFixed(0)}%` }} />
            </span>
          </span>
          <span className={left < 1 - f ? 'sandbox-short' : 'text-ink-bar'} data-device-ends={ends}>
            = {few(left)} {few(left) === '1.0' ? 'UNIVERSE' : 'UNIVERSES'} OUTSIDE ·{' '}
            {!counted ? 'THE CYCLE KNOB HAS BEEN TURNED SINCE: ITS UNIVERSE IS NOT IN THIS COUNT' : ends > 0 ? `IT HAS OUTLASTED ${ends.toLocaleString('en-US')} ${ends === 1 ? 'END' : 'ENDS'}` : left < 1 - f ? `GONE BEFORE THE END: AT ${RATE_WORDS[String(paceToOutlast(held, own, f))]} IT WOULD NOT BE` : 'IT WILL OUTLAST THIS UNIVERSE'}
          </span>
          <span className="text-ink-bar">ITS CLOCK</span>
          {RATES.map((rate) => (
            <Key key={rate} id={`rate-${rate}`} label={RATE_WORDS[String(rate)]} explain={rate === 1 ? 'WITHIN, TIME GOES AS IT DOES OUTSIDE' : rate < 1 ? 'SLOWER THAN OUTSIDE: IT LASTS LONGER OUT THERE, AND AS MANY YEARS ARE LIVED WITHIN' : 'QUICKER THAN OUTSIDE: MORE IS LIVED WITHIN BEFORE THE UNIVERSE ENDS, AND IT IS SOONER OVER'} act={() => setRate(rate)} on={rate === held.rate} busy={busy} />
          ))}
        </div>
      )}
      {held !== null && held.state === 'open' && held.into !== undefined && (
        <div className="sandbox-row" data-device-says="" data-device-into={held.into}>
          <span className={`text-headline ${energy < 0.1 ? 'sandbox-short' : 'text-ink-bar'}`} data-device-years="">
            {!counted || n !== held.into ? `IN UNIVERSE ${held.into.toLocaleString('en-US')}` : sim < held.at ? 'NOT YET THERE' : energy > 0 ? `${ageWords(yearsLeft(held, own))} LEFT` : 'ITS SUN IS SPENT'}
          </span>
          <span className="text-ink-bar">
            {held.name} · LET IN AT MINUTE {Math.floor(universeAt(held.at, held.minutes).f * held.minutes)} · {counted && n === held.into && sim >= held.at ? `IT HAS STOOD THERE FOR ${ageWords((own - held.own) * 1200 * STEP_YEARS)}` : 'DRAG THE STRIP, OR GO TO IT'}
          </span>
        </div>
      )}
      {where === WHERE.ahead && held !== null && (
        <div className="sandbox-row" data-device-ahead="">
          <span className="text-ink-bar">
            UNIVERSE {n.toLocaleString('en-US')}, MINUTE {Math.floor(f * minutes)} OF {minutes}: AS IT WOULD BE IF NOBODY TOUCHED IT · DRAG THE STRIP THROUGH ITS HOUR
          </span>
          {sealed && <Key id="lay" label="[ LAY IT DOWN HERE ]" explain="GIVES THE SHELL UP AND LAYS ITS PATTERN INTO THIS UNIVERSE: FROM NOW ON IT GROWS HERE, IN YOUR SANDBOX ALONE" act={layDown} busy={busy} />}
        </div>
      )}
    </div>
  );
}
