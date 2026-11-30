#!/usr/bin/env node
// THE BOARD: one small JSON card per request of Luke's, on SERVER's disk, outside the repo.
// The coordinator adds cards; each builder sets its own card's state as it goes. The files are
// the truth (messages between sessions can arrive hours late). docs/sessions.md, "Batches".
//
//   node scripts/board.cjs                      the board, grouped by state (done cards hidden)
//   node scripts/board.cjs list --all | --lane media | --state working
//   node scripts/board.cjs show R1130-03
//   node scripts/board.cjs add --file card.json     (title, words, date, size, lane, state, files, waiting)
//   node scripts/board.cjs add --title "..." --words "..." --size S --lane frontend
//   node scripts/board.cjs set R1130-03 state=working session=local_abc lane=media
//   node scripts/board.cjs set R1130-03 state=live commit=1a2b3c4 note="proved on a mock drive"
//   node scripts/board.cjs lanes                who is working and what is queued, per lane
const fs = require('fs');
const path = require('path');

const DIR = process.env.DEBASER_BOARD || 'I:\\DEBASER\\sessions\\board';
const STATES = ['inbox', 'scouted', 'question', 'queued', 'working', 'review', 'live', 'done', 'blocked', 'backlog'];
const SHOWN = ['question', 'blocked', 'working', 'review', 'queued', 'scouted', 'inbox', 'live', 'backlog', 'done'];
const SIZES = ['S', 'M', 'L'];
const FIELDS = ['title', 'words', 'date', 'size', 'lane', 'state', 'session', 'waiting', 'commit', 'files', 'model'];

function fail(message) {
  console.error('board: ' + message);
  process.exit(1);
}

function cardPath(id) {
  if (!/^R\d{4}-\d{2,3}$/.test(id || '')) fail('not a card id: ' + id + ' (ids look like R1130-03)');
  return path.join(DIR, id + '.json');
}

function readAll() {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR)
    .filter((name) => /^R\d{4}-\d{2,3}\.json$/.test(name))
    .map((name) => {
      try { return JSON.parse(fs.readFileSync(path.join(DIR, name), 'utf8')); } catch { return null; }
    })
    .filter(Boolean)
    .sort((a, b) => a.id.localeCompare(b.id));
}

function write(card) {
  fs.mkdirSync(DIR, { recursive: true });
  card.updated = new Date().toISOString();
  const file = cardPath(card.id);
  const temp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(temp, JSON.stringify(card, null, 2) + '\n');
  fs.renameSync(temp, file);
}

function check(card) {
  if (!card.title) fail('a card needs a title');
  if (card.state && !STATES.includes(card.state)) fail('state must be one of: ' + STATES.join(', '));
  if (card.size && !SIZES.includes(card.size)) fail('size must be S, M or L');
  if (typeof card.files === 'string') card.files = card.files.split(',').map((s) => s.trim()).filter(Boolean);
}

function flags(args) {
  const out = {};
  for (let i = 0; i < args.length; i += 1) {
    if (!args[i].startsWith('--')) continue;
    const next = args[i + 1];
    if (next === undefined || next.startsWith('--')) out[args[i].slice(2)] = true;
    else { out[args[i].slice(2)] = next; i += 1; }
  }
  return out;
}

function nextId() {
  const now = new Date();
  const day = String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0');
  const taken = readAll().filter((c) => c.id.startsWith('R' + day + '-')).map((c) => Number(c.id.split('-')[1]));
  return 'R' + day + '-' + String((taken.length ? Math.max(...taken) : 0) + 1).padStart(2, '0');
}

function add(args) {
  const opts = flags(args);
  let cards;
  if (opts.file) {
    const read = JSON.parse(fs.readFileSync(opts.file, 'utf8'));
    cards = Array.isArray(read) ? read : [read];
  } else {
    cards = [opts];
  }
  for (const given of cards) {
    const card = { id: nextId(), state: 'inbox', date: new Date().toISOString().slice(0, 10), notes: [] };
    for (const field of FIELDS) if (given[field] !== undefined && given[field] !== true) card[field] = given[field];
    if (given.note) card.notes.push(card.date + ' ' + given.note);
    check(card);
    card.created = new Date().toISOString();
    write(card);
    console.log(card.id + '  ' + card.title);
  }
}

function set(args) {
  const file = cardPath(args[0]);
  if (!fs.existsSync(file)) fail('no card ' + args[0]);
  const card = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const pair of args.slice(1)) {
    const at = pair.indexOf('=');
    if (at < 1) fail('expected key=value, got: ' + pair);
    const key = pair.slice(0, at);
    const value = pair.slice(at + 1);
    if (key === 'note') {
      card.notes = card.notes || [];
      card.notes.push(new Date().toISOString().slice(0, 16) + 'Z ' + value);
    } else if (FIELDS.includes(key)) {
      if (value === '') delete card[key]; else card[key] = value;
    } else {
      fail('unknown field: ' + key + ' (fields: ' + FIELDS.join(', ') + ', note)');
    }
  }
  check(card);
  write(card);
  console.log(card.id + '  ' + (card.state || '') + '  ' + card.title);
}

function line(card) {
  const bits = [card.id, (card.size || '-'), (card.lane || '-').padEnd(9), card.title];
  if (card.waiting) bits.push('| waits: ' + card.waiting);
  if (card.commit) bits.push('| ' + String(card.commit).slice(0, 8));
  return '  ' + bits.join('  ');
}

function list(args) {
  const opts = flags(args);
  let cards = readAll();
  if (opts.lane) cards = cards.filter((c) => c.lane === opts.lane);
  if (opts.state) cards = cards.filter((c) => c.state === opts.state);
  if (!cards.length) { console.log('The board is empty.'); return; }
  for (const state of SHOWN) {
    const here = cards.filter((c) => (c.state || 'inbox') === state);
    if (!here.length) continue;
    if (state === 'done' && !opts.all && !opts.state) { console.log('DONE (' + here.length + ', --all shows them)'); continue; }
    console.log(state.toUpperCase() + ' (' + here.length + ')');
    for (const card of here) console.log(line(card));
  }
}

function lanes() {
  const open = readAll().filter((c) => !['done', 'backlog'].includes(c.state));
  const names = [...new Set(open.map((c) => c.lane || '-'))].sort();
  if (!names.length) { console.log('No lane has work.'); return; }
  for (const name of names) {
    const mine = open.filter((c) => (c.lane || '-') === name);
    const working = mine.filter((c) => c.state === 'working' || c.state === 'review');
    const waiting = mine.filter((c) => c.state === 'question' || c.state === 'blocked');
    const queued = mine.filter((c) => ['queued', 'scouted', 'inbox'].includes(c.state));
    console.log(name.padEnd(10) + ' working ' + working.map((c) => c.id).join(' ') + (working.length ? '' : '-')
      + ' | queued ' + queued.length + ' | waiting ' + waiting.length
      + (mine[0] && mine.find((c) => c.session) ? ' | ' + mine.find((c) => c.session).session : ''));
  }
}

const [command, ...rest] = process.argv.slice(2);
if (!command || command === 'list') list(rest);
else if (command === 'add') add(rest);
else if (command === 'set') set(rest);
else if (command === 'lanes') lanes();
else if (command === 'show') console.log(fs.readFileSync(cardPath(rest[0]), 'utf8'));
else fail('unknown command: ' + command + ' (list, add, set, show, lanes)');
