'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { landAsked } from '../../lib/backdrops/fly-the-land';
import { journeyKey } from '../../lib/backdrops/journey-key';
import { backdropState, subscribeToBackdrop, wearBackdrop, type BackdropState } from '../../lib/ui/backdrop-slot';
import Aquarium from '../Aquarium';
import Contained from '../Contained';
import { webDoor } from '../../lib/backdrops/cyclical/web-door';
import { fluidEngine } from '../../lib/backdrops/fluid/sim';
import { mystifyEngine } from '../../lib/backdrops/mystify/sim';
import { sandEngine } from '../../lib/backdrops/sand/sim';
import { starfieldEngine } from '../../lib/backdrops/starfield/sim';
import { starfieldplusEngine } from '../../lib/backdrops/starfieldplus/sim';
import CanvasBackdrop from './CanvasBackdrop';
import CyclicalReadout from './CyclicalReadout';
import OmegaBlock from './OmegaBlock';
import OmegaJourney from './OmegaJourney';
import OmegaTorn from './OmegaTorn';
import SkySound from './SkySound';
import ArmsAsked from './ArmsAsked';
import PostNames from './PostNames';
import StormTags from './StormTags';

/**
 * The simulated backgrounds (SPEC-backgrounds.md), each drawn only while it is the one chosen in PREFERENCES > BACKGROUND. One
 * place for the shell to mount them all: a new background adds its engine here (and its knobs to the registry, and its row to
 * `BACKDROPS`). The AQUARIUM is not one of these: it moves pictures, not a grid, and has its own component. Each stands in its own
 * `Contained`: one that breaks goes alone, another can be chosen instead, and words that break leave the sky running.
 */
/**
 * The chosen background drawn inside a box rather than behind the page: the surround of a fullscreen picture
 * (SPEC-rooms-your-room.md, part 3), where nothing of the page itself shows. It fills the box it is in, which must be
 * positioned; that box marks the picture `data-backdrop-solid` (sand rests on it, ink goes round it) and itself
 * `data-backdrop-press` if a press on the surround should pour or splat. Live, like the page's own copy, which rests meanwhile.
 */
export function StageBackdrop() {
  const chosen = useSyncExternalStore<BackdropState | null>(subscribeToBackdrop, backdropState, () => null);
  if (chosen === null) return null;
  // TILE is a pattern, not a simulation: the same class the desk wears.
  if (chosen.id === 'tile') return <div aria-hidden="true" className="backdrop-stage-tile desktop-tile" data-backdrop-scene="tile" />;
  return (
    <Contained name="the background round a fullscreen picture">
      <Aquarium stage />
      <CanvasBackdrop engine={sandEngine} stage />
      <CanvasBackdrop engine={fluidEngine} stage />
      <CanvasBackdrop engine={starfieldEngine} stage />
      <CanvasBackdrop engine={starfieldplusEngine} stage />
      <CanvasBackdrop engine={mystifyEngine} stage />
      <CanvasBackdrop engine={webDoor} stage />
    </Contained>
  );
}

export default function Backdrops() {
  // FLY THE LAND, and THE JOURNEY: with its key in the address OMEGA is worn (never saved) for as long as this page is open.
  useEffect(() => {
    if (landAsked(window.location.search) !== null || journeyKey(window.location.search) !== null) wearBackdrop('cyclical');
  }, []);
  return (
    <>
      <Contained name="the SAND background"><CanvasBackdrop engine={sandEngine} /></Contained>
      <Contained name="the FLUID background"><CanvasBackdrop engine={fluidEngine} /></Contained>
      <Contained name="the STARFIELD background"><CanvasBackdrop engine={starfieldEngine} /></Contained>
      <Contained name="the STARFIELDPLUS background"><CanvasBackdrop engine={starfieldplusEngine} /></Contained>
      <Contained name="the MYSTIFY background"><CanvasBackdrop engine={mystifyEngine} /></Contained>
      <Contained name="the OMEGA background"><CanvasBackdrop engine={webDoor} /></Contained>
      <Contained name="the storms' names"><StormTags /></Contained>
      <Contained name="the way into a galaxy"><ArmsAsked /></Contained>
      <Contained name="a galaxy's map"><PostNames /></Contained>
      <Contained name="OMEGA's corner words"><CyclicalReadout /></Contained>
      <Contained name="OMEGA's block"><OmegaBlock /></Contained>
      <Contained name="OMEGA's web in depth"><OmegaJourney /></Contained>
      <Contained name="OMEGA's torn galaxy"><OmegaTorn /></Contained>
      <Contained name="the sky's sound"><SkySound /></Contained>
    </>
  );
}
