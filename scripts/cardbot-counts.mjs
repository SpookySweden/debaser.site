#!/usr/bin/env node
/**
 * CARDBOT's counted games, one file a format, made on SERVER after each morning's gathering (SPEC-cardbot.md, "The counted
 * games"):
 *
 *   node --no-warnings scripts/cardbot-counts.mjs
 *        --out <folder>      another folder than CARDBOT_COUNTS_DIR or I:\DEBASER\cardbot-counts
 *        --data <folder>     another folder than I:\DEBASER\game-data
 *        --prove             writes nothing: how often the page's advice and guesses hold, on players of a rank left out
 *
 * It reads the newest day of Firestone's public files as they were gathered (every rank together: each deck's results, its
 * cards in the opening hand, and lists), names the cards from HearthstoneJSON, and writes `<out>\<format>.json`, aside and
 * renamed. It asks no site for anything and keeps no player. A new patch's first thin days write nothing: the older file
 * stays, and the page says its date.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { adviseHand, guessDecks, nearestDeck, readTable } from '../app/lib/cardbot/counts/table.ts';

const opt = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const OUT = opt('--out', process.env.CARDBOT_COUNTS_DIR || 'I:\\DEBASER\\cardbot-counts');
const DATA = opt('--data', 'I:\\DEBASER\\game-data');
const RAW = path.join(DATA, 'raw', 'hearthstone');
const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A deck with fewer games isn't known well enough; a format with fewer is a patch too new to say anything. */
const DECK_FLOOR = 1000;
const FORMAT_FLOOR = { standard: 300_000, wild: 150_000, twist: 30_000 };
/** A card in fewer of a deck's lists than this is left out. */
const CARD_FLOOR = 0.03;
const CLASSES = ['DEATHKNIGHT', 'DEMONHUNTER', 'DRUID', 'HUNTER', 'MAGE', 'PALADIN', 'PRIEST', 'ROGUE', 'SHAMAN', 'WARLOCK', 'WARRIOR'];

const load = (file) => JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
const folders = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter((each) => each.isDirectory()).map((each) => each.name) : []);

/** Every gathered day of a source, newest first: `{ patch, day, dir }`. */
const days = (source) =>
  folders(path.join(RAW, source))
    .flatMap((patch) => folders(path.join(RAW, source, patch)).filter((day) => DAY.test(day)).map((day) => ({ patch, day, dir: path.join(RAW, source, patch, day) })))
    .sort((a, b) => b.day.localeCompare(a.day) || b.patch.localeCompare(a.patch, 'en', { numeric: true }));

function cardNames() {
  for (const { dir } of days('hearthstonejson')) {
    const file = path.join(dir, 'cards.json.gz');
    if (!existsSync(file)) continue;
    const cards = load(file);
    return { byId: new Map(cards.map((card) => [card.id, card.name])), byDbf: new Map(cards.map((card) => [card.dbfId, card.name])) };
  }
  throw new Error('no card list has been gathered');
}

/** The cards of a deck code, as [number, copies] (Blizzard's published format; the page's own reader is the vendored one). */
function listOf(code) {
  const bytes = Buffer.from(code, 'base64');
  let at = 0;
  const next = () => {
    let value = 0;
    for (let shift = 0; ; shift += 7) {
      const byte = bytes[at++];
      if (byte === undefined) throw new Error('a deck code that ends early');
      value |= (byte & 127) << shift;
      if (!(byte & 128)) return value >>> 0;
    }
  };
  next();
  next();
  next();
  for (let heroes = next(); heroes > 0; heroes -= 1) next();
  const out = [];
  for (const copies of [1, 2, 0]) for (let left = next(); left > 0; left -= 1) out.push([next(), copies || next()]);
  return out;
}

const WIDE = 2 * (3 + CLASSES.length);
const place = { all: 0, play: 2, coin: 4 };
const add = (row, at, games, wins) => {
  row[at] += games ?? 0;
  row[at + 1] += wins ?? 0;
};

