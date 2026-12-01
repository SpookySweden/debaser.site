/*
 * FREE MODELS, the night shift's run (night.mjs starts it): the whole check suite on the gaming PC, through heavy-step's
 * own lane to it (`remote-lane.cjs`, the same one a session's `npm run checks` takes), and nowhere else. Called here
 * rather than through heavy-step.cjs because that falls back to SERVER, and Luke's yes was for the gaming PC.
 *   node night-run.cjs <remote-lane.cjs> <repository> <commit>        exit 0 passed, 1 failed, 100 the PC did not run it
 */
const [lanePath, root, sha] = process.argv.slice(2);

require(lanePath)
  .runOnPc({ kind: 'checks', sha }, root)
  .then((code) => process.exit(code === null ? 100 : code))
  .catch((error) => {
    // The message too: on 2026-12-01 "(TypeError)" alone took a session to trace (R1201-02).
    console.log(`night shift: the run could not start (${error.name}: ${String(error.message).slice(0, 300)})`);
    process.exit(100);
  });
