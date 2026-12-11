'use client';

/**
 * CARDBOT's DECKS (SPEC-cardbot.md, push 1): paste a Hearthstone deck code and see the deck, each card as its thin strip
 * (Blizzard's picture from HearthstoneJSON, the sixth art exception) with its cost, name and copies; the whole card
 * shows in the box beside the list while a row is pointed at or focused (the box keeps its space, so nothing moves).
 * Name it and save it to your account (signed in), copy the code back, and pick the deck you play next (kept in this
 * browser, so LIVE knows it later).
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthProvider';
import { FAULT, STRIP, useRowStop, type RowStop } from './CardBotParts';
import { cardbotRepository, DECK_NAME_MAX, type Saved, type SavedDeck } from '../lib/cardbot/cardbot-repository';
import { cardRenderUrl, cardStripUrl, plainCardText, type CardIndex } from '../lib/cardbot/hearthstone/card-facts';
import { loadCards, refreshForUnknown } from '../lib/cardbot/hearthstone/cards';
import { deckClass, deckClassWord, deckRows, deckSize, defaultDeckName, readDeckCode, writeDeckCode, type Deck, type DeckRow } from '../lib/cardbot/hearthstone/deck';
import { classWord, type Rarity } from '../lib/cardbot/hearthstone/enums';
import { keepPlaying, readPlaying, type Playing } from '../lib/cardbot/playing';
import { FIELD_TIGHT, PLATE, PLATE_MAIN, PLATE_PRESSED, TITLE_BAR } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

const SMALL_PRINT = 'text-label text-ink-quiet';

/** A rarity's colour, on the count (SPEC: "count in the rarity's colour token"); common and free stay plain. */
const RARITY_INK: Record<Rarity, string> = {
  FREE: 'text-ink',
  COMMON: 'text-ink',
  RARE: 'text-queue-next-ink',
  EPIC: 'text-accent-ink',
  LEGENDARY: 'text-accent-ink',
};

/** A deck's line of facts: class, format, size. */
function deckFacts(deck: Deck, index: CardIndex | null): string {
  return `${deckClassWord(deck, index)} · ${deck.format} · ${deckSize(deck)} CARDS`;
}

const rowKey = (row: DeckRow) => `${row.owner ?? 'm'}-${row.dbfId}`;

/** Where the keyboard goes after a press that took its key away (or moved what it shows). */
const focusSoon = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());

export function CardRow({ row, onPoint, pointed, stop }: { row: DeckRow; onPoint: (row: DeckRow | null) => void; pointed: boolean; stop?: RowStop }) {
  const [failed, setFailed] = useState(false);
  const ink = row.rarity ? RARITY_INK[row.rarity] : 'text-ink';
  const legendary = row.rarity === 'LEGENDARY';
  const words = plainCardText(row.text);
  return (
    <li
      tabIndex={stop?.tabIndex ?? 0}
      onMouseEnter={() => onPoint(row)}
      onMouseLeave={() => onPoint(null)}
      onFocus={() => {
        stop?.onFocus();
        onPoint(row);
      }}
      onBlur={() => onPoint(null)}
      aria-label={`${row.cost ?? '?'} mana, ${row.name}, ${legendary ? 'legendary, one copy' : `${row.count} ${row.count === 1 ? 'copy' : 'copies'}`}${words ? `. ${words}` : ''}`}
      className={`rule-pixel flex h-8 items-center gap-2 text-label focus-visible:outline-2 focus-visible:outline-focus-ring ${pointed ? 'bg-chrome-dark' : ''}`}
      data-cardbot-card={row.dbfId}
    >
      <span className="w-6 shrink-0 text-right tabular-nums text-ink">{row.cost ?? '?'}</span>
      <span className="min-w-0 flex-1 truncate text-ink">{row.name}</span>
      {row.cardId && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- HearthstoneJSON's art server, at its own size (art.md, the sixth exception); never copied.
        <img
          src={cardStripUrl(row.cardId)}
          alt=""
          width={256}
          height={59}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className={`h-8 ${STRIP}`}
          onError={() => setFailed(true)}
          data-cardbot-strip
        />
      ) : null}
      <span className={`w-6 shrink-0 text-center tabular-nums ${ink}`}>{legendary && row.count === 1 ? '★' : `${row.count}`}</span>
    </li>
  );
}

