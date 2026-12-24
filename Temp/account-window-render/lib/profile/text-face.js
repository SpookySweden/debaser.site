"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.textFaceFor = textFaceFor;
function textFaceFor(size) {
    if (size >= 96)
        return { face: '(o_O)', sizeClass: 'text-headline', caption: 'WHO??' };
    if (size >= 76)
        return { face: '(o_O)', sizeClass: 'text-display' };
    if (size >= 50)
        return { face: '(o_O)', sizeClass: 'text-title' };
    if (size >= 42)
        return { face: '(o_O)', sizeClass: 'text-label' };
    if (size >= 26)
        return { face: 'o_O', sizeClass: 'text-label' };
    return { face: ':O', sizeClass: 'text-label' };
}
