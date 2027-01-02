'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { add, before, canAdd, put, resize, seated, sizeOf, step, takeOff, underHead } from '../../../lib/door/arrange';
import type { Picture } from '../../../lib/door/try-store';
import { DEFAULT_PROFILE_LAYOUT, layoutRows, withBoxWords, withFramePicture, withShowcasePicks, type ProfileBlockKind, type ProfileLayout, type ProfileLayoutBlock } from '../../../lib/profile/layout';
import DoorSheet from '../DoorSheet';
import { dyeOf } from '../Face';
import LookSheet from './LookSheet';
import PictureSheet, { type Held } from './PictureSheet';
import Picks from './Picks';
import { KINDS } from './words';
import { WriteBio, WriteBox } from './Written';
import { useKeptPage, type Page } from './use-kept-page';
import { useLift } from './use-lift';
import './blocks.css';

/** What a block shows; null where it has nothing to show (then only its owner sees it). `bare`: it brings its own heading. */
export type Shown = { node: ReactNode; title?: string; bare?: boolean } | null;

export type BoardProps = {
  name: string;
  dye: string;
  own: boolean;
  held: Page;
  save: (patch: Partial<Page>) => Promise<string | null>;
  offered: readonly ProfileBlockKind[];
  show: (block: ProfileLayoutBlock, page: Page) => Shown;
  /** One's own pictures, for a frame to hold, and the way to keep another. */
  pictures: readonly Held[];
  onPicture: (picture: Picture) => Promise<string>;
  /** What the song of this page can do by itself: nothing (there is none, or half a minute from Apple), or play. */
  song: 'none' | 'apple' | 'whole';
  /** What somebody else's page offers its visitor. */
  visitor?: ReactNode;
};

/** The page's own arrangement as this page draws it. */
const drawn = (layout: ProfileLayout | null) => seated(layout ?? DEFAULT_PROFILE_LAYOUT);

/**
 * The blocks under the head of a person's page. On one's own page a touch on a block chooses it: then it can be written in, carried,
 * made larger or smaller, or taken off, by the keys at the foot or by hand. All of it is kept at once, with UNDO.
 */
