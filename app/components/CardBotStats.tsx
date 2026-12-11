'use client';

/**
 * CARDBOT's STATS view (SPEC-cardbot.md, push 5, 6abcd): each deck's wins and win rate (last 20 against all); then, for
 * all decks or the one picked with its [ SHOW ], its record against each class, going first against the coin, and its best
 * and worst cards (from 50 games). Ranked and casual games count until another mode is pressed on (check A7). Every
 * figure stands beside the games it is from (`app/lib/cardbot/stats.ts` does the counting). The tables draw from what
 * they are given, so the checks render them without a repository.
 */

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { FAULT } from './CardBotParts';
import { cardbotRepository, type CardLogEntry, type SavedMatch } from '../lib/cardbot/cardbot-repository';
import { MATCHES_COUNTED, MATCH_CARDS_READ } from '../lib/cardbot/deck-shape';
import type { CardIndex } from '../lib/cardbot/hearthstone/card-facts';
import { loadCards } from '../lib/cardbot/hearthstone/cards';
import {
  ALL_DECKS,
  CARD_GAMES_FLOOR,
  CARD_SIDE_FLOOR,
  cardRows,
  classRows,
  COUNTED_MODES,
  deckRows,
  differenceWords,
  inModes,
  LAST_GAMES,
  modesIn,
  NO_DECK,
  ofDeck,
  orderRows,
  rateWords,
  type CardRow,
  type DeckRow,
  type StatRow,
  type Tally,
} from '../lib/cardbot/stats';
import { PLATE, PLATE_PRESSED, TITLE_BAR } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

const SMALL_PRINT = 'text-label text-ink-quiet';
const NUMBER = 'text-right tabular-nums';

