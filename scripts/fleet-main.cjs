/*
 * Whose is a red check (scripts/fleet.cjs, 2026-12-25)? The red ones are run once more at the commit the work started from. Main's is only what fails there WITH THE SAME WORDS: a check that crashed on main says
 * nothing about one that found something here (SHIPPER: a crashed one was called "red on main too" for a whole day).
 */
/** Why it is red, as the runner says it (`FAIL name   why`), numbers left out: a stopwatch or a count is never the same twice. Null: it did not say that this check failed. */
function why(text, name) {
  const line = String(text ?? '').split('\n').find((one) => one.startsWith(`FAIL ${name} `) || one.trim() === `FAIL ${name}`);
  return line === undefined ? null : line.slice(5 + name.length).replace(/\d+([.,]\d+)*/g, '#').replace(/\s+/g, ' ').trim();
}

/** Words that name no fault: the line Node prints for any failed assertion (three different reds of one afternoon all said just that), and a check that broke off before it asked anything: alike on both sides, and still nothing is known. */
const saysNothing = (reason) => reason === null || reason === '' || /^(throw |node:|at |\^)/.test(reason) || /^(Assertion)?Error( \[\w+\])?:?$/.test(reason) || /TESTED NOTHING|CRASHED/.test(reason);

/** It never came to a claim: it was not compiled, found no file, or ended without one. */
const testedNothing = (reason) => /\bTESTED NOTHING\b/.test(reason ?? '');

/** `here`: name -> why it is red here. `there`: name -> { ok, text } on main (missing: main never came to it). */
function whose(here, there) {
  const out = { main: [], mine: [], other: [], unsure: [], nothing: [], nothingThere: [] };
  for (const [name, reason] of here) {
    const one = there.get(name);
    const said = one && !one.ok ? why(one.text, name) : null;
    // (A test that asked nothing is no red claim, neither here nor there: a list of its own, whoever broke it.)
    if (testedNothing(reason)) {
      (testedNothing(said) ? out.nothingThere : out.nothing).push(name);
      continue;
    }
    if (one?.ok) out.mine.push(name);
    else if (said === null) out.unsure.push(name);
    else if (!saysNothing(reason) && said === reason) out.main.push(name);
    else out.other.push(name);
  }
  return out;
}

module.exports = { saysNothing, testedNothing, whose, why };
