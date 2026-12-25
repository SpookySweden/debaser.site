"use strict";
/**
 * THE GALAXY'S MAP (docs/lanes/galaxy-map/BRIEF.md): its one switch, and where one stands to read it. The map itself: `../cyclical/post-map.ts`; its words: `../post-names.ts`.
 * (A post is where there is something to choose. The way from it down through the disc is another lane's, and will stand here beside it.)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = exports.GALAXY_MAP = void 0;
/** The one switch. Off: every picture is as it was, dot for dot. `?galaxymap=1` turns it on for one tab (`PostNames.tsx`). (Nor does it do anything without HEARTH, whose galaxy it is.) */
exports.GALAXY_MAP = { on: false };
/** How far off its middle one stands there, in the galaxy's radii: some 150,000 light-years of a galaxy 100,000 wide are in the picture, all of its disc; one that is round, or no shape at all, is seen whole from farther. And how far to either side of it is still the post's (two rolls and a half), but over a spiral never nearer than `least`: there one is on the way into its disc. */
exports.POST = { at: 1.62, least: 1.5, round: 2.3, rolls: 2.5, step: 1.25 };
