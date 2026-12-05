'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import ReactGridLayout, { noCompactor, useContainerWidth, type Layout } from 'react-grid-layout';
import {
  DEFAULT_PROFILE_LAYOUT,
  PROFILE_BLOCKS,
  PROFILE_GRID,
  checkLayout,
  kindsNotPlaced,
  nudgeBlock,
  placeBlock,
  readingOrder,
  removeBlock,
  sameLayout,
  type LayoutNudge,
  type ProfileLayout,
} from '../lib/profile/layout';
import type { UnsavedChange } from '../lib/profile/unsaved-changes';
import { PLATE, PLATE_LARGE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { ProfileBlockInner, blockFrame, type ProfileBlockMap } from './ProfileBlocks';
import UnsavedPrompt from './UnsavedPrompt';

type ProfileLayoutEditorProps = {
  /** The layout the page draws now: where the editor starts, and what CANCEL goes back to. */
  layout: ProfileLayout;
  /** The page's own blocks, so the owner arranges exactly what visitors get. */
  blocks: ProfileBlockMap;
  /** Stores a layout (`null` = the default arrangement). Throws with words the bar shows when the store refuses. */
  onSave: (layout: ProfileLayout | null) => Promise<void>;
  /** The editor is done: saved, or the owner left without saving. */
  onClose: () => void;
};

// Free placement with nothing packing upward (Luke, 2026-12-05: "Free grid (Recommended)"): a block dropped onto
// another snaps back rather than pushing it, and a gap the owner leaves stays a gap.
const FREE_GRID = { ...noCompactor, preventCollision: true };

const MOVES: { label: string; nudge: LayoutNudge; what: string }[] = [
  { label: '◂', nudge: { dx: -1 }, what: 'Moves the chosen block one cell left.' },
  { label: '▸', nudge: { dx: 1 }, what: 'Moves the chosen block one cell right.' },
  { label: '▴', nudge: { dy: -1 }, what: 'Moves the chosen block one row up.' },
  { label: '▾', nudge: { dy: 1 }, what: 'Moves the chosen block one row down.' },
  { label: 'WIDER', nudge: { dw: 1 }, what: 'Makes the chosen block one column wider.' },
  { label: 'NARROWER', nudge: { dw: -1 }, what: 'Makes the chosen block one column narrower.' },
  { label: 'TALLER', nudge: { dh: 1 }, what: 'Makes the chosen block one row taller.' },
  { label: 'SHORTER', nudge: { dh: -1 }, what: 'Makes the chosen block one row shorter.' },
];

/**
 * The owner's layout editor (SPEC-profile-pages.md, part 1, "The page is made of blocks"; push 2). The page itself
 * becomes the editor: the same blocks, on the same 12 columns and 40 px rows, over the same background, with a faint
 * dotted grid in the empty space. A block is dragged by its handle line and resized from its corner; the MOVE and SIZE
 * keys do the same one cell at a time for the keyboard. Blocks snap to the grid, never overlap, and nothing packs
 * upward.
 *
 * The only file that imports react-grid-layout, and loaded only when the owner presses EDIT LAYOUT
 * (`next/dynamic` in PublicProfileWindow.tsx): a visitor's page never downloads it. Its stylesheet is not imported;
 * globals.css (PROFILE PAGES) draws the drop preview and the resize corner in the tokens.
 */
export default function ProfileLayoutEditor({ layout, blocks, onSave, onClose }: ProfileLayoutEditorProps) {
  const [draft, setDraft] = useState<ProfileLayout>(layout);
  const [chosen, setChosen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { width, containerRef, mounted } = useContainerWidth();

  // The grid's own measures, read off the page so they follow the reader's spacing scale exactly as the drawn page
  // does (a row is `--spacing` x 10, the gap x 2).
  const probe = useRef<HTMLDivElement>(null);
  const [cell, setCell] = useState<{ row: number; gap: number } | null>(null);
  useLayoutEffect(() => {
    const box = probe.current;
    if (box === null) return;
    setCell({ row: box.offsetHeight, gap: box.offsetWidth });
  }, []);

  const dirty = !sameLayout(draft, layout);

  // Leaving the site, reloading or closing the tab with unsaved moves: the browser asks (the customiser's rule).
  useEffect(() => {
    if (!dirty) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [dirty]);

  const change = useCallback((next: ProfileLayout | null, refused: string) => {
    if (next === null) {
      setProblem(refused);
      return;
    }
    setProblem(null);
    setDraft(next);
  }, []);

  const save = async () => {
    const checked = checkLayout(draft);
    if (!checked.ok) {
      // Asked from the unsaved prompt too: it closes, so the words in the bar are seen.
      setAsking(false);
      setProblem(`THAT LAYOUT CANNOT BE SAVED: ${checked.problems[0].toUpperCase()}.`);
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      // The default arrangement is stored as nothing, so a page put back with START AGAIN follows the default.
      await onSave(sameLayout(checked.layout, DEFAULT_PROFILE_LAYOUT) ? null : checked.layout);
      onClose();
    } catch (failure) {
      setAsking(false);
      setProblem(failure instanceof Error ? failure.message : 'THE LAYOUT WAS NOT SAVED.');
    } finally {
      setBusy(false);
    }
  };

  const unsaved: UnsavedChange[] = dirty ? [{ tab: 'layout', label: 'LAYOUT', detail: 'BLOCKS MOVED, RESIZED, ADDED OR TAKEN OFF' }] : [];
  const chosenBlock = draft.find((block) => block.id === chosen) ?? null;
  const missing = kindsNotPlaced(draft);

  const gridLayout: Layout = draft.map((block) => {
    const spec = PROFILE_BLOCKS[block.kind];
    return { i: block.id, x: block.x, y: block.y, w: block.w, h: block.h, minW: spec.min.w, maxW: spec.max.w, minH: spec.min.h, maxH: spec.max.h };
  });

  const colWidth = cell === null ? 0 : (width - cell.gap * (PROFILE_GRID.columns - 1)) / PROFILE_GRID.columns;
  const dots = cell === null ? {} : ({ '--edit-col': `${colWidth + cell.gap}px`, '--edit-row': `${cell.row + cell.gap}px` } as CSSProperties);

  return (
    <div className="profile-editor" data-profile-editor>
      {/* The bar: what saves, what leaves, what starts again, and the keys for the chosen block. */}
      <div className="profile-editor-bar frame bg-sun-pale" data-surface="window" role="toolbar" aria-label="EDIT LAYOUT">
        <div className="title-line text-accent-ink">
          <span>EDIT LAYOUT</span>
          <span className="flex flex-wrap items-center gap-1">
            <button type="button" className={PLATE_LARGE} disabled={busy} onClick={() => void save()} {...explain('Saves this arrangement: visitors see it at once.', 'The blocks keep their content; only where they sit is saved.')}>
              {busy ? '[ SAVING… ]' : '[ SAVE LAYOUT ]'}
            </button>
            <button type="button" className={PLATE} disabled={busy} onClick={() => (dirty ? setAsking(true) : onClose())} {...explain('Leaves the layout editor and goes back to the page.', dirty ? 'Asks first: you have moves that are not saved.' : 'Nothing has changed.')}>
              [ CANCEL ]
            </button>
            <button type="button" className={PLATE} disabled={busy} onClick={() => change(DEFAULT_PROFILE_LAYOUT.map((block) => ({ ...block })), '')} {...explain('Puts every block back where a new profile has it.', 'Nothing is saved until SAVE LAYOUT.')}>
              [ START AGAIN ]
            </button>
            <button type="button" className={PLATE} aria-expanded={adding} disabled={busy || missing.length === 0} onClick={() => setAdding((open) => !open)} {...explain('Lists the blocks that are not on the page.', missing.length === 0 ? 'Every block is on the page.' : 'Choose one to put it in the first free space.')}>
              [ + BLOCK ]
            </button>
          </span>
        </div>

        {adding && missing.length > 0 ? (
          // Drops over the grid rather than pushing it down: a reveal never moves what is under it (frontend rules).
          <div className="frame absolute inset-x-0 top-full flex flex-wrap items-center gap-1 bg-sun-pale px-3 py-1 text-label text-ink" data-surface="window" data-block-list>
            <span className="font-bold">ADD:</span>
            {missing.map((kind) => (
              <button
                key={kind}
                type="button"
                className={PLATE}
                onClick={() => {
                  change(placeBlock(draft, kind), 'NO ROOM LEFT ON THE PAGE FOR THAT BLOCK.');
                  setChosen(kind);
                  setAdding(false);
                }}
                {...explain(`Puts ${PROFILE_BLOCKS[kind].label} on the page, in the first free space.`)}
              >
                [ {PROFILE_BLOCKS[kind].label} ]
              </button>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-1 px-3 py-1 text-label text-ink" data-move-keys>
          {chosenBlock === null ? (
            <span className="text-ink-quiet">DRAG A BLOCK BY ITS TOP LINE, SIZE IT FROM ITS CORNER, OR CHOOSE ONE FOR THE MOVE AND SIZE KEYS.</span>
          ) : (
            <>
              <span className="font-bold">{PROFILE_BLOCKS[chosenBlock.kind].label}:</span>
              {MOVES.map((move) => (
                <button
                  key={move.label}
                  type="button"
                  className={PLATE}
                  onClick={() => change(nudgeBlock(draft, chosenBlock.id, move.nudge), 'NO ROOM THERE: IT WOULD LEAVE THE GRID, COVER A BLOCK OR PASS ITS SIZE.')}
                  {...explain(move.what)}
                >
                  [ {move.label} ]
                </button>
              ))}
            </>
          )}
          {problem === null || problem === '' ? null : (
            <span role="alert" className="font-bold text-ink">
              {problem}
            </span>
          )}
        </div>
      </div>

      {/* The probe the grid's measures are read from: a row's height and a gap's width, in the page's own scale. */}
      <div ref={probe} aria-hidden className="pointer-events-none invisible absolute h-10 w-2" />

      <div ref={containerRef} className="profile-editor-grid" style={dots}>
        {mounted && cell !== null ? (
          <ReactGridLayout
            layout={gridLayout}
            width={width}
            gridConfig={{ cols: PROFILE_GRID.columns, rowHeight: cell.row, margin: [cell.gap, cell.gap], containerPadding: [0, 0], maxRows: PROFILE_GRID.maxRows }}
            dragConfig={{ handle: '.profile-edit-handle', cancel: '.profile-edit-off', enableUserSelectHack: false }}
            resizeConfig={{ handles: ['se'], enableUserSelectHack: false }}
            compactor={FREE_GRID}
            onLayoutChange={(next) => {
              // Back to the page's own shape, each block keeping its kind; a result the rules refuse is not taken.
              const mapped = draft.map((block) => {
                const placed = next.find((item) => item.i === block.id);
                return placed === undefined ? block : { ...block, x: placed.x, y: placed.y, w: placed.w, h: placed.h };
              });
              if (!sameLayout(mapped, draft) && checkLayout(mapped).ok) setDraft(mapped);
            }}
          >
            {readingOrder(draft).map((block) => {
              const content = blocks[block.kind] ?? { node: null };
              const frame = blockFrame(block.kind, content);
              const required = PROFILE_BLOCKS[block.kind].required === true;
              return (
                <div key={block.id} {...frame} className={`${frame.className} profile-edit-item`} data-chosen={chosen === block.id ? 'true' : undefined}>
                  <div className="profile-edit-handle">
                    <button type="button" className="profile-edit-choose" aria-pressed={chosen === block.id} onClick={() => setChosen(block.id)} {...explain(`Chooses ${PROFILE_BLOCKS[block.kind].label} for the move and size keys.`, 'Or drag this line to move it.')}>
                      ⠿ {PROFILE_BLOCKS[block.kind].label}
                    </button>
                    {required ? null : (
                      <button
                        type="button"
                        className={`${PLATE} profile-edit-off`}
                        onClick={() => {
                          setDraft((current) => removeBlock(current, block.id));
                          if (chosen === block.id) setChosen(null);
                        }}
                        {...explain(`Takes ${PROFILE_BLOCKS[block.kind].label} off the page.`, 'Its content is kept: + BLOCK puts it back.')}
                      >
                        [ x ]
                      </button>
                    )}
                  </div>
                  <ProfileBlockInner content={content} inert />
                </div>
              );
            })}
          </ReactGridLayout>
        ) : null}
      </div>

      {asking ? (
        <UnsavedPrompt
          changes={unsaved}
          intent="close"
          onStay={() => setAsking(false)}
          onDiscard={() => {
            setAsking(false);
            onClose();
          }}
          onSave={save}
        />
      ) : null}
    </div>
  );
}
