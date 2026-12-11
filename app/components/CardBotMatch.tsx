'use client';

/**
 * LIVE during a match (SPEC-cardbot.md, push 3): the match line (mode, format, turn, first or coin), your deck's cards left
 * with the chance each is your next draw (counted from what the log moves, check A4: `odds.ts`), and every card of the
 * opponent's the log names, in order, with its turn and how (kinds 1-7, `events.ts`), their hand and deck counts and the
 * cards known in their hand. The same view fills the FLOAT window (`compact`: no whole-card box).
 */

import { useEffect, useMemo, useState } from 'react';
import { cardRenderUrl, cardStripUrl, plainCardText, type CardFact, type CardIndex } from '../lib/cardbot/hearthstone/card-facts';
import { loadCards, refreshForUnknown } from '../lib/cardbot/hearthstone/cards';
import { decodeDeck, deckClass } from '../lib/cardbot/hearthstone/deck';
import { classWord } from '../lib/cardbot/hearthstone/enums';
import type { MatchView, Seen } from '../lib/cardbot/hearthstone/events';
import { chanceWords, deckOdds, type DeckListCard } from '../lib/cardbot/hearthstone/odds';
import { matchLine, seenWords, summonedWords, type NameOf } from '../lib/cardbot/live/match-words';
import { readPlaying, type Playing } from '../lib/cardbot/playing';
import { TITLE_BAR } from '../lib/ui/controls';
import { STRIP, useRowStop, type RowStop } from './CardBotParts';

const SMALL_PRINT = 'text-label text-ink-quiet';
/** A section's title line: pulled out by its own padding, so its rule starts level with the rows under it. */
const HEAD = `${TITLE_BAR} -mx-2`;

/** The card the pointer or focus is on, for the whole-card box. */
type Pointed = { cardId: string; fact: CardFact | null } | null;

function Strip({ cardId }: { cardId: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- HearthstoneJSON's art server, at its own size (art.md, the sixth exception); never copied.
    <img
      src={cardStripUrl(cardId)}
      alt=""
      width={256}
      height={59}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={`h-6 ${STRIP}`}
      onError={() => setFailed(true)}
      data-cardbot-strip
    />
  );
}

function Whole({ pointed }: { pointed: Pointed }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!pointed) return <p className={`p-2 ${SMALL_PRINT}`}>POINT AT A CARD TO SEE IT WHOLE.</p>;
  const text = plainCardText(pointed.fact?.text);
  return (
    <div className="flex flex-col gap-1" data-cardbot-live-whole={pointed.cardId}>
      {failed !== pointed.cardId ? (
        // eslint-disable-next-line @next/next/no-img-element -- HearthstoneJSON's art server, at its own size (art.md, the sixth exception); never copied.
        <img
          src={cardRenderUrl(pointed.cardId)}
          alt=""
          width={256}
          height={388}
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-auto w-full"
          onError={() => setFailed(pointed.cardId)}
        />
      ) : null}
      <p className="text-label text-ink">
        {pointed.fact ? `${pointed.fact.cost ?? '?'} MANA · ${pointed.fact.name.toUpperCase()}` : pointed.cardId}
      </p>
      {text ? <p className={SMALL_PRINT}>{text}</p> : null}
    </div>
  );
}

function pointProps(cardId: string | null, index: CardIndex | null, point: (p: Pointed) => void, stop: RowStop) {
  if (!cardId) return {};
  const at = () => point({ cardId, fact: index?.byId.get(cardId) ?? null });
  const focused = () => {
    stop.onFocus();
    at();
  };
  return { tabIndex: stop.tabIndex, onMouseEnter: at, onFocus: focused, onMouseLeave: () => point(null), onBlur: () => point(null) };
}

const seenKey = (s: Seen, i: number) => `${s.entity}-${i}`;
const pointable = (list: readonly Seen[]) => list.flatMap((s, i) => (s.card ? [seenKey(s, i)] : []));

/** A list of the opponent's cards, one line each: the arrows move between them. */
function SeenList({ list, name, index, point, ...rest }: { list: readonly Seen[]; name: NameOf; index: CardIndex | null; point: (p: Pointed) => void; 'data-cardbot-seen-list'?: number }) {
  const stops = useRowStop(pointable(list));
  return (
    <ol className="flex flex-col" {...stops.list} {...rest}>
      {list.map((s, i) => (
        <SeenLine key={seenKey(s, i)} seen={s} name={name} index={index} point={point} stop={stops.row(seenKey(s, i))} />
      ))}
    </ol>
  );
}

