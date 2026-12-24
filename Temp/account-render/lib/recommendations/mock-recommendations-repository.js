"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMockRecommendationsRepository = createMockRecommendationsRepository;
const mock_wait_1 = require("../mock-wait");
const types_1 = require("./types");
/**
 * Recommendations in memory for the page load, for the mock accounts: no database, so no notifications and nothing kept.
 * It keeps the database's rules for sending, so the page behaves the same.
 */
function createMockRecommendationsRepository(whoAmI) {
    const held = new Map();
    let next = 1;
    const summary = (rec, me) => ({
        id: rec.id,
        sender: me === null ? null : rec.sender,
        senderName: me === null ? null : rec.senderName,
        title: rec.title,
        message: rec.message,
        isPublic: rec.isPublic,
        forumThreadId: rec.forumThreadId,
        createdAt: rec.createdAt,
        readAt: me === null ? null : (rec.read.get(me) ?? null),
        itemCount: rec.things.length,
        letter: rec.letter,
    });
    const readable = (rec, me) => rec.isPublic || (me !== null && (rec.sender === me || rec.to.has(me)));
    return {
        async list(tab) {
            await (0, mock_wait_1.mockWait)();
            const me = whoAmI()?.id ?? null;
            const all = [...held.values()].reverse();
            if (tab === 'public')
                return all.filter((rec) => rec.isPublic).map((rec) => summary(rec, me));
            if (me === null)
                return [];
            if (tab === 'for_me')
                return all.filter((rec) => rec.to.has(me)).map((rec) => summary(rec, me));
            return all.filter((rec) => rec.sender === me).map((rec) => summary(rec, me));
        },
        async items(id) {
            await (0, mock_wait_1.mockWait)();
            const rec = held.get(id);
            if (!rec || !readable(rec, whoAmI()?.id ?? null))
                return [];
            return rec.things.map((thing, position) => ({ ...thing, id: `${id}-${position}`, position }));
        },
        async players(ids) {
            const found = {};
            for (const id of ids) {
                const rec = held.get(id);
                if (rec && rec.plays.length > 0)
                    found[id] = [...rec.plays];
            }
            return found;
        },
        async send({ message, isPublic, things, to, letter }) {
            const me = whoAmI();
            if (me === null)
                throw new Error('SIGN IN TO RECOMMEND.');
            if (things.length < 1 || things.length > types_1.RECOMMENDATION_ITEMS_MAX)
                throw new Error('A RECOMMENDATION HOLDS 1 TO 50 THINGS.');
            if (message.trim().length > types_1.RECOMMENDATION_MESSAGE_MAX)
                throw new Error('THE MESSAGE IS TOO LONG.');
            const people = [...new Set(to)];
            if (!isPublic && people.length === 0)
                throw new Error('SEND IT TO SOMEONE, OR POST IT PUBLICLY.');
            if (people.length > types_1.RECOMMENDATION_PEOPLE_MAX)
                throw new Error('AT MOST 20 PEOPLE.');
            if (people.includes(me.id))
                throw new Error('NOT TO YOURSELF.');
            const id = `mock-rec-${next++}`;
            held.set(id, {
                id,
                sender: me.id,
                senderName: me.name,
                title: letter ? letter.name : (0, types_1.recommendationTitle)(message, things),
                message: message.trim(),
                isPublic,
                forumThreadId: null,
                createdAt: new Date().toISOString(),
                readAt: null,
                itemCount: things.length,
                letter: letter ?? null,
                to: new Set(people),
                read: new Map(),
                things: [...things],
                plays: [],
            });
            return id;
        },
        async attachThread(id, threadId) {
            const rec = held.get(id);
            if (rec && rec.sender === whoAmI()?.id && rec.isPublic)
                rec.forumThreadId = threadId;
        },
        async played(id) {
            const me = whoAmI()?.id ?? null;
            const rec = held.get(id);
            if (me && rec && readable(rec, me) && !rec.plays.includes(me))
                rec.plays.push(me);
        },
        async markRead(id, me) {
            const rec = held.get(id);
            if (rec && rec.to.has(me) && !rec.read.has(me))
                rec.read.set(me, new Date().toISOString());
        },
        async remove(id) {
            const rec = held.get(id);
            if (rec && rec.sender === whoAmI()?.id)
                held.delete(id);
        },
    };
}
