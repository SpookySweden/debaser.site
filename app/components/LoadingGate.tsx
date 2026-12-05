import { GATE_BUTTON_ID } from '../lib/ui/gate';
import { PLATE_MAIN } from '../lib/ui/controls';

/**
 * THE LOADING SCREEN (`../lib/ui/gate.ts` has the rules and the boot script that raises it). The first child of `<body>`, drawn
 * on the server for every page and hidden by its own stylesheet unless `<html data-gate="up">`. While it is up, every other
 * layer of the page is hidden except the backgrounds (`[data-backdrop-scene]`, the sea's `.aquarium`), so only the sky shows
 * behind DEBASER; the page is still all in the HTML for crawlers and `npm run read`. React never adds or removes it: only the
 * mark on `<html>` changes, which the boot script owns. Entering (a click, a tap or a key, all heard by the boot script) lets
 * the windows in over 0.6 s, in six whole frames like every other movement on the site; at once under reduced motion.
 *
 * DEBASER is set type in the site's own face, as the art rules allow: no drawing. It sits in the lower part of the screen, not
 * the middle: the sky flies in to a system and goes round it in the middle, which a plate there would hide.
 */
const GATE_STYLE = `
.debaser-gate{display:none}
html[data-gate='up'] .debaser-gate{display:flex;position:fixed;inset:0;z-index:var(--z-index-overlay);align-items:flex-end;justify-content:center;padding-bottom:12vh}
html[data-gate='up'] body>:not(.debaser-gate):not([data-backdrop-scene]):not(.aquarium):not(script):not(style){visibility:hidden}
html[data-gate-fade] body>:not(.debaser-gate):not([data-backdrop-scene]):not(.aquarium):not(script):not(style){animation:debaser-gate-in 600ms steps(6,end) 1}
@keyframes debaser-gate-in{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){html[data-gate-fade] body>*{animation:none}}
.debaser-gate-word{font-size:calc(var(--text-headline) * 3);line-height:1;letter-spacing:0.2em;margin-right:-0.2em}
`;

export default function LoadingGate() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: GATE_STYLE }} />
      <div id="debaser-gate" className="debaser-gate" role="dialog" aria-modal="true" aria-label="DEBASER" data-gate-screen="">
        <div className="frame flex flex-col items-center gap-4 bg-ink-plate px-10 py-8">
          <p className="debaser-gate-word text-sun">DEBASER</p>
          <button id={GATE_BUTTON_ID} type="button" className={PLATE_MAIN} data-explain="GOES INTO THE SITE: THE WINDOWS COME IN OVER THE SKY. ANY KEY OR A CLICK ANYWHERE DOES THE SAME">

            [ ENTER ]
          </button>
          <p className="text-label text-sun">OR PRESS ANY KEY</p>
        </div>
      </div>
    </>
  );
}