function YourDeck({ match, index, playing, point }: { match: MatchView; index: CardIndex | null; playing: Playing | null; point: (p: Pointed) => void }) {
  const deck = useMemo(() => (playing ? decodeDeck(playing.code) : null), [playing]);
  const list: DeckListCard[] = useMemo(() => {
    if (!deck || !index) return [];
    return deck.cards.flatMap((c) => {
      const id = index.byDbf.get(c.dbfId)?.id;
      return id ? [{ cardId: id, count: c.count }] : [];
    });
  }, [deck, index]);
  const odds = useMemo(() => deckOdds(list, match.you.deck), [list, match.you.deck]);
  const rows = useMemo(() => {
    const fact = (id: string) => index?.byId.get(id) ?? null;
    return [...odds.rows].sort((a, b) => {
      const ca = fact(a.cardId)?.cost ?? 99;
      const cb = fact(b.cardId)?.cost ?? 99;
      return ca !== cb ? ca - cb : (fact(a.cardId)?.name ?? a.cardId).localeCompare(fact(b.cardId)?.name ?? b.cardId, 'en');
    });
  }, [odds.rows, index]);
  const stops = useRowStop(rows.map((row) => row.cardId));
  const heroClass = match.you.cls ?? (match.you.hero ? (index?.byId.get(match.you.hero)?.cardClass ?? null) : null);
  const picked = deck ? deckClass(deck, index) : null;
  const wrongClass = picked !== null && heroClass !== null && picked !== heroClass;

  return (
    <section className="flex flex-col" aria-label="Your deck" data-cardbot-your-deck={odds.count}>
      <h2 className={HEAD}>
        YOUR DECK · {odds.count} {odds.count === 1 ? 'CARD' : 'CARDS'} LEFT · {match.you.hand} IN HAND{heroClass ? ` · ${classWord(heroClass)}` : ''}
      </h2>
      {!playing ? (
        <p className={SMALL_PRINT} data-cardbot-no-deck>
          PICK THE DECK YOU ARE PLAYING IN DECKS (PLAY NEXT) TO SEE EACH CARD LEFT AND ITS CHANCE.
        </p>
      ) : (
        <p className={SMALL_PRINT}>
          {playing.name.toUpperCase()}: CHANCE EACH CARD IS YOUR NEXT DRAW{wrongClass ? ` · THIS DECK IS ${classWord(picked)}, YOU ARE PLAYING ${classWord(heroClass)}` : ''}
        </p>
      )}
      <ul className="flex flex-col" {...stops.list}>
        {rows.map((row) => {
          const fact = index?.byId.get(row.cardId) ?? null;
          const gone = row.left === 0;
          return (
            <li
              key={row.cardId}
              {...pointProps(row.cardId, index, point, stops.row(row.cardId))}
              aria-label={`${fact?.name ?? row.cardId}, ${row.left} left${row.inList ? ` of ${row.inList}` : ', put in during the match'}, ${chanceWords(row.chance)} next draw`}
              className="rule-pixel flex h-7 items-center gap-2 pr-1 text-label focus-visible:outline-2 focus-visible:outline-focus-ring"
              data-cardbot-left={row.left}
              data-card-id={row.cardId}
            >
              <span className="w-5 shrink-0 text-right tabular-nums text-ink">{fact?.cost ?? '?'}</span>
              <span className={`min-w-0 flex-1 truncate ${gone ? 'text-ink-quiet line-through' : 'text-ink'}`}>
                {fact?.name ?? row.cardId}
                {row.inList === 0 ? ' (put in)' : ''}
              </span>
              <Strip cardId={row.cardId} />
              <span className="w-10 shrink-0 text-right tabular-nums text-ink">
                {row.left}
                {row.inList ? `/${row.inList}` : ''}
              </span>
              {/* Room for its widest value, 100%, clear of the row's right edge (pr-1 above). */}
              <span className="w-12 shrink-0 text-right tabular-nums text-ink" data-cardbot-chance>
                {gone ? '' : chanceWords(row.chance)}
              </span>
            </li>
          );
        })}
      </ul>
      {odds.unknown > 0 ? (
        <p className="text-label text-ink" data-cardbot-unknown={odds.unknown}>
          {odds.unknown} UNKNOWN {odds.unknown === 1 ? 'CARD' : 'CARDS'} IN YOUR DECK (PUT IN WITHOUT A NAME)
        </p>
      ) : null}
      {playing && odds.unseenLeft > 0 ? (
        <p className="text-label text-ink" data-cardbot-unseen-left={odds.unseenLeft}>
          {odds.unseenLeft} {odds.unseenLeft === 1 ? 'CARD' : 'CARDS'} LEFT YOUR DECK UNSEEN: THE CHANCES ABOVE MAY BE A LITTLE HIGH
        </p>
      ) : null}
    </section>
  );
}

function SeenLine({ seen, name, index, point, stop }: { seen: Seen; name: NameOf; index: CardIndex | null; point: (p: Pointed) => void; stop: RowStop }) {
  return (
    <li
      {...pointProps(seen.card, index, point, stop)}
      className="rule-pixel flex min-h-7 items-center gap-2 text-label text-ink focus-visible:outline-2 focus-visible:outline-focus-ring"
      data-cardbot-seen={seen.how}
      data-card-id={seen.card ?? ''}
    >
      <span className="min-w-0 flex-1">{seenWords(seen, name)}</span>
      {seen.card ? <Strip cardId={seen.card} /> : null}
    </li>
  );
}

