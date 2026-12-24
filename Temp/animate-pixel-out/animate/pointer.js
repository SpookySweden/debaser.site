"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.keys = exports.toolHandlers = void 0;
exports.attachPen = attachPen;
const store_1 = require("./store");
/** What a tool other than a brush does with the pen (select, shift and trace, fill). Tools add themselves. */
exports.toolHandlers = new Map();
function attachPen(root, engine) {
    let penSeen = false;
    let activePointer = null;
    let mode = 'none';
    let lastClient = { x: 0, y: 0 };
    let toolInUse = null;
    const touches = new Map();
    let pinch = null;
    const box = () => root.getBoundingClientRect();
    const sampleOf = (event) => {
        const rect = box();
        const { x, y } = engine.toSheet(event.clientX - rect.left, event.clientY - rect.top);
        return { x, y, pressure: event.pressure, tilt: Math.max(Math.abs(event.tiltX ?? 0), Math.abs(event.tiltY ?? 0)), time: event.timeStamp };
    };
    const keysHeld = () => exports.keys.space;
    const startPan = (event) => {
        mode = 'pan';
        activePointer = event.pointerId;
        lastClient = { x: event.clientX, y: event.clientY };
        root.setPointerCapture(event.pointerId);
    };
    const finish = () => {
        mode = 'none';
        activePointer = null;
        toolInUse = null;
    };
    const onDown = (event) => {
        // A press in the stage takes the keys away from whatever field had them.
        if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body)
            document.activeElement.blur();
        if (event.pointerType === 'pen')
            penSeen = true;
        if (event.pointerType === 'touch') {
            touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
            root.setPointerCapture(event.pointerId);
            if (touches.size === 2) {
                // A second finger: this is a pinch, and any stroke the first finger started goes.
                if (mode === 'stroke')
                    engine.cancelStroke();
                if (mode === 'tool')
                    toolInUse?.penCancel?.();
                finish();
                pinch = pinchOf();
                return;
            }
            if (penSeen) {
                startPan(event);
                return;
            }
        }
        if (mode !== 'none') {
            // A second button during a stroke: the right button (or the pen's barrel button) drops it.
            if (mode === 'stroke' && event.button === 2)
                engine.cancelStroke();
            return;
        }
        if (event.button === 2) {
            // The right button, or the pen's barrel button: the tools, right here.
            const rect = box();
            store_1.useStudio.setState({ popup: { x: event.clientX - rect.left, y: event.clientY - rect.top } });
            (0, store_1.updateSettings)({ hintSeen: true });
            return;
        }
        if (event.button === 1 || keysHeld() || store_1.useStudio.getState().tool === 'hand') {
            startPan(event);
            return;
        }
        const sample = sampleOf(event);
        const tool = store_1.useStudio.getState().tool;
        // The pen's own eraser end (button 5) erases, whichever tool is picked.
        const eraserEnd = event.button === 5 || (event.buttons & 32) !== 0;
        if (event.altKey || tool === 'pick') {
            const colour = engine.pickColour(sample.x, sample.y);
            if (colour !== null)
                store_1.useStudio.setState({ colour });
            mode = 'pick';
            activePointer = event.pointerId;
            root.setPointerCapture(event.pointerId);
            return;
        }
        // On a pixel sheet the eraser end takes out whole pixels, like the pixel eraser.
        const handlers = eraserEnd ? (engine.isPixel ? exports.toolHandlers.get('pxeraser') : undefined) : exports.toolHandlers.get(tool);
        if (handlers !== undefined) {
            if (handlers.penDown(sample.x, sample.y, event)) {
                mode = 'tool';
                toolInUse = handlers;
                activePointer = event.pointerId;
                root.setPointerCapture(event.pointerId);
            }
            return;
        }
        const simulated = event.pointerType !== 'pen';
        if (engine.beginStroke(sample.x, sample.y, event.pressure, sample.tilt, event.timeStamp, simulated, eraserEnd ? 'eraser' : null)) {
            mode = 'stroke';
            activePointer = event.pointerId;
            root.setPointerCapture(event.pointerId);
        }
    };
    const pinchOf = () => {
        const [a, b] = [...touches.values()];
        return { distance: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    const onMove = (event) => {
        if (event.pointerType === 'touch' && touches.has(event.pointerId)) {
            touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
            if (touches.size === 2 && pinch !== null) {
                const next = pinchOf();
                const rect = box();
                engine.panBy(next.x - pinch.x, next.y - pinch.y);
                if (pinch.distance > 0)
                    engine.zoomAt(next.distance / pinch.distance, next.x - rect.left, next.y - rect.top);
                pinch = next;
                return;
            }
        }
        if (activePointer === event.pointerId) {
            if (mode === 'pan') {
                engine.panBy(event.clientX - lastClient.x, event.clientY - lastClient.y);
                lastClient = { x: event.clientX, y: event.clientY };
                return;
            }
            if (mode === 'pick') {
                const sample = sampleOf(event);
                const colour = engine.pickColour(sample.x, sample.y);
                if (colour !== null)
                    store_1.useStudio.setState({ colour });
                return;
            }
            if (mode === 'tool') {
                const sample = sampleOf(event);
                toolInUse?.penMove?.(sample.x, sample.y, event);
                return;
            }
            if (mode === 'stroke') {
                if (event.button === 2) {
                    engine.cancelStroke();
                    finish();
                    return;
                }
                const coalesced = event.getCoalescedEvents?.() ?? [];
                const points = (coalesced.length > 0 ? coalesced : [event]).map(sampleOf);
                const predicted = (event.getPredictedEvents?.() ?? []).map(sampleOf);
                engine.extendStroke(points, predicted);
                return;
            }
        }
        if (mode === 'none') {
            const rect = box();
            const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
            if (inside && event.pointerType !== 'touch') {
                const sample = sampleOf(event);
                engine.setHover({ x: sample.x, y: sample.y });
            }
        }
    };
    const onUp = (event) => {
        if (event.pointerType === 'touch') {
            touches.delete(event.pointerId);
            if (touches.size < 2)
                pinch = null;
        }
        if (activePointer !== event.pointerId)
            return;
        if (mode === 'stroke')
            engine.endStroke();
        if (mode === 'tool') {
            const sample = sampleOf(event);
            toolInUse?.penUp?.(sample.x, sample.y, event);
        }
        finish();
    };
    const onCancel = (event) => {
        if (event.pointerType === 'touch') {
            touches.delete(event.pointerId);
            if (touches.size < 2)
                pinch = null;
        }
        if (activePointer !== event.pointerId)
            return;
        if (mode === 'stroke')
            engine.cancelStroke();
        if (mode === 'tool')
            toolInUse?.penCancel?.();
        finish();
    };
    const onLeave = () => {
        if (mode === 'none')
            engine.setHover(null);
    };
    const onWheel = (event) => {
        event.preventDefault();
        const rect = box();
        if (event.shiftKey) {
            engine.rotateBy(event.deltaY > 0 ? 15 : -15);
            return;
        }
        engine.zoomAt(event.deltaY > 0 ? 1 / 1.15 : 1.15, event.clientX - rect.left, event.clientY - rect.top);
    };
    const noMenu = (event) => event.preventDefault();
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onCancel);
    root.addEventListener('pointerleave', onLeave);
    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('contextmenu', noMenu);
    return () => {
        root.removeEventListener('pointerdown', onDown);
        root.removeEventListener('pointermove', onMove);
        root.removeEventListener('pointerup', onUp);
        root.removeEventListener('pointercancel', onCancel);
        root.removeEventListener('pointerleave', onLeave);
        root.removeEventListener('wheel', onWheel);
        root.removeEventListener('contextmenu', noMenu);
    };
}
/** Keys held right now that change what the pen does. */
exports.keys = { space: false };
