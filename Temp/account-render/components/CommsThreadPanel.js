"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CommsThreadPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const ascii_emoticons_1 = require("../lib/comms/ascii-emoticons");
const threads_1 = require("../lib/comms/threads");
const types_1 = require("../lib/comms/types");
const arcade_window_1 = require("../lib/games/arcade-window");
const events_1 = require("../lib/games/events");
const AsciiEmoticonPicker_1 = __importDefault(require("./AsciiEmoticonPicker"));
const CommsProvider_1 = require("./CommsProvider");
const ProfileName_1 = __importDefault(require("./ProfileName"));
const TimeStamp_1 = __importDefault(require("./TimeStamp"));
const ModerationKeys_1 = require("./ModerationKeys");
const SeeKey_1 = require("./SeeKey");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
/**
 * One conversation: the messages, and the box to answer in.
 *
 * Shared by the comms page and the notification pop-up, which is what makes the
 * pop-up a mini version of the page rather than a second implementation of it:
 * both draw the same list and send through the same call.
 */
function CommsThreadPanel({ thread, userId, otherId, nameById, onSend, limit, autoFocus = false, idPrefix, }) {
    const [body, setBodyState] = (0, react_1.useState)('');
    // The box's words as of this very moment: Enter reads and empties this in the same tick as the send,
    // so a second Enter before the screen has caught up finds nothing to send (R1130-52).
    const bodyRef = (0, react_1.useRef)('');
    const setBody = (value) => {
        bodyRef.current = value;
        setBodyState(value);
    };
    const { pending, retryPending, removePending } = (0, CommsProvider_1.useComms)();
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)(null);
    const boxRef = (0, react_1.useRef)(null);
    const listRef = (0, react_1.useRef)(null);
    const shown = limit === undefined ? thread.messages : thread.messages.slice(-limit);
    // This conversation's lines on their way, after its own (a line drops out as its message arrives).
    const waiting = pending.filter((line) => line.threadId === thread.id && !thread.messages.some((message) => message.id === line.id));
    const isGroup = thread.kind === 'group';
    // A direct conversation has one other side; a group is answered as a whole. Who it is with is
    // the title line's business (the page's `COMMS :: name`, the pop-up's `NEW MESSAGE FROM`), so the
    // panel only says it inside the box, as the field's placeholder and its name for a screen reader.
    const peerId = otherId ?? (isGroup ? '' : (0, threads_1.otherParticipant)(thread, userId));
    const peerName = nameById.get(peerId) ?? peerId;
    const length = body.trim().length;
    // The count is only worth reading near the limit: the last tenth before it.
    const nearLimit = length >= types_1.MAX_MESSAGE_LENGTH * 0.9;
    // Keep the newest message in view as the conversation grows.
    (0, react_1.useEffect)(() => {
        const list = listRef.current;
        if (list === null)
            return;
        list.scrollTop = list.scrollHeight;
    }, [shown.length, waiting.length]);
    (0, react_1.useEffect)(() => {
        if (autoFocus)
            boxRef.current?.focus();
    }, [autoFocus]);
    async function handleSend(fromEnter = false) {
        const text = bodyRef.current;
        // Enter on an empty box (the second of two fast presses) does nothing; the button still says why.
        if (fromEnter && text.trim().length === 0)
            return;
        const problem = (0, threads_1.validateMessage)(text);
        if (problem !== undefined) {
            setError(problem);
            return;
        }
        // Emptied before the send starts, in the same tick: the line is drawn by the store's side at once.
        setBody('');
        setBusy(true);
        setError(null);
        try {
            await onSend(text.trim());
        }
        catch (caught) {
            // Not sent (the very first message to somebody, which still waits): the words come back, unless
            // something new has been typed since.
            if (bodyRef.current.length === 0)
                setBody(text);
            setError(caught instanceof Error ? caught.message : 'UNKNOWN ERROR');
        }
        finally {
            setBusy(false);
        }
    }
    /**
     * Drop an emoticon in at the caret.
     *
     * The textarea is the only place that knows where the caret is, so this reads it
     * there, writes the whole value back through state, and then puts the caret after
     * what arrived - which is what makes picking two faces in a row feel like typing.
     */
    function insertEmoticon(text) {
        const box = boxRef.current;
        if (box === null) {
            setBody(`${bodyRef.current}${text}`);
            return;
        }
        const start = box.selectionStart ?? box.value.length;
        const end = box.selectionEnd ?? start;
        const next = (0, ascii_emoticons_1.insertAtCaret)(box.value, start, end, text);
        setBody(next.value);
        requestAnimationFrame(() => {
            box.focus();
            box.setSelectionRange(next.caret, next.caret);
        });
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex min-h-0 flex-1 flex-col", children: [(0, jsx_runtime_1.jsxs)("ul", { ref: listRef, className: "min-h-32 flex-1 space-y-2 overflow-y-auto p-2", children: [shown.length === 0 && waiting.length === 0 ? ((0, jsx_runtime_1.jsx)("li", { className: "text-label font-bold text-ink", children: "NO MESSAGES YET." })) : (shown.map((message) => ((0, jsx_runtime_1.jsxs)("li", { className: `rounded-none border p-2 ${message.event === undefined ? 'border-ink bg-ice-pale' : 'border-ink bg-sun-pale'}`, children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center justify-between gap-2 text-label font-bold", children: [(0, jsx_runtime_1.jsxs)("span", { className: "inline-flex items-center gap-1", children: [(0, jsx_runtime_1.jsx)(ProfileName_1.default, { author: (0, threads_1.resolveAuthor)(message, nameById) }), message.authorId === userId ? (0, jsx_runtime_1.jsx)("span", { className: "text-ink", children: "[ YOU ]" }) : null] }), (0, jsx_runtime_1.jsxs)("span", { className: "inline-flex items-center gap-1", children: [(0, jsx_runtime_1.jsx)(TimeStamp_1.default, { at: message.createdAt }), message.event === undefined ? ((0, jsx_runtime_1.jsx)(ModerationKeys_1.ReportKey, { target: { accountId: message.authorId, name: (0, threads_1.resolveAuthor)(message, nameById).displayName, context: { kind: 'message', id: message.id, text: message.body, private: true } }, label: "\u2691" })) : null] })] }), message.event === undefined ? ((0, jsx_runtime_1.jsxs)("p", { className: "mt-1 whitespace-pre-line text-prose leading-normal wrap-anywhere text-ink", children: [message.body, (0, jsx_runtime_1.jsx)(SeeKey_1.SeeKeysIn, { text: message.body })] })) : ((0, jsx_runtime_1.jsxs)("p", { className: "mt-1 flex flex-wrap items-center gap-2 text-key font-bold text-ink", children: [(0, jsx_runtime_1.jsxs)("span", { className: `rounded-none border border-ink px-1 ${message.event.kind === 'invite' ? 'bg-ena text-ink-bar' : 'bg-paper text-ink'}`, children: [events_1.EVENT_LABELS[message.event.kind], " ", (0, events_1.gameTitle)(message.event.gameId)] }), message.event.kind === 'invite' ? ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => (0, arcade_window_1.openArcade)({ kind: 'invite', inviteId: message.event.inviteId }), title: "Open in the arcade", className: controls_1.PLATE, ...(0, explain_1.explain)('Opens this game invitation in the arcade.', 'To accept or decline it there. Opening it answers nothing.'), children: "[ OPEN ]" })) : null] }))] }, message.id)))), waiting.map((line) => ((0, jsx_runtime_1.jsxs)("li", { "data-pending-line": line.state, "data-message-id": line.id, 
                        // On its way: a dashed edge on paper (not faded text, which would fall under the 4.5:1 contrast rule).
                        className: `rounded-none border p-2 ${line.state === 'sending' ? 'border-dashed border-ink bg-paper' : 'border-ink bg-bubble-pale'}`, children: [(0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center justify-between gap-2 text-label font-bold", children: [(0, jsx_runtime_1.jsxs)("span", { className: "inline-flex items-center gap-1", children: [(0, jsx_runtime_1.jsx)(ProfileName_1.default, { author: { id: line.authorId, displayName: nameById.get(line.authorId) ?? line.authorName } }), (0, jsx_runtime_1.jsx)("span", { className: "text-ink", children: "[ YOU ]" })] }), (0, jsx_runtime_1.jsx)("span", { className: "text-ink", children: line.state === 'sending' ? 'SENDING...' : 'NOT SENT' })] }), (0, jsx_runtime_1.jsx)("p", { className: "mt-1 whitespace-pre-line text-prose leading-normal wrap-anywhere text-ink", children: line.body }), line.state === 'failed' ? ((0, jsx_runtime_1.jsxs)("div", { className: "mt-1 flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => retryPending(line.id), className: controls_1.PLATE, ...(0, explain_1.explain)('Sends this message again.', 'It did not reach the other side the first time.'), children: "[ TRY AGAIN ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => removePending(line.id), className: controls_1.PLATE, ...(0, explain_1.explain)('Takes this unsent message away.', 'Nothing was sent, so nobody else saw it.'), children: "[ REMOVE ]" })] })) : null] }, line.id)))] }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-2 p-2", children: [(0, jsx_runtime_1.jsx)("textarea", { id: `${idPrefix}-body`, ref: boxRef, rows: 2, value: body, onChange: (event) => setBody(event.target.value), onKeyDown: (event) => {
                            // Slack habit: Enter sends, Shift+Enter starts a new line.
                            if (event.key === 'Enter' && !event.shiftKey) {
                                event.preventDefault();
                                void handleSend(true);
                            }
                        }, placeholder: isGroup ? 'Message the group...' : `Message ${peerName}...`, "aria-label": isGroup ? 'Message to the group' : `Message to ${peerName}`, title: "ENTER SENDS :: SHIFT+ENTER STARTS A NEW LINE", className: "mt-1 w-full frame bg-paper p-2 font-mono text-prose text-ink outline-none focus:bg-sun-pale focus:outline-2 focus:outline-offset-1 focus:outline-dotted focus:outline-focus-ring max-sm:p-3" }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-2 flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void handleSend(), disabled: busy, className: controls_1.PLATE_MAIN, ...(0, explain_1.explain)('Sends what you have typed to this conversation.', 'Enter does the same; Shift and Enter start a new line.', explain_1.NOTE.others), children: busy ? '[ SENDING... ]' : '[ SEND ]' }), (0, jsx_runtime_1.jsx)(AsciiEmoticonPicker_1.default, { onPick: insertEmoticon, disabled: busy }), nearLimit ? ((0, jsx_runtime_1.jsxs)("span", { className: "text-label text-ink", children: [length, " / ", types_1.MAX_MESSAGE_LENGTH] })) : null, error === null ? null : (0, jsx_runtime_1.jsx)("p", { className: "w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar", children: error })] })] })] }));
}
