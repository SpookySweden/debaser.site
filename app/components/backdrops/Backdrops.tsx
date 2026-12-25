'use client';

import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';
import { landAsked } from '../../lib/backdrops/fly-the-land';
import { backdropState, subscribeToBackdrop, wearBackdrop, type BackdropState } from '../../lib/ui/backdrop-slot';
import Aquarium from '../Aquarium';
import Contained from '../Contained';
import { omegaDoor } from '../../lib/backdrops/cyclical/block-door';
import { fluidEngine } from '../../lib/backdrops/fluid/sim';
import { mystifyEngine } from '../../lib/backdrops/mystify/sim';
import { sandEngine } from '../../lib/backdrops/sand/sim';
import { starfieldEngine } from '../../lib/backdrops/starfield/sim';
import { starfieldplusEngine } from '../../lib/backdrops/starfieldplus/sim';
import CanvasBackdrop from './CanvasBackdrop';
import CyclicalReadout from './CyclicalReadout';
import OmegaBlock from './OmegaBlock';
import SkySound from './SkySound';
import PostNames from './PostNames';
import StormTags from './StormTags';

/** FLY THE LAND's line for the hand: its file is fetched only with the land's key. */
const LandHand = lazy(() => import('./LandHand'));
const never = () => () => undefined;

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
      <CanvasBackdrop engine={omegaDoor} stage />
    </Contained>
  );
}

export default function Backdrops() {
  // FLY THE LAND: with its key in the address OMEGA is worn (never saved) for as long as this page is open.
  useEffect(() => {
    if (landAsked(window.location.search) !== null) wearBackdrop('cyclical');
  }, []);
  const land = useSyncExternalStore(never, () => landAsked(window.location.search) !== null, () => false);
  return (
    <>
      <Contained name="the SAND background"><CanvasBackdrop engine={sandEngine} /></Contained>
      <Contained name="the FLUID background"><CanvasBackdrop engine={fluidEngine} /></Contained>
      <Contained name="the STARFIELD background"><CanvasBackdrop engine={starfieldEngine} /></Contained>
      <Contained name="the STARFIELDPLUS background"><CanvasBackdrop engine={starfieldplusEngine} /></Contained>
      <Contained name="the MYSTIFY background"><CanvasBackdrop engine={mystifyEngine} /></Contained>
      <Contained name="the OMEGA background"><CanvasBackdrop engine={omegaDoor} /></Contained>
      <Contained name="the storms' names"><StormTags /></Contained>
      <Contained name="a galaxy's map"><PostNames /></Contained>
      <Contained name="OMEGA's corner words"><CyclicalReadout /></Contained>
      <Contained name="OMEGA's block"><OmegaBlock /></Contained>
      <Contained name="the sky's sound"><SkySound /></Contained>
      {land ? <Contained name="the hand on the land"><Suspense fallback={null}><LandHand /></Suspense></Contained> : null}
    </>
  );
}