/** One format's known decks from the given rank folders, by Firestone's number for the deck. */
function gather(dir, ranks, names) {
  const decks = new Map();
  for (const rank of ranks) {
    for (const file of readdirSync(path.join(dir, 'archetype', rank)).filter((each) => each.endsWith('.json.gz'))) {
      const got = load(path.join(dir, 'archetype', rank, file));
      const cls = got.heroCardClass?.toUpperCase();
      if (!CLASSES.includes(cls)) continue;
      const deck = decks.get(got.id) ?? { id: got.id, name: got.name.replace(/-/g, ' ').toUpperCase(), cls, t: Array(WIDE).fill(0), cards: new Map(), lists: new Map(), listed: 0 };
      decks.set(got.id, deck);
      add(deck.t, place.all, got.totalGames, got.totalWins);
      const hands = (cards, at, whole) => {
        for (const card of cards ?? []) {
          const name = names.byId.get(card.cardId);
          if (name === undefined) continue;
          const row = deck.cards.get(name) ?? { id: card.cardId, copies: 0, offered: 0, kept: 0, t: Array(WIDE).fill(0) };
          deck.cards.set(name, row);
          if (whole) {
            row.copies += card.inStartingDeck ?? 0;
            row.offered += card.drawnBeforeMulligan ?? 0;
            row.kept += card.keptInMulligan ?? 0;
          }
          add(row.t, at, card.inHandAfterMulligan, card.inHandAfterMulliganThenWin);
        }
      };
      hands(got.cardsData, place.all, true);
      for (const part of got.coinPlayInfo ?? []) {
        if (!(part.coinPlay in place)) continue;
        add(deck.t, place[part.coinPlay], part.totalGames, part.wins);
        hands(part.cardsData, place[part.coinPlay], false);
      }
      for (const part of got.matchupInfo ?? []) {
        const cell = CLASSES.indexOf(part.opponentClass?.toUpperCase());
        if (cell === -1) continue;
        add(deck.t, 6 + 2 * cell, part.totalGames, part.wins);
        hands(part.cardsData, 6 + 2 * cell, false);
      }
    }
    // The lists themselves say how many hold a card at all (the counts above only how many copies).
    for (const one of listsOf(dir, rank, names)) {
      const deck = decks.get(one.id);
      if (!deck) continue;
      deck.listed += one.games;
      for (const name of one.cards.keys()) deck.lists.set(name, (deck.lists.get(name) ?? 0) + one.games);
    }
  }
  return [...decks.values()];
}

function listsOf(dir, rank, names) {
  const file = path.join(dir, `decks.${rank}.last-patch.json.gz`);
  if (!existsSync(file)) return [];
  return (load(file).deckStats ?? []).flatMap((one) => {
    const cards = new Map();
    for (const [dbf, copies] of listOf(one.decklist)) {
      const name = names.byDbf.get(dbf);
      if (name !== undefined) cards.set(name, copies);
    }
    return cards.size === 0 ? [] : [{ id: one.archetypeId, cls: one.playerClass?.toUpperCase(), games: one.totalGames, cards }];
  });
}

/** The file's shape, from the gathered decks. */
function pack(format, patch, day, decks) {
  const cards = [];
  const at = new Map();
  const index = (id, name) => {
    if (!at.has(name)) {
      at.set(name, cards.length);
      cards.push([id, name]);
    }
    return at.get(name);
  };
  const kept = decks.filter((deck) => deck.t[0] >= DECK_FLOOR).sort((a, b) => b.t[0] - a.t[0] || a.id - b.id);
  return {
    version: 1,
    source: 'Firestone',
    format: format.toUpperCase(),
    patch: patch.split('-')[0],
    asOf: day,
    classes: CLASSES,
    cards,
    decks: kept.map((deck) => ({
      n: deck.name,
      c: deck.cls,
      t: deck.t,
      k: [...deck.cards].flatMap(([name, card]) => {
        const copies = Math.min(2, card.copies / deck.t[0]);
        if (copies < CARD_FLOOR) return [];
        // Too few lists: the copies say it, a little less sure.
        const held = deck.listed >= 500 ? (deck.lists.get(name) ?? 0) / deck.listed : Math.min(1, copies) * 0.95;
        return [[index(card.id, name), Math.round(copies * 1000), Math.round(held * 1000), card.offered, card.kept, ...card.t]];
      }),
    })),
  };
}

const ranksIn = (dir) => {
  const all = folders(path.join(dir, 'archetype'));
  return all.includes('all') ? ['all'] : ['bronze-gold', 'platinum', 'diamond', 'legend'].filter((rank) => all.includes(rank));
};

function make() {
  const names = cardNames();
  mkdirSync(OUT, { recursive: true });
  for (const format of Object.keys(FORMAT_FLOOR)) {
    let said = 'nothing gathered';
    for (const { patch, day, dir: top } of days('firestone').slice(0, 3)) {
      const dir = path.join(top, 'constructed', format);
      const ranks = existsSync(dir) ? ranksIn(dir) : [];
      if (ranks.length === 0) continue;
      const table = pack(format, patch, day, gather(dir, ranks, names));
      const games = table.decks.reduce((sum, deck) => sum + deck.t[0], 0);
      if (games < FORMAT_FLOOR[format]) {
        said = `only ${games} games on ${day}, the older file stays`;
        continue;
      }
      if (readTable(JSON.parse(JSON.stringify(table))) === null) throw new Error(`${format}: the page could not read what was made`);
      const file = path.join(OUT, `${format}.json`);
      writeFileSync(`${file}.part`, JSON.stringify(table));
      renameSync(`${file}.part`, file);
      said = `${table.decks.length} decks, ${games} games, patch ${table.patch}, ${day}`;
      break;
    }
    console.log(`${format}: ${said}`);
  }
}

