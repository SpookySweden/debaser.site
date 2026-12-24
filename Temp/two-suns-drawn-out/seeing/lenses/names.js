"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_LENS = exports.LENS_NAMES = void 0;
exports.isLensId = isLensId;
/** Every lens BROWSER will have (SPEC-seeing-machine.md), in the order its keys are drawn. A lens with no file in the registry yet has a quiet key. */
exports.LENS_NAMES = [
    { id: 'standard', label: 'STANDARD' },
    { id: 'reader', label: 'READER' },
    { id: 'watchers', label: 'WATCHERS' },
    { id: 'xray', label: 'X-RAY' },
    { id: 'lowfi', label: 'LOW-FI' },
    { id: 'dye', label: 'DYE' },
    { id: 'glass', label: 'GLASS' },
    { id: 'custom', label: 'CUSTOM' },
];
exports.DEFAULT_LENS = 'standard';
function isLensId(value) {
    return exports.LENS_NAMES.some((lens) => lens.id === value);
}
