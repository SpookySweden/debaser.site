/**
 * One stat line in LEAGUEBOT's Deadlock-inspired display (SPEC-leaguebot-builds.md, the restyle's rules 1-3): Riot's
 * icon where it has one, the stat's word, and the number in its family's ink, tabular so columns line up. The word is
 * always printed, so the colour never carries the meaning alone.
 */

import { FAMILY_INK } from '../lib/leaguebot/display/families';
import type { StatLineData } from '../lib/leaguebot/display/stat-words';
import LeagueStat from './LeagueStat';

export default function LeagueStatLine({ line }: { line: StatLineData }) {
  return (
    <span className="inline-block whitespace-nowrap text-label text-ink" data-stat-line={line.key}>
      <span className={`font-strong tabular-nums ${FAMILY_INK[line.family]}`}>{line.value}</span> <LeagueStat label={line.word} />
    </span>
  );
}
