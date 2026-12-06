/*
 * PIXEL MODE's palettes (SPEC-pixel-mode.md, "Palettes"): the .gpl, .hex, .pal and Paint.NET readers and writers (each round-trips byte for
 * byte), Lospec names, links and JSON, coolors links, a palette picked from a picture, and the starter lists.
 *   npx tsc app/lib/animate/palette-formats.ts app/lib/animate/palette-from-picture.ts app/lib/animate/palette-starters.ts app/lib/animate/gifenc.d.ts --rootDir app/lib --outDir Temp/animate-palettes-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const F = require('./animate-palettes-out/animate/palette-formats.js');
const Q = require('./animate-palettes-out/animate/palette-from-picture.js');
const S = require('./animate-palettes-out/animate/palette-starters.js');

const sw = (hex) => ({ name: hex.toUpperCase(), colour: `#${hex}` });
const plainSet = ['264653', '2a9d8f', 'e9c46a', 'f4a261', 'e76f51', '000000', 'ffffff'].map(sw);

(async () => {
  // ── .gpl ───────────────────────────────────────────────────────────────────────────────────
  const gplSwatches = [
    { name: 'Ink', colour: '#000000' },
    { name: 'Sky blue', colour: '#29adff' },
    { name: 'Paper', colour: '#fff1e8' },
  ];
  const gplText = 'GIMP Palette\nName: Sample\n#\n  0   0   0\tInk\n 41 173 255\tSky blue\n255 241 232\tPaper\n';
  assert.deepEqual(F.readGpl(gplText), gplSwatches);
  assert.equal(F.writeGpl('Sample', F.readGpl(gplText)), gplText, 'gpl text round-trip');
  assert.deepEqual(F.readGpl(F.writeGpl('x', gplSwatches)), gplSwatches, 'gpl swatches round-trip');
  const real = [
    'GIMP Palette',
    'Name: Real World',
    'Columns: 4',
    '# made in Krita',
    '# a second comment',
    '255   0   0 Red ',
    '  0 255   0\tGreen   light',
    '0 0 255',
    '',
    '# trailing comment',
    '',
  ].join('\r\n');
  assert.deepEqual(F.readGpl(real), [
    { name: 'Red', colour: '#ff0000' },
    { name: 'Green   light', colour: '#00ff00' },
    { name: '0000FF', colour: '#0000ff' },
  ]);
  assert.deepEqual(F.readGpl('not a palette\n1 2 3 x'), []);

  // ── .hex ───────────────────────────────────────────────────────────────────────────────────
  const hexText = '264653\n2a9d8f\ne9c46a\nf4a261\ne76f51\n000000\nffffff\n';
  assert.deepEqual(F.readHex(hexText), plainSet);
  assert.equal(F.writeHex(F.readHex(hexText)), hexText, 'hex text round-trip');
  assert.deepEqual(F.readHex(F.writeHex(plainSet)), plainSet);
  assert.deepEqual(F.readHex('264653\r\n2A9D8F\r\n').map((s) => s.colour), ['#264653', '#2a9d8f'], 'hex reads upper case and CRLF, colours lowercase');

  // ── .pal ───────────────────────────────────────────────────────────────────────────────────
  const palText = 'JASC-PAL\r\n0100\r\n3\r\n38 70 83\r\n42 157 143\r\n255 255 255\r\n';
  const palSwatches = [sw('264653'), sw('2a9d8f'), sw('ffffff')];
  assert.deepEqual(F.readPal(palText), palSwatches);
  assert.equal(F.writePal(F.readPal(palText)), palText, 'pal text round-trip');
  assert.deepEqual(F.readPal(F.writePal(plainSet)), plainSet);
  assert.deepEqual(F.readPal('GIF-PAL\r\n0100\r\n1\r\n1 2 3'), []);

  // ── Paint.NET .txt ─────────────────────────────────────────────────────────────────────────
  const pdnText = '; paint.net Palette File\r\n; Colors are written as AARRGGBB, one a line\r\nFF264653\r\nFF2A9D8F\r\nFFFFFFFF\r\n';
  assert.deepEqual(F.readPaintNet(pdnText), palSwatches);
  assert.equal(F.writePaintNet(F.readPaintNet(pdnText)), pdnText, 'paint.net text round-trip');
  assert.deepEqual(F.readPaintNet(F.writePaintNet(plainSet)), plainSet);
  assert.deepEqual(F.readPaintNet('; c\n80112233\n').map((s) => s.colour), ['#112233'], 'the alpha is dropped');

  // ── by file name ───────────────────────────────────────────────────────────────────────────
  assert.deepEqual(F.readPaletteFile('My Palette.GPL', gplText), gplSwatches);
  assert.deepEqual(F.readPaletteFile('a.hex', hexText), plainSet);
  assert.deepEqual(F.readPaletteFile('a.pal', palText), palSwatches);
  assert.deepEqual(F.readPaletteFile('a.txt', pdnText), palSwatches);
  assert.equal(F.readPaletteFile('a.png', hexText), null);
  assert.equal(F.readPaletteFile('a.hex', 'nothing here'), null);

  // ── Lospec ─────────────────────────────────────────────────────────────────────────────────
  assert.equal(F.lospecSlug('Endesga 32'), 'endesga-32');
  assert.equal(F.lospecSlug('  AAP-64 '), 'aap-64');
  assert.equal(F.lospecSlug('https://lospec.com/palette-list/endesga-32'), 'endesga-32');
  assert.equal(F.lospecSlug('https://lospec.com/palette-list/endesga-32.json'), 'endesga-32');
  assert.equal(F.lospecSlug('https://lospec.com/palette-list/endesga-32?x=1#top'), 'endesga-32');
  assert.equal(F.lospecSlug('lospec.com/palette-list/Sweetie-16'), 'sweetie-16');
  assert.equal(F.lospecSlug('https://example.com/palette-list/x'), null);
  assert.equal(F.lospecSlug('   '), null);
  assert.equal(F.lospecUrl('endesga-32'), 'https://lospec.com/palette-list/endesga-32.json');
  const lospec = F.readLospecJson({ name: 'Mini', author: 'Someone', colors: ['264653', '2A9D8F', '#E9C46A', 'zzzzzz'] });
  assert.equal(lospec.name, 'Mini');
  assert.equal(lospec.author, 'Someone');
  assert.deepEqual(lospec.swatches, [sw('264653'), sw('2a9d8f'), sw('e9c46a')]);
  assert.equal(F.readLospecJson({ name: 'x' }), null);
  assert.equal(F.readLospecJson(null), null);

  // ── Coolors ────────────────────────────────────────────────────────────────────────────────
  const cool = [sw('264653'), sw('2a9d8f'), sw('e9c46a')];
  assert.deepEqual(F.readCoolorsLink('https://coolors.co/264653-2a9d8f-e9c46a'), cool);
  assert.deepEqual(F.readCoolorsLink('https://coolors.co/palette/264653-2a9d8f-e9c46a'), cool);
  assert.deepEqual(F.readCoolorsLink('coolors.co/palette/264653-2A9D8F-E9C46A?ref=1'), cool);
  assert.equal(F.readCoolorsLink('https://coolors.co/generate'), null);
  assert.equal(F.readCoolorsLink('https://example.com/264653-2a9d8f'), null);

  // ── a palette from a picture ───────────────────────────────────────────────────────────────
  const hexOf = (r, g, b) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  // Exactly 12 colours.
  const twelve = [[0, 0, 0], [255, 255, 255], [200, 30, 30], [30, 200, 30], [30, 30, 200], [250, 220, 40], [120, 60, 20], [20, 120, 120], [180, 90, 200], [90, 90, 90], [240, 160, 160], [10, 40, 90]];
  const flat = new Uint8ClampedArray(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i += 1) {
    const c = twelve[(i * 7 + (i >> 6)) % 12];
    flat.set([c[0], c[1], c[2], 255], i * 4);
  }
  const got12 = Q.paletteFromPixels(flat, 16);
  assert.equal(got12.length, 12, 'twelve colours come back as twelve');
  assert.deepEqual(new Set(got12), new Set(twelve.map((c) => hexOf(...c))));
  assert.equal(Q.paletteFromPixels(flat, 12).length, 12);

  // A "photo": a smooth gradient plus noise.
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const W = 128;
  const photo = new Uint8ClampedArray(W * W * 4);
  const occurs = new Set();
  for (let y = 0; y < W; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4;
      const v = [x * 2 + rnd() * 12, y * 2 + rnd() * 12, 255 - (x + y) + rnd() * 12].map((n) => Math.max(0, Math.min(255, Math.round(n))));
      photo.set([v[0], v[1], v[2], 255], i);
      occurs.add(hexOf(...v));
    }
  }
  assert.ok(occurs.size > 5000, `the photo has many colours (${occurs.size})`);
  const got16 = Q.paletteFromPixels(photo, 16);
  assert.equal(got16.length, 16);
  assert.equal(new Set(got16).size, 16, 'sixteen distinct colours');
  for (const c of got16) {
    assert.match(c, /^#[0-9a-f]{6}$/);
    assert.ok(occurs.has(c), `${c} occurs in the picture`);
  }
  const ls = got16.map((c) => Q.toOklab(parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16))[0]);
  for (let i = 1; i < ls.length; i += 1) assert.ok(ls[i] >= ls[i - 1], 'sorted dark to light');

  // Transparent pixels are ignored.
  const holes = new Uint8ClampedArray(photo);
  for (let i = 0; i < holes.length; i += 8) holes[i + 3] = 0;
  const holeSet = new Set();
  for (let i = 0; i < holes.length; i += 4) if (holes[i + 3] >= 128) holeSet.add(hexOf(holes[i], holes[i + 1], holes[i + 2]));
  const gotHoles = Q.paletteFromPixels(holes, 16);
  assert.equal(gotHoles.length, 16);
  for (const c of gotHoles) assert.ok(holeSet.has(c), `${c} comes from an opaque pixel`);
  const clear = new Uint8ClampedArray(flat);
  for (let i = 3; i < clear.length; i += 4) clear[i] = 0;
  assert.deepEqual(Q.paletteFromPixels(clear, 8), [], 'a clear picture has no colours');
  const mixed = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 20, 0, 0, 255, 255]);
  assert.deepEqual(Q.paletteFromPixels(mixed, 8).sort(), ['#0000ff', '#ff0000'], 'a see-through pixel adds no colour');

  // ── the starters ───────────────────────────────────────────────────────────────────────────
  const want = { 'pico-8': 16, 'dawnbringer-16': 16, 'dawnbringer-32': 32, 'endesga-32': 32, 'aap-64': 64, 'sweetie-16': 16, 'resurrect-64': 64 };
  const ids = S.STARTER_PALETTES.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  assert.equal(S.STARTER_PALETTES.length, 11, 'eleven starters');
  for (const p of S.STARTER_PALETTES) {
    assert.ok(p.name && typeof p.author === 'string', `${p.id} has a name and an author field`);
    if (want[p.id]) assert.equal(p.colours.length, want[p.id], `${p.id} has ${want[p.id]} colours`);
    if (/gameboy/.test(p.id)) assert.equal(p.colours.length, 4, 'Game Boy has 4');
    assert.ok(p.colours.length > 0, `${p.id} has colours`);
    for (const c of p.colours) assert.match(c, /^#[0-9a-f]{6}$/, `${p.id}: ${c}`);
  }
  for (const id of Object.keys(want)) assert.ok(ids.includes(id), `${id} is a starter`);

  console.log(`PASS check-animate-palettes: four file formats round-trip byte for byte, Lospec and coolors read, a picture gives its own colours or ${got16.length} real ones sorted dark to light, ${S.STARTER_PALETTES.length} starters`);
})().catch((e) => {
  console.log(`FAIL check-animate-palettes: ${e && e.message ? e.message.split('\n')[0] : e}`);
  process.exit(1);
});
