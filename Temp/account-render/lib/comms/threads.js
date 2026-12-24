"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PENDING_CHECK_MS = exports.COMMS_POLL_LIVE_MS = exports.COMMS_POLL_MS = void 0;
exports.threadIdFor = threadIdFor;
exports.groupThreadId = groupThreadId;
exports.newMessageId = newMessageId;
exports.isThreadId = isThreadId;
exports.threadLabel = threadLabel;
exports.otherParticipant = otherParticipant;
exports.lastMessage = lastMessage;
exports.unreadCount = unreadCount;
exports.sortThreadsNewestFirst = sortThreadsNewestFirst;
exports.threadsWithNewMessages = threadsWithNewMessages;
exports.isGroupOwner = isGroupOwner;
exports.openedThread = openedThread;
exports.nextGroupOwner = nextGroupOwner;
exports.threadWith = threadWith;
exports.resolveAuthor = resolveAuthor;
exports.participantFromThread = participantFromThread;
exports.validateMessage = validateMessage;
const types_1 = require("./types");
/**
 * Conversation rules, as data.
 *
 * The thread id is derived from the pair of accounts rather than handed out by
 * the store, so both sides compute the same id with no lookup and "message this
 * account" can never open a second conversation by accident.
 */
/**
 * How often an open page asks the store for the conversations again.
 *
 * Realtime is the fast path, not the only one: a socket can be blocked by a network, and
 * a table that is missing from the `supabase_realtime` publication makes a channel quiet
 * without failing (see `openChannel` in ./supabase-comms-repository.ts). A timed read is
 * what makes a message arrive anyway - a few seconds later, and no less real - and it is
 * the same read the channel and every write already make.
 */
exports.COMMS_POLL_MS = 15 * 1000;
/**
 * The timed read while the realtime channel is joined (PERF): every message already arrives through the channel then, and
 * the 15-second read of the whole inbox was 45,000 reads of the database for nothing. Still there, as a backstop.
 */
exports.COMMS_POLL_LIVE_MS = 60 * 1000;
function threadIdFor(a, b) {
    const [low, high] = a <= b ? [a, b] : [b, a];
    return `dm:${low}|${high}`;
}
/**
 * A group's id.
 *
 * A dm's id can be derived from its pair, which is what makes opening one a lookup;
 * a group has no pair to derive anything from, so its id is minted once, when it is
 * created, and stored on the row. The `grp:` prefix is what tells the two apart
 * without reading the row.
 */
