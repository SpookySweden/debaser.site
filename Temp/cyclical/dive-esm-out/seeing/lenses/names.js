/** Every lens BROWSER will have (SPEC-seeing-machine.md), in the order its keys are drawn. A lens with no file in the registry yet has a quiet key. */
export const LENS_NAMES = [
    { id: 'standard', label: 'STANDARD' },
    { id: 'reader', label: 'READER' },
    { id: 'watchers', label: 'WATCHERS' },
    { id: 'xray', label: 'X-RAY' },
    { id: 'lowfi', label: 'LOW-FI' },
    { id: 'dye', label: 'DYE' },
    { id: 'glass', label: 'GLASS' },
    { id: 'custom', label: 'CUSTOM' },
];
export const DEFAULT_LENS = 'standard';
export function isLensId(value) {
    return LENS_NAMES.some((lens) => lens.id === value);
}
