"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ARCHIVE_MEDIA = exports.CONCEPT_SHEET_ANCHORS = exports.CONCEPT_SHEETS = void 0;
const SHEET_DEFINITIONS = [
    {
        id: 'concept-sheet-01',
        title: 'SHEET 01 // FIGURE STUDY',
        caption: 'Figure study, palette pass 1. Hand-drawn, Kamvas tablet.',
        src: '/assets/concepts/concept-sheet-01.png',
        width: 352,
        height: 366,
    },
];
/**
 * Each sheet owns its anchor, so its comments live on its own thread. The anchor
 * also carries the link back to /concepts and the artwork preview that hovering
 * that link shows.
 */
exports.CONCEPT_SHEETS = SHEET_DEFINITIONS.map((sheet) => ({
    ...sheet,
    anchor: {
        kind: 'asset',
        id: sheet.id,
        label: sheet.title,
        href: '/concepts',
        preview: { src: sheet.src, alt: sheet.caption, width: sheet.width, height: sheet.height },
    },
}));
exports.CONCEPT_SHEET_ANCHORS = exports.CONCEPT_SHEETS.map((sheet) => sheet.anchor);
exports.ARCHIVE_MEDIA = SHEET_DEFINITIONS.map((sheet) => ({
    id: sheet.id,
    label: sheet.title,
    preview: { src: sheet.src, alt: sheet.caption, width: sheet.width, height: sheet.height },
}));
