/**
 * A big number shown short, with the full one on pointing (SPEC-leaguebot-builds.md, the restyle's rule 4): `23.5K`,
 * and `23,456 damage` in its title. Tabular, so columns line up. `word` is what the number counts, said in the title.
 */

import { compact, full } from '../lib/leaguebot/display/compact';

export default function LeagueNumber({ value, word, className = '', ...rest }: { value: number; word: string; className?: string } & Record<`data-${string}`, string | boolean>) {
  return (
    <span className={`tabular-nums ${className}`.trim()} title={`${full(value)} ${word}`} {...rest}>
      {compact(value)}
    </span>
  );
}
