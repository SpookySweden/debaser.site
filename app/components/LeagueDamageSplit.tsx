'use client';

/**
 * 12b, THE DAMAGE SPLIT (SPEC-leaguebot-20.md): in an opened REVIEW game, at the end of FIGHTS & DAMAGE, a fold that is
 * closed to begin with. Pressed open, this browser reads the game from OP.GG's site once (`lookUpDamageSplit`: two reads
 * at most, nothing from the site's server) and shows your damage to champions split into physical, magic and true beside
 * your lane opponent's, the damage to towers and objectives, taken and mitigated, and one line against the champion's
 * usual split (feature 12). Everything opens below the fold's key, so nothing above it moves. When OP.GG hasn't got the
 * game, one line in plain words says so.
 */

import { useState } from 'react';
import { lookUpDamageSplit } from '../lib/leaguebot/client';
import { usualWho } from '../lib/leaguebot/champion-minutes';
import { FAMILY_INK } from '../lib/leaguebot/display/families';
import { splitHeadline, splitPercents, type DamageSide, type DamageSplitAnswer, type SplitTarget } from '../lib/leaguebot/opgg-site';
import type { RegionId } from '../lib/leaguebot/regions';
import type { RiotId } from '../lib/leaguebot/riot-id';
import type { Lane } from '../lib/leaguebot/types';
import { explain } from '../lib/ui/explain';
import { SMALL_PRINT } from './LeagueChunks';
import StatLabel from './LeagueStat';
import { useChampionMinutes, useUsualRank } from './LeagueUsual';

type State = { kind: 'closed' } | { kind: 'reading' } | { kind: 'answer'; answer: DamageSplitAnswer } | { kind: 'failed' };

/* Follow-up R1206-01 (Luke 2026-12-06, "a for leaguebot damage split"): the bar's parts are one plain neutral fill (a faint tint of the plain ink: grey in both looks), told apart by a
   line between them and the word written in each; the family colour stays only on the numbers beside the bar (rule 2). */
const KINDS = [
  { key: 'physical', word: 'PHYSICAL', part: 'bg-ink/15 text-ink' },
  { key: 'magic', word: 'MAGIC', part: 'bg-ink/15 text-ink' },
  { key: 'true', word: 'TRUE', part: 'bg-ink/15 text-ink' },
] as const;

const thousands = (value: number | null) => (value === null ? '-' : Math.round(value).toLocaleString('en-GB'));

/** One player's split: the headline in words, then a bar in three parts, each with its word and percent written in it. */
export function SideSplit({ who, side }: { who: string; side: DamageSide }) {
  const pct = splitPercents(side);
  return (
    <div className="min-w-0 space-y-1" data-split-side={who}>
      <p className="text-label text-ink">
        {who}: <span data-split-headline>{splitHeadline(side)}</span>
      </p>
      <div className="flex h-5 w-full overflow-hidden border border-line text-label" aria-hidden="true">
        {KINDS.map((k) =>
          pct[k.key] > 0 ? (
            <span key={k.key} className={`${k.part} overflow-hidden whitespace-nowrap px-1 leading-5 [&:not(:first-child)]:border-l [&:not(:first-child)]:border-line`} style={{ width: `${pct[k.key]}%` }}>
              {pct[k.key] >= 14 ? `${k.word} ${pct[k.key]}%` : ''}
            </span>
          ) : null,
        )}
      </div>
      <p className={`${SMALL_PRINT} tabular-nums`}>
        {/* The restyle's rules 1-2: each number in its family's ink (PHYSICAL is ATTACK, MAGIC is MAGIC), its word beside it. */}
        {thousands(side.total)} TO CHAMPIONS: <span className={FAMILY_INK.attack}>{thousands(side.physical)}</span> PHYSICAL,{' '}
        <span className={FAMILY_INK.magic}>{thousands(side.magic)}</span> MAGIC, {thousands(side.true)} TRUE
      </p>
    </div>
  );
}

