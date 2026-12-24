"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = IncomingMessageWindow;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const threads_1 = require("../lib/comms/threads");
const CommsThreadPanel_1 = __importDefault(require("./CommsThreadPanel"));
const PopoutWindow_1 = __importDefault(require("./PopoutWindow"));
const explain_1 = require("../lib/ui/explain");
/** How much of a long conversation the little window shows. */
const TAIL = 6;
/**
 * The notification pop-up: a contained, mini version of the comms page.
 *
 * It holds the same conversation panel the page draws - pointed at the newest
 * messages, with the box already focused - so a message that lands while the
 * board is open can be read and answered without navigating anywhere. Desktop
 * only: on a narrow screen the notifier sends the reader to /comms instead, where
 * the same conversation is the whole page.
 */
function IncomingMessageWindow({ thread, userId, otherId, nameById, onSend, onClose, }) {
    const isGroup = thread.kind === 'group';
    const sender = thread.messages[thread.messages.length - 1];
    // Named after whoever wrote: the other account in a direct conversation, and in a group
    // the member whose message this is - the group's own name is the line below the title.
    const name = isGroup
        ? sender === undefined
            ? 'A MEMBER'
            : (0, threads_1.resolveAuthor)(sender, nameById).displayName
        : (nameById.get(otherId ?? '') ?? otherId ?? 'AN ACCOUNT');
    const hidden = Math.max(0, thread.messages.length - TAIL);
    return ((0, jsx_runtime_1.jsxs)(PopoutWindow_1.default, { rememberAs: "MESSAGE", title: `MESSAGE :: ${name.toUpperCase()}`, onClose: onClose, maxWidth: "max-w-xl", actions: (0, jsx_runtime_1.jsx)(link_1.default, { href: "/comms", className: "key px-1 py-1", ...(0, explain_1.explain)('Goes to the COMMS page.', 'To see the whole conversation, not only its last few lines.'), children: "[ OPEN COMMS ]" }), children: [isGroup ? ((0, jsx_runtime_1.jsxs)("p", { className: "mb-2 text-label font-bold text-ink", children: ["IN ", (0, threads_1.threadLabel)(thread, userId, (id) => nameById.get(id) ?? id)] })) : null, hidden === 0 ? null : ((0, jsx_runtime_1.jsxs)("p", { className: "mb-2 text-label font-bold text-ink", children: ["+", hidden, " EARLIER"] })), (0, jsx_runtime_1.jsx)(CommsThreadPanel_1.default, { idPrefix: "comms-popup", thread: thread, userId: userId, otherId: otherId, nameById: nameById, onSend: onSend, limit: TAIL, autoFocus: true })] }));
}