export function WholeCard({ row }: { row: DeckRow | null }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!row) return <p className={`p-2 ${SMALL_PRINT}`}>POINT AT A CARD TO SEE IT WHOLE.</p>;
  const text = plainCardText(row.text);
  return (
    <div className="flex flex-col gap-1" data-cardbot-whole={row.dbfId}>
      {row.cardId && failed !== row.cardId ? (
        // eslint-disable-next-line @next/next/no-img-element -- HearthstoneJSON's art server, at its own size (art.md, the sixth exception); never copied.
        <img src={cardRenderUrl(row.cardId)} alt="" width={256} height={388} decoding="async" referrerPolicy="no-referrer" className="h-auto w-full" onError={() => setFailed(row.cardId)} />
      ) : null}
      <p className="text-label text-ink">
        {row.cost ?? '?'} MANA · {row.name.toUpperCase()}
        {row.rarity ? ` · ${row.rarity}` : ''}
      </p>
      {text ? <p className={SMALL_PRINT}>{text}</p> : null}
    </div>
  );
}

export default function CardBotDecks() {
  const { user, status } = useAuth();
  const repo = useMemo(() => cardbotRepository(), []);
  const [index, setIndex] = useState<CardIndex | null>(null);
  const [cardsState, setCardsState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [pasted, setPasted] = useState('');
  const [name, setName] = useState('');
  const [nameTouched, setNameTouched] = useState(false);
  const [pointed, setPointed] = useState<DeckRow | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fault, setFault] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedDeck[]>([]);
  const [savedFault, setSavedFault] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);

  const read = useMemo(() => (pasted.trim() ? readDeckCode(pasted) : null), [pasted]);
  const deck = read?.ok ? read.deck : null;
  const rows = useMemo(() => (deck ? deckRows(deck, index) : null), [deck, index]);
  const mainStops = useRowStop(rows?.main.map(rowKey) ?? []);
  const sideStops = useRowStop(rows?.sideboard.map(rowKey) ?? []);
  const signedIn = status === 'signed-in' && user !== null;

  useEffect(() => {
    let live = true;
    loadCards().then((got) => {
      if (!live) return;
      setIndex(got);
      setCardsState(got ? 'ready' : 'failed');
    });
    // Read after the first draw so the server's page and the browser's agree; nothing else sets it on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlaying(readPlaying());
    return () => {
      live = false;
    };
  }, []);

  // A card the kept list doesn't know (a set newer than the copy): ask HearthstoneJSON again, once a visit.
  useEffect(() => {
    if (!rows || rows.unknown.length === 0 || cardsState !== 'ready') return;
    let live = true;
    refreshForUnknown().then((fresh) => {
      if (live && fresh) setIndex(fresh);
    });
    return () => {
      live = false;
    };
  }, [rows, cardsState]);

  const showSaved = useCallback((got: Saved<SavedDeck[]>) => {
    if (got.ok) {
      setSaved(got.value);
      setSavedFault(null);
    } else setSavedFault(got.why);
  }, []);

  // Signed out, or saving not on yet: the list isn't drawn at all, so nothing needs clearing here.
  const loadSaved = useCallback(async () => {
    if (!signedIn || !user || !repo.savingOn) return;
    showSaved(await repo.listDecks(user.id));
  }, [repo, signedIn, user, showSaved]);

  useEffect(() => {
    if (!signedIn || !user || !repo.savingOn) return;
    let live = true;
    repo.listDecks(user.id).then((got) => {
      if (live) showSaved(got);
    });
    return () => {
      live = false;
    };
  }, [repo, signedIn, user, showSaved]);

  const shownName = nameTouched ? name : deck ? defaultDeckName(deck, index, read?.ok ? read.suggestedName : null) : '';

  function pasteChanged(value: string) {
    setPasted(value);
    setNameTouched(false);
    setNotice(null);
    setFault(null);
    setPointed(null);
  }

  async function copyCode(code: string, what: string) {
    try {
      await navigator.clipboard.writeText(code);
      setFault(null);
      setNotice(`COPIED ${what}'S DECK CODE: PASTE IT IN THE GAME'S DECK LIST TO MAKE THE DECK.`);
    } catch {
      setFault("THIS BROWSER WOULDN'T COPY. SELECT THE CODE IN THE BOX AND COPY IT BY HAND.");
    }
  }

  async function save() {
    if (!deck || !user) return;
    setBusy(true);
    const got = await repo.saveDeck(user.id, { name: shownName, code: writeDeckCode(deck), heroClass: deckClass(deck, index), format: deck.format });
    setBusy(false);
    if (got.ok) {
      setFault(null);
      setNotice(`SAVED ${got.value.name.toUpperCase()} TO YOUR DECKS.`);
      void loadSaved();
    } else {
      setNotice(null);
      setFault(got.why);
    }
  }

  function pick(next: Playing | null) {
    keepPlaying(next);
    setPlaying(next);
    setFault(null);
    setNotice(next ? `PLAYING NEXT: ${next.name.toUpperCase()}. LIVE WILL COUNT YOUR CARDS FROM THIS DECK.` : 'NO DECK PICKED TO PLAY NEXT.');
  }

  async function rename() {
    if (!renaming || !user) return;
    setBusy(true);
    const got = await repo.renameDeck(user.id, renaming.id, renaming.name);
    setBusy(false);
    if (got.ok) {
      setRenaming(null);
      focusSoon(`cb-rename-key-${got.value.id}`);
      setFault(null);
      setNotice(`RENAMED TO ${got.value.name.toUpperCase()}.`);
      if (playing && playing.code === got.value.code) pick({ code: got.value.code, name: got.value.name, id: got.value.id });
      void loadSaved();
    } else setFault(got.why);
  }

  async function putAway(d: SavedDeck) {
    if (!user) return;
    setBusy(true);
    const got = await repo.putAwayDeck(user.id, d.id);
    setBusy(false);
    if (got.ok) {
      setFault(null);
      setNotice(`PUT AWAY ${d.name.toUpperCase()}.`);
      focusSoon('cb-your-decks');
      void loadSaved();
    } else setFault(got.why);
  }

  const saveBlocked = !signedIn ? 'SIGN IN TO SAVE.' : !repo.savingOn ? 'SAVING DECKS COMES WITH MATCH HISTORY.' : null;
  const isPlaying = (code: string) => playing !== null && playing.code === code;

  return (
    <div className="flex flex-col gap-2 px-2" data-cardbot-decks>
      <label htmlFor="cb-paste" className="flex flex-col gap-1 text-label text-ink">
        PASTE A DECK CODE
        <textarea
          id="cb-paste"
          value={pasted}
          onChange={(event) => pasteChanged(event.target.value)}
          rows={3}
          spellCheck={false}
          placeholder="AAECAf0EBu0FuAj..."
          className={`${FIELD_TIGHT} w-full max-w-2xl resize-y`}
          data-cardbot-paste
          {...explain('Takes a Hearthstone deck code.', 'Copy a deck in the game (its deck list, COPY) or from a deck site and paste it here; the whole copied text works, name line included.')}
        />
      </label>

      {/* The same words for a screen reader: always here, so a change is said. */}
      <p role="status" className="sr-only">
        {(read && !read.ok ? read.why : null) ?? fault ?? notice ?? ''}
      </p>
      {read && !read.ok ? <p className={FAULT} data-cardbot-fault>! {read.why}</p> : null}
      {fault ? <p className={FAULT} data-cardbot-fault>! {fault}</p> : notice ? <p className="text-label text-ink" data-cardbot-notice-line>{notice}</p> : null}
      {cardsState === 'loading' && deck ? <p className={SMALL_PRINT}>READING THE CARD LIST...</p> : null}
      {cardsState === 'failed' && deck ? <p className={FAULT}>! THE CARD LIST DIDN&apos;T LOAD: CARDS SHOW AS NUMBERS. TRY AGAIN IN A MINUTE.</p> : null}

      {deck && rows ? (
        <section className="flex flex-col gap-2" aria-label="The pasted deck" data-cardbot-deck>
          <p className="text-label text-ink" data-cardbot-facts>{deckFacts(deck, index)}</p>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="cb-name" className="flex items-center gap-2 text-label text-ink">
              NAME
              <input
                id="cb-name"
                value={shownName}
                maxLength={DECK_NAME_MAX}
                onChange={(event) => {
                  setName(event.target.value);
                  setNameTouched(true);
                }}
                className={`${FIELD_TIGHT} w-64`}
                data-cardbot-name
              />
            </label>
            <button
              type="button"
              className={PLATE_MAIN}
              disabled={busy || saveBlocked !== null}
              onClick={() => void save()}
              data-cardbot-save
              {...explain('Saves this deck to your decks, with its name.', 'Private to you; it comes back on any computer you sign in on.', saveBlocked ?? undefined)}
            >
              [ SAVE ]
            </button>
            <button type="button" className={PLATE} onClick={() => void copyCode(writeDeckCode(deck), 'THIS DECK')} data-cardbot-copy {...explain("Copies this deck's code.", "Paste it in the game's deck list to make the deck there.")}>
              [ COPY CODE ]
            </button>
            <button
              type="button"
              className={isPlaying(writeDeckCode(deck)) ? `${PLATE_PRESSED} cursor-pointer` : PLATE}
              aria-pressed={isPlaying(writeDeckCode(deck))}
              onClick={() => pick(isPlaying(writeDeckCode(deck)) ? null : { code: writeDeckCode(deck), name: shownName || defaultDeckName(deck, index, null) })}
              data-cardbot-play
              {...explain('Picks this deck as the one you play next.', 'LIVE counts the cards left in your deck from it. Kept in this browser; press again to unpick.')}
            >
              [ PLAY NEXT ]
            </button>
            {saveBlocked ? <span className={SMALL_PRINT} data-cardbot-save-blocked>{saveBlocked}</span> : null}
          </div>

          <div className="flex items-start gap-4 max-sm:flex-wrap">
            <div className="flex w-full max-w-md flex-col gap-2">
              <ul aria-label={`${deckSize(deck)} cards`} {...mainStops.list} data-cardbot-list>
                {rows.main.map((row) => (
                  <CardRow key={`m${row.dbfId}`} row={row} pointed={pointed?.dbfId === row.dbfId && pointed.owner === null} onPoint={setPointed} stop={mainStops.row(rowKey(row))} />
                ))}
              </ul>
              {rows.sideboard.length > 0 ? (
                <>
                  <p className="text-label text-ink">
                    SIDEBOARD
                    {[...new Set(rows.sideboard.map((r) => r.owner))].map((owner) => ` · ${owner !== null ? (index?.byDbf.get(owner)?.name ?? `CARD ${owner}`).toUpperCase() : ''}`).join('')}
                  </p>
                  <ul aria-label="Sideboard" {...sideStops.list} data-cardbot-sideboard>
                    {rows.sideboard.map((row) => (
                      <CardRow key={`s${row.owner}-${row.dbfId}`} row={row} pointed={pointed?.dbfId === row.dbfId && pointed.owner === row.owner} onPoint={setPointed} stop={sideStops.row(rowKey(row))} />
                    ))}
                  </ul>
                </>
              ) : null}
              {rows.unknown.length > 0 && cardsState === 'ready' ? (
                <p className={SMALL_PRINT} data-cardbot-unknown>
                  {rows.unknown.length} {rows.unknown.length === 1 ? 'CARD IS' : 'CARDS ARE'} NEWER THAN THE CARD LIST: SHOWN BY NUMBER UNTIL HEARTHSTONEJSON HAS {rows.unknown.length === 1 ? 'IT' : 'THEM'}.
                </p>
              ) : null}
            </div>
            <div className="sticky top-2 w-64 shrink-0" data-cardbot-whole-box>
              <WholeCard row={pointed} />
            </div>
          </div>
        </section>
      ) : null}

      <section className="flex flex-col gap-1 pt-2" aria-label="Your decks" data-cardbot-saved>
        <h2 id="cb-your-decks" tabIndex={-1} className={`${TITLE_BAR} -mx-2`}>YOUR DECKS</h2>
        {playing ? (
          <p className={SMALL_PRINT} data-cardbot-playing>
            PLAYING NEXT: {playing.name.toUpperCase()}
          </p>
        ) : null}
        {!signedIn ? (
          <p className={SMALL_PRINT}>SIGN IN TO SAVE DECKS. A PASTED DECK STILL SHOWS IN FULL.</p>
        ) : !repo.savingOn ? (
          <p className={SMALL_PRINT}>SAVING DECKS COMES WITH MATCH HISTORY.</p>
        ) : savedFault ? (
          <p className={FAULT}>! {savedFault}</p>
        ) : saved.length === 0 ? (
          <p className={SMALL_PRINT}>NO SAVED DECKS YET: PASTE A CODE ABOVE AND PRESS [ SAVE ].</p>
        ) : (
          <ul className="flex flex-col" data-cardbot-saved-list>
            {saved.map((d) => (
              <li key={d.id} className="rule-pixel flex flex-wrap items-center gap-2 py-1 text-label text-ink" data-cardbot-saved-deck={d.id}>
                {renaming?.id === d.id ? (
                  <form
                    className="flex flex-wrap items-center gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void rename();
                    }}
                  >
                    <label htmlFor={`cb-rename-${d.id}`} className="sr-only">
                      New name for {d.name}
                    </label>
                    <input id={`cb-rename-${d.id}`} value={renaming.name} maxLength={DECK_NAME_MAX} onChange={(event) => setRenaming({ id: d.id, name: event.target.value })} className={`${FIELD_TIGHT} w-64`} />
                    <button type="submit" className={PLATE_MAIN} disabled={busy} {...explain('Keeps the new name.', 'Enter in the box does the same.')}>
                      [ KEEP ]
                    </button>
                    <button type="button" className={PLATE} onClick={() => {
                        setRenaming(null);
                        focusSoon(`cb-rename-key-${d.id}`);
                      }} {...explain('Leaves the name as it was.')}>
                      [ CANCEL ]
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="min-w-0 flex-1 truncate">
                      {d.name.toUpperCase()} <span className="text-ink-quiet">· {classWord(d.heroClass)} · {d.format}</span>
                    </span>
                    <button type="button" className={PLATE} onClick={() => {
                        pasteChanged(d.code);
                        focusSoon('cb-paste');
                      }} {...explain(`Shows ${d.name} above, card by card.`)}>
                      [ SHOW ]
                    </button>
                    <button
                      type="button"
                      className={isPlaying(d.code) ? `${PLATE_PRESSED} cursor-pointer` : PLATE}
                      aria-pressed={isPlaying(d.code)}
                      onClick={() => pick(isPlaying(d.code) ? null : { code: d.code, name: d.name, id: d.id })}
                      {...explain(`Picks ${d.name} as the deck you play next.`, 'LIVE counts the cards left in your deck from it. Press again to unpick.')}
                    >
                      [ PLAY NEXT ]
                    </button>
                    <button type="button" className={PLATE} onClick={() => void copyCode(d.code, d.name.toUpperCase())} {...explain(`Copies ${d.name}'s deck code.`, "Paste it in the game's deck list to make the deck there.")}>
                      [ COPY CODE ]
                    </button>
                    <button type="button" id={`cb-rename-key-${d.id}`} className={PLATE} onClick={() => {
                        setRenaming({ id: d.id, name: d.name });
                        focusSoon(`cb-rename-${d.id}`);
                      }} {...explain(`Gives ${d.name} a new name in your saved decks.`, 'KEEP saves the new name; CANCEL keeps the old one.')}>
                      [ RENAME ]
                    </button>
                    <button type="button" className={PLATE} disabled={busy} onClick={() => void putAway(d)} {...explain(`Takes ${d.name} out of your saved decks.`, 'Matches already played with it keep their record.')}>
                      [ PUT AWAY ]
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
