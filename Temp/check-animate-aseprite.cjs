/*
 * Opening an Aseprite file (`app/lib/animate/aseprite-file.ts`). The files here are built byte by byte from the format's published
 * description, one for each kind of colour, cel and layer; then every one is cut short, given wrong sizes, or made to claim it is enormous,
 * and must be refused quickly, in words. One file saved by Aseprite itself is read too: `Temp/fixtures/ase-parser-indexed.aseprite`, from
 * the MIT package ase-parser (its licence is beside it).
 *   npx tsc app/lib/animate/aseprite-file.ts --rootDir app/lib --outDir Temp/animate-ase-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strictNullChecks
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const A = require('./animate-ase-out/animate/aseprite-file.js');
const X = require('./animate-ase-out/animate/pixel.js');
const P = require('./animate-ase-out/animate/project.js');

// ── building a file ────────────────────────────────────────────────────────────────────────
const u8 = (v) => Buffer.from([v & 255]);
const u16 = (v) => {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(v & 0xffff);
  return b;
};
const u32 = (v) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(v >>> 0);
  return b;
};
const zero = (n) => Buffer.alloc(n);
const text = (s) => Buffer.concat([u16(Buffer.byteLength(s)), Buffer.from(s)]);
const chunk = (type, ...parts) => {
  const data = Buffer.concat(parts);
  return Buffer.concat([u32(data.length + 6), u16(type), data]);
};
const layer = (name, { flags = 3, type = 0, level = 0, blend = 0, opacity = 255, tail = [] } = {}) =>
  chunk(0x2004, u16(flags), u16(type), u16(level), u16(0), u16(0), u16(blend), u8(opacity), zero(3), text(name), ...tail);
const celHead = (l, x, y, opacity, kind, z = 0) => [u16(l), u16(x), u16(y), u8(opacity), u16(kind), u16(z), zero(5)];
const cel = (l, w, h, pixels, { x = 0, y = 0, opacity = 255, raw = false, z = 0 } = {}) =>
  chunk(0x2005, ...celHead(l, x, y, opacity, raw ? 0 : 2, z), u16(w), u16(h), raw ? Buffer.from(pixels) : zlib.deflateSync(Buffer.from(pixels)));
const link = (l, frame) => chunk(0x2005, ...celHead(l, 0, 0, 255, 1), u16(frame));
const palette = (colours, names = {}) =>
  chunk(0x2019, u32(colours.length), u32(0), u32(colours.length - 1), zero(8), Buffer.concat(colours.flatMap((c, i) => [u16(names[i] ? 1 : 0), Buffer.from(c.length === 4 ? c : [...c, 255]), ...(names[i] ? [text(names[i])] : [])])));

function file({ width = 4, height = 4, depth = 32, flags = 3, clear = 0, speed = 100, frames, pixel = [1, 1] }) {
  const body = frames.map(({ duration = 100, chunks }) => {
    const data = Buffer.concat(chunks);
    return Buffer.concat([u32(data.length + 16), u16(0xf1fa), u16(chunks.length), u16(duration), zero(2), u32(chunks.length), data]);
  });
  const rest = Buffer.concat(body);
  const head = Buffer.concat([u32(128 + rest.length), u16(0xa5e0), u16(frames.length), u16(width), u16(height), u16(depth), u32(flags), u16(speed), zero(8), u8(clear), zero(3), u16(0), u8(pixel[0]), u8(pixel[1]), zero(92)]);
  assert.equal(head.length, 128);
  return new Uint8Array(Buffer.concat([head, rest]));
}

const open = async (bytes, name = 'TEST') => A.asepriteProject(await A.readAseprite(bytes), 'p_t', name);
const rgba = (hex, a = 255) => [...X.hexToRgba(hex).slice(0, 3), a];
const fill = (w, h, px) => Array.from({ length: w * h }, () => px).flat();

/** What a layer shows on a frame, as colours (null is clear). */
function shown(project, layerName, frame) {
  const node = project.nodes.find((n) => n.name === layerName);
  const at = P.celAt(node, frame);
  const data = new Uint8ClampedArray(project.width * project.height * 4);
  if (at !== null) for (const op of project.drawings[at.drawingId].planes.line) X.paintRunsOnBytes(data, project.width, project.height, op.runs, op.colour, false);
  return Array.from({ length: project.width * project.height }, (_, i) => X.pixelHex(data, project.width, i % project.width, Math.floor(i / project.width)));
}

