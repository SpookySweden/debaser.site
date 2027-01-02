'use client';

import { useEffect, type RefObject } from 'react';

const lay = (picture: HTMLElement, aside: number, scale: number) => {
  picture.style.transform = `translateX(${aside}px) scale(${scale})`;
};

/**
 * The picture gives way to the talk: `seat` sticks to the top and is as high as the small picture; `gap` is what the large one needs
 * more, and goes by as one reads. The picture fills what is left between the two at every moment, so it shrinks and grows under the
 * thumb and never lies on a word. Only its transform changes, so the player never hears of it.
 */
export function useGivingWay(room: RefObject<HTMLElement | null>, box: RefObject<HTMLDivElement | null>, small: boolean) {
  useEffect(() => {
    const page = room.current?.closest('.disc-page');
    const seat = box.current?.parentElement;
    const gap = seat?.nextElementSibling;
    const picture = box.current;
    if (page === null || page === undefined || seat === null || seat === undefined || gap === null || gap === undefined || picture === null) return;
    // What a turn of the phone changes is measured then, not at every step of the scroll.
    let sizes = { high: 1, wide: 1, least: 1, beside: false };
    let was = room.current?.hasAttribute('data-rt-small') ?? false;
    const look = () => {
      const free = gap.getBoundingClientRect().bottom - seat.getBoundingClientRect().top;
      const { high, wide, least, beside } = sizes;
      // (A sheet stands beside the picture only when the phone lies on its side.)
      const scale = small && beside ? least : Math.min(1, Math.max(least, free / high));
      lay(picture, wide * (least >= 1 ? 1 : (scale - least) / (1 - least)), scale);
      const now = scale < least + 0.02;
      if (now !== was) room.current?.toggleAttribute('data-rt-small', now);
      was = now;
    };
    const measure = () => {
      // (While the picture fills the screen its box is the screen's: nothing to learn from it.)
      if (document.fullscreenElement === picture) return;
      const turned = page.clientWidth > page.clientHeight;
      // Who turns the phone on its side wants the picture: it is large then, wherever one was reading.
      if (turned && !sizes.beside) page.scrollTo({ top: 0, behavior: 'instant' });
      sizes = { high: picture.offsetHeight, wide: (seat.offsetWidth - picture.offsetWidth) / 2, least: seat.offsetHeight / picture.offsetHeight, beside: turned };
      look();
    };
    measure();
    page.addEventListener('scroll', look, { passive: true });
    document.addEventListener('fullscreenchange', measure);
    const turning = new ResizeObserver(measure);
    turning.observe(page);
    return () => {
      page.removeEventListener('scroll', look);
      document.removeEventListener('fullscreenchange', measure);
      turning.disconnect();
    };
  }, [room, box, small]);
}

export const softly = (): ScrollBehavior => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');

/** What one has just said stands first in the talk: to there, if one was reading further down. */
export const toNewest = () =>
  window.requestAnimationFrame(() =>
    window.requestAnimationFrame(() => {
      const page = document.querySelector('.disc-page[data-up]');
      const first = page?.querySelector('.rt-page > .rt-said > li');
      const picture = page?.querySelector('[data-rt-picture]');
      if (page === null || page === undefined || first === null || first === undefined || picture === null || picture === undefined) return;
      const over = first.getBoundingClientRect().top - Math.max(picture.getBoundingClientRect().bottom, page.querySelector('.rt-a .rt-time')?.getBoundingClientRect().bottom ?? 0);
      if (over < 0) page.scrollBy({ top: over, behavior: softly() });
    }),
  );
