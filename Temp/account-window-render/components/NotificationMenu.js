'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = NotificationMenu;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const react_1 = require("react");
const desk_window_1 = require("../lib/desk/desk-window");
const arcade_window_1 = require("../lib/games/arcade-window");
const feed_1 = require("../lib/notifications/feed");
const links_1 = require("../lib/notifications/links");
const use_music_room_1 = require("../lib/watch/use-music-room");
const NotificationsProvider_1 = require("./NotificationsProvider");
const ProfileName_1 = __importDefault(require("./ProfileName"));
const TimeStamp_1 = __importDefault(require("./TimeStamp"));
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
/**
 * What kind of news a row is, as the badge this site already uses for that: navy for a tag and
 * maroon for a reply, the same two colours the board's own plates wear (`♪ MP3` is navy, `PINNED`
 * is maroon). An invitation takes the third colour Win95 gave a "go" - the dark green - because a
 * row you can act on in one press should not look like the two you can only read.
 *
 * None of the three moves with the theme, so the letters are the bar ink: `text-paper` turned
 * Nigrosine in the dark theme, 1.91:1 on navy and 1.18:1 on the Black invite badge.
 */
const KIND_BADGE = {
    tag: 'bg-ena',
    reply: 'bg-bubble-pale',
    invite: 'bg-ena-deep',
    recommend: 'bg-ena',
    // SPEC-notifications.md: the same three colours, so no new pair to prove readable.
    letter: 'bg-ena',
    live: 'bg-bubble-pale',
    comic: 'bg-ena-deep',
    comic_reply: 'bg-bubble-pale',
    report: 'bg-bubble-pale',
};
/** The three letters on that badge. */
const KIND_TAG = {
    tag: 'TAG',
    reply: 'REPLY',
    invite: 'GAME',
    recommend: 'REC',
    letter: 'LETTER',
    live: 'LIVE',
    comic: 'COMIC',
    comic_reply: 'REPLY',
    report: 'REPORT',
};
/** A group heading inside the list: the flat grey bar a Win95 list view headed a section with. */
const GROUP_HEAD = 'border-y border-ink bg-bubble-pale px-1 py-0.5 text-label font-bold text-ink-bar';
/**
 * One line of the feed.
 *
 * Everything it says comes off the row: who did it, what they did, which post, and a snippet of
 * the words. Nothing is looked up and nothing is guessed, so a notification cannot describe
 * something other than what happened.
 *
 * It is laid out as a list row rather than a paragraph - marker, kind, who, when, then the words
 * and the post - because that is what a feed of twelve of them has to be read as: down the left
 * edge the two things that differ between rows (is it new, is it a tag or a reply), down the right
 * the sentence. The tagger's name carries the presence lamp every other name in the app carries,
 * so a row can say that the account behind it is around.
 *
 * Opening one is what marks it read - a notification you have acted on is a notification you have
 * seen - and it takes the reader to the post itself, via the same `#thread-<id>` anchor the
 * board's own links use.
 */
