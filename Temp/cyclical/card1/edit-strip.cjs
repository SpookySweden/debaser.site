// Card 1 (THE SPEED SELECTOR) in SandboxStrip.tsx: the ladder of x1..x1M keys becomes one slim bar (ASKED, RUNNING, FRAME,
// LIVE), and SANDBOX opens at 1 HOUR/S through one way in (`openSandbox`). Applied to the file named (default: the copy).
const fs = require('fs');
const f = process.argv[2] || 'Temp/cyclical/card1/SandboxStrip.tsx';
let s = fs.readFileSync(f, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n';
s = s.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`not once: ${a.slice(0, 120)}`);
  s = s.replace(a, b);
};
rep(
  `import {
  backToNow,
  CALM,
  cycleMs,
  gliding,
  momentAt,
  REWIND_ACTION,
  REWIND_S,
  sandboxAction,
  sandboxNow,
  scrubTo,
  setSandbox,
  setSpeed,
  simNow,
  speedNow,
  speedWord,
  SPEEDS,
  SPEED_WORDS,
  stopWatch,`,
  `import {
  askedPace,
  backToNow,
  behindWords,
  CALM,
  cycleMs,
  gliding,
  livePace,
  momentAt,
  openSlow,
  PACES,
  paceWords,
  REWIND_ACTION,
  REWIND_S,
  sandboxAction,
  sandboxNow,
  scrubTo,
  setPace,
  setSandbox,
  setSpeed,
  simNow,
  speedNow,
  speedWord,
  SPEEDS,
  stopWatch,`,
);
rep(
  `import { fireBackdropAction, onBackdropAction } from '../../lib/backdrops/runtime';`,
  `import { YEARS_PER_CYCLE } from '../../lib/backdrops/cyclical/fate';
import { backdropMeters, fireBackdropAction, onBackdropAction, serverMeters, subscribeToMeters } from '../../lib/backdrops/runtime';
import { YEAR_S } from '../../lib/backdrops/shared/time-scale';`,
);
// The one way in.
rep(
  `export default function SandboxStrip({ minutes }: { minutes: number }) {`,
  `/** The action that opens SANDBOX and never closes it (\`openSandbox\`); the settings window's \`sandbox\` key opens and closes. */
const OPEN = 'sandbox-open';

/**
 * Card 1's one way in (the coordinator, 2026-12-12): opens SANDBOX on your own clock at 1 HOUR/S, anchored at the live moment
 * (\`openSlow\`), the windows put away. Already open, it leaves it open. Card 1b's HOME ARRIVAL \`START\` opens through this.
 */
export function openSandbox(): void {
  fireBackdropAction('cyclical', OPEN);
}

export default function SandboxStrip({ minutes }: { minutes: number }) {`,
);
rep(
  `  const enter = useCallback(() => {
    const now = sandboxNow();
    if (now.on) {
      leave(true);
      return;
    }`,
  `  const enter = useCallback((toggle: boolean) => {
    const now = sandboxNow();
    if (now.on) {
      if (toggle) leave(true);
      return;
    }`,
);
rep(
  `    // From the moment shown now (the shared one, or partway through a glide back to it), on your own clock at x1.
    setSandbox({ on: true, clock: setSpeed(now.clock, Date.now(), 1), tool: 'look' });`,
  `    // Card 1: from the moment shown now (the shared one, or partway through a glide back to it), on your own clock at 1 HOUR/S.
    setSandbox({ on: true, clock: openSlow(now.clock, Date.now(), minutesRef.current), tool: 'look' });`,
);
rep(
  `        if (action === 'sandbox') enter();`,
  `        if (action === 'sandbox' || action === OPEN) enter(action === 'sandbox');`,
);
// The ladder and its word become the bar.
const ladderFrom = s.indexOf('        {SPEEDS.map((each, i) => (');
const ladderTo = s.indexOf('        <button type="button" className={PLATE_ON_BLACK} onClick={() => change({ clock: backToNow(');
if (ladderFrom < 0 || ladderTo < ladderFrom) throw new Error('ladder not found');
s = s.slice(0, ladderFrom) + `        <SpeedBar sandbox={sandbox} real={real} minutes={minutes} round={round} />\n` + s.slice(ladderTo);
rep(
  `        <span className="text-ink-bar" data-sandbox-speed="">
          {!clock.own ? 'THE SHARED MOMENT' : round ? \`WATCHING \${speedWord(speed)}\` : speedWord(speed)}
        </span>
`,
  ``,
);
// The bar itself, at the end.
s = s.trimEnd() + `

/** Card 1: the slider runs in powers of ten of world time a real second; a drag this close to a rung lands on it. */
const SNAP = 0.15;
/** RUNNING short of ASKED by more than this share: amber. */
const SHORT = 0.95;
/** The frame budget AUTO's governor holds to (\`governor.ts\`, sim.ts's \`AUTO.over\`), in ms. */
const BUDGET_MS = 8;

/**
 * Card 1, THE SPEED SELECTOR (LIFE-LAYER.md §14.1, Luke's Q12: "the time you want to go at vs the simulation time the computer
 * is being able to do"), one slim run of the strip: ASKED, a slider in powers of ten of world time a real second from 1 HOUR/S
 * through the rungs to LIVE (its tick, where the shared pace is now, moving as the acts change) and on to x1M of it; RUNNING,
 * the world time actually advanced a second (measured in the sky, amber when short of ASKED); FRAME, a frame's ms against the
 * budget; and how far from LIVE you are, before [ NOW ]. Words and plain lines only.
 */
function SpeedBar({ sandbox, real, minutes, round }: { sandbox: Sandbox; real: number; minutes: number; round: boolean }) {
  const meters = useSyncExternalStore(subscribeToMeters, backdropMeters, serverMeters);
  const clock = sandbox.clock;
  const sim = simNow(clock, real);
  // LIVE's pace here; through POINT B's stillness, the long aeon's (so the multiples above it still mean something).
  const live = livePace(sim, minutes) || (YEARS_PER_CYCLE * YEAR_S) / (cycleMs(minutes) / 1000);
  const rungs = [...PACES.filter((each) => each.pace < live * 0.999).map((each) => each.pace), ...SPEEDS.map((each) => live * each)];
  const lo = Math.log10(PACES[0].pace);
  const hi = Math.log10(live * SPEEDS[SPEEDS.length - 1]);
  const paused = clock.own && clock.paused;
  const set = clock.own ? (clock.pace > 0 ? clock.pace : live * clock.speed) : live;
  const at = Math.max(lo, Math.min(hi, Math.log10(set)));
  const share = (v: number) => \`\${(((v - lo) / (hi - lo)) * 100).toFixed(2)}%\`;
  const asked = askedPace(clock, real, minutes);
  const speed = speedNow(clock, real);
  const word = !clock.own ? 'THE SHARED MOMENT' : round ? \`WATCHING \${speedWord(speed)}\` : clock.pace > 0 ? paceWords(clock.pace) : clock.speed === 1 ? 'LIVE' : speedWord(clock.speed);
  const of = (id: string) => meters.find((meter) => meter.id === id)?.value;
  const measured = of('pace-running');
  const running = paused ? 0 : clock.own && clock.pace > 0 && measured !== undefined ? measured : asked;
  const short = !paused && running < asked * SHORT;
  const frame = of('frame-ms');

  /** The slider moved to \`v\` (a power of ten): the nearest rung if close, LIVE's multiples above LIVE, else that pace. */
  const choose = (v: number) => {
    let pace = 10 ** v;
    const near = rungs.reduce((best, each) => (Math.abs(Math.log10(each) - v) < Math.abs(Math.log10(best) - v) ? each : best), rungs[0]);
    if (Math.abs(Math.log10(near) - v) < SNAP) pace = near;
    const now = sandboxNow();
    if (pace >= live * 0.999) {
      const times = SPEEDS.reduce<number>((best, each) => (Math.abs(Math.log10(each) - Math.log10(pace / live)) < Math.abs(Math.log10(best) - Math.log10(pace / live)) ? each : best), SPEEDS[0]);
      change({ clock: setSpeed(now.clock, Date.now(), times) });
    } else change({ clock: setPace(now.clock, Date.now(), pace, minutes) });
  };
  /** The arrow keys go rung to rung. */
  const step = (by: number) => {
    const here = rungs.findIndex((each) => Math.log10(each) >= at - 1e-6);
    const next = rungs[Math.max(0, Math.min(rungs.length - 1, (here < 0 ? rungs.length - 1 : here) + by))];
    choose(Math.log10(next));
  };

  return (
    <>
      <span className="text-ink-bar">ASKED</span>
      <span className="sandbox-speed" data-sandbox-speedbar="">
        <input
          type="range"
          className="sandbox-pace"
          min={lo}
          max={hi}
          step="any"
          value={at}
          onChange={(event) => choose(Number(event.currentTarget.value))}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            step(event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1);
          }}
          aria-label="ASKED: WORLD TIME A SECOND"
          aria-valuetext={word}
          data-sandbox-pace=""
          data-live-at={Math.log10(live)}
          data-explain="HOW FAST YOUR OWN COPY OF TIME RUNS: FROM AN HOUR A SECOND, THROUGH DAYS AND YEARS, TO LIVE (THE TICK, WHERE EVERYONE ELSE IS) AND UP TO A MILLION TIMES LIVE. THE ARROW KEYS GO RUNG TO RUNG"
        />
        <span className="sandbox-live-tick" style={{ left: share(Math.log10(live)) }} data-sandbox-live-tick="" />
      </span>
      <span className="text-ink-bar" data-sandbox-speed="">
        {word}
      </span>
      <span className={short ? 'sandbox-short' : 'text-ink-bar'} data-sandbox-running="" data-short={short ? 'true' : 'false'} data-explain="THE WORLD TIME THE MACHINE ACTUALLY MANAGES EACH SECOND. AMBER WHEN IT FALLS SHORT OF WHAT YOU ASKED">
        RUNNING {paused ? 'PAUSED' : paceWords(running)}
      </span>
      <span className="text-ink-bar" data-sandbox-frame="" data-explain={\`WHAT EACH PICTURE TAKES TO MAKE, AGAINST THE \${BUDGET_MS} MS THE SKY AIMS TO STAY UNDER\`}>
        FRAME {frame === undefined ? '-' : frame.toFixed(1)} / {BUDGET_MS} MS
        <span className="sandbox-frame-bar" data-over={frame !== undefined && frame > BUDGET_MS ? 'true' : 'false'}>
          <span style={{ width: \`\${Math.min(100, ((frame ?? 0) / (2 * BUDGET_MS)) * 100).toFixed(0)}%\` }} />
        </span>
      </span>
      <span className="text-ink-bar" data-sandbox-behind="">
        {behindWords(clock, real, minutes)}
      </span>
    </>
  );
}
`;
fs.writeFileSync(f, s.replace(/\n/g, nl));
console.log('ok', f);
// (Strip's own `speed` went with the ladder: the bar works its own out.)
{
  let t = fs.readFileSync(f, 'utf8');
  const n2 = t.includes('\r\n') ? '\r\n' : '\n';
  t = t.replace(/\r\n/g, '\n');
  const a = `  const f = (((sim - CYCLE_EPOCH) % length) + length) % length / length;\n  const speed = speedNow(clock, real);\n`;
  if (t.split(a).length !== 2) throw new Error('strip speed');
  t = t.replace(a, `  const f = (((sim - CYCLE_EPOCH) % length) + length) % length / length;\n`);
  fs.writeFileSync(f, t.replace(/\n/g, n2));
  console.log('ok strip speed');
}
