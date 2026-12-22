import { DOCK_SHORT_SCREEN } from '../../lib/ui/dock';
import Dock from './Dock';
import FootHideEdge from './FootHideEdge';

/**
 * THE DOCK as the layout mounts it (SPEC-dock.md, Fixed: "no layout jump on load"). The dock and the bar say how far up the
 * screen they reach (`--stream-box`, `--music-top`, `use-edge-reserve.ts`) only once the page wakes, and the site window's foot
 * and the windows clear that line. Left to then, the site window would draw tall and then shrink. So this small script runs as
 * the page arrives, straight after the dock's markup and before the first paint: it measures the bar (drawn just before) and
 * the dock as the server drew them and writes the same two values, so everything starts where it ends up. The dock itself
 * stays unseen until it has woken (Dock.tsx), so its own set and place never change in view.
 *
 * Nothing here runs after the page wakes: the reserves then belong to the components, which write the same names.
 */
// While the reader has the foot hiding (`foot-hide.ts`, its mark put on `<html>` in `<head>`), both are 0 from the start.
// On a short screen the dock is tucked away and takes no room (Luke: "Tuck away (A)"), so it writes no `--stream-box`.
const DOCK_RESERVE_SCRIPT = `(function(){try{var r=document.documentElement,h=window.innerHeight,d=document.querySelector('[data-dock]');if(d===null)return;if(r.hasAttribute('data-foot-hide')){r.style.setProperty('--music-top','0px');r.style.setProperty('--stream-box','0px');return;}var b=document.querySelector('[data-tour="music"],[data-stream-bar]');if(b!==null){var t=b.getBoundingClientRect();if(t.height>0)r.style.setProperty('--music-top',Math.ceil(Math.max(0,h-t.top))+'px');}if(window.matchMedia('${DOCK_SHORT_SCREEN}').matches)return;var k=d.getBoundingClientRect();if(k.height>0)r.style.setProperty('--stream-box',Math.ceil(Math.max(0,h-k.top))+'px');}catch(e){}})();`;

export default function DockMount() {
  return (
    <>
      <Dock />
      <script dangerouslySetInnerHTML={{ __html: DOCK_RESERVE_SCRIPT }} />
      {/* After the script, which must run straight after the dock's markup (check-dock). */}
      <FootHideEdge />
    </>
  );
}
