import type { CSSProperties, ReactNode } from 'react';
import { PROFILE_BLOCKS, layoutRows, readingOrder, type ProfileBlockKind, type ProfileLayout } from '../lib/profile/layout';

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

type ProfileBlocksProps = {
  layout: ProfileLayout;
  /** The content of each kind on this page. A kind with no content here, or whose content draws nothing, is not shown. */
  blocks: Partial<Record<ProfileBlockKind, ProfileBlockContent>>;
};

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
export default function ProfileBlocks({ layout, blocks }: ProfileBlocksProps) {
  return (
    <div className="profile-blocks" data-profile-blocks style={{ '--profile-rows': layoutRows(layout) } as CSSProperties}>
      {readingOrder(layout).map((block) => {
        const content = blocks[block.kind];
        if (content === undefined) return null;
        const place = { '--bx': block.x + 1, '--by': block.y + 1, '--bw': block.w, '--bh': block.h } as CSSProperties;
        return (
          // A named group, so a screen reader says which block it is in even where the block draws no title.
          <div
            key={block.id}
            role="group"
            aria-label={PROFILE_BLOCKS[block.kind].label}
            data-profile-block={block.kind}
            data-surface={content.bare === true ? undefined : 'window'}
            className={content.bare === true ? 'profile-block' : 'profile-block frame bg-sun-pale'}
            style={place}
          >
            {content.title === undefined ? null : (
              <div className="title-line text-accent-ink">
                <span>{content.title}</span>
              </div>
            )}
            <div className="profile-block-body" data-block-body>
              {content.node}
            </div>
          </div>
        );
      })}
    </div>
  );
}