function NotificationRow({ item, liveRooms, onOpen, onDismiss, }) {
    const unread = item.readAt === null;
    // A row written before the arcade exists has no `inviteId` at all, so absence means "no game".
    const inviteId = item.inviteId ?? null;
    const isInvite = item.kind === 'invite' && inviteId !== null;
    // Where the row goes, asked of the one place every screen asks (`notificationHref`): an invitation is the arcade's
    // own address, a letter or recommendation opens on RECOMMENDED, a live room or comic page the address the database
    // filed, anything else the post itself.
    const target = (0, links_1.notificationHref)(item);
    const label = item.kind === 'live' && item.roomId && liveRooms !== null
        ? liveRooms.has(item.roomId)
            ? 'IS LIVE'
            : 'WAS LIVE'
        : (0, feed_1.notificationLabel)(item.kind);
    // A live room or a comic alert carries no words of anybody's: no quoted line for them.
    const quiet = (item.kind === 'live' || item.kind === 'comic') && item.body.length === 0;
    const body = ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("span", { className: "flex flex-wrap items-center gap-x-1", children: [(0, jsx_runtime_1.jsx)("span", { ...(unread ? { 'aria-label': 'Unread', title: 'Unread' } : { 'aria-hidden': true }), className: `inline-block h-2 w-2 shrink-0 border ${unread ? 'border-ink-plate bg-ena' : 'border-ink bg-sun-pale'}` }), (0, jsx_runtime_1.jsx)("span", { className: `shrink-0 px-1 text-label leading-readout text-ink-bar ${KIND_BADGE[item.kind]}`, title: (0, feed_1.notificationLabel)(item.kind), children: KIND_TAG[item.kind] }), item.kind === 'comic' ? null : (0, jsx_runtime_1.jsx)(ProfileName_1.default, { author: { id: item.actorId, displayName: item.actorName } }), (0, jsx_runtime_1.jsx)("span", { className: unread ? 'text-ink' : 'text-ink', children: label }), (0, jsx_runtime_1.jsx)("span", { className: "ml-auto shrink-0 font-normal text-ink", children: (0, jsx_runtime_1.jsx)(TimeStamp_1.default, { at: item.createdAt }) })] }), quiet ? null : ((0, jsx_runtime_1.jsx)("span", { className: `mt-1 block truncate ${unread ? 'text-ink' : 'font-normal text-ink'}`, children: item.body.length === 0 ? '...' : `"${item.body}"` })), (0, jsx_runtime_1.jsxs)("span", { className: "mt-0.5 flex items-center gap-2 font-normal text-ink", children: [(0, jsx_runtime_1.jsxs)("span", { className: "truncate", children: [`${(0, feed_1.notificationPlaceWord)(item.kind)}: `, item.threadTitle.length === 0
                                ? item.kind === 'invite'
                                    ? 'A GAME'
                                    : item.kind === 'live'
                                        ? 'THEIR ROOM'
                                        : item.kind === 'letter'
                                            ? 'A LETTER'
                                            : 'A POST'
                                : item.threadTitle] }), isInvite ? ((0, jsx_runtime_1.jsx)("span", { className: "ml-auto shrink-0 key px-0.5 py-0.5 text-label font-bold", children: "[ SEE INVITE ]" })) : null] })] }));
    const className = `block w-full rounded-none border p-1 text-left text-label font-bold ${unread
        ? 'border-ink bg-paper text-ink'
        : 'border-ink bg-bubble-pale text-ink-bar [--key-ink:var(--color-ink-bar)] [--key-hover-ink:var(--color-bubble-pale)] [--key-quiet-ink:var(--color-ink-bar)] hover:text-ink hover:[--key-ink:var(--color-accent-ink)]'} hover:bg-ice-pale max-sm:min-h-tap`;
    // EXPLAIN (Luke, 2026-11-27): what pressing a notification does.
    const explainWords = isInvite
        ? (0, explain_1.explain)('Opens the ARCADE on this game invitation, to accept or decline it there.', 'Nothing is answered by opening it. The notification then counts as read.')
        : (0, explain_1.explain)(target === null ? 'Marks this notification read.' : 'Goes to what this notification is about, and marks it read.', 'Who did it, what kind it is, when, and the words they wrote. A filled square means you have not opened it yet.');
    if (target === null) {
        return ((0, jsx_runtime_1.jsx)("li", { children: (0, jsx_runtime_1.jsx)("button", { type: "button", ...explainWords, className: `${className} cursor-pointer`, onClick: () => {
                    onOpen(item);
                    onDismiss();
                }, children: body }) }));
    }
    return ((0, jsx_runtime_1.jsx)("li", { children: (0, jsx_runtime_1.jsx)(link_1.default, { href: target, ...explainWords, className: `${className} cursor-pointer`, onClick: (event) => {
                // An invitation opens the arcade *here*, over whatever is being read: walking the reader to
                // `/forum` would cost them their place to answer a knock. The address stays on the row, so
                // a middle click, a copy or a reload still means exactly what it says.
                if (isInvite && inviteId !== null) {
                    event.preventDefault();
                    (0, arcade_window_1.openArcade)({ kind: 'invite', inviteId });
                }
                onOpen(item);
                onDismiss();
            }, children: body }) }));
}
/** One group of rows under its own heading. */
function NotificationGroup({ label, items, liveRooms, onOpen, onClose, }) {
    if (items.length === 0)
        return null;
    return ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsxs)("p", { className: GROUP_HEAD, children: [label, " :: ", items.length] }), (0, jsx_runtime_1.jsx)("ul", { className: "space-y-1 p-1", children: items.map((item) => ((0, jsx_runtime_1.jsx)(NotificationRow, { item: item, liveRooms: liveRooms, onOpen: onOpen, onDismiss: onClose }, item.id))) })] }));
}
/**
 * The notification menu: recent tags and replies, newest first, together.
 *
 * It is one list rather than two because recency is the only order that matters here - what is
 * waiting for an answer is at the top whichever kind it is. Unread rows carry the filled square
 * and the white row; read ones go flat and grey, so what is new is legible at a glance without
 * a separate counter to reconcile.
 *
 * Drawn as a panel and as a phone window over the same code: the bell in the side panel opens it
 * in place, and the profile button on a phone opens it in a pop-up.
 */
