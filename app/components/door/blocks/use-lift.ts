'use client';

import { useEffect, useRef, useState, type PointerEvent as Press, type RefObject } from 'react';
import { within, type Place } from '../../../lib/door/arrange';
import type { ProfileLayoutBlock } from '../../../lib/profile/layout';

/** A block in the hand: how far it was carried, and where it would come to stand. */
export type Lifted = { id: string; how: 'move' | 'size'; dx: number; dy: number; /** On a desktop's grid. */ place: Place | null; /** In one column: before which one; null is last. */ before: string | null };

const STARTS_PX = 6;
const EDGE_PX = 90;
const ROLL_PX = 14;

const scrollerOf = (from: HTMLElement): HTMLElement => {
  for (let on = from.parentElement; on !== null; on = on.parentElement) if (/auto|scroll/.test(getComputedStyle(on).overflowY)) return on;
  return document.documentElement;
};

type Hand = { block: ProfileLayoutBlock; how: 'move' | 'size'; x: number; y: number; atX: number; atY: number; live: boolean; scroller: HTMLElement; scrolled: number; stacked: boolean; column: number; row: number; /** In one column: the middle of each other block, as the page lay when it was lifted. */ middles: readonly { id: string; middle: number }[]; frame: number };

/**
 * Carrying a block with a mouse or a finger. On a desktop it goes to the cell under it; where the blocks stand in one column it goes
 * between two others. The page rolls on when one comes near its edge.
 */
export function useLift(grid: RefObject<HTMLDivElement | null>, onPut: (lifted: Lifted) => void) {
  const hand = useRef<Hand | null>(null);
  const carried = useRef(false);
  const [lifted, setLifted] = useState<Lifted | null>(null);
  useEffect(
    () => () => {
      if (hand.current !== null) cancelAnimationFrame(hand.current.frame);
    },
    [],
  );

  const now = (at: Hand): Lifted => {
    const dx = at.atX - at.x;
    const dy = at.atY - at.y + at.scroller.scrollTop - at.scrolled;
    const { block } = at;
    if (at.stacked) {
      const y = at.atY + at.scroller.scrollTop;
      return { id: block.id, how: at.how, dx: 0, dy, place: null, before: at.middles.find((each) => each.middle > y)?.id ?? null };
    }
    const columns = dx / at.column;
    const rows = dy / at.row;
    const place = at.how === 'move' ? { ...block, x: block.x + columns, y: block.y + rows } : { ...block, w: Math.min(block.w + columns, 12 - block.x), h: block.h + rows };
    return { id: block.id, how: at.how, dx, dy, place: within(block.kind, place), before: null };
  };
  const roll = () => {
    const at = hand.current;
    if (at === null || !at.live) return;
    const box = at.scroller === document.documentElement ? { top: 0, bottom: window.innerHeight } : at.scroller.getBoundingClientRect();
    const by = at.atY < box.top + EDGE_PX ? -ROLL_PX : at.atY > box.bottom - EDGE_PX ? ROLL_PX : 0;
    if (by !== 0) {
      const was = at.scroller.scrollTop;
      at.scroller.scrollTop += by;
      if (at.scroller.scrollTop !== was) setLifted(now(at));
    }
    at.frame = requestAnimationFrame(roll);
  };
  const drop = () => {
    const at = hand.current;
    hand.current = null;
    if (at === null) return null;
    cancelAnimationFrame(at.frame);
    setLifted(null);
    return at.live ? now(at) : null;
  };

  return {
    lifted,
    /** Whether the press that ends now carried something: then it is no touch on the block. */
    wasCarried: () => carried.current,
    begin: (event: Press<HTMLElement>, block: ProfileLayoutBlock, how: 'move' | 'size') => {
      carried.current = false;
      const box = grid.current;
      if (event.button !== 0 || box === null) return;
      const look = getComputedStyle(box);
      const stacked = look.display !== 'grid';
      const scroller = scrollerOf(box);
      const gap = parseFloat(look.columnGap) || 0;
      event.currentTarget.setPointerCapture(event.pointerId);
      hand.current = {
        block, how, stacked, scroller, live: false, frame: 0,
        x: event.clientX, y: event.clientY, atX: event.clientX, atY: event.clientY,
        scrolled: scroller.scrollTop,
        column: (box.clientWidth + gap) / 12,
        row: (parseFloat(look.gridAutoRows) || 1) + (parseFloat(look.rowGap) || 0),
        middles: [...box.querySelectorAll<HTMLElement>('[data-block-id]')]
          .filter((each) => each.dataset.blockId !== block.id)
          .map((each) => {
            const { top, height } = each.getBoundingClientRect();
            return { id: each.dataset.blockId ?? '', middle: top + height / 2 + scroller.scrollTop };
          }),
      };
    },
    move: (event: Press<HTMLElement>) => {
      const at = hand.current;
      if (at === null) return;
      at.atX = event.clientX;
      at.atY = event.clientY;
      if (!at.live) {
        if (Math.hypot(at.atX - at.x, at.atY - at.y) < STARTS_PX) return;
        at.live = true;
        carried.current = true;
        at.frame = requestAnimationFrame(roll);
      }
      setLifted(now(at));
    },
    end: () => {
      const put = drop();
      if (put !== null) onPut(put);
    },
    cancel: () => void drop(),
  };
}