function Opponent({ match, index, name, point }: { match: MatchView; index: CardIndex | null; name: NameOf; point: (p: Pointed) => void }) {
  const o = match.opponent;
  const hand = useRowStop(pointable(o.knownInHand));
  const cls = o.cls ?? (o.hero ? (index?.byId.get(o.hero)?.cardClass ?? null) : null);
  return (
    <section className="flex flex-col" aria-label="Opponent" data-cardbot-opponent>
      <h2 className={HEAD} data-cardbot-opponent-counts={`${o.hand}/${o.deck}`}>
        OPPONENT{cls ? ` · ${classWord(cls)}` : ''} · {o.hand} IN HAND · {o.deck} IN DECK
      </h2>
      {o.startingSize > 0 ? (
        <p className={SMALL_PRINT}>
          {o.startingUnseen} OF THEIR {o.startingSize} STARTING CARDS STILL IN THEIR DECK UNSEEN
        </p>
      ) : null}
      {o.knownInHand.length > 0 ? (
        <div className="flex flex-col py-1" data-cardbot-known-in-hand={o.knownInHand.length}>
          <p className="text-label text-ink">KNOWN IN HAND</p>
          <ul className="flex flex-col" {...hand.list}>
            {o.knownInHand.map((s, i) => (
              <li
                key={s.entity}
                {...pointProps(s.card, index, point, hand.row(seenKey(s, i)))}
                className="rule-pixel flex h-7 items-center gap-2 text-label text-ink focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                <span className="min-w-0 flex-1 truncate">
                  {s.card ? name.id(s.card) : '?'}
                  {s.created ? (s.by ? ` (created by ${name.id(s.by)})` : ' (created)') : ''}
                </span>
                {s.card ? <Strip cardId={s.card} /> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {o.seen.length === 0 ? <p className={SMALL_PRINT}>NOTHING OF THEIRS SEEN YET.</p> : null}
      <SeenList list={o.seen} name={name} index={index} point={point} data-cardbot-seen-list={o.seen.length} />
      {o.summoned.length > 0 ? (
        <details className="text-label text-ink" data-cardbot-summoned={o.summoned.length}>
          <summary className="cursor-pointer py-1">{summonedWords(o.summoned, name)}</summary>
          <SeenList list={o.summoned} name={name} index={index} point={point} />
        </details>
      ) : null}
    </section>
  );
}

export default function CardBotMatch({ match, compact = false }: { match: MatchView; compact?: boolean }) {
  const [index, setIndex] = useState<CardIndex | null>(null);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [pointed, setPointed] = useState<Pointed>(null);

  useEffect(() => {
    let live = true;
    loadCards().then((got) => live && setIndex(got));
    return () => {
      live = false;
    };
  }, []);

  // The deck picked in DECKS, read after the first draw (so the server's page and the browser's agree) and again as the
  // match moves, so the FLOAT window, which stays open while DECKS changes the pick, follows it.
  useEffect(() => {
    const now = readPlaying();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlaying((was) => (was?.code === now?.code && was?.name === now?.name ? was : now));
  }, [match]);

  // A card newer than the kept card data: ask HearthstoneJSON again, once per visit (cards.ts).
  const ids = [match.you.hero, match.opponent.hero, ...match.opponent.seen.map((s) => s.card), ...match.you.deck.namedInDeck];
  const unknownCard = index !== null && ids.some((id) => id !== null && !index.byId.has(id));
  useEffect(() => {
    if (!unknownCard) return;
    let live = true;
    refreshForUnknown().then((got) => {
      if (live && got) setIndex(got);
    });
    return () => {
      live = false;
    };
  }, [unknownCard]);

  const name: NameOf = useMemo(
    () => ({
      id: (cardId) => index?.byId.get(cardId)?.name ?? cardId,
      dbf: (dbfId) => index?.byDbf.get(dbfId)?.name ?? null,
    }),
    [index],
  );

  const result = match.over && match.result ? match.result : null;
  return (
    <div className="flex flex-col gap-2" data-cardbot-match={match.over ? 'over' : 'playing'}>
      <p className="flex flex-wrap items-center gap-2 text-label text-ink" data-cardbot-match-line>
        <span>{matchLine(match)}</span>
        {result ? (
          <span className={`px-1 ${result === 'WON' ? 'bg-sun text-ink-plate' : result === 'LOST' ? 'bg-ena text-ink-bar' : 'text-ink'}`} data-cardbot-result={result}>
            {result}
          </span>
        ) : null}
      </p>
      {match.tracked ? (
        <div className={compact ? 'flex flex-col gap-2' : 'flex flex-col gap-2 md:flex-row'}>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <YourDeck match={match} index={index} playing={playing} point={setPointed} />
            <Opponent match={match} index={index} name={name} point={setPointed} />
          </div>
          {compact ? null : (
            <aside className="hidden w-48 shrink-0 md:block" aria-label="The card pointed at">
              <div className="sticky top-0">
                <Whole pointed={pointed} />
              </div>
            </aside>
          )}
        </div>
      ) : (
        <p className={SMALL_PRINT}>LIVE FOLLOWS ONE-AGAINST-ONE HEARTHSTONE GAMES ONLY; THIS ONE ISN&apos;T SAVED OR COUNTED.</p>
      )}
    </div>
  );
}
