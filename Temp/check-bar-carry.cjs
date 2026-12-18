/*
 * MEDIA BETWEEN THE BARS (SPEC-player-bars.md, step 4; l2-bars-4): every row of the SPEC's table, held without a room or a browser.
 *   npx tsc app/lib/ui/bar-carry.ts --rootDir app/lib --outDir Temp/bar-carry-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-bar-carry.cjs
 *
 * Rows: a card with one bar up opens the missing bar's space; a card on a bar is step 1's prompt; personal to room (signed out, cannot,
 * the room has nothing on, alone or host or crown, anyone else); room to personal (cannot, alone/host/crown, nothing on the personal bar
 * with others there, anyone else); a swap shows UNDO for 8 seconds and nothing else does; a bar dropped on itself does nothing; a room
 * that refuses leaves both bars as they were.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const c = require(path.join(__dirname, 'bar-carry-out/ui/bar-carry.js'));

const base = { from: 'personal', to: 'room', standing: 'runs', signedIn: true, roomOn: true, personalOn: true, others: true, playable: true, otherBarUp: true };
const ask = (over) => c.decideCarry({ ...base, ...over });
let steps = 0;
const step = (name, fn) => { fn(); steps += 1; console.log(`  ok  ${name}`); };

step('a media card: the prompt of step 1, and the missing bar\'s space opens only when the other bar is not up', () => {
  assert.equal(ask({ from: 'card', to: 'personal', otherBarUp: true }).action, 'prompt');
  assert.equal(ask({ from: 'card', to: 'room', otherBarUp: true }).opensSpace, false);
  assert.equal(ask({ from: 'card', to: 'room', otherBarUp: false }).opensSpace, true);
  assert.equal(ask({ from: 'card', to: 'personal', otherBarUp: false }).opensSpace, true);
});

step('personal to room: signed out says LOG IN TO ADD, before anything else', () => {
  const d = ask({ signedIn: false, playable: false, roomOn: false });
  assert.deepEqual([d.action, d.says], ['login', 'LOG IN TO ADD']);
});

step('personal to room: what the room cannot play stays put', () => {
  const d = ask({ playable: false });
  assert.equal(d.action, 'cannot');
  assert.match(d.says, /OPEN IT AT ITS SOURCE/);
});

step('personal to room: the room has nothing on: it moves over', () => {
  for (const standing of ['runs', 'member']) {
    const d = ask({ roomOn: false, standing });
    assert.equal(d.action, 'move', standing);
    assert.equal(d.undoMs, 0);
  }
});

step('personal to room: alone, host or crown trade at once with UNDO for 8 seconds; anyone else goes to the back of the queue', () => {
  const swap = ask({ standing: 'runs' });
  assert.equal(swap.action, 'swap');
  assert.equal(swap.undoMs, 8000);
  const queued = ask({ standing: 'member' });
  assert.equal(queued.action, 'queue-back');
  assert.equal(queued.undoMs, 0);
  assert.equal(queued.says, "ADDED TO THE ROOM'S QUEUE");
  assert.equal(ask({ standing: 'runs', others: false }).action, 'swap', 'alone in the room: they trade too');
});

step('room to personal: cannot, trade, copy (nothing on the personal bar with others there), copy for anyone else', () => {
  assert.equal(ask({ from: 'room', to: 'personal', playable: false }).action, 'cannot');
  const swap = ask({ from: 'room', to: 'personal', standing: 'runs', personalOn: true });
  assert.deepEqual([swap.action, swap.undoMs], ['swap', 8000]);
  assert.equal(ask({ from: 'room', to: 'personal', standing: 'runs', personalOn: false, others: true }).action, 'copy', 'nothing on the personal bar and others present: the room plays on');
  assert.equal(ask({ from: 'room', to: 'personal', standing: 'runs', personalOn: false, others: false }).action, 'swap', 'alone, nothing on: they trade');
  for (const personalOn of [true, false]) assert.equal(ask({ from: 'room', to: 'personal', standing: 'member', personalOn }).action, 'copy');
});

step('only a swap offers UNDO; a bar dropped on itself does nothing; a refusing room leaves both bars as they were', () => {
  for (const from of ['personal', 'room', 'card']) for (const standing of ['runs', 'member']) {
    const d = ask({ from, to: from === 'room' ? 'personal' : 'room', standing });
    assert.equal(d.undoMs > 0, d.action === 'swap', `${from} ${standing}`);
  }
  assert.equal(ask({ from: 'personal', to: 'personal' }).action, 'nothing');
  assert.equal(ask({ from: 'room', to: 'room' }).action, 'nothing');
  const r = c.refusedDecision();
  assert.equal(r.action, 'cannot');
  assert.match(r.says, /BOTH BARS ARE AS THEY WERE/);
});

console.log(`check-bar-carry: ${steps} steps green`);