function groupThreadId() {
    const uuid = globalThis.crypto?.randomUUID?.();
    return `grp:${uuid ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`}`;
}
/**
 * A message's id, made in the sender's browser (R1130-52), so the line drawn at once and the row that
 * comes back are known to be one message. A uuid, as the column is. Where `randomUUID` is missing (a
 * page not served over https), the same shape from random bytes.
 */
function newMessageId() {
    const made = globalThis.crypto?.randomUUID?.();
    if (made !== undefined)
        return made;
    const bytes = new Uint8Array(16);
    if (globalThis.crypto?.getRandomValues !== undefined)
        globalThis.crypto.getRandomValues(bytes);
    else
        for (let index = 0; index < 16; index += 1)
            bytes[index] = Math.floor(Math.random() * 256);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
/** How long a sent line may wait for its copy to come back before one more read decides (R1130-52). */
exports.PENDING_CHECK_MS = 15 * 1000;
function isThreadId(value) {
    return (value.startsWith('dm:') && value.includes('|')) || value.startsWith('grp:');
}
/**
 * What a conversation is called in a list.
 *
 * A dm is named after the other account. A group is named after itself, with its
 * head count, because how many people are in the room is worth knowing at a glance -
 * the member list itself is one click away on the thread.
 */
function threadLabel(thread, viewerId, nameFor) {
    if (thread.kind === 'group') {
        const name = thread.name.trim();
        return `${name.length === 0 ? 'GROUP' : name.toUpperCase()} [ ${thread.participants.length} ]`;
    }
    return nameFor(otherParticipant(thread, viewerId));
}
/** The account on the other side of a conversation. */
function otherParticipant(thread, userId) {
    return thread.participants.find((id) => id !== userId) ?? userId;
}
function lastMessage(thread) {
    return thread.messages[thread.messages.length - 1];
}
/**
 * How many messages that account has not seen.
 *
 * Only messages from the other side count: your own writing is never "unread",
 * even before you have reloaded the page.
 */
function unreadCount(thread, userId) {
    const since = thread.readAt[userId];
    const sinceTime = since === undefined ? Number.NEGATIVE_INFINITY : Date.parse(since);
    return thread.messages.filter((message) => message.authorId !== userId && (Number.isNaN(sinceTime) || Date.parse(message.createdAt) > sinceTime)).length;
}
/** Conversations with the liveliest first, so the list reads like a chat client. */
function sortThreadsNewestFirst(threads) {
    return [...threads].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}
/**
 * The conversations holding a message that account has not been told about yet.
 *
 * This is the rule behind the notification: it is pure so the pop-up's behaviour
 * can be reasoned about on its own, and it never counts a message the account
 * wrote itself - sending is not receiving.
 */
function threadsWithNewMessages(threads, userId, known) {
    return sortThreadsNewestFirst(threads.filter((thread) => thread.messages.some((message) => message.authorId !== userId && !known.has(message.id))));
}
/**
 * Who owns a group, and what the screen may offer them.
 *
 * A conversation's owner is the account that opened it (`ownerId`). It is the owner's group to
 * name, to hand on, and to take members out of; everybody in it may leave, and an owner who
 * leaves passes it to the next member rather than leaving a group with nobody in charge.
 *
 * These are the *rules the screens read* - what to draw, and what to say when a control is not
 * the caller's to press. The database enforces the same rules where it matters, because a rule
 * that lives only in a component is a rule that anybody with the API key can ignore
 * (`supabase/migrations/20260922000016_group_ownership.sql`).
 */
function isGroupOwner(thread, userId) {
    return userId !== null && thread.kind === 'group' && thread.ownerId === userId;
}
/** True when this account opened the conversation (either kind), which is who may add themselves to it. */
function openedThread(thread, userId) {
    return userId !== null && thread.ownerId === userId;
}
/**
 * Who the group belongs to once its owner leaves.
 *
 * The next account in the store's own membership order: `comms_members` is ordered by when
 * each member joined, which is the fair reading of "longest in the group", and the mock keeps
 * its members in a stable sorted order. Null when nobody is left, which is when the group
 * itself goes.
 */
function nextGroupOwner(participants, leaverId) {
    return participants.find((id) => id !== leaverId) ?? null;
}
function threadWith(threads, userId, otherId) {
    const wanted = threadIdFor(userId, otherId);
    return threads.find((thread) => thread.id === wanted);
}
/** The name a message is signed with: the live account name when it is known. */
function resolveAuthor(message, nameById) {
    const live = nameById.get(message.authorId);
    return { id: message.authorId, displayName: live !== undefined && live.length > 0 ? live : message.authorName };
}
/** One row of the conversation list. */
function participantFromThread(thread, userId, nameById) {
    const otherId = otherParticipant(thread, userId);
    const newest = lastMessage(thread);
    return {
        userId: otherId,
        displayName: nameById.get(otherId) ?? newest?.authorName ?? otherId,
        updatedAt: thread.updatedAt,
        preview: newest === undefined ? 'NO MESSAGES YET' : newest.body.replace(/\s+/g, ' ').slice(0, 60),
        unread: unreadCount(thread, userId),
    };
}
function validateMessage(body) {
    const trimmed = body.trim();
    if (trimmed.length === 0)
        return 'THE MESSAGE IS EMPTY.';
    if (trimmed.length > types_1.MAX_MESSAGE_LENGTH)
        return `A MESSAGE MUST BE ${types_1.MAX_MESSAGE_LENGTH} CHARACTERS OR FEWER.`;
    return undefined;
}
