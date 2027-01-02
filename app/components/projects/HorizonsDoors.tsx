'use client';

import { useEffect, useState } from 'react';
import { HORIZONS_DOORS, HORIZONS_STATUS_URL, statusWords, type HorizonsStatus } from '../../lib/projects/horizons';
import { PLATE } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

const ASK_MS = 60_000;

/** One address, or a port, in words that can be picked up by hand, and the key that copies it. */
function CopyLine({ name, value }: { name: string; value: string }) {
  const [said, setSaid] = useState<'' | 'COPIED' | "COULDN'T COPY">('');
  const copy = () => {
    const done = navigator.clipboard?.writeText(value);
    if (!done) setSaid("COULDN'T COPY");
    else done.then(() => setSaid('COPIED'), () => setSaid("COULDN'T COPY"));
  };
  return (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className="text-key font-bold">{name}</span>
      <code className="select-all break-all text-prose text-ink">{value}</code>
      <button type="button" onClick={copy} onBlur={() => setSaid('')} className={PLATE} aria-label={`Copy the ${name.toLowerCase()} ${value}`} {...explain(`Copies the ${name.toLowerCase()}, to paste into Minecraft.`)}>
        [ COPY ]
      </button>
      <span role="status" className="text-label font-bold text-ink">{said}</span>
    </p>
  );
}

/** The two addresses, and whether the server answers. It asks again each minute while the page is being looked at. */
export default function HorizonsDoors() {
  const [status, setStatus] = useState<HorizonsStatus | 'asking' | 'unknown'>('asking');

  useEffect(() => {
    let gone = false;
    const ask = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const answer = await fetch(HORIZONS_STATUS_URL);
        if (!answer.ok) throw new Error(String(answer.status));
        const body = (await answer.json()) as HorizonsStatus;
        if (!gone) setStatus(body);
      } catch {
        if (!gone) setStatus('unknown');
      }
    };
    void ask();
    const again = setInterval(() => void ask(), ASK_MS);
    const back = () => void ask();
    document.addEventListener('visibilitychange', back);
    return () => {
      gone = true;
      clearInterval(again);
      document.removeEventListener('visibilitychange', back);
    };
  }, []);

  return (
    <section aria-labelledby="horizons-doors">
      <div className="title-line text-accent-ink">
        <h2 id="horizons-doors">THE SERVER</h2>
        <span role="status">{statusWords(status)}</span>
      </div>
      <div className="grid grid-cols-1 gap-4 p-3 xl:grid-cols-2">
        {HORIZONS_DOORS.map((door) => (
          <div key={door.id} className="space-y-1">
            <h3 className="text-sm font-bold text-accent-ink">{door.label}</h3>
            <p className="text-prose text-ink">{door.who}</p>
            <CopyLine name="ADDRESS" value={door.address} />
            {door.port === undefined ? null : <CopyLine name="PORT" value={door.port} />}
          </div>
        ))}
      </div>
    </section>
  );
}
