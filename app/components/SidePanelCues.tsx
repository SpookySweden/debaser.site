'use client';

import type { Lifting } from '../lib/ui/use-side-panel-drag';
import type { Where } from '../lib/ui/side-panel-place';
import type { WindowRect } from '../lib/ui/window-layout';

/**
 * What lights up while the side panel is carried (PANEL-1): its own spot and each edge of the window it could stick to (only an edge
 * that has room is drawn), as dotted outlines that do not take the pointer. The one the panel would land on is drawn heavier.
 */
function Cue({ rect, hot, label, place }: { rect: WindowRect; hot: boolean; label: string; place: Where }) {
  return (
    <div
      aria-hidden="true"
      data-side-cue={place}
      data-hot={hot ? '' : undefined}
      className={`pointer-events-none fixed z-panel-float flex items-start justify-center border-dotted ${hot ? 'border-thick border-bubble' : 'border-line border-ink'}`}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
    >
      <span className="bg-paper px-1 text-label font-bold text-ink">{label}</span>
    </div>
  );
}

export default function SidePanelCues({ lifting }: { lifting: Lifting }) {
  const { cues, hot } = lifting;
  return (
    <>
      {cues.slot === null ? null : <Cue rect={cues.slot} hot={hot === 'home'} label="ITS SPOT" place="home" />}
      {cues.left === null ? null : <Cue rect={cues.left} hot={hot === 'attached-left'} label="STICK HERE" place="attached-left" />}
      {cues.right === null ? null : <Cue rect={cues.right} hot={hot === 'attached-right'} label="STICK HERE" place="attached-right" />}
    </>
  );
}
