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
  TEXT_BOX_TITLE_MAX,
  TEXT_BOX_WORDS_MAX,
  withBoxWords,
  withFramePicture,
  withShowcasePicks,
  type LayoutNudge,
  type ProfileLayout,
  type ProfileLayoutBlock,
} from '../lib/profile/layout';
import type { UnsavedChange } from '../lib/profile/unsaved-changes';
import { AVATAR_ACCEPT, MAX_AVATAR_BYTES } from '../lib/profile/avatar-catalogue';
import { FIELD, PLATE, PLATE_LARGE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { ProfileBlockInner, blockFrame, contentOf, type ProfileBlockMap, type ProfileBlockOwnContent } from './ProfileBlocks';
import ChooseFileKey from './ChooseFileKey';
import ShowcaseEditorPanel from './ShowcaseEditorPanel';
import UnsavedPrompt from './UnsavedPrompt';

type ProfileLayoutEditorProps = {
  /** The layout the page draws now: where the editor starts, and what CANCEL goes back to. */
  layout: ProfileLayout;
  /** The page's own blocks, so the owner arranges exactly what visitors get. */
  blocks: ProfileBlockMap;
  /** The page's blocks that carry their own content (a TEXT BOX, a PICTURE FRAME), drawn from the draft. */
  own?: ProfileBlockOwnContent;
  /** The owner's filed pictures, newest first, for a PICTURE FRAME to hold. */
  pictures?: { id: string; tag: string }[];
  /**
   * Files a new picture for a PICTURE FRAME and answers its id (Luke, 2026-12-06: "1a 2b"): into the owner's PICTURE
   * history, never as the main picture. Throws with words the bar shows. Left out, the frame offers no FILE key.
   */
  onFilePicture?: (file: File) => Promise<string>;
  /** Stores a layout (`null` = the default arrangement). Throws with words the bar shows when the store refuses. */
  onSave: (layout: ProfileLayout | null) => Promise<void>;
  /** The editor is done: saved, or the owner left without saving. */
  onClose: () => void;
};

/** A TEXT BOX's words as a layout holds them now. */
const wordsIn = (layout: ProfileLayout, id: string) => layout.find((block) => block.id === id)?.text ?? { title: '', words: '' };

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
export default function ProfileLayoutEditor({ layout, blocks, own, pictures = [], onFilePicture, onSave, onClose }: ProfileLayoutEditorProps) {
  const [draft, setDraft] = useState<ProfileLayout>(layout);
  const [chosen, setChosen] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // The block whose own content is open for editing: a TEXT BOX's words or a PICTURE FRAME's picture.
  const [editing, setEditing] = useState<string | null>(null);
  // A block + BLOCK just put on the page, scrolled into view once it is drawn: the first free place is often below
  // the window's edge. Brought up to just under the sticky bar and its panel (`scroll-margin-top`, globals.css).
  const [added, setAdded] = useState<string | null>(null);
  useEffect(() => {
    if (added === null) return;
    // The grid draws a new block a frame or two after the layout changes, so look for it for up to half a second.
    let tries = 0;
    let frame = 0;
    const look = () => {
      const block = document.querySelector(`[data-edit-block="${CSS.escape(added)}"]`);
      if (block === null && tries < 30) {
        tries += 1;
        frame = window.requestAnimationFrame(look);
        return;
      }
      block?.scrollIntoView({ block: 'start' });
      // Once: typing in the panel afterwards must not pull the page back to it.
      setAdded(null);
    };
    frame = window.requestAnimationFrame(look);
    return () => window.cancelAnimationFrame(frame);
  }, [added]);
  const [asking, setAsking] = useState(false);
  // The in-site link the reader pressed with unsaved moves (R1206-19): the prompt says LEAVING and follows it once answered.
  const [leavingBy, setLeavingBy] = useState<HTMLAnchorElement | null>(null);
  // Set once the reader chose to leave (DISCARD or SAVE from the prompt): neither guard asks again on the way out.
  const gone = useRef(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [filing, setFiling] = useState(false);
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
    const ask = (event: BeforeUnloadEvent) => {
      if (!gone.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [dirty]);

  // Leaving by a link inside the site with unsaved moves (R1206-19): the site's own UNSAVED CHANGES window asks first, as
  // CANCEL does, saying LEAVING. The click is held in the capture phase, before the link's own handler moves the page (the
  // phone's leave guard does the same, ../lib/phone/leave-guard.ts). Links that open elsewhere (a new tab, a download, a
  // key held), links to other sites (the browser's own question above covers those) and links to this same page are left alone.
  useEffect(() => {
    if (!dirty) return;
    const hold = (event: MouseEvent) => {
      if (gone.current || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement)) return;
      if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      event.preventDefault();
      event.stopPropagation();
      setLeavingBy(link);
      setAsking(true);
    };
    document.addEventListener('click', hold, true);
    return () => document.removeEventListener('click', hold, true);
  }, [dirty]);

  // DISCARD or a finished SAVE from the LEAVING prompt: the editor closes and the held link does what it always does.
  const leaveBy = (link: HTMLAnchorElement) => {
    gone.current = true;
    setAsking(false);
    setLeavingBy(null);
    onClose();
    link.click();
  };

  const change = useCallback((next: ProfileLayout | null, refused: string) => {
    if (next === null) {
      setProblem(refused);
      return;
    }
    setProblem(null);
    setDraft(next);
  }, []);

  /** Saves the draft and closes the editor; false when it was refused (the words are in the bar). */
  const save = async (): Promise<boolean> => {
    const checked = checkLayout(draft);
    if (!checked.ok) {
      // Asked from the unsaved prompt too: it closes, so the words in the bar are seen.
      setAsking(false);
      setLeavingBy(null);
      setProblem(`THAT LAYOUT CANNOT BE SAVED: ${checked.problems[0].toUpperCase()}.`);
      return false;
    }
    setBusy(true);
    setProblem(null);
    try {
      // The default arrangement is stored as nothing, so a page put back with START AGAIN follows the default.
      await onSave(sameLayout(checked.layout, DEFAULT_PROFILE_LAYOUT) ? null : checked.layout);
      onClose();
      return true;
    } catch (failure) {
      setAsking(false);
      setLeavingBy(null);
      setProblem(failure instanceof Error ? failure.message : 'THE LAYOUT WAS NOT SAVED.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  // A PICTURE FRAME's own picture: filed at once (it is an upload), then held by the frame in the draft until SAVE LAYOUT.
  const fileForFrame = async (blockId: string, file: File) => {
    if (onFilePicture === undefined || filing) return;
    setFiling(true);
    setProblem(null);
    try {
      const id = await onFilePicture(file);
      setDraft((current) => withFramePicture(current, blockId, id));
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : 'THE PICTURE WAS NOT FILED.');
    } finally {
      setFiling(false);
    }
  };

  const unsaved: UnsavedChange[] = dirty ? [{ tab: 'layout', label: 'LAYOUT', detail: 'BLOCKS MOVED, RESIZED, ADDED, TAKEN OFF OR FILLED IN' }] : [];
  const chosenBlock = draft.find((block) => block.id === chosen) ?? null;
  const editingBlock = draft.find((block) => block.id === editing) ?? null;
  const missing = kindsNotPlaced(draft);

  // A block's name in the editor: a TEXT BOX by its own title once it has one, so four boxes can be told apart.
  const nameOf = (block: ProfileLayoutBlock) => {
    const title = block.kind === 'textbox' ? (block.text?.title.trim() ?? '') : '';
    return title === '' ? PROFILE_BLOCKS[block.kind].label : `${PROFILE_BLOCKS[block.kind].label}: ${title.toUpperCase()}`;
  };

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
            <button type="button" className={PLATE_LARGE} disabled={busy} onClick={() => void save()} {...explain('Saves this arrangement: visitors see it at once.', 'Where the blocks sit, the words and pictures of text boxes and picture frames, and the SHOWCASE\'s picks.')}>
              {busy ? '[ SAVING… ]' : '[ SAVE LAYOUT ]'}
            </button>
            <button type="button" className={PLATE} disabled={busy} onClick={() => (dirty ? setAsking(true) : onClose())} {...explain('Leaves the layout editor and goes back to the page.', dirty ? 'Asks first: you have moves that are not saved.' : 'Nothing has changed.')}>
              [ CANCEL ]
            </button>
            <button type="button" className={PLATE} disabled={busy} onClick={() => change(DEFAULT_PROFILE_LAYOUT.map((block) => ({ ...block })), '')} {...explain('Puts every block back where a new profile has it.', 'Nothing is saved until SAVE LAYOUT.')}>
              [ START AGAIN ]
            </button>
            <button
              type="button"
              className={PLATE}
              aria-expanded={adding}
              disabled={busy || missing.length === 0}
              onClick={() => {
                setEditing(null);
                setAdding((open) => !open);
              }}
              {...explain('Lists the blocks the page can take: those not on it, and another TEXT BOX up to four.', missing.length === 0 ? 'The page has every block it can take.' : 'Choose one to put it in the first free space.')}
            >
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
                  const next = placeBlock(draft, kind);
                  change(next, 'NO ROOM LEFT ON THE PAGE FOR THAT BLOCK.');
                  // The new block is chosen; one that carries its own content opens for filling in.
                  const fresh = next?.find((block) => !draft.some((old) => old.id === block.id));
                  setChosen(fresh?.id ?? null);
                  setEditing(fresh !== undefined && (fresh.kind === 'textbox' || fresh.kind === 'frame' || fresh.kind === 'showcase') ? fresh.id : null);
                  setAdded(fresh?.id ?? null);
                  setAdding(false);
                }}
                {...explain(`Puts ${PROFILE_BLOCKS[kind].label} on the page, in the first free space.`)}
              >
                [ {PROFILE_BLOCKS[kind].label} ]
              </button>
            ))}
          </div>
        ) : null}

        {editingBlock?.kind === 'textbox' ? (
          // A TEXT BOX's own words: plain text, kept in the layout and saved with it (SAVE LAYOUT). Drops over the grid.
          <div className="frame absolute inset-x-0 top-full space-y-1 bg-sun-pale px-3 py-2 text-label text-ink" data-surface="window" data-box-editor>
            <label className="block">
              <span className="font-bold">TITLE</span>
              <input
                className={FIELD}
                value={editingBlock.text?.title ?? ''}
                maxLength={TEXT_BOX_TITLE_MAX}
                onChange={(event) => {
                  const title = event.target.value;
                  // The other field from the latest draft, not this render's: two quick inputs must not undo each other.
                  setDraft((current) => withBoxWords(current, editingBlock.id, { title, words: wordsIn(current, editingBlock.id).words }));
                }}
                placeholder="TEXT BOX"
                data-box-title
              />
            </label>
            <label className="block">
              <span className="font-bold">WORDS</span> ({(editingBlock.text?.words ?? '').length} / {TEXT_BOX_WORDS_MAX})
              <textarea
                className={FIELD}
                rows={5}
                value={editingBlock.text?.words ?? ''}
                maxLength={TEXT_BOX_WORDS_MAX}
                onChange={(event) => {
                  const words = event.target.value;
                  setDraft((current) => withBoxWords(current, editingBlock.id, { title: wordsIn(current, editingBlock.id).title, words }));
                }}
                data-box-words
              />
            </label>
            <p className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-ink-quiet">A BOX WITH NO WORDS IS NOT SHOWN TO VISITORS. SAVED WITH SAVE LAYOUT.</span>
              <button type="button" className={PLATE} onClick={() => setEditing(null)} {...explain('Closes the words; the box keeps them.', 'Nothing is saved until SAVE LAYOUT.')}>
                [ DONE ]
              </button>
            </p>
          </div>
        ) : editingBlock?.kind === 'frame' ? (
          // A PICTURE FRAME holds one of the owner's filed pictures (P1, P2, ...), or one filed here for it (Luke's 2B).
          <div className="frame absolute inset-x-0 top-full flex flex-wrap items-center gap-1 bg-sun-pale px-3 py-2 text-label text-ink" data-surface="window" data-frame-chooser>
            <span className="font-bold">PICTURE:</span>
            {pictures.length === 0 ? <span className="text-ink-quiet">NO PICTURES FILED YET.</span> : null}
            {pictures.map((picture) => (
              <button
                key={picture.id}
                type="button"
                className={editingBlock.pictureId === picture.id ? PLATE_PRESSED : PLATE}
                aria-pressed={editingBlock.pictureId === picture.id}
                onClick={() => setDraft((current) => withFramePicture(current, editingBlock.id, picture.id))}
                data-frame-pick={picture.tag}
                {...explain(`Puts your picture ${picture.tag} in this frame.`, 'Nothing is saved until SAVE LAYOUT.')}
              >
                [ {picture.tag} ]
              </button>
            ))}
            <button
              type="button"
              className={editingBlock.pictureId === undefined ? PLATE_PRESSED : PLATE}
              aria-pressed={editingBlock.pictureId === undefined}
              onClick={() => setDraft((current) => withFramePicture(current, editingBlock.id, null))}
              {...explain('Empties the frame: visitors do not see it.')}
            >
              [ NONE ]
            </button>
            {onFilePicture === undefined ? null : filing ? (
              <span className="font-bold" data-frame-filing>
                FILING…
              </span>
            ) : (
              <span data-frame-file {...explain('Files a new picture of yours for this frame.', `Your main picture stays as it is: this one goes into your PICTURE history. PNG, JPG, WEBP or GIF, up to ${Math.round(MAX_AVATAR_BYTES / (1024 * 1024))}MB.`)}>
                <ChooseFileKey
                  id={`frame-file-${editingBlock.id}`}
                  accept={AVATAR_ACCEPT}
                  label="File a new picture for this frame"
                  text="[ FILE A PICTURE ]"
                  onChoose={(file) => void fileForFrame(editingBlock.id, file)}
                />
              </span>
            )}
            <button type="button" className={PLATE} onClick={() => setEditing(null)} {...explain('Closes the picture list; the frame keeps its picture.')}>
              [ DONE ]
            </button>
          </div>
        ) : editingBlock?.kind === 'showcase' ? (
          // A SHOWCASE's four slots and its picker (push 5b). Drops over the grid like the other panels.
          <ShowcaseEditorPanel
            picks={editingBlock.picks ?? []}
            onChange={(picks) => setDraft((current) => withShowcasePicks(current, editingBlock.id, picks))}
            onDone={() => setEditing(null)}
          />
        ) : null}

        <div className="flex flex-wrap items-center gap-1 px-3 py-1 text-label text-ink" data-move-keys>
          {chosenBlock === null ? (
            <span className="text-ink-quiet">DRAG A BLOCK BY ITS TOP LINE, SIZE IT FROM ITS CORNER, OR CHOOSE ONE FOR THE MOVE AND SIZE KEYS.</span>
          ) : (
            <>
              <span className="font-bold">{nameOf(chosenBlock)}:</span>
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
              const content = contentOf(block, blocks, own) ?? { node: null };
              const frame = blockFrame(block.kind, content);
              const required = PROFILE_BLOCKS[block.kind].required === true;
              const fillable = block.kind === 'textbox' || block.kind === 'frame' || block.kind === 'showcase';
              const name = nameOf(block);
              return (
                <div key={block.id} {...frame} aria-label={name} className={`${frame.className} profile-edit-item`} data-chosen={chosen === block.id ? 'true' : undefined} data-edit-block={block.id}>
                  <div className="profile-edit-handle">
                    <button type="button" className="profile-edit-choose" aria-pressed={chosen === block.id} onClick={() => setChosen(block.id)} {...explain(`Chooses ${name} for the move and size keys.`, 'Or drag this line to move it.')}>
                      ⠿ {name}
                    </button>
                    {fillable ? (
                      <button
                        type="button"
                        className={`${PLATE} profile-edit-off`}
                        aria-expanded={editing === block.id}
                        onClick={() => {
                          setAdding(false);
                          setChosen(block.id);
                          setEditing((open) => (open === block.id ? null : block.id));
                        }}
                        data-fill-key
                        {...explain(
                          block.kind === 'textbox' ? 'Opens this box\'s title and words.' : block.kind === 'showcase' ? 'Opens the SHOWCASE\'s four slots.' : 'Opens the list of your pictures for this frame.',
                          'Nothing is saved until SAVE LAYOUT.',
                        )}
                      >
                        [ EDIT ]
                      </button>
                    ) : null}
                    {required ? null : (
                      <button
                        type="button"
                        className={`${PLATE} profile-edit-off`}
                        onClick={() => {
                          setDraft((current) => removeBlock(current, block.id));
                          if (chosen === block.id) setChosen(null);
                          if (editing === block.id) setEditing(null);
                        }}
                        {...explain(
                          `Takes ${name} off the page.`,
                          fillable ? 'Its words, picture or picks go with it once you SAVE LAYOUT.' : 'Its content is kept: + BLOCK puts it back.',
                        )}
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
          intent={leavingBy === null ? 'close' : 'leave'}
          onStay={() => {
            setAsking(false);
            setLeavingBy(null);
          }}
          onDiscard={() => {
            if (leavingBy !== null) {
              leaveBy(leavingBy);
              return;
            }
            setAsking(false);
            onClose();
          }}
          onSave={async () => {
            const link = leavingBy;
            if ((await save()) && link !== null) leaveBy(link);
          }}
        />
      ) : null}
    </div>
  );
}