function Totals({ split, champText, opponentText }: { split: NonNullable<Extract<DamageSplitAnswer, { kind: 'split' }>['split']>; champText: string; opponentText: string | null }) {
  const rows: { label: React.ReactNode; key: string; pick: (s: DamageSide) => number | null }[] = [
    { key: 'turrets', label: <StatLabel label="TOWERS">DAMAGE TO TOWERS</StatLabel>, pick: (s) => s.turrets },
    { key: 'objectives', label: 'DAMAGE TO OBJECTIVES', pick: (s) => s.objectives },
    { key: 'taken', label: <StatLabel label="DAMAGE TAKEN" />, pick: (s) => s.taken },
    { key: 'mitigated', label: 'DAMAGE MITIGATED', pick: (s) => s.mitigated },
  ];
  const them = split.opponent;
  return (
    <table className="w-full text-label text-ink" data-split-totals>
      <caption className="sr-only">Damage to towers and objectives, taken and mitigated, for you and your lane opponent</caption>
      <thead>
        <tr className="text-left">
          <th scope="col" className="px-2 py-1 font-normal">
            THIS GAME
          </th>
          <th scope="col" className="px-2 py-1 text-right font-normal">
            YOU ({champText.toUpperCase()})
          </th>
          {them && opponentText ? (
            <th scope="col" className="px-2 py-1 text-right font-normal">
              {opponentText.toUpperCase()}
            </th>
          ) : null}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key} className="rule-pixel" data-split-row={row.key}>
            <th scope="row" className="px-2 py-1 text-left font-normal">
              {row.label}
            </th>
            <td className="px-2 py-1 text-right tabular-nums">{thousands(row.pick(split.me))}</td>
            {them && opponentText ? <td className="px-2 py-1 text-right tabular-nums">{thousands(row.pick(them))}</td> : null}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** "AGAINST THE USUAL FOR AHRI, MID, EMERALD AND ABOVE (64% MAGIC, 30% PHYSICAL, 6% TRUE): MAGIC +7 POINTS, ..." */
function UsualSplit({ me, championId, champText, lane, patch }: { me: DamageSide; championId: number; champText: string; lane: Lane | null; patch: string | null }) {
  const [rank] = useUsualRank();
  const state = useChampionMinutes(championId, lane, rank, patch);
  if (lane === null || state.kind !== 'minutes' || !state.minutes.damage) return null;
  const usual = state.minutes.damage;
  const mine = splitPercents(me);
  const points = (v: number) => `${v >= 0 ? '+' : '-'}${Math.abs(v)} POINT${Math.abs(v) === 1 ? '' : 'S'}`;
  return (
    <p className="text-label tabular-nums text-ink" data-split-usual>
      AGAINST THE USUAL FOR {usualWho(state.minutes, champText)} ({usual.physical}% PHYSICAL, {usual.magic}% MAGIC, {usual.true}% TRUE):{' '}
      {KINDS.map((k) => `${k.word} ${points(mine[k.key] - usual[k.key])}`).join(', ')}
    </p>
  );
}

export default function LeagueDamageSplit({
  id,
  region,
  target,
  champText,
  opponentText,
  lane,
  patch,
}: {
  id: RiotId;
  region: RegionId;
  target: SplitTarget;
  champText: string;
  opponentText: string | null;
  lane: Lane | null;
  patch: string | null;
}) {
  const [state, setState] = useState<State>({ kind: 'closed' });
  const open = state.kind !== 'closed';
  const read = () => {
    setState({ kind: 'reading' });
    lookUpDamageSplit(id, region, target).then(
      (answer) => setState((now) => (now.kind === 'closed' ? now : { kind: 'answer', answer })),
      () => setState((now) => (now.kind === 'closed' ? now : { kind: 'failed' })),
    );
  };
  return (
    <div className="px-2 pt-2" data-split>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="lb-review-split-body"
        onClick={() => (open ? setState({ kind: 'closed' }) : read())}
        className="w-full cursor-pointer border border-line px-2 py-1 text-left text-label text-ink hover:bg-pointed focus-visible:outline-2 focus-visible:outline-focus-ring"
        data-split-key
        {...explain(
          open ? 'Folds the damage split away.' : "Opens this game's damage split: physical, magic and true, beside your lane opponent's, read once from OP.GG.",
          'Read by this browser from OP.GG on this press only; OP.GG is unofficial and can change.',
        )}
      >
        {open ? '[-]' : '[+]'} DAMAGE SPLIT (OP.GG)
      </button>
      <div id="lb-review-split-body" hidden={!open} className="space-y-2 pt-2" role="status" aria-live="polite" data-split-body>
        {state.kind === 'reading' ? <p className="text-label text-ink">READING THIS GAME FROM OP.GG...</p> : null}
        {state.kind === 'failed' ? <p className="text-label text-ink" data-split-miss="failed">OP.GG IS NOT ANSWERING RIGHT NOW. CLOSE THIS AND OPEN IT AGAIN TO TRY ONCE MORE.</p> : null}
        {state.kind === 'answer' && state.answer.kind === 'missing' ? (
          <p className="text-label text-ink" data-split-miss="missing">
            OP.GG HASN&apos;T GOT THIS GAME YET: IT UPDATES A PLAYER WHEN SOMEONE PRESSES RENEW ON THEIR OP.GG PAGE.
          </p>
        ) : null}
        {state.kind === 'answer' && state.answer.kind === 'bare' ? (
          <p className="text-label text-ink" data-split-miss="bare">
            OP.GG HAS THIS GAME BUT ISN&apos;T GIVING ITS DAMAGE SPLIT.
          </p>
        ) : null}
        {state.kind === 'answer' && state.answer.kind === 'split' ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <SideSplit who={`YOU (${champText.toUpperCase()})`} side={state.answer.split.me} />
              {state.answer.split.opponent && opponentText ? <SideSplit who={opponentText.toUpperCase()} side={state.answer.split.opponent} /> : null}
            </div>
            <UsualSplit me={state.answer.split.me} championId={target.championId} champText={champText} lane={lane} patch={patch} />
            <Totals split={state.answer.split} champText={champText} opponentText={opponentText} />
            <p className={SMALL_PRINT}>FROM OP.GG&apos;S PAGE FOR THIS GAME (UNOFFICIAL). TRUE DAMAGE IS WHAT IS LEFT OF THE DAMAGE TO CHAMPIONS AFTER PHYSICAL AND MAGIC.</p>
          </>
        ) : null}
      </div>
    </div>
  );
}
