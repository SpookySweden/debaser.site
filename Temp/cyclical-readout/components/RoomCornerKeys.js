'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = RoomCornerKeys;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const room_frame_1 = require("../lib/watch/room-frame");
/**
 * The visualiser and canvas keys in the picture's top corner (Luke, 2026-11-17: "ensure that they are not intrusive on the
 * screen and dissapear after not hovering on the player for 5 minutes"). They show while the pointer is over the picture
 * (a touch counts) and go once it hasn't been for `ROOM_CORNER_KEYS_AWAKE_MS`; both at once, with no fade (docs/design.md,
 * "Feel"). Gone, they keep their place, so the pointer coming back over the picture shows them where they were, and a key
 * reached by the keyboard shows them both (`:focus-visible`, never `:focus-within`). No black bar behind them (Luke,
 * 2026-11-17: "vis and canvas buttons need the black bar behind them gone"), as before ROOMPOLISH: each key is its own plate.
 * In a fullscreen room the pointer is always over the picture, so there they also go with the pointer at rest, after 3 s
 * (Luke, 2026-12-23; `ROOM_TOP_KEYS_ASLEEP`).
 */
function RoomCornerKeys({ box, children }) {
    const [awake, setAwake] = (0, react_1.useState)(true);
    const lastSeen = (0, react_1.useRef)(0);
    (0, react_1.useEffect)(() => {
        const element = box.current;
        if (element === null)
            return;
        let timer = 0;
        // One timer at a time, set again for whatever is left when it fires: a moving pointer only writes down when it was seen.
        const check = () => {
            // A pointer resting over the picture is still hovering, an embedded player's too: its frame takes the pointer's moves
            // for itself, but the browser still counts the frame, and so this box, as under the pointer.
            if (element.matches(':hover'))
                lastSeen.current = Date.now();
            const left = lastSeen.current + room_frame_1.ROOM_CORNER_KEYS_AWAKE_MS - Date.now();
            if (left > 0) {
                timer = window.setTimeout(check, left);
                return;
            }
            timer = 0;
            setAwake(false);
        };
        const seen = () => {
            lastSeen.current = Date.now();
            setAwake(true);
            if (timer === 0)
                timer = window.setTimeout(check, room_frame_1.ROOM_CORNER_KEYS_AWAKE_MS);
        };
        // The room opening counts as the pointer having been here.
        seen();
        for (const type of ['pointerenter', 'pointermove', 'pointerdown'])
            element.addEventListener(type, seen, { passive: true });
        return () => {
            window.clearTimeout(timer);
            for (const type of ['pointerenter', 'pointermove', 'pointerdown'])
                element.removeEventListener(type, seen);
        };
    }, [box]);
    return ((0, jsx_runtime_1.jsx)("div", { 
        // Gone, they take no press either: a touch on the corner shows them first, and the next one presses.
        className: `absolute right-1 top-1 z-30 flex gap-1 ${awake ? '' : 'pointer-events-none opacity-0 has-[:focus-visible]:pointer-events-auto has-[:focus-visible]:opacity-100'} ${room_frame_1.ROOM_TOP_KEYS_ASLEEP}`, "data-room-corner-keys": awake ? 'shown' : 'hidden', "data-room-top-keys": "", children: children }));
}