/** Figures made without one rank, asked about that rank's players. */
function prove() {
  const names = cardNames();
  const { patch, day, dir: top } = days('firestone')[0];
  const dir = path.join(top, 'constructed', 'standard');
  const ranks = ranksIn(dir);
  const cost = new Map(load(path.join(days('hearthstonejson')[0].dir, 'cards.json.gz')).filter((card) => card.collectible).map((card) => [card.name, card.cost ?? 99]));
  let seed = 7;
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const share = ([right, all]) => `${((100 * right) / all).toFixed(1)} %`;
  for (const left of ranks) {
    const table = readTable(JSON.parse(JSON.stringify(pack('standard', patch, day, gather(dir, ranks.filter((rank) => rank !== left), names)))));
    const asked = gather(dir, [left], names).filter((deck) => deck.t[0] >= 3000);
    const held = { KEEP: [0, 0], THROW: [0, 0] };
    let offered = 0;
    for (const deck of asked) {
      const known = table.decks.find((each) => each.name === deck.name && each.cls === deck.cls);
      if (!known) continue;
      for (let cls = 0; cls < CLASSES.length; cls += 1) {
        const at = 6 + 2 * cls;
        let games = 0;
        let wins = 0;
        for (const card of deck.cards.values()) {
          games += card.t[at];
          wins += card.t[at + 1];
        }
        const cards = [...deck.cards].filter(([, card]) => card.t[at] >= 200);
        for (const row of adviseHand(table, known, cards.map(([name]) => name), { against: CLASSES[cls], first: null })) {
          const card = deck.cards.get(row.name);
          offered += card.t[at];
          if (!(row.word in held)) continue;
          const real = card.t[at + 1] / card.t[at] - wins / games;
          held[row.word][1] += card.t[at];
          if (real > 0 === (row.word === 'KEEP')) held[row.word][0] += card.t[at];
        }
      }
    }
    const lists = listsOf(dir, left, names).filter((one) => one.cls);
    const nameOf = new Map(gather(dir, [left], names).map((deck) => [deck.id, deck.name]));
    const named = [0, 0];
    for (const one of lists) {
      named[1] += one.games;
      if (nearestDeck(table, one.cls, one.cards)?.deck.name === nameOf.get(one.id)) named[0] += one.games;
    }
    // Made-up games of real lists: each turn the dearest cards that can be paid for, and what is then guessed.
    const total = lists.reduce((sum, one) => sum + one.games, 0);
    const turns = { 2: [0, 0], 4: [0, 0], 6: [0, 0] };
    const favourite = [0, 0];
    const coming = [0, 0, 0];
    const sure = [0, 0];
    for (let game = 0; game < 3000; game += 1) {
      let left_ = random() * total;
      const one = lists.find((each) => (left_ -= each.games) <= 0) ?? lists[0];
      const deck = [...one.cards].flatMap(([name, copies]) => Array(copies).fill(name));
      for (let at = deck.length - 1; at > 0; at -= 1) {
        const to = Math.floor(random() * (at + 1));
        [deck[at], deck[to]] = [deck[to], deck[at]];
      }
      const hand = deck.splice(0, 4);
      const seen = new Set();
      for (let turn = 1; turn <= 6; turn += 1) {
        if (deck.length > 0) hand.push(deck.shift());
        for (let mana = turn; ; ) {
          const play = hand.filter((name) => (cost.get(name) ?? 99) <= mana).sort((a, b) => cost.get(b) - cost.get(a))[0];
          if (play === undefined) break;
          mana -= cost.get(play);
          seen.add(play);
          hand.splice(hand.indexOf(play), 1);
        }
        if (!(turn in turns)) continue;
        const guess = guessDecks(table, one.cls, seen);
        turns[turn][1] += 1;
        if (guess?.decks[0].deck?.name === nameOf.get(one.id)) turns[turn][0] += 1;
        if (turn !== 4) continue;
        favourite[1] += 1;
        if (table.decks.find((each) => each.cls === one.cls)?.name === nameOf.get(one.id)) favourite[0] += 1;
        if (guess && guess.decks[0].chance >= 0.8) {
          sure[1] += 1;
          if (guess.decks[0].deck?.name === nameOf.get(one.id)) sure[0] += 1;
        }
        for (const card of guess?.toCome ?? []) {
          coming[1] += 1;
          coming[2] += card.chance;
          if (one.cards.has(card.name)) coming[0] += 1;
        }
      }
    }
    console.log(
      `${left} left out: KEEP held ${share(held.KEEP)}, THROW held ${share(held.THROW)}, said of ${share([held.KEEP[1] + held.THROW[1], offered])} of cards; a list named rightly ${share(named)}; ` +
        `their deck guessed by turn 2, 4, 6: ${share(turns[2])}, ${share(turns[4])}, ${share(turns[6])} (always the class's favourite: ${share(favourite)}); "80 % or more" was right ${share(sure)}; five cards to come: in the deck ${share(coming)}, said ${share([coming[2], coming[1]])}`,
    );
  }
}

if (process.argv.includes('--prove')) prove();
else make();
