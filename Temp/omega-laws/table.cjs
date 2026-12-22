/* THE LAWS' table (`node Temp/check-omega-laws.cjs --table`): every number it measured, the limit, and which lane holds what is red. */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const PLACES = { web: 'the web', deep: 'deep in the web', end: 'far end', gulf: 'the gulf', star: 'a star', world: 'a world', air: 'its air', ground: 'its ground', in: 'the way in', out: 'the way out', '0.85': 'from 0.85 on', '0.93': 'at 0.93', next: 'at 0.002 of the next cycle', back: 'dragged back' };
const COLUMNS = ['near', 'many', 'before', 'moment', 'still', 'steady', 'jump', 'cut', 'end', 'replay', 'marked', 'dark'];

function write({ list, cells, galaxies, blind = new Set(), LAWS, TRIPS, knownOf, red }) {
  const file = path.join(__dirname, '..', '..', 'docs', 'lanes', 'laws-check', 'TABLE.md');
  const sha = execFileSync('git', ['log', '-1', '--format=%h %cd', '--date=format:%Y-%m-%d %H:%M', '--', 'app/lib/backdrops'], { encoding: 'utf8' }).trim();
  const rows = list.map((c) => ({ ...c, ...cells.get(c.name) })).filter((c) => c.value !== undefined);
  const isRed = rows.filter((c) => red(c.name, c.value));
  const lanes = new Map();
  for (const c of isRed) {
    const known = knownOf(c.name);
    const who = known === undefined ? 'NOT IN THE LIST' : known.lane;
    const why = known?.why ?? '';
    const key = `${c.law}\n${who}\n${why}`;
    lanes.set(key, [...(lanes.get(key) ?? []), c]);
  }
  const out = [];
  const say = (line = '') => out.push(line);
  say('# THE LAWS, in every state: the table');
  say();
  say(`Written by \`node Temp/check-omega-laws.cjs --table\` (never by hand). The sky's code: \`${sha}\` UTC.`);
  say(`${rows.length} cells: **${rows.length - isRed.length} hold, ${isRed.length} are red**.${list.length > rows.length ? ` **${list.length - rows.length} could not be measured** (blind: that law's eye has lost its place in the code).` : ''}`);
  say();
  say('A cell is a moment of the hour, the galaxy you are in (or the web), and how near you are. The number is what a person would notice there. **Bold is red**, over its limit.');
  say();
  say('| Law | The number | At most | Why there |');
  say('|---|---|---|---|');
  for (const id of COLUMNS) say(`| ${LAWS[id].word} | ${LAWS[id].what} | ${LAWS[id].most} ${LAWS[id].unit} | ${LAWS[id].why} |`);
  say();
  say('## What is red, and who holds it');
  say();
  say('| Law | Cells red | The worst | Where it is worst, and what is there | Who holds it |');
  say('|---|---|---|---|---|');
  const order = [...lanes].sort((a, b) => COLUMNS.indexOf(a[1][0].law) - COLUMNS.indexOf(b[1][0].law) || b[1].length - a[1].length);
  for (const [key, held] of order) {
    const [, who, why] = key.split('\n');
    const worst = [...held].sort((a, b) => b.value - a.value)[0];
    say(`| ${LAWS[worst.law].word} | ${held.length} | ${worst.value} ${LAWS[worst.law].unit} | \`${worst.name}\`${worst.note ? `: ${worst.note}` : ''} | ${who}${why ? `: ${why}` : ''} |`);
  }
  say();
  say('A lane runs its own with `node Temp/check-omega-laws.cjs --lane <its name>`, any one cell with `--only 0.88/taken/star`.');
  say();
  say('## Every cell');
  for (const trip of TRIPS) {
    const mine = rows.filter((c) => TRIPS[c.trip] === trip);
    if (mine.length === 0) continue;
    const moment = trip.moment === 'next' ? '0.02 of the NEXT cycle, after staying' : `${trip.moment} of the hour (minute ${(trip.f * 60).toFixed(0)})`;
    const found = galaxies.get(`${trip.moment}/${trip.stage ?? 'web'}`);
    say();
    say(`### ${moment}, ${trip.stage === null ? 'on the web' : `in ${trip.stage === 'unlit' ? 'an' : 'a'} ${trip.stage} galaxy`}${trip.road === true ? ': the ways in and out' : trip.stay === true ? ', stayed in untouched' : ''}`);
    if (found) say(`A ${found.kind}, dot ${found.dot}: lit at ${found.ignite}, taken at ${found.swallow}.`);
    say();
    const laws = COLUMNS.filter((law) => mine.some((c) => c.law === law));
    say(`| | ${laws.map((law) => LAWS[law].word).join(' | ')} |`);
    say(`|---|${laws.map(() => '---').join('|')}|`);
    for (const place of trip.cells) {
      const row = mine.filter((c) => c.place === place);
      if (row.length === 0) continue;
      say(`| ${PLACES[place]} | ${laws.map((law) => {
        const c = row.find((each) => each.law === law);
        if (c === undefined) return blind.has(`${trip.moment}/${trip.stage ?? 'web'}/${place}/${law}`) ? 'blind' : '';
        const text = law === 'near' && c.note ? `${c.value} (${c.note.split(' ')[0]} over 4)` : String(c.value);
        return red(c.name, c.value) ? `**${text}**` : text;
      }).join(' | ')} |`);
    }
  }
  say();
  fs.writeFileSync(file, `${out.join('\n')}`);
  console.log(`  table: ${path.relative(process.cwd(), file)}`);
}

module.exports = { write };
