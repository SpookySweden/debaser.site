"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HOME = void 0;
/**
 * HOME, THE ONE SWITCH (Luke, 2026-12-22: "Home galaxy for now will be switched off. Will be implemented better later").
 * Off: no galaxy of OMEGA's web is HOME. The patch it stood in holds an ordinary galaxy with its own fate, nothing on the web, in
 * the corner, in the key or in a galaxy speaks of a home, and OMEGA opens on the whole web. Everything of HOME's is kept as it was,
 * asleep: nearly all of it wakes on `HOME_SEED` or `isHomePatch` (`galaxies.ts`), and `isHomePatch` answers no while this is off. A
 * home somebody saved stays in their browser (`home-store.ts`), unread and unwritten.
 *
 * On again: `'off'` to `'on'` below. `docs/lanes/home-off/BACK.md` lists every place it reaches and what to look at first.
 * `NEXT_PUBLIC_OMEGA_HOME` turns it over for one run: the checks that hold HOME to its work set it to `on`.
 */
exports.HOME = { on: (process.env.NEXT_PUBLIC_OMEGA_HOME ?? 'off') === 'on' };
