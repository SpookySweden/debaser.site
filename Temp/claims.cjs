/*
 * A check's claims, counted. Each one that holds is said, the total is printed, and a run that made none fails: a check
 * that is green because it skipped everything is worse than none.
 *
 *   const { claim, done } = require('./claims.cjs').claims('guests, the code');
 *   claim('the routes refuse a guest', () => assert.match(...));        // a claim that waits: `await claim(...)`
 *   done();                                                            // the last line; without it the run is a failure
 */
function claims(name) {
  let ran = 0;
  // Failing until done() says otherwise, so that ending early is never a pass.
  process.exitCode = 1;
  const held = (what) => {
    ran += 1;
    console.log(`  ok    ${what}`);
  };
  const claim = (what, holds) => {
    const result = holds();
    if (result && typeof result.then === 'function') return result.then(() => held(what));
    return held(what);
  };
  const done = () => {
    if (ran === 0) throw new Error(`${name}: no claim ran`);
    process.exitCode = 0;
    console.log(`${name}: ${ran} claims ran`);
  };
  return { claim, done };
}

module.exports = { claims };
