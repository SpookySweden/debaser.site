"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSupabaseRecommendationsRepository = createSupabaseRecommendationsRepository;
const types_1 = require("./types");
/** The database's own refusals that are worded for a reader (the send's checks); anything else gets the site's words. */
const READABLE_REFUSALS = [
    'sign in to recommend',
    'a recommendation holds 1 to 50 things',
    'the message is too long',
    'send it to someone, or post it publicly',
    'at most 20 people',
    'not to yourself',
    'someone in that list is not on the site',
    'that is 50 recommendations today, the most there is room for',
];
/**
 * The recommendations tables, through their functions: `recommendations_list` (names only for signed-in people),
 * `recommendation_send` (the one locked send), `recommendation_played`, `recommendation_attach_thread`. Row Level Security
 * decides who reads what; nothing here filters for safety.
 */
function createSupabaseRecommendationsRepository(client) {
    return {
        async list(tab) {
            const { data, error } = await client.rpc('recommendations_list', { p_tab: tab, p_limit: types_1.LIST_LIMIT });
            if (error)
                throw new Error('The recommendations could not be read.');
            return (data ?? []).map((row) => ({
                id: row.id,
                sender: row.sender,
                senderName: row.sender_name,
                title: row.title,
                message: row.message,
                isPublic: row.is_public,
                forumThreadId: row.forum_thread_id,
                createdAt: row.created_at,
                readAt: row.read_at,
                itemCount: row.item_count,
                letter: (0, types_1.letterFrom)(row.letter),
            }));
        },
        async items(id) {
            const { data, error } = await client
                .from('recommendation_items')
                .select('id, position, kind, ref, title, picture')
                .eq('recommendation_id', id)
                .order('position', { ascending: true })
                .limit(types_1.RECOMMENDATION_ITEMS_MAX);
            if (error)
                throw new Error('That recommendation could not be read.');
            return (data ?? []).map((row) => ({ id: row.id, position: row.position, kind: row.kind, ref: row.ref, title: row.title, picture: row.picture ?? undefined }));
        },
        async players(ids) {
            var _a;
            const found = {};
            if (ids.length === 0)
                return found;
            // Signed out, the table refuses the read: it is not asked (R1130-48).
            const { data: who } = await client.auth.getSession();
            if (who.session === null)
                return found;
            const { data, error } = await client
                .from('recommendation_plays')
                .select('recommendation_id, person, played_at')
                .in('recommendation_id', [...ids])
                .order('played_at', { ascending: true })
                .limit(2000);
            if (error)
                return found;
            for (const row of (data ?? [])) {
                (found[_a = row.recommendation_id] ?? (found[_a] = [])).push(row.person);
            }
            return found;
        },
        async send({ message, isPublic, things, to, letter }) {
            const { data, error } = await client.rpc('recommendation_send', {
                p_message: message,
                p_public: isPublic,
                p_items: things.map((thing) => ({ kind: thing.kind, ref: thing.ref, title: thing.title, picture: thing.picture ?? '' })),
                p_to: [...to],
                p_letter: letter ?? null,
            });
            if (error) {
                const said = READABLE_REFUSALS.find((words) => error.message.includes(words));
                throw new Error(said ? said.toUpperCase() + '.' : 'The recommendation could not be sent.');
            }
            return data;
        },
        async attachThread(id, threadId) {
            const { error } = await client.rpc('recommendation_attach_thread', { p_rec: id, p_thread: threadId });
            if (error)
                throw new Error('The forum thread could not be linked.');
        },
        async played(id) {
            await client.rpc('recommendation_played', { p_rec: id });
        },
        async markRead(id, me) {
            await client.from('recommendation_to').update({ read_at: new Date().toISOString() }).eq('recommendation_id', id).eq('person', me).is('read_at', null);
        },
        async remove(id) {
            const { error } = await client.from('recommendations').delete().eq('id', id);
            if (error)
                throw new Error('The recommendation could not be deleted.');
        },
    };
}