function NotificationMenu({ onClose, chrome = true }) {
    const notifications = (0, NotificationsProvider_1.useNotifications)();
    const { userId, items, error, ready, markRead, markAllRead, retry } = notifications;
    const unread = (0, feed_1.unreadNotificationCount)(items);
    // What is waiting, then what has been seen: the two groups the list is drawn in.
    const { fresh, earlier } = (0, feed_1.splitNotifications)(items);
    const open = (opened) => {
        void markRead(opened.id);
    };
    // The rooms on now, read while the menu is open, so a picked person's line says IS LIVE or WAS LIVE.
    const { rooms } = (0, use_music_room_1.useLiveRooms)();
    const liveRooms = (0, react_1.useMemo)(() => (rooms === null ? null : new Set(rooms.map(({ room }) => room.id))), [rooms]);
    return ((0, jsx_runtime_1.jsxs)("div", { className: chrome ? 'w-full frame bg-sun-pale' : 'w-full', children: [!chrome ? null : ((0, jsx_runtime_1.jsxs)("div", { className: controls_1.TITLE_BAR, children: [(0, jsx_runtime_1.jsx)("span", { children: "NOTIFICATIONS" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: onClose, "aria-label": "Close the notifications", title: "Close", className: controls_1.TITLE_BAR_BUTTON, ...(0, explain_1.explain)('Closes the notifications list.', 'Nothing is marked read by closing; the bell keeps its count.'), children: "[ \u00D7 ]" })] })), userId === null ? ((0, jsx_runtime_1.jsxs)("p", { className: "p-2 text-label font-bold text-ink", children: [(0, jsx_runtime_1.jsx)(link_1.default, { href: "/account", onClick: onClose, className: controls_1.PLATE_LINK, ...(0, explain_1.explain)('Goes to the ACCOUNT page to log in or make an account.', 'Notifications are for an account: replies to your posts, tags, letters and invitations.'), children: "[ LOG IN ]" }), ' ', "TO GET NOTIFICATIONS"] })) : !ready ? ((0, jsx_runtime_1.jsx)("p", { className: "p-2 text-label font-bold text-ink", children: "READING THE NOTIFICATIONS..." })) : error !== null ? ((0, jsx_runtime_1.jsxs)("div", { className: "p-2 text-label font-bold text-ink", children: [(0, jsx_runtime_1.jsxs)("p", { className: "w-fit bg-bubble-pale px-1 text-ink-bar", children: ["FEED OFFLINE :: ", error] }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: retry, className: "mt-1 cursor-pointer key px-1 py-1 text-label font-bold", ...(0, explain_1.explain)('Asks for your notifications again.', 'They could not be read just now, often because the connection dropped for a moment.'), children: "[ RETRY ]" })] })) : items.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "p-2 text-label font-bold text-ink", children: "NOTHING YET." })) : (
            // One scrolling pane for both groups, so the headings stay with their rows.
            (0, jsx_runtime_1.jsxs)("div", { className: "max-h-64 overflow-y-auto", children: [(0, jsx_runtime_1.jsx)(NotificationGroup, { label: "[ NEW ]", items: fresh, liveRooms: liveRooms, onOpen: open, onClose: onClose }), (0, jsx_runtime_1.jsx)(NotificationGroup, { label: "[ EARLIER ]", items: earlier, liveRooms: liveRooms, onOpen: open, onClose: onClose })] })), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2 border-t border-ink p-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", disabled: unread === 0, onClick: () => {
                            void markAllRead();
                        }, className: "cursor-pointer key px-1 py-1 text-label font-bold disabled:cursor-not-allowed", ...(0, explain_1.explain)('Marks every notification read at once, without opening them.', 'Clears the bell\'s NEW count. They all stay in the list under EARLIER.', "CAN'T BE UNDONE: THEY CAN'T BE MADE UNREAD AGAIN."), children: "[ MARK ALL READ ]" }), (0, jsx_runtime_1.jsx)(link_1.default, { href: "/forum", onClick: onClose, className: "cursor-pointer key px-1 py-1 text-label font-bold", ...(0, explain_1.explain)('Goes to the FORUM board.', 'Where the posts and replies these notifications point at live.'), children: "[ BOARD ]" }), userId === null ? null : ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => {
                            (0, desk_window_1.openDesk)();
                            onClose();
                        }, className: "cursor-pointer key px-1 py-1 text-label font-bold", "data-bell-desk": true, ...(0, explain_1.explain)('Opens YOUR DESK: what is waiting for you, gathered in one window.', 'Continue reading, replies to you, who is live now, news from people you talk to, and what is waiting for you.'), children: "[ \u25AD DESK ]" }))] })] }));
}
