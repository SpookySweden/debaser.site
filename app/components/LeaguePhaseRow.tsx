/**
 * One phase of a build (SPEC-leaguebot-builds.md, the restyle's rule 9): its title (START, CORE, BOOTS, SITUATIONAL,
 * RUNES, SPELLS, SKILLS), its own games and win rate where it has them, one line of description belonging to the phase
 * rather than to each item, and what is in it. Hairline between phases (rule 11).
 */

import { compact, full } from '../lib/leaguebot/display/compact';
import { percent } from './LeagueItemCard';

export default function LeaguePhaseRow({ title, games, wins, note, children }: { title: string; games?: number; wins?: number; note?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1 border-t border-line pt-2" aria-label={title} data-phase={title}>
      <p className="text-label text-ink">
        <span className="font-strong">{title}</span>
        {games !== undefined && wins !== undefined && games > 0 ? (
          <span className="tabular-nums text-ink-quiet">
            {' '}
            · <span title={`${full(games)} games`}>{compact(games)} GAMES</span> · {percent(wins, games)} WIN
          </span>
        ) : null}
        {note ? <span className="text-ink-quiet"> · {note}</span> : null}
      </p>
      {children}
    </section>
  );
}
