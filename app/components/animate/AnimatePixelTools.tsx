'use client';

import { useStudio } from '../../lib/animate/store';
import { pixelToolItems } from './animate-tool-lists';
import { Tile } from './AnimateTiles';

/**
 * PIXEL MODE's tools always in sight (Luke, 2026-12-23: "Strip + tool words (Recommended)"): one column of words beside the sheet, never over
 * it, one press to pick. Only in a pixel project; the pop-up at the pen still has them all, with the settings of the one in hand.
 */
export default function AnimatePixelTools() {
  const tool = useStudio((state) => state.tool);
  // Each word's tip names its key, which a remap changes.
  useStudio((state) => state.settings.shortcuts);
  const uiScale = useStudio((state) => state.settings.uiScale);
  return (
    <div role="group" aria-label="Pixel tools" data-animate-pixel-tools className="flex shrink-0 flex-col gap-0.5 overflow-y-auto border-ink bg-sun-pale p-1 max-md:hidden" style={{ zoom: uiScale }}>
      {pixelToolItems(tool).map((item) => (
        <Tile key={item.label} item={item} onPress={() => item.run()} />
      ))}
    </div>
  );
}
