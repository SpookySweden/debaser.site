'use client';

/**
 * LEAGUEBOT 20, COMPARE WITH ANOTHER PLAYER (SPEC-leaguebot-20.md, feature 16): the asking half of TWO PLAYERS SIDE BY
 * SIDE. A Riot ID box, one COMPARE key and one line that says where things stand; once the other player's games have
 * come back, the side-by-side panel under it (`LeagueTwoPlayers`).
 *
 * The other player's games are asked for ONCE, on the press, through the same look-up the search box uses (so inside its
 * ceilings), on the same server as the player already here. They are held while this panel is open and kept nowhere:
 * not in the browser's storage, not in the list of players looked up. Nothing is asked before the press.
 */

import { useRef, useState } from 'react';
import { fillGames, lookUpPlayer, wantsBrowserHistory } from '../lib/leaguebot/client';
import { loadOther, readOther, type DuoDeps } from '../lib/leaguebot/compare/duo-ask';
import type { DuoSide } from '../lib/leaguebot/compare/two-players';
import type { RegionId } from '../lib/leaguebot/regions';
import { formatRiotId, type RiotId } from '../lib/leaguebot/riot-id';
import type { Stats } from '../lib/leaguebot/stats';
import { FIELD, PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueTwoPlayers from './LeagueTwoPlayers';

// The game list only: the second player's LP over time is never shown, so it is never asked for.
const DEPS: DuoDeps = { lookUp: (id, region) => lookUpPlayer(id, region), wantsFill: wantsBrowserHistory, fill: fillGames };

const IDLE = "TYPE ANOTHER PLAYER'S RIOT ID AND PRESS COMPARE. THEIR RANKED SOLO GAMES ARE ASKED FOR ONCE, ON THAT PRESS, AND KEPT NOWHERE.";

export default function LeagueDuo({
  me,
  region,
  stats,
  nameOf,
  iconOf,
}: {
  /** The player already looked up: side A. */
  me: RiotId;
  region: RegionId;
  stats: Stats;
  nameOf: (championId: number) => string;
  iconOf?: (championId: number) => string | null;
}) {
  const [text, setText] = useState('');
  const [said, setSaid] = useState(IDLE);
  const [busy, setBusy] = useState(false);
  const [other, setOther] = useState<DuoSide | null>(null);
  // Only the newest press counts: an answer to an older one is dropped.
  const asked = useRef(0);

  const compare = async () => {
    if (busy) return;
    const read = readOther(text, me);
    if (!read.ok) {
      setSaid(read.said);
      return;
    }
    const ticket = ++asked.current;
    const label = formatRiotId(read.id);
    setBusy(true);
    // A table from an earlier press goes now: the line and the table never speak of two different players.
    setOther(null);
    setSaid(`ASKING FOR THE RANKED SOLO GAMES OF ${label} ON ${region}. THIS TAKES A FEW SECONDS.`);
    const loaded = await loadOther(read.id, region, DEPS);
    if (ticket !== asked.current) return;
    setBusy(false);
    if (!loaded.ok) {
      setSaid(loaded.said);
      return;
    }
    setOther({ label: loaded.label, stats: loaded.stats });
    setSaid(`${loaded.label}: ${loaded.games} RANKED SOLO ${loaded.games === 1 ? 'GAME' : 'GAMES'}, SET BESIDE YOURS BELOW. HELD ONLY WHILE THIS IS OPEN.`);
  };

  return (
    <div data-leaguebot-duo>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void compare();
        }}
        className="flex flex-wrap items-end gap-2 p-2"
      >
        <label htmlFor="lb-duo-id" className="flex min-w-0 flex-1 flex-col text-label text-ink sm:max-w-sm">
          THE OTHER PLAYER&apos;S RIOT ID ({region})
          <input id="lb-duo-id" value={text} onChange={(event) => setText(event.target.value)} placeholder="Name#TAG" autoComplete="off" spellCheck={false} maxLength={24} className={FIELD} data-duo-id />
        </label>
        <button type="button" className={PLATE} onClick={() => void compare()} disabled={busy} data-duo-compare {...explain("Asks once for that player's ranked solo games and sets them beside the games already here.", 'Nothing is asked before this press. Their games are kept nowhere.')}>
          [ COMPARE ]
        </button>
      </form>
      <p className="px-2 pb-2 text-label text-ink" role="status" data-duo-status>
        {said}
      </p>
      {other ? <LeagueTwoPlayers a={{ label: formatRiotId(me), stats }} b={other} nameOf={nameOf} iconOf={iconOf} /> : null}
    </div>
  );
}
