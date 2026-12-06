import type { CSSProperties, ReactNode } from 'react';
import { PROFILE_BLOCKS, layoutRows, readingOrder, type ProfileBlockKind, type ProfileLayout, type ProfileLayoutBlock } from '../lib/profile/layout';

/** What the page hands in for one kind of block. */
export type ProfileBlockContent = {
  /** The block's title line, for a block whose content has no heading of its own (PICTURE, SONG, BIO). */
  title?: string;
  /**
   * A block that is already its own window (the ROOM, `frame bg-ena-deep`): drawn without a second frame round it,
   * because a box is never put inside a box (docs/design.md, "Flat sections").
   */
  bare?: boolean;
  node: ReactNode;
};

export type ProfileBlockMap = Partial<Record<ProfileBlockKind, ProfileBlockContent>>;

/**
 * The content of one placed block, for a block that carries its own (a TEXT BOX's words, a PICTURE FRAME's picture):
 * asked of each block before `blocks`, so two blocks of one kind can show different things. `undefined`: use `blocks`.
 */
export type ProfileBlockOwnContent = (block: ProfileLayoutBlock) => ProfileBlockContent | undefined;

/** A block's content: its own, else its kind's. */
export const contentOf = (block: ProfileLayoutBlock, blocks: ProfileBlockMap, own?: ProfileBlockOwnContent): ProfileBlockContent | undefined =>
  own?.(block) ?? blocks[block.kind];

type ProfileBlocksProps = {
  layout: ProfileLayout;
  /** The content of each kind on this page. A kind with no content here, or whose content draws nothing, is not shown. */
  blocks: ProfileBlockMap;
  /** The content of a block that carries its own (`ProfileBlockOwnContent`). */
  own?: ProfileBlockOwnContent;
};

/**
 * What makes an element one block, for the page and the layout editor alike (`ProfileLayoutEditor.tsx` draws the
 * same blocks, so what the owner arranges is what visitors get). A named group, so a screen reader says which block
 * it is in even where the block draws no title; a window the materials reach unless it is bare.
 */
export function blockFrame(kind: ProfileBlockKind, content: ProfileBlockContent) {
  return {
    role: 'group',
    'aria-label': PROFILE_BLOCKS[kind].label,
    'data-profile-block': kind,
    'data-surface': content.bare === true ? undefined : 'window',
    className: content.bare === true ? 'profile-block' : 'profile-block frame bg-sun-pale',
  } as const;
}

/**
 * A block's insides: its title line, if it has one, then its body (which the stylesheet hides when it draws nothing).
 * `inert` in the layout editor: the owner is arranging the blocks, so nothing inside them takes a press or the Tab key.
 */
export function ProfileBlockInner({ content, inert = false }: { content: ProfileBlockContent; inert?: boolean }) {
  return (
    <>
      {content.title === undefined ? null : (
        <div className="title-line text-accent-ink">
          <span>{content.title}</span>
        </div>
      )}
      <div className="profile-block-body" data-block-body inert={inert}>
        {content.node}
      </div>
    </>
  );
}

/**
 * A profile's layout, drawn (SPEC-profile-pages.md, part 1). Plain CSS grid, so a visitor's page loads no drag
 * library: each block is placed by four custom properties the stylesheet reads (`--bx`, `--by`, `--bw`, `--bh`,
 * globals.css under PROFILE PAGES), and the grid is as tall as the layout reaches (`--profile-rows`).
 *
 * The blocks are written in reading order (top to bottom, then left to right; `readingOrder` in
 * ../lib/profile/layout.ts), so Tab, a screen reader and the stacked page agree. When the page is narrower than the
 * grid needs, the stylesheet stacks them in that order and drops the empty space; the placement is ignored there.
 *
 * Each block is a small window, `frame` with `data-surface="window"`, so whichever material the reader wears
 * (CONSTITUTION) reaches it as it reaches every window, and its words sit on the window's own fill: the empty space
 * between blocks is see-through, the blocks are not. A block whose content draws nothing (no bio, no letters for a
 * visitor) hides itself (`:empty`, globals.css) and leaves its place empty.
 */
export default function ProfileBlocks({ layout, blocks, own }: ProfileBlocksProps) {
  return (
    <div className="profile-blocks" data-profile-blocks style={{ '--profile-rows': layoutRows(layout) } as CSSProperties}>
      {readingOrder(layout).map((block) => {
        const content = contentOf(block, blocks, own);
        if (content === undefined) return null;
        const place = { '--bx': block.x + 1, '--by': block.y + 1, '--bw': block.w, '--bh': block.h } as CSSProperties;
        return (
          <div key={block.id} {...blockFrame(block.kind, content)} style={place}>
            <ProfileBlockInner content={content} />
          </div>
        );
      })}
    </div>
  );
}