export default function Board({ name, dye, own, held, save, offered, show, pictures, onPicture, song, visitor }: BoardProps) {
  const { page, keep, undo, canUndo, said, fault, refuse, tell } = useKeptPage(held, save);
  const [chosen, setChosen] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'add' | 'look' | 'picture' | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const layout = drawn(page.layout);
  const blocks = underHead(layout);
  const block = blocks.find((each) => each.id === chosen) ?? null;

  const arrange = (next: ProfileLayout | null, words?: string) => {
    if (next === null) refuse('There is no room for that on the page.');
    else if (JSON.stringify(next) !== JSON.stringify(layout)) keep({ layout: next }, words);
  };
  const lift = useLift(grid, (put_) => arrange(put_.place === null ? before(layout, put_.id, put_.before) : put(layout, put_.id, put_.place), 'MOVED.'));
  const { lifted } = lift;

  /** A kind chosen in the sheet, put on the page once the sheet is gone (the sheet takes its own step out of the history first). */
  const asked = useRef<ProfileBlockKind | null>(null);
  const shutKinds = () => {
    const kind = asked.current;
    asked.current = null;
    setSheet(null);
    if (kind === null) return;
    const made = add(layout, kind);
    if (made === null) return refuse('Your page is full. Take a block off first.');
    arrange(made.layout, 'ADDED.');
    setChosen(made.id);
    setFresh(made.id);
    if (kind === 'frame') setSheet('picture');
  };

  // A looked-up picture is there only after a while: it goes on the page as that is by then.
  const hang = useRef<(id: string, picture: string) => void>(() => undefined);
  useEffect(() => {
    hang.current = (id, picture) => arrange(withFramePicture(layout, id, picture));
  });

  // A block just put on the page is brought into sight.
  useEffect(() => {
    if (fresh === null) return;
    const frame = requestAnimationFrame(() => {
      grid.current?.querySelector(`[data-block-id="${CSS.escape(fresh)}"]`)?.scrollIntoView({ block: 'center' });
      setFresh(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [fresh]);

  const fill = (each: ProfileLayoutBlock): Shown => {
    if (own && each.id === chosen) {
      if (each.kind === 'bio') return { node: <WriteBio value={page.bio} onKeep={(bio) => (bio === page.bio ? undefined : keep({ bio }))} /> };
      if (each.kind === 'textbox') {
        const text = each.text ?? { title: '', words: '' };
        return { bare: true, node: <WriteBox value={text} onKeep={(part) => arrange(withBoxWords(layout, each.id, { ...text, ...part }))} /> };
      }
      if (each.kind === 'showcase') return { node: <Picks picks={each.picks ?? []} onChange={(picks) => arrange(withShowcasePicks(layout, each.id, picks))} /> };
    }
    return show(each, page);
  };

  const handlers = { onPointerMove: lift.move, onPointerUp: lift.end, onPointerCancel: lift.cancel };
  const spare = canAdd(layout, offered);

  return (
    <section
      className="door-blocks"
      style={dyeOf(dye)}
      aria-label={own ? 'Your blocks' : `${name}'s blocks`}
      data-door-blocks={own ? 'own' : 'theirs'}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && chosen !== null) {
          event.stopPropagation();
          setChosen(null);
        }
      }}
    >
      {own ? (
        <div className="door-blocks-tools">
          <p>Touch a block to change it.</p>
          <div>
            <button type="button" className="door-blocks-key" onClick={() => setSheet('add')} data-blocks-add data-explain="Shows every block your page can still have.">
              ADD A BLOCK
            </button>
            <button type="button" className="door-blocks-key" onClick={() => setSheet('look')} data-blocks-look data-explain="Gives your page its own colours and background.">
              YOUR LOOK
            </button>
            <button type="button" className="door-blocks-key" aria-disabled={!canUndo} onClick={undo} data-blocks-undo data-explain="Puts back what you changed last on your blocks, your look or the song's switch, step by step.">
              UNDO
            </button>
          </div>
          {song === 'none' ? null : song === 'apple' ? (
            <p data-blocks-song="apple">Your song is half a minute from Apple: it plays at a touch only.</p>
          ) : (
            <button
              type="button"
              className="door-blocks-switch"
              role="switch"
              aria-checked={page.songAutoplay}
              onClick={() => keep({ songAutoplay: !page.songAutoplay }, page.songAutoplay ? 'IT WAITS FOR A TOUCH NOW.' : 'IT PLAYS BY ITSELF NOW.')}
              data-blocks-song={page.songAutoplay ? 'on' : 'off'}
              data-explain="Whether your song begins by itself for a visitor. It does only for somebody who has that on as well."
            >
              <span>
                YOUR SONG BEGINS BY ITSELF
                <small>for visitors who want that too</small>
              </span>
              <strong>{page.songAutoplay ? 'YES' : 'NO'}</strong>
            </button>
          )}
        </div>
      ) : (
        visitor
      )}

      <div
        ref={grid}
        className="door-blocks-grid"
        style={{ '--rows': layoutRows(blocks) } as CSSProperties}
        onClick={(event) => (event.target === event.currentTarget ? setChosen(null) : undefined)}
        data-blocks-grid
        data-carrying={lifted !== null || undefined}
      >
        {blocks.map((each) => {
          const content = fill(each);
          if (content === null && !own) return null;
          const { mine, theirs, what } = KINDS[each.kind];
          const on = own && each.id === chosen;
          const carried = lifted?.id === each.id ? lifted : null;
          return (
            <div
              key={each.id}
              role="group"
              aria-label={own ? mine : theirs}
              className="door-block"
              style={{ '--bx': each.x + 1, '--by': each.y + 1, '--bw': each.w, '--bh': each.h, ...(carried === null ? {} : { '--dx': `${carried.dx}px`, '--dy': `${carried.dy}px` }) } as CSSProperties}
              data-surface="window"
              data-block={each.kind}
              data-block-id={each.id}
              data-size={sizeOf(each)}
              data-chosen={on || undefined}
              data-carried={carried?.how}
              data-before={(lifted !== null && lifted.place === null && lifted.before === each.id) || undefined}
            >
              {content?.bare === true ? own ? <h2 data-spare>{mine}</h2> : null : <h2>{content?.title ?? (own ? mine : theirs)}</h2>}
              <div className="door-block-body" inert={own && !on} data-block-body>
                {content?.node ?? null}
              </div>
              {own ? <p className="door-block-none">{what} Nothing here yet: others do not see this block.</p> : null}
              {own && !on ? (
                <button
                  type="button"
                  className="door-block-touch"
                  aria-label={`Change: ${mine}`}
                  onPointerDown={(event) => (event.pointerType === 'mouse' ? lift.begin(event, each, 'move') : undefined)}
                  {...handlers}
                  onClick={() => (lift.wasCarried() ? undefined : setChosen(each.id))}
                  data-block-touch
                  data-explain="Chooses this block, to write in it, move it, size it or take it off. With a mouse it can be pulled elsewhere at once."
                />
              ) : null}
              {on ? (
                <>
                  <button type="button" className="door-block-grip" aria-label="Carry this block" onPointerDown={(event) => lift.begin(event, each, 'move')} {...handlers} data-block-grip data-explain="Hold this and pull: the block goes where you let go.">
                    PULL
                  </button>
                  <button type="button" className="door-block-corner" aria-label="Pull this block larger or smaller" onPointerDown={(event) => lift.begin(event, each, 'size')} {...handlers} data-block-corner data-explain="Hold this corner and pull: the block becomes as large as you pull it.">
                    SIZE
                  </button>
                </>
              ) : null}
            </div>
          );
        })}
        {lifted?.place ? <div className="door-block-landing" style={{ '--bx': lifted.place.x + 1, '--by': lifted.place.y + 1, '--bw': lifted.place.w, '--bh': lifted.place.h } as CSSProperties} aria-hidden="true" /> : null}
        {lifted !== null && lifted.place === null && lifted.before === null ? <div className="door-block-last" aria-hidden="true" /> : null}
      </div>

      {own ? (
        <div className="door-blocks-foot" data-blocks-foot data-up={block !== null || said !== null || fault !== null || undefined}>
          {fault === null ? null : (
            <p role="alert" data-blocks-fault>
              {fault}
            </p>
          )}
          {said === null ? null : (
            <p role="status" key={said.n} data-blocks-said>
              {said.words}
              {canUndo ? (
                <button type="button" className="door-word" onClick={undo} data-blocks-undo-now data-explain="Puts back what was there before.">
                  UNDO
                </button>
              ) : null}
            </p>
          )}
          {block === null ? null : (
            <div className="door-blocks-keys" role="toolbar" aria-label={`Change: ${KINDS[block.kind].mine}`}>
              <Key words="UP" off={step(layout, block.id, -1) === null} onPress={() => arrange(step(layout, block.id, -1), 'MOVED.')} what="Moves this block one place up." />
              <Key words="DOWN" off={step(layout, block.id, 1) === null} onPress={() => arrange(step(layout, block.id, 1), 'MOVED.')} what="Moves this block one place down." />
              <Key words="LEFT" wide off={block.x === 0} onPress={() => arrange(put(layout, block.id, { ...block, x: block.x - 1 }), 'MOVED.')} what="Moves this block a little to the left." />
              <Key words="RIGHT" wide off={block.x + block.w === 12} onPress={() => arrange(put(layout, block.id, { ...block, x: block.x + 1 }), 'MOVED.')} what="Moves this block a little to the right." />
              <Key words="LARGER" off={resize(layout, block.id, 1) === null} onPress={() => arrange(resize(layout, block.id, 1), 'LARGER.')} what="Makes this block larger." />
              <Key words="SMALLER" off={resize(layout, block.id, -1) === null} onPress={() => arrange(resize(layout, block.id, -1), 'SMALLER.')} what="Makes this block smaller." />
              {block.kind === 'frame' ? <Key words="PICTURE" onPress={() => setSheet('picture')} what="Chooses the picture in this block." /> : null}
              <Key
                words="TAKE OFF"
                onPress={() => {
                  setChosen(null);
                  arrange(takeOff(layout, block.id), 'TAKEN OFF.');
                }}
                what="Takes this block off your page. UNDO brings it back."
              />
              <Key words="DONE" main onPress={() => setChosen(null)} what="Leaves this block. Everything is kept already." />
            </div>
          )}
        </div>
      ) : null}

      {own && sheet === 'add' ? (
        <DoorSheet title="ADD A BLOCK" onClose={shutKinds}>
          {spare.length === 0 ? <p className="door-read">Your page has every block there is.</p> : null}
          <ul className="door-blocks-kinds">
            {spare.map((kind) => (
              <li key={kind}>
                <button
                  type="button"
                  onClick={() => {
                    asked.current = kind;
                    window.history.back();
                  }}
                  data-blocks-kind={kind}
                  data-explain="Puts this block at the foot of your page."
                >
                  <strong>{KINDS[kind].mine}</strong>
                  <span>{KINDS[kind].what}</span>
                </button>
              </li>
            ))}
          </ul>
        </DoorSheet>
      ) : null}
      {own && sheet === 'look' ? <LookSheet look={page.look} onLook={(look, words) => keep({ look }, words)} onClose={() => setSheet(null)} /> : null}
      {own && sheet === 'picture' && block?.kind === 'frame' ? (
        <PictureSheet
          pictures={pictures}
          taken={block.pictureId ?? null}
          onTake={(picture) => hang.current(block.id, picture)}
          onKeep={(picture) => {
            tell('KEEPING YOUR PICTURE.');
            return onPicture(picture);
          }}
          onFault={refuse}
          onClose={() => setSheet(null)}
        />
      ) : null}
    </section>
  );
}

function Key({ words, what, onPress, off = false, main = false, wide = false }: { words: string; what: string; onPress: () => void; off?: boolean; main?: boolean; /** Only where there is a grid. */ wide?: boolean }) {
  return (
    <button type="button" className="door-blocks-key" aria-disabled={off} onClick={() => (off ? undefined : onPress())} data-main={main || undefined} data-wide={wide || undefined} data-block-key={words} data-explain={what}>
      {words}
    </button>
  );
}
