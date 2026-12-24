"use strict";
/**
 * Watch together's shapes (SPEC-watch-together.md).
 *
 * A room is a pointer, like a music broadcast (`lib/audio/broadcast.ts`): which play of which file, where
 * in it, and when that was true. The video is never streamed; every viewer's browser fetches the same
 * file from the catalogue and seeks to where the host is.
 */
Object.defineProperty(exports, "__esModule", { value: true });
