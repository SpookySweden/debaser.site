import { BLOCK_PX, buildMark, type Block, type MarkGrid } from '../lib/ui/art/pixel-marks';

/**
 * A pixel-block mark (THE MARKS, SPEC-dock.md step 2; `.claude/rules/art.md`, "The window keys' and the dock's pixel-block
 * marks"): the grid from `pixel-marks.ts` laid out as hard-edged squares. The ink is the key's own colour (`currentColor`),
 * the glint and the shadow come from the theme and the constitution (`.pixel-mark` in globals.css and constitution.css), so the
 * same mark is glass in GLASS, a misprint in RISO and a glow in PHOSPHOR.
 *
 * It is the stand-in of an art slot: callers put it as `ArtMark`'s fallback, so Luke's drawing replaces it the day it lands.
 */
export default function PixelMark({ grid, blocks }: { grid: MarkGrid; /** The square it is centred in: `KEY_GRID` or `DOCK_GRID`. */ blocks: number }) {
  const mark = buildMark(grid, blocks);
  const px = mark.size * BLOCK_PX;
  const rects = (name: string, cells: Block[], width: number, height: number) =>
    cells.map(([x, y]) => <rect key={`${name}${x},${y}`} x={x * BLOCK_PX} y={y * BLOCK_PX} width={width} height={height} />);
  return (
    <svg aria-hidden="true" className="pixel-mark" width={px} height={px} viewBox={`0 0 ${px} ${px}`} shapeRendering="crispEdges" data-pixel-mark="">
      <g className="pixel-mark-shade">{rects('s', mark.shade, BLOCK_PX, BLOCK_PX)}</g>
      <g className="pixel-mark-ink">{rects('i', mark.ink, BLOCK_PX, BLOCK_PX)}</g>
      <g className="pixel-mark-glint">
        {rects('t', mark.glintTop, BLOCK_PX, 1)}
        {rects('l', mark.glintLeft, 1, BLOCK_PX)}
      </g>
    </svg>
  );
}
