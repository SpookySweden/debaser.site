/**
 * An item card (SPEC-leaguebot-builds.md, the restyle's rule 8): Riot's icon, the item's name and cost, then its stat
 * lines in their family colours. Its one thin edge is the item's main family; an item with no stats keeps the window's
 * own hairline. With `games` and `wins`, the card also says how often the build's players chose it and how those games
 * went, as two separate labelled figures (rule 10: popularity is not success).
 */

import { compact, full } from '../lib/leaguebot/display/compact';
import { FAMILY_EDGE, itemFamily } from '../lib/leaguebot/display/families';
import { statLines } from '../lib/leaguebot/display/stat-words';
import type { StaticData } from '../lib/leaguebot/static-data';
import LeagueIcon from './LeagueIcon';
import LeagueStatLine from './LeagueStatLine';

export function percent(wins: number, games: number): string {
  return games > 0 ? `${(Math.round((wins / games) * 1000) / 10).toFixed(1)}%` : '-';
}

export default function LeagueItemCard({
  id,
  data,
  games,
  wins,
  count,
  when,
  note,
}: {
  id: number;
  data: StaticData;
  games?: number;
  wins?: number;
  count?: number;
  /** The game clock it was bought at (`12:40`), for a game that was played (REVIEW). */
  when?: string;
  /** One quiet line under the stat lines (TIME: how many of the games held it). */
  note?: React.ReactNode;
}) {
  const item = data.items.get(id);
  const name = item?.name ?? `ITEM ${id}`;
  const family = item ? itemFamily(item.stats) : null;
  const edge = family ? FAMILY_EDGE[family] : 'border-line';
  const lines = item ? statLines(item.stats) : [];
  return (
    <li className={`flex min-w-0 gap-2 border-l-thick bg-paper py-1 pr-2 pl-1 ${edge}`} data-item-card={id}>
      <LeagueIcon src={item?.icon} name={name} size="md" decorative />
      <div className="min-w-0 space-y-0.5">
        <p className="text-label text-ink">
          {when ? (
            <span className="tabular-nums text-ink-quiet" data-item-when>
              {when}{' '}
            </span>
          ) : null}
          <span className="font-strong">{name.toUpperCase()}</span>
          {count && count > 1 ? <span className="tabular-nums"> ×{count}</span> : null}
          {item && item.gold > 0 ? <span className="tabular-nums text-ink-quiet"> · {full(item.gold)} GOLD</span> : null}
        </p>
        {lines.length > 0 ? (
          <p className="flex flex-wrap gap-x-2">
            {lines.map((line) => (
              <LeagueStatLine key={line.key} line={line} />
            ))}
          </p>
        ) : null}
        {note ? (
          <p className="text-label tabular-nums text-ink-quiet" data-item-note>
            {note}
          </p>
        ) : null}
        {games !== undefined && wins !== undefined ? (
          <p className="text-label tabular-nums text-ink-quiet" data-item-figures>
            <span title={`${full(games)} games`}>{compact(games)} GAMES</span> · {percent(wins, games)} WIN
          </p>
        ) : null}
      </div>
    </li>
  );
}

/**
 * A labelled row of item cards (SPEC-leaguebot-restyle.md, push 6c): LIVE's lane guide and the champion panel's THEIR
 * BUILD. The label sits where the icon rows put theirs, so the rows above and below still line up.
 */
export function ItemCardRow({ label, items, data }: { label: string; items: { id: number; note?: string }[]; data: StaticData }) {
  if (items.length === 0) return null;
  return (
    <div className="rule-pixel flex gap-3 px-2 py-1.5" data-item-card-row={label}>
      <span className="w-16 shrink-0 pt-1.5 text-label text-ink">{label}</span>
      {/* Two across only when the row's own column has room (the champion panel is half the page): a card's stat lines never clip. */}
      <div className="@container min-w-0 flex-1">
        <ul className="grid gap-1 @md:grid-cols-2">
          {items.map((item, at) => (
            <LeagueItemCard key={`${item.id}-${at}`} id={item.id} data={data} note={item.note} />
          ))}
        </ul>
      </div>
    </div>
  );
}
