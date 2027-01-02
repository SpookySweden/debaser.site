import { BEDROCK_HORIZONS_PROJECT } from '../../lib/projects/debaser';
import { HORIZONS_ABOUT, HORIZONS_JOIN, HORIZONS_KNOW } from '../../lib/projects/horizons';
import HorizonsDoors from './HorizonsDoors';

/** BEDROCK HORIZONS' own page: what it is, the addresses and whether it answers, how to join, and what to know. */
export default function HorizonsProjectBody() {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-title font-bold text-accent-ink">{BEDROCK_HORIZONS_PROJECT.title}</p>
        {HORIZONS_ABOUT.map((line) => (
          <p key={line} className="max-w-prose text-prose text-ink">{line}</p>
        ))}
      </div>

      <HorizonsDoors />

      <section aria-labelledby="horizons-join">
        <div className="title-line text-accent-ink">
          <h2 id="horizons-join">HOW TO JOIN</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 p-3 xl:grid-cols-3">
          {HORIZONS_JOIN.map((step) => (
            <div key={step.id}>
              <h3 className="text-sm font-bold text-accent-ink">{step.label}</h3>
              <ol className="list-inside list-decimal space-y-1 text-prose text-ink">
                {step.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="horizons-know">
        <div className="title-line text-accent-ink">
          <h2 id="horizons-know">GOOD TO KNOW</h2>
        </div>
        <ul className="list-inside list-disc space-y-1 p-3 text-prose text-ink">
          {HORIZONS_KNOW.map((line) => (
            <li key={line} className="max-w-prose">{line}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