const gamesWord = (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'GAME' : 'GAMES'}`;

/** The columns every table of records shares, in one order: games, wins, losses, (draws), win rate. */
function RecordHeads({ draws }: { draws: boolean }) {
  return (
    <>
      <th scope="col" className="text-right">GAMES</th>
      <th scope="col" className="text-right">WINS</th>
      <th scope="col" className="text-right">LOSSES</th>
      {draws ? <th scope="col" className="text-right">DRAWS</th> : null}
      <th scope="col" className="text-right">WIN RATE</th>
    </>
  );
}

function RecordCells({ tally, draws }: { tally: Tally; draws: boolean }) {
  return (
    <>
      <td className={NUMBER}>{tally.games}</td>
      <td className={NUMBER}>{tally.wins}</td>
      <td className={NUMBER}>{tally.losses}</td>
      {draws ? <td className={NUMBER}>{tally.draws}</td> : null}
      <td className={NUMBER}>{rateWords(tally)}</td>
    </>
  );
}

export function DeckTable({ rows, shown, onShow }: { rows: readonly DeckRow[]; shown: string; onShow: (key: string) => void }) {
  const draws = rows.some((r) => r.all.draws > 0);
  return (
    <table className="w-full text-label text-ink" data-cardbot-stats-decks={rows.length}>
      <caption className="sr-only">Each deck&apos;s wins, losses and win rate, and its last {LAST_GAMES} games</caption>
      <thead>
        <tr className="text-left">
          <th scope="col">DECK</th>
          <RecordHeads draws={draws} />
          <th scope="col" className="text-right">LAST {LAST_GAMES}</th>
          <th scope="col"><span className="sr-only">SHOW BELOW</span></th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const on = r.key === shown;
          return (
            <tr key={r.key} className="rule-pixel" data-cardbot-stats-deck={r.key}>
              <th scope="row" className="text-left font-normal">{r.name}</th>
              <RecordCells tally={r.all} draws={draws} />
              <td className={NUMBER}>
                {rateWords(r.last)} OF {gamesWord(r.last.games)}
              </td>
              <td className="py-1 text-right">
                <button
                  type="button"
                  className={on ? `${PLATE_PRESSED} cursor-pointer` : PLATE}
                  aria-pressed={on}
                  onClick={() => onShow(r.key)}
                  data-cardbot-stats-show={r.key}
                  {...explain(`Shows ${r.name} in the tables below.`, 'Its record against each class, going first against having the coin, and its best and worst cards.')}
                >
                  [ {on ? 'SHOWN' : 'SHOW'} ]
                </button>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function RecordTable({ rows, head, caption }: { rows: readonly StatRow[]; head: string; caption: string }) {
  const draws = rows.some((r) => r.all.draws > 0);
  return (
    <table className="w-full text-label text-ink" data-cardbot-stats-rows={rows.length}>
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-left">
          <th scope="col">{head}</th>
          <RecordHeads draws={draws} />
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} className="rule-pixel" data-cardbot-stats-row={r.key}>
            <th scope="row" className="py-1 text-left font-normal">{r.name}</th>
            <RecordCells tally={r.all} draws={draws} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const cardRecord = (t: Tally) => `${rateWords(t)} OF ${gamesWord(t.games)}`;

export function CardTable({ ranked, few, nameOf }: { ranked: readonly CardRow[]; few: readonly CardRow[]; nameOf: (card: string) => string }) {
  return (
    <div className="flex flex-col gap-1 px-2">
      {ranked.length === 0 ? (
        <p className={SMALL_PRINT}>NO CARD HAS BEEN DRAWN OR PLAYED IN {CARD_SIDE_FLOOR} GAMES AND MISSED IN {CARD_SIDE_FLOOR} YET, SO NONE CAN BE COMPARED.</p>
      ) : (
        <table className="w-full text-label text-ink" data-cardbot-stats-cards={ranked.length}>
          <caption className="text-left">BEST FIRST, WORST LAST: THE WIN RATE IN GAMES YOU DREW OR PLAYED THE CARD, AGAINST THE GAMES YOU DIDN&apos;T</caption>
          <thead>
            <tr className="text-left">
              <th scope="col">CARD</th>
              <th scope="col" className="text-right">WITH IT</th>
              <th scope="col" className="text-right">WITHOUT IT</th>
              <th scope="col" className="text-right">DIFFERENCE</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((r) => (
              <tr key={r.card} className="rule-pixel" data-cardbot-stats-card={r.card}>
                <th scope="row" className="py-1 text-left font-normal">{nameOf(r.card)}</th>
                <td className={NUMBER}>{cardRecord(r.with)}</td>
                <td className={NUMBER}>{cardRecord(r.without)}</td>
                <td className={NUMBER}>{differenceWords(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {few.length > 0 ? (
        <p className={SMALL_PRINT} data-cardbot-stats-few={few.length}>
          TOO FEW GAMES WITH OR WITHOUT THEM TO SAY (UNDER {CARD_SIDE_FLOOR}): {few.map((r) => nameOf(r.card)).join(', ')}
        </p>
      ) : null}
    </div>
  );
}

/** A deck's kept card lists, by match, or why they didn't load. */
type DeckCards = { of: string; lists: ReadonlyMap<string, readonly CardLogEntry[]> | null; fault: string | null };

export default function CardBotStats({ newlyKept }: { newlyKept: number }) {
  const { user, status } = useAuth();
  const repo = useMemo(() => cardbotRepository(), []);
  const userId = status === 'signed-in' && user !== null ? user.id : null;
  const [got, setGot] = useState<{ userId: string; matches: SavedMatch[] } | null>(null);
  const [fault, setFault] = useState<string | null>(null);
  const [modes, setModes] = useState<ReadonlySet<string>>(() => new Set(COUNTED_MODES));
  const [picked, setPicked] = useState<string>(ALL_DECKS);
  const [cards, setCards] = useState<DeckCards | null>(null);
  const [index, setIndex] = useState<CardIndex | 'failed' | null>(null);

  useEffect(() => {
    if (userId === null || !repo.matchesOn) return;
    let live = true;
    repo.listMatches(userId, MATCHES_COUNTED).then((answer) => {
      if (!live) return;
      if (answer.ok) {
        setGot({ userId, matches: answer.value });
        setFault(null);
      } else setFault(answer.why);
    });
    return () => {
      live = false;
    };
    // A newly kept match counts at once.
  }, [repo, userId, newlyKept]);

  const matches = got !== null && got.userId === userId ? got.matches : null;
  const counted = useMemo(() => inModes(matches ?? [], modes), [matches, modes]);
  const decks = useMemo(() => deckRows(counted), [counted]);
  // A deck with no games in the modes pressed on has no row: the tables fall back to all decks.
  const shown = decks.find((r) => r.key === picked) ?? decks[0];
  const mine = useMemo(() => ofDeck(counted, shown.key), [counted, shown.key]);

  // The card lists are the heavy part of a match: read only for a deck with enough games to rank its cards.
  const wantCards = shown.key !== ALL_DECKS && shown.key !== NO_DECK && mine.length >= CARD_GAMES_FLOOR ? shown.key : null;
  const cardsOf = wantCards === null ? null : `${userId}/${wantCards}/${newlyKept}`;
  useEffect(() => {
    if (userId === null || wantCards === null || cardsOf === null) return;
    let live = true;
    repo.listMatchCards(userId, wantCards).then((answer) => {
      if (live) setCards({ of: cardsOf, lists: answer.ok ? new Map(answer.value.map((m) => [m.id, m.cardLog])) : null, fault: answer.ok ? null : answer.why });
    });
    return () => {
      live = false;
    };
  }, [repo, userId, wantCards, cardsOf]);

  useEffect(() => {
    if (wantCards === null || index !== null) return;
    let live = true;
    loadCards().then((facts) => live && setIndex(facts ?? 'failed'));
    return () => {
      live = false;
    };
  }, [wantCards, index]);

  const ranking = useMemo(() => {
    if (cards === null || cards.of !== cardsOf || cards.lists === null || index === null || index === 'failed') return null;
    const lists = cards.lists;
    const read = mine.flatMap((m) => {
      const cardLog = lists.get(m.id);
      return cardLog ? [{ result: m.result, cardLog }] : [];
    });
    return { games: read.length, ...cardRows(read, (card) => index.byId.get(card)?.collectible === true) };
  }, [cards, cardsOf, index, mine]);

  const pressMode = (mode: string) =>
    setModes((now) => {
      const next = new Set(now);
      if (!next.delete(mode)) next.add(mode);
      return next;
    });

  let cardsBody: ReactNode;
  if (shown.key === ALL_DECKS || shown.key === NO_DECK) {
    cardsBody = <p className={`px-2 ${SMALL_PRINT}`} data-cardbot-stats-cards-say="pick">PRESS [ SHOW ] BESIDE A SAVED DECK TO SEE ITS CARDS.</p>;
  } else if (wantCards === null) {
    cardsBody = (
      <p className={`px-2 ${SMALL_PRINT}`} data-cardbot-stats-cards-say="floor">
        NEEDS {CARD_GAMES_FLOOR} GAMES, HAS {mine.length}.
      </p>
    );
  } else if (cards !== null && cards.of === cardsOf && cards.fault !== null) {
    cardsBody = <p role="alert" className={`mx-2 ${FAULT}`}>! {cards.fault}</p>;
  } else if (index === 'failed') {
    cardsBody = <p role="alert" className={`mx-2 ${FAULT}`}>! THE CARD FACTS DIDN&apos;T LOAD. TRY AGAIN IN A MINUTE.</p>;
  } else if (ranking === null) {
    cardsBody = <p className={`px-2 ${SMALL_PRINT}`}>READING THE CARDS OF {gamesWord(mine.length)}...</p>;
  } else {
    cardsBody = (
      <>
        <p className={`px-2 ${SMALL_PRINT}`} data-cardbot-stats-cards-games={ranking.games}>
          FROM {ranking.games < mine.length ? `THE NEWEST ${gamesWord(ranking.games)}` : gamesWord(ranking.games)}.
        </p>
        <CardTable ranked={ranking.ranked} few={ranking.few} nameOf={(card) => index?.byId.get(card)?.name ?? card} />
      </>
    );
  }

  let body: ReactNode;
  let state: string;
  if (status === 'loading') {
    state = 'loading';
    body = <p className={`px-2 ${SMALL_PRINT}`}>LOOKING FOR YOUR SIGN-IN...</p>;
  } else if (userId === null) {
    state = 'signed-out';
    body = <p className="px-2 text-label text-ink">SIGN IN TO KEEP YOUR MATCHES: YOUR STATS ARE COUNTED FROM THEM, AND ONLY YOU CAN SEE THEM.</p>;
  } else if (!repo.matchesOn) {
    state = 'off';
    body = <p className="px-2 text-label text-ink">MATCH HISTORY IS SWITCHED OFF: THERE ARE NO MATCHES TO COUNT.</p>;
  } else if (fault) {
    state = 'fault';
    body = <p role="alert" className={`mx-2 ${FAULT}`}>! {fault}</p>;
  } else if (matches === null) {
    state = 'loading';
    body = <p className={`px-2 ${SMALL_PRINT}`}>LOADING YOUR MATCHES...</p>;
  } else if (matches.length === 0) {
    state = 'empty';
    body = (
      <p className="px-2 text-label text-ink">
        NO MATCHES TO COUNT YET. PLAY A MATCH WITH CARDBOT OPEN AND CONNECTED TO YOUR LOGS (LIVE): IT COUNTS HERE BY ITSELF WHEN IT ENDS.
      </p>
    );
  } else {
    state = counted.length === 0 ? 'none-counted' : 'list';
    body = (
      <>
        <div role="group" aria-label="Which games count" className="flex flex-wrap items-center gap-2 px-2 text-label text-ink">
          GAMES COUNTED:
          {modesIn(matches).map(({ mode, games }) => {
            const on = modes.has(mode);
            return (
              <button
                key={mode}
                type="button"
                className={on ? `${PLATE_PRESSED} cursor-pointer` : PLATE}
                aria-pressed={on}
                onClick={() => pressMode(mode)}
                data-cardbot-stats-mode={mode}
                {...explain(on ? `Leaves ${mode} games out of every figure here.` : `Counts ${mode} games in every figure here.`, 'Ranked and casual count to begin with: practice and Brawl games would mislead a deck\'s win rate.')}
              >
                [ {mode} {games} ]
              </button>
            );
          })}
        </div>
        {counted.length === 0 ? (
          <p className="px-2 text-label text-ink">NONE OF YOUR {gamesWord(matches.length)} IS IN THE MODES PRESSED ON. PRESS ANOTHER ABOVE.</p>
        ) : (
          <>
            <section aria-labelledby="cb-stats-decks" className="flex flex-col gap-1">
              <h2 id="cb-stats-decks" className={TITLE_BAR}>YOUR DECKS</h2>
              <div className="px-2">
                <DeckTable rows={decks} shown={shown.key} onShow={setPicked} />
              </div>
              {matches.length >= MATCHES_COUNTED ? <p className={`px-2 ${SMALL_PRINT}`}>COUNTED FROM YOUR NEWEST {gamesWord(MATCHES_COUNTED)}.</p> : null}
            </section>
            <section aria-labelledby="cb-stats-classes" className="flex flex-col gap-1" data-cardbot-stats-section="classes">
              <h2 id="cb-stats-classes" className={TITLE_BAR}>{shown.name} AGAINST EACH CLASS</h2>
              <div className="px-2">
                <RecordTable rows={classRows(mine)} head="AGAINST" caption={`${shown.name}: wins and losses against each class`} />
              </div>
            </section>
            <section aria-labelledby="cb-stats-order" className="flex flex-col gap-1" data-cardbot-stats-section="order">
              <h2 id="cb-stats-order" className={TITLE_BAR}>{shown.name}, GOING FIRST AGAINST THE COIN</h2>
              <div className="px-2">
                <RecordTable rows={orderRows(mine)} head="ORDER" caption={`${shown.name}: wins and losses going first and with the coin`} />
              </div>
            </section>
            <section aria-labelledby="cb-stats-cards" className="flex flex-col gap-1" data-cardbot-stats-section="cards">
              <h2 id="cb-stats-cards" className={TITLE_BAR}>{shown.name}, BEST AND WORST CARDS</h2>
              {cardsBody}
            </section>
          </>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-2" data-cardbot-stats={state}>
      {body}
      <p className={`px-2 ${SMALL_PRINT}`}>
        A WIN RATE IS WINS OUT OF GAMES WON OR LOST: CONCEDING IS A LOSS, A DRAW COUNTS AS NEITHER. CARDS ARE RANKED FROM A DECK&apos;S NEWEST {MATCH_CARDS_READ} GAMES.
      </p>
    </div>
  );
}