async function refused(bytes, label) {
  const from = Date.now();
  await assert.rejects(open(bytes), (error) => error instanceof A.AsepriteRefusal && /NOTHING WAS OPENED/.test(error.message), label);
  assert.ok(Date.now() - from < 2000, `${label}: refused, but slowly (${Date.now() - from} ms)`);
}

(async () => {
  const good = [];

  // ── RGBA: compressed, raw and linked cels; layers, names, sight, opacity; a group; frame times ──
  const red = rgba('#ff0000');
  const full = file({
    frames: [
      {
        duration: 100,
        chunks: [
          palette([[255, 0, 0], [0, 0, 255], [1, 2, 3, 0]], { 1: 'SEA' }),
          layer('BOTTOM'),
          layer('GROUP', { type: 1, flags: 3 | 32 }),
          layer('CHILD A', { level: 1, opacity: 128, blend: 1 }),
          layer('CHILD B', { level: 1, flags: 2 }),
          layer('TOP', { flags: 1 }),
          cel(0, 4, 4, fill(4, 4, red)),
          cel(2, 2, 1, [...rgba('#00ff00'), 0, 0, 0, 0], { x: 1, y: 2 }),
          cel(3, 1, 1, rgba('#0000ff'), { raw: true, x: 3, y: 3 }),
        ],
      },
      { duration: 100, chunks: [link(0, 0), cel(4, 1, 1, rgba('#123456'))] },
      { duration: 300, chunks: [link(0, 0)] },
      { duration: 100, chunks: [cel(0, 1, 1, rgba('#ffffff'))] },
      { duration: 100, chunks: [link(0, 0)] },
    ],
  });
  good.push(['RGBA', full]);
  {
    const { project, notes } = await open(full, 'walk');
    assert.equal(project.name, 'walk');
    assert.deepEqual([project.width, project.height, project.fps, project.frames], [4, 4, 10, 7]);
    assert.ok(project.pixel, 'a small one is a pixel project');
    assert.deepEqual(project.nodes.map((n) => `${n.kind} ${n.name}`), ['layer TOP', 'folder GROUP', 'layer CHILD B', 'layer CHILD A', 'layer BOTTOM'], 'top first, a folder before its own');
    const by = Object.fromEntries(project.nodes.map((n) => [n.name, n]));
    assert.equal(by['CHILD A'].parent, by.GROUP.id);
    assert.equal(by['CHILD B'].parent, by.GROUP.id);
    assert.equal(by.TOP.parent, null);
    assert.ok(by.GROUP.collapsed);
    assert.equal(by['CHILD B'].visible, false, 'a hidden layer stays hidden');
    assert.equal(by.TOP.locked, true, 'a layer locked in the file stays locked');
    assert.equal(by['CHILD A'].blend, 'multiply');
    assert.ok(Math.abs(by['CHILD A'].opacity - 128 / 255) < 1e-9);
    assert.deepEqual(shown(project, 'BOTTOM', 0), Array(16).fill('#ff0000'));
    assert.equal(shown(project, 'CHILD A', 0)[9], '#00ff00', 'a picture sits where the file puts it');
    assert.equal(shown(project, 'CHILD A', 0).filter(Boolean).length, 1);
    assert.equal(shown(project, 'CHILD B', 0)[15], '#0000ff', 'a raw cel');
    assert.equal(shown(project, 'TOP', 1)[0], '#123456');
    // Linked cels share one drawing; next to each other they are one longer hold.
    assert.deepEqual(by.BOTTOM.cels.map((c) => [c.frame, c.length]), [[0, 5], [5, 1], [6, 1]], '100 + 100 + 300 ms of one drawing, then another, then the first again');
    assert.equal(by.BOTTOM.cels[0].drawingId, by.BOTTOM.cels[2].drawingId, 'a linked cel is the same drawing');
    assert.deepEqual(project.palette, [{ name: '#FF0000', colour: '#ff0000' }, { name: 'SEA', colour: '#0000ff' }]);
    assert.deepEqual(notes, ['FRAME TIMES DIFFER: ANIMATE RUNS AT ONE SPEED (10 FPS), SO LONGER FRAMES ARE HELD LONGER. THE TIMES ARE EXACT']);
    assert.ok(P.readProject(JSON.parse(JSON.stringify(project))) !== null, 'it saves and loads as any project');
  }

  // ── greyscale ──
  const grey = file({ depth: 16, width: 2, height: 1, frames: [{ chunks: [layer('G'), cel(0, 2, 1, [128, 255, 9, 0])] }] });
  good.push(['greyscale', grey]);
  assert.deepEqual(shown((await open(grey)).project, 'G', 0), ['#808080', null]);

  // ── indexed: the see-through number, and a BACKGROUND layer where it is a colour; the old palette chunk ──
  const old = chunk(0x0004, u16(1), u8(0), u8(3), Buffer.from([10, 20, 30, 40, 50, 60, 70, 80, 90]));
  const indexed = file({ depth: 8, width: 3, height: 1, clear: 0, frames: [{ chunks: [old, layer('BG', { flags: 1 | 2 | 8 }), layer('FG'), cel(0, 3, 1, [0, 1, 2]), cel(1, 3, 1, [0, 2, 9])] }] });
  good.push(['indexed', indexed]);
  {
    const { project, notes } = await open(indexed);
    assert.deepEqual(shown(project, 'BG', 0), ['#0a141e', '#28323c', '#46505a'], 'on the background the see-through number is a colour');
    assert.deepEqual(shown(project, 'FG', 0), [null, '#46505a', null], 'elsewhere it is clear');
    assert.deepEqual(notes, ['1 PIXELS NAMED A COLOUR THE PALETTE DOESN’T HAVE: LEFT CLEAR']);
    assert.deepEqual(project.palette.map((s) => s.colour), ['#28323c', '#46505a'], 'the see-through number is not in the strip');
  }

  // ── everything ANIMATE can't hold is said ──
  const tags = chunk(0x2018, u16(1), zero(8), u16(0), u16(0), u8(0), u16(0), zero(6), zero(3), u8(0), text('run'));
  const slices = chunk(0x2022, u32(0), u32(0), u32(0), text('s'));
  const tiles = chunk(0x2005, ...celHead(1, 0, 0, 255, 3), u16(1), u16(1), u16(32), u32(1), u32(2), u32(4), u32(8), zero(10), zlib.deflateSync(zero(4)));
  const lossy = file({
    pixel: [2, 1],
    frames: [
      {
        duration: 113,
        chunks: [
          layer('ODD', { blend: 10, opacity: 255 }),
          layer('MAP', { type: 2, tail: [u32(0)] }),
          layer('REF', { flags: 3 | 64 }),
          tags,
          chunk(0x2020, u32(2), Buffer.from([1, 2, 3, 255])),
          slices,
          chunk(0x2007, u16(2), u16(0), u32(0), zero(8), u32(0)),
          cel(0, 6, 1, [...rgba('#111111', 200), ...rgba('#222222', 40), ...fill(4, 1, rgba('#333333'))], { z: 1 }),
          tiles,
          cel(2, 1, 1, rgba('#444444'), { opacity: 100 }),
        ],
      },
      { duration: 1000, chunks: [cel(2, 1, 1, rgba('#555555'))] },
    ],
  });
  good.push(['lossy', lossy]);
  {
    const { project, notes } = await open(lossy);
    const all = notes.join(' | ');
    for (const word of [/PIXELS 2:1/, /BLEND MODE DIFFERENCE ON “ODD”/, /TILEMAP LAYER “MAP”/, /REFERENCE LAYER “REF”/, /1 FRAME TAG/, /SLICES/, /COLOUR PROFILE/, /ORDER OF LAYERS/, /2 HALF SEE-THROUGH/, /2 PIXELS HANGING OFF/, /“REF” ARE SEE-THROUGH BY DIFFERENT/, /FRAME TIMES ARE NOT EXACT/]) assert.match(all, word);
    assert.doesNotMatch(all, /TEXT AND COLOUR NOTES/, 'the colour after a tag is part of the tag');
    assert.ok(!project.nodes.some((n) => n.name === 'MAP'), 'the tilemap layer is left out');
    assert.deepEqual(shown(project, 'ODD', 0).slice(0, 4), ['#111111', null, '#333333', '#333333'], 'half see-through: solid from 128');
    assert.equal(project.nodes.find((n) => n.name === 'ODD').blend, 'normal');
  }
  // One see-through amount for a whole layer goes on the layer.
  const dim = await open(file({ frames: [{ chunks: [layer('L', { opacity: 128 }), cel(0, 1, 1, red, { opacity: 51 })] }] }));
  assert.ok(Math.abs(dim.project.nodes[0].opacity - (128 / 255) * 0.2) < 1e-9);
  assert.deepEqual(dim.notes, []);
  // A layer's opacity counts only when the header says so.
  assert.equal((await open(file({ flags: 0, frames: [{ chunks: [layer('L', { opacity: 0 })] }] }))).project.nodes[0].opacity, 1);

  // A palette of 65536 alike colours: the strip holds 256, and quickly.
  const many = Array.from({ length: 65536 }, () => [0, 0, 0]);
  const from = Date.now();
  const crowded = await open(file({ frames: [{ chunks: [palette(many), layer('L')] }] }));
  assert.ok(Date.now() - from < 5000, `an enormous palette took ${Date.now() - from} ms`);
  assert.equal(crowded.project.palette.length, 256);
  assert.deepEqual(crowded.notes, ['THE PALETTE HAS 65536 COLOURS: THE FIRST 256 ARE IN THE STRIP']);

  // ── frame times ──
  assert.deepEqual(A.pickRate([100, 100, 100]), { fps: 10, holds: [1, 1, 1], exact: true });
  assert.deepEqual(A.pickRate([83, 83]), { fps: 12, holds: [1, 1], exact: true });
  assert.deepEqual(A.pickRate([100, 250]), { fps: 20, holds: [2, 5], exact: true });
  assert.equal(A.pickRate([100, 137]).exact, false);

  // ── over 512 a side: a drawing, so the caller asks the big drawing's question ──
  const big = await open(file({ width: 600, height: 20, frames: [{ chunks: [layer('L'), cel(0, 600, 20, fill(600, 20, red))] }] }));
  assert.equal(big.project.pixel, undefined);
  assert.equal(shown(big.project, 'L', 0).filter(Boolean).length, 12000);

  // ── a file saved by Aseprite itself ──
  {
    const real = new Uint8Array(fs.readFileSync(path.join(__dirname, 'fixtures', 'ase-parser-indexed.aseprite')));
    good.push(['real', real]);
    const sprite = await A.readAseprite(real);
    assert.deepEqual([sprite.width, sprite.height, sprite.depth, sprite.layers.length, sprite.frames.length], [256, 256, 8, 2, 1]);
    const { project, notes } = await open(real);
    assert.deepEqual(project.nodes.map((n) => n.name), ['Layer 1', 'Background']);
    // Layer 1 holds sixteen colour numbers, 4096 pixels of each; number 0 is see-through here, so fifteen show. Background is all 0: empty.
    const counts = {};
    for (const colour of shown(project, 'Layer 1', 0)) counts[colour] = (counts[colour] ?? 0) + 1;
    assert.equal(counts.null, 4096);
    delete counts.null;
    assert.deepEqual(Object.keys(counts).sort(), sprite.palette.slice(1, 16).map(({ colour }) => `#${colour.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')}`).sort());
    assert.ok(Object.values(counts).every((n) => n === 4096), 'each of the fifteen covers its 4096 pixels');
    assert.equal(shown(project, 'Background', 0).filter(Boolean).length, 0);
    console.log(`  the real file: ${project.width} x ${project.height}, ${Object.keys(project.drawings).length} drawings, said: ${notes.join(' | ') || 'nothing'}`);
  }

  // ── broken and huge: refused, quickly, in words ──
  for (const [label, bytes] of good) {
    const step = bytes.length > 600 ? 7 : 1;
    for (let cut = 0; cut < bytes.length; cut += step) {
      await refused(bytes.slice(0, cut), `${label} cut to ${cut}`);
      if (cut >= 128) {
        // The same, with the size at the top made to agree with the cut: the frames and chunks must catch it themselves.
        const lied = bytes.slice(0, cut);
        new DataView(lied.buffer).setUint32(0, cut, true);
        await refused(lied, `${label} cut to ${cut}, size made to agree`);
      }
    }
  }
  const one = (chunks, extra = {}) => file({ frames: [{ chunks }], ...extra });
  await refused(one([layer('L')], { width: 65535, height: 65535 }), 'an enormous canvas');
  await refused(one([layer('L')], { width: 0 }), 'no width');
  await refused(one([layer('L')], { depth: 24 }), 'a colour depth there is no such thing as');
  await refused(one([layer('L'), chunk(0x2005, ...celHead(0, 0, 0, 255, 2), u16(65535), u16(65535), zlib.deflateSync(zero(4)))]), 'an enormous cel');
  await refused(one([layer('L'), chunk(0x2005, ...celHead(0, 0, 0, 255, 2), u16(1), u16(1), zlib.deflateSync(zero(50 * 1024 * 1024)))]), 'a picture that unpacks to far more than it says');
  await refused(one([layer('L'), cel(0, 2, 2, red)]), 'a picture smaller than it says');
  await refused(one([layer('L'), cel(0, 2, 2, red, { raw: true })]), 'a raw picture smaller than it says');
  await refused(one([layer('L'), chunk(0x2005, ...celHead(0, 0, 0, 255, 2), u16(1), u16(1), Buffer.from('not zlib at all'))]), 'not zlib');
  await refused(one([layer('L'), chunk(0x2005, ...celHead(0, 0, 0, 255, 2), u16(1), u16(1), zlib.deflateRawSync(Buffer.from(red)))]), 'deflate with no zlib wrapper');
  await refused(one([layer('L'), cel(5, 1, 1, red)]), 'a cel on a layer that is not there');
  await refused(one([layer('L'), cel(0, 1, 1, red), cel(0, 1, 1, red)]), 'two cels in one place');
  await refused(one([layer('L', { level: 3 })]), 'a layer deeper than any folder');
  await refused(one([layer('L'), link(0, 9)]), 'a link past the end');
  await refused(one([layer('L'), link(0, 0)]), 'a link to itself');
  await refused(file({ frames: [{ chunks: [layer('L'), link(0, 1)] }, { chunks: [link(0, 0)] }] }), 'links round in a circle');
  await refused(one([chunk(0x2019, u32(0xffffffff), u32(0), u32(0xfffffffe), zero(8)), layer('L')]), 'an enormous palette');
  await refused(one([chunk(0x2004, u16(3), u16(0), u16(0), u32(0), u16(0), u8(255), zero(3), u16(9999))]), 'a name longer than its chunk');
  await refused(one([]), 'no layers');
  for (const [offset, width, value, label] of [[6, 2, 65535, 'frames claimed'], [128, 4, 0xffffffff, 'frame bytes'], [128, 4, 4, 'frame bytes too small'], [140, 4, 0xffffffff, 'chunks claimed'], [144, 4, 0xffffffff, 'chunk size'], [144, 4, 0, 'chunk size of nothing'], [0, 4, 0xffffffff, 'file size']]) {
    const bytes = one([layer('L'), cel(0, 1, 1, red)]).slice();
    const view = new DataView(bytes.buffer);
    if (width === 2) view.setUint16(offset, value, true);
    else view.setUint32(offset, value, true);
    await refused(bytes, label);
  }
  // Many frames of big pictures: over the whole-file budget, refused before they are unpacked.
  const wall = chunk(0x2005, ...celHead(0, 0, 0, 255, 2), u16(4096), u16(4096), zlib.deflateSync(zero(4)));
  await refused(file({ frames: [{ chunks: [layer('L'), wall] }, ...Array.from({ length: 5 }, () => ({ chunks: [wall] }))] }).map((v, i) => v), 'more than 256 MB of pictures');

  // ── any byte changed: opened, or refused in words; never another kind of failure, never for long ──
  let seed = 12345;
  const random = (n) => {
    seed = (seed * 1103515245 + 12345) >>> 0;
    return (seed >>> 8) % n;
  };
  let tries = 0;
  for (const [label, bytes] of good) {
    for (let i = 0; i < 400; i += 1) {
      const broken = bytes.slice();
      for (let k = 0; k <= random(3); k += 1) broken[random(broken.length)] = random(256);
      const from = Date.now();
      try {
        await open(broken);
      } catch (error) {
        assert.ok(error instanceof A.AsepriteRefusal, `${label}, change ${i}: ${error.stack}`);
      }
      assert.ok(Date.now() - from < 5000, `${label}, change ${i} took ${Date.now() - from} ms`);
      tries += 1;
    }
  }

  console.log(`PASS check-animate-aseprite: RGBA, greyscale, indexed; raw, compressed and linked cels; layers, folders, timing, palette; what is lost is said; ${good.length} files cut short at every step, wrong sizes and bombs refused; ${tries} changed files held; one file saved by Aseprite read`);
})().catch((error) => {
  console.error(`FAIL check-animate-aseprite: ${error.message}`);
  if (process.env.STACK) console.error(error.stack);
  process.exit(1);
});
