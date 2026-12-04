/**
 * THEIR RUNES in LIVE's champion panel (R1201-38 part C): the keystone and both paths the game itself gives, marked
 * REAL, and the rest of the page ASSUMED, each line saying where its guess comes from (`runes/live-pages.ts`). Marked in
 * words, never by colour alone; a shard has no Riot icon, so it keeps its word.
 */

import { KEPT_PATCH, marked, unknownPlaces, type LivePage, type RuneMark } from '../lib/leaguebot/runes/live-pages';
import { SHARD_ROWS } from '../lib/leaguebot/runes/rune-page';
import type { StaticData } from '../lib/leaguebot/static-data';
import LeagueIcon from './LeagueIcon';

const shardName = (id: number) => SHARD_ROWS.flat().find((s) => s.id === id)?.name ?? `SHARD ${id}`;

function Row({ label, says, children, mark }: { label: string; says: string; children: React.ReactNode; mark: RuneMark }) {
  return (
    <div className="rule-pixel flex gap-3 px-2 py-1.5" data-champ-runes-line={mark}>
      <span className="w-16 shrink-0 pt-1.5 text-label text-ink">{label}</span>
      <span className="min-w-0 space-y-1">
        <span className="block text-label text-ink" data-champ-runes-says>
          {says}
        </span>
        <span className="flex flex-wrap gap-x-4 gap-y-1">{children}</span>
      </span>
    </div>
  );
}

export default function LeagueLiveRunes({
  page,
  data,
  reading,
  opggSays,
}: {
  /** Null when the game did not say which paths they took. */
  page: LivePage | null;
  data: StaticData;
  /** OP.GG's guide is still being read. */
  reading: boolean;
  /** Where OP.GG's page is from, in words ("OP.GG'S MOST-PLAYED PAGE FOR ..."). */
  opggSays: string;
}) {
  if (page === null) {
    return (
      <p className="px-2 py-1 text-label text-ink" data-champ-runes-none>
        THE GAME DIDN&apos;T SAY WHICH PATHS THEY TOOK, SO NOTHING IS GUESSED.
      </p>
    );
  }
  const rune = (id: number, shard: boolean, mark: RuneMark, at: number) => {
    const named = shard ? undefined : data.runes.get(id);
    const name = shard ? shardName(id) : (named?.name ?? `RUNE ${id}`);
    return (
      <span key={`${mark}-${at}`} className="flex items-center gap-2 text-label text-ink" data-champ-rune={id} data-champ-rune-mark={mark}>
        {named ? <LeagueIcon src={named.icon} name={named.name} size="md" decorative /> : null}
        {name.toUpperCase()}
        {shard ? ' (SHARD)' : ''}
      </span>
    );
  };
  const path = (id: number) => (data.runes.get(id)?.name ?? `PATH ${id}`).toUpperCase();
  const realRunes = marked(page, 'real');
  const opgg = marked(page, 'opgg');
  const kept = marked(page, 'kept');
  const keystone = page.keystone ? (data.runes.get(page.keystone.id)?.name ?? '').toUpperCase() : '';
  const unknown = unknownPlaces(page);
  return (
    <div data-champ-runes>
      <Row label="REAL" says={`FROM THE GAME ITSELF: ${path(page.primary)} FIRST, ${path(page.secondary)} SECOND`} mark="real">
        {realRunes.map((r, at) => rune(r.id, r.shard, 'real', at))}
        {realRunes.length === 0 ? <span className="text-label text-ink">NO KEYSTONE GIVEN</span> : null}
      </Row>
      {reading ? (
        <p className="px-2 py-1 text-label text-ink" data-champ-runes-reading>
          READING OP.GG&apos;S MOST-PLAYED PAGE...
        </p>
      ) : (
        <>
          {opgg.length > 0 ? (
            <Row label="ASSUMED" says={opggSays} mark="opgg">
              {opgg.map((r, at) => rune(r.id, r.shard, 'opgg', at))}
            </Row>
          ) : null}
          {kept.length > 0 ? (
            <Row label="ASSUMED" says={`THE USUAL CHOICE${keystone ? ` WITH ${keystone}` : ''}, KEPT BY HAND (PATCH ${KEPT_PATCH.split('.').slice(0, 2).join('.')})`} mark="kept">
              {kept.map((r, at) => rune(r.id, r.shard, 'kept', at))}
            </Row>
          ) : null}
          {unknown > 0 ? (
            <p className="px-2 py-1 text-label text-ink" data-champ-runes-unknown={unknown}>
              {unknown} {unknown === 1 ? 'PLACE' : 'PLACES'} NOT KNOWN: NOTHING THAT FITS THIS PATCH&apos;S ROWS, SO NOTHING IS GUESSED THERE.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
