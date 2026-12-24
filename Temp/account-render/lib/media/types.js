"use strict";
/**
 * The media catalogue's own shapes (SPEC-media-catalogue.md).
 *
 * One record per file the site holds, whatever it is - a picture, a track, a video - and one row per
 * place it is used. Everything else on the site keeps its own copy of what it needs (a post keeps its
 * `ForumPreview`, a profile its version list); the catalogue is where those copies are traced back to
 * the file they came from.
 */
Object.defineProperty(exports, "__esModule", { value: true });
