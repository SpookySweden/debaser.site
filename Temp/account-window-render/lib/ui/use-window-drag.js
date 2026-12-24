'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useWindowDrag = useWindowDrag;
const react_1 = require("react");
/**
 * Title-bar drag behaviour shared by the Win95-style pop-up windows
 * (comment windows and the tag creator).
 */
function useWindowDrag(onDragEnd) {
    const [offset, setOffset] = (0, react_1.useState)({ x: 0, y: 0 });
    const dragRef = (0, react_1.useRef)(null);
    function onPointerDown(event) {
        if (event.button !== 0)
            return;
        dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            originX: offset.x,
            originY: offset.y,
            at: offset,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
    }
    function onPointerMove(event) {
        const drag = dragRef.current;
        if (drag === null || drag.pointerId !== event.pointerId)
            return;
        const next = { x: drag.originX + (event.clientX - drag.startX), y: drag.originY + (event.clientY - drag.startY) };
        drag.at = next;
        setOffset(next);
    }
    function onPointerUp(event) {
        const drag = dragRef.current;
        if (drag === null)
            return;
        dragRef.current = null;
        // A press that never moved is not a move to remember (a click on the title line).
        if (drag.at.x !== drag.originX || drag.at.y !== drag.originY)
            onDragEnd?.(drag.at);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
    }
    return {
        offset,
        setOffset,
        dragHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    };
}
