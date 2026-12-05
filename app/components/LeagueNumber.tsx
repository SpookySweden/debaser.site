import { compact, full } from '../lib/leaguebot/display/compact';

/**
 * The restyle's rule 4: a big number short (17.1K), the full one on pointing (title) and said in full to a screen reader
 * (17,072 damage), tabular so columns line up.
 */
export default function LeagueNumber({ value, word, className = '', ...rest }: { value: number; word: string; className?: string } & Record<`data-${string}`, string | boolean>) {
  return (
    <span className={`tabular-nums ${className}`.trim()} title={`${full(value)} ${word}`} {...rest}>
      <span aria-hidden="true">{compact(value)}</span>
      <span className="sr-only">
        {full(value)} {word}
      </span>
    </span>
  );
}
