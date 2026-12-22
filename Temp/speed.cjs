/*
 * SPEED IN THE CHECKS (Luke, 2026-12-22: no speed verdict on SERVER). A claim that our own code is quick enough (a limit in ms,
 * or one way against another) judges the computer as much as the code, so on SERVER, busy with everything else, it is
 * not held. Everywhere else the limit is held as it always was. `CHECK_SPEED=off` leaves it out anywhere (a run beside other
 * work; GitHub's computers, where a fixed limit can't be judged).
 *   const { inTime } = require('./speed.cjs');   assert.ok(inTime(median < 3), `...`);
 * Not for a clock that proves what the code DOES (it gives up after 5 s, it asks once and not three times): those hold everywhere.
 * check-cyclical-dive and check-starfieldplus-grand have the same by switches of their own (CYCLICAL_SPEED, GRAND_TIMING).
 */
const os = require('node:os');

const WHY = os.hostname().toUpperCase() === 'SERVER' ? 'never measured on SERVER' : process.env.CHECK_SPEED === 'off' ? 'CHECK_SPEED=off' : '';
/** Whether speed is judged on this computer, in this run. */
const SPEED_HELD = WHY === '';
let said = false;
/** The claim itself where speed is judged; elsewhere true, and said once a run. */
const inTime = (within) => {
  if (SPEED_HELD) return within;
  if (!said) console.log(`  SPEED NOT HELD (${WHY})`);
  said = true;
  return true;
};
module.exports = { SPEED_HELD, inTime };
