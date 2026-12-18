// CYCLICAL GL6a: check-cyclical-readout holds the width line (section 6.2's table, at the cosmos scale only). Run once.
const fs = require('fs');
const f = 'Temp/check-cyclical-readout.cjs';
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const anchor = `// SCALE-STRETCH M2, THE RULER: 120,000 LY at the top, 300 M at the bottom,`;
if (s.split(anchor).length !== 2) throw new Error('anchor not once');
const block = `// GL6a (GALAXY-LIFE 6.2, OUT AND BACK): at the cosmos scale, the universe's true width on its own line straight under the where
// line, word for word the section's table at its minutes; inside a galaxy, or before the scale reading, none.
{
  const m = (pairs) => Object.entries(pairs).map(([id, value]) => ({ id, value }));
  const strips = [{ id: 'entropy', value: 37, history: [] }, { id: 'potential', value: 100, history: [] }, { id: 'friction', value: 4, history: [] }];
  world.values = { readout: 'on', minutes: 60 };
  const at = (share) => C.CYCLE_EPOCH + 24 * 60 * 60_000 + Math.round(share * 60 * 60_000);
  const TABLE = [
    [0.25, 'WIDTH 61 BILLION LIGHT-YEARS · SPREADING OUT'],
    [0.5, 'WIDTH 90 BILLION LIGHT-YEARS · SPREADING OUT'],
    [0.6, 'WIDTH 93 BILLION LIGHT-YEARS · AT ITS WIDEST'],
    [0.72, 'WIDTH 64 BILLION LIGHT-YEARS · DRAWING IN'],
    [0.78, 'WIDTH 43 BILLION LIGHT-YEARS · DRAWING IN'],
    [0.88, 'WIDTH 31 BILLION LIGHT-YEARS · POINT B'],
  ];
  world.meters = [...strips, ...m({ scale: 0, 'view-ly': 93e9 }).map((x) => ({ ...x, history: [] }))];
  for (const [share, words] of TABLE) {
    const html = shown(at(share));
    const where = \`<div data-cyclical-where="">\${esc(O.whereLine(world.meters))}</div>\`;
    const tag = \`<div data-cyclical-width="">\${esc(words)}</div>\`;
    assert.equal((html.match(/data-cyclical-width/g) ?? []).length, 1, \`at \${share}: the width line once\`);
    assert.ok(html.includes(where + tag), \`at \${share}: "\${words}", straight under the where line (\${html.slice(html.indexOf('data-cyclical-where'), html.indexOf('data-cyclical-where') + 160)})\`);
  }
  world.meters = [...strips, ...m({ scale: 1, 'galaxy-ly': 9e4 }).map((x) => ({ ...x, history: [] }))];
  assert.ok(!shown(at(0.25)).includes('data-cyclical-width'), 'inside a galaxy: no width line');
  world.meters = strips;
  assert.ok(!shown(at(0.25)).includes('data-cyclical-width'), 'before the scale reading: no width line');
  console.log('GL6a: the width line at the cosmos scale, the table word for word at six minutes, none inside a galaxy');
}

`;
s = s.replace(anchor, block + anchor);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
