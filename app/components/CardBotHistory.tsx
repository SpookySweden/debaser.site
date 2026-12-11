'use client';

/**
 * CARDBOT's HISTORY view (SPEC-cardbot.md, push 4): your finished matches, newest first (date, deck, your class against
 * theirs, first or coin, result, turns, length); [ OPEN ] shows one match's cards by turn, yours drawn and played and
 * every card of theirs you saw. Each match is kept by itself when it finishes while CARDBOT is open (`use-keeper.ts`).
 * `HistoryTable` and `MatchLog` draw from what they are given, so the checks render them without a repository.
 */

import { Fragment, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { FAULT } from './CardBotParts';
import { cardbotRepository, type OpenedMatch, type SavedMatch } from '../lib/cardbot/cardbot-repository';
import type { CardIndex } from '../lib/cardbot/hearthstone/card-facts';
import { loadCards } from '../lib/cardbot/hearthstone/cards';
import { classWord } from '../lib/cardbot/hearthstone/enums';
import { historyCells, logWords, RESULT_WORDS, whenWords, type NameOf } from '../lib/cardbot/live/match-words';
import { PLATE, TITLE_BAR } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

const SMALL_PRINT = 'text-label text-ink-quiet';

function resultLook(result: SavedMatch['result']): string {
  return result === 'win' ? 'bg-sun px-1 text-ink-plate' : result === 'draw' ? 'px-1 text-ink' : 'bg-ena px-1 text-ink-bar';
}

/** The table; the opened match (`openedId`) has its cards (`children`) in a line of their own under its row. */
export function HistoryTable({ matches, openedId, onOpen, children }: { matches: readonly SavedMatch[]; openedId: string | null; onOpen: (id: string) => void; children?: ReactNode }) {
  const wins = matches.filter((m) => m.result === 'win').length;
  return (
    <table className="w-full text-label text-ink" data-cardbot-history-rows={matches.length}>
      <caption className="text-left">
        YOUR LAST {matches.length} {matches.length === 1 ? 'MATCH' : 'MATCHES'}, NEWEST FIRST · {wins} {wins === 1 ? 'WIN' : 'WINS'}
      </caption>
      <thead>
        <tr className="text-left">
          <th scope="col">DATE</th>
          <th scope="col">DECK</th>
          <th scope="col">CLASSES</th>
          <th scope="col">ORDER</th>
          <th scope="col">RESULT</th>
          <th scope="col" className="text-right">
            TURNS
          </th>
          <th scope="col" className="text-right">
            LENGTH
          </th>
          <th scope="col">
            <span className="sr-only">CARDS</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {matches.map((m) => {
          const c = historyCells(m);
          const open = m.id === openedId;
          return (
            <Fragment key={m.id}>
            <tr className="rule-pixel" data-cardbot-history-row={m.result}>
              <td className="tabular-nums">{c.when}</td>
              <td>{c.deck}</td>
              <td>{c.classes}</td>
              <td>{c.order}</td>
              <td>
                <span className={resultLook(m.result)} data-cardbot-history-result={m.result}>
                  {c.result}
                </span>
              </td>
              <td className="text-right tabular-nums">{c.turns}</td>
              <td className="text-right tabular-nums">{c.length}</td>
              <td className="py-1 text-right">
                <button
                  type="button"
                  className={PLATE}
                  aria-expanded={open}
                  aria-controls={open ? `cb-match-${m.id}` : undefined}
                  onClick={() => onOpen(m.id)}
                  data-cardbot-history-open={m.id}
                  {...explain(`Shows the cards of the match of ${c.when}, turn by turn.`, 'Your draws and plays, and every card of theirs you saw. Press again to close it.')}
                >
                  [ {open ? 'CLOSE' : 'OPEN'} ]
                </button>
              </td>
            </tr>
            {open && children ? (
              <tr>
                <td colSpan={8} id={`cb-match-${m.id}`} className="pb-2">
                  {children}
                </td>
              </tr>
            ) : null}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

/** One match's cards, grouped by turn, in the order the log wrote them. */
export function MatchLog({ match, name }: { match: OpenedMatch; name: Pick<NameOf, 'id'> }) {
  const turns = useMemo(() => {
    const groups: { turn: number; lines: { side: 'you' | 'opponent'; words: string }[] }[] = [];
    for (const e of match.cardLog) {
      const turn = Math.max(0, e.turn);
      let group = groups.find((g) => g.turn === turn);
      if (!group) {
        group = { turn, lines: [] };
        groups.push(group);
      }
      group.lines.push({ side: e.side, words: logWords(e, name) });
    }
    return groups.sort((a, b) => a.turn - b.turn);
  }, [match.cardLog, name]);
  const yours = match.cardLog.filter((e) => e.side === 'you').length;
  return (
    <section className="flex flex-col gap-1" aria-label="The match's cards" data-cardbot-history-log={match.cardLog.length}>
      <h2 className={`${TITLE_BAR} -mx-2`}>
        {whenWords(match.startedAt)} · {classWord(match.myClass)} VS {classWord(match.opponentClass)} · {RESULT_WORDS[match.result]}
      </h2>
      <p className={SMALL_PRINT}>
        {yours} OF YOURS DRAWN OR PLAYED · {match.cardLog.length - yours} OF THEIRS SEEN
      </p>
      {turns.length === 0 ? <p className={SMALL_PRINT}>NO CARDS WERE KEPT FOR THIS MATCH.</p> : null}
      {turns.map((g) => (
        <div key={g.turn} className="flex flex-col" data-cardbot-history-turn={g.turn}>
          <h3 className="pt-1 text-label text-ink">{g.turn === 0 ? 'START' : `TURN ${g.turn}`}</h3>
          <ol className="flex flex-col pl-2">
            {g.lines.map((l, i) => (
              <li key={i} className={l.side === 'you' ? 'text-label text-ink' : 'text-label text-ink-quiet'} data-cardbot-history-line={l.side}>
                {l.words}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  );
}

export default function CardBotHistory({ newlyKept }: { newlyKept: number }) {
  const { user, status } = useAuth();
  const repo = useMemo(() => cardbotRepository(), []);
  const signedIn = status === 'signed-in' && user !== null;
  const [matches, setMatches] = useState<SavedMatch[] | null>(null);
  const [fault, setFault] = useState<string | null>(null);
  const [opened, setOpened] = useState<OpenedMatch | null>(null);
  const [openFault, setOpenFault] = useState<string | null>(null);
  const [index, setIndex] = useState<CardIndex | null>(null);

  useEffect(() => {
    if (!signedIn || !user || !repo.matchesOn) return;
    let live = true;
    repo.listMatches(user.id).then((got) => {
      if (!live) return;
      if (got.ok) {
        setMatches(got.value);
        setFault(null);
      } else setFault(got.why);
    });
    return () => {
      live = false;
    };
    // A newly kept match reloads the list.
  }, [repo, signedIn, user, newlyKept]);

  useEffect(() => {
    if (opened === null || index !== null) return;
    let live = true;
    loadCards().then((got) => live && setIndex(got));
    return () => {
      live = false;
    };
  }, [opened, index]);

  const open = useCallback(
    async (id: string) => {
      if (!user) return;
      if (opened?.id === id) {
        setOpened(null);
        return;
      }
      const got = await repo.openMatch(user.id, id);
      if (got.ok) {
        setOpened(got.value);
        setOpenFault(null);
      } else setOpenFault(got.why);
    },
    [repo, user, opened],
  );

  const name = useMemo(() => ({ id: (cardId: string) => index?.byId.get(cardId)?.name ?? cardId }), [index]);

  let body: ReactNode;
  let state: string;
  if (status === 'loading') {
    state = 'loading';
    body = <p className={SMALL_PRINT}>LOOKING FOR YOUR SIGN-IN...</p>;
  } else if (!signedIn) {
    state = 'signed-out';
    body = <p className="text-label text-ink">SIGN IN TO KEEP YOUR MATCHES: EACH FINISHED MATCH IS KEPT TO YOUR ACCOUNT, PRIVATE TO YOU.</p>;
  } else if (!repo.matchesOn) {
    state = 'off';
    body = <p className="text-label text-ink">MATCH HISTORY IS SWITCHED ON SOON: UNTIL THEN NO MATCH IS KEPT.</p>;
  } else if (fault) {
    state = 'fault';
    body = <p role="alert" className={FAULT}>! {fault}</p>;
  } else if (matches === null) {
    state = 'loading';
    body = <p className={SMALL_PRINT}>LOADING YOUR MATCHES...</p>;
  } else if (matches.length === 0) {
    state = 'empty';
    body = (
      <p className="text-label text-ink">
        NO MATCHES KEPT YET. PLAY A MATCH WITH CARDBOT OPEN AND CONNECTED TO YOUR LOGS (LIVE): IT APPEARS HERE BY ITSELF WHEN IT ENDS.
      </p>
    );
  } else {
    state = 'list';
    body = (
      <>
        {openFault ? <p role="alert" className={FAULT}>! {openFault}</p> : null}
        <HistoryTable matches={matches} openedId={opened?.id ?? null} onOpen={(id) => void open(id)}>
          {opened ? <MatchLog match={opened} name={name} /> : null}
        </HistoryTable>
      </>
    );
  }

  return (
    <div className="flex flex-col gap-2 px-2" data-cardbot-history={state}>
      {body}
      <p className={SMALL_PRINT}>
        KEPT: WHEN EACH MATCH STARTED AND HOW LONG IT RAN, BOTH CLASSES, WHO WENT FIRST, THE RESULT, THE DECK YOU PICKED IN DECKS (WHEN THE CARDS FIT IT), AND
        THE CARDS BY TURN. ONLY YOU CAN SEE THEM.
      </p>
    </div>
  );
}
