"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSupabaseLettersRepository = createSupabaseLettersRepository;
const types_1 = require("./types");
const LETTER_COLUMNS = 'id, owner, name, description, text_colour, stamp_url, stamp_opacity, stamp_density, is_public, created_at, updated_at';
const ITEM_COLUMNS = 'id, letter_id, kind, ref, title, picture, x, y, turn, added_at';
function letterFromRow(row) {
    return {
        id: row.id,
        owner: row.owner,
        name: row.name,
        description: row.description,
        textColour: row.text_colour ?? undefined,
        stampUrl: row.stamp_url ?? undefined,
        stampOpacity: row.stamp_opacity,
        stampDensity: row.stamp_density,
        isPublic: row.is_public,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}
function itemFromRow(row) {
    return {
        id: row.id,
        letterId: row.letter_id,
        kind: row.kind,
        ref: row.ref,
        title: row.title,
        picture: row.picture ?? undefined,
        x: row.x,
        y: row.y,
        turn: row.turn,
        addedAt: row.added_at,
    };
}
function patchToRow(patch) {
    const row = {};
    if (patch.name !== undefined)
        row.name = patch.name;
    if (patch.description !== undefined)
        row.description = patch.description;
    if ('textColour' in patch)
        row.text_colour = patch.textColour ?? null;
    if ('stampUrl' in patch)
        row.stamp_url = patch.stampUrl ?? null;
    if (patch.stampOpacity !== undefined)
        row.stamp_opacity = patch.stampOpacity;
    if (patch.stampDensity !== undefined)
        row.stamp_density = patch.stampDensity;
    if (patch.isPublic !== undefined)
        row.is_public = patch.isPublic;
    return row;
}
/**
 * `public.letters` and `public.letter_items`. Row Level Security is the real lock (only the owner writes; anyone reads a
 * public letter): the filters here only say what's being asked for. Words shown to a reader are the site's own.
 */
function createSupabaseLettersRepository(client) {
    return {
        async listOf(owner) {
            const { data, error } = await client
                .from('letters')
                .select(LETTER_COLUMNS)
                .eq('owner', owner)
                .order('created_at', { ascending: true })
                .limit(types_1.LETTERS_PER_PERSON_MAX);
            if (error)
                throw new Error('The letters could not be read.');
            return data.map(letterFromRow);
        },
        async get(id) {
            const { data, error } = await client.from('letters').select(LETTER_COLUMNS).eq('id', id).maybeSingle();
            if (error)
                throw new Error('That letter could not be read.');
            return data ? letterFromRow(data) : null;
        },
        async items(letterId) {
            const { data, error } = await client
                .from('letter_items')
                .select(ITEM_COLUMNS)
                .eq('letter_id', letterId)
                .order('added_at', { ascending: true })
                .limit(types_1.ITEMS_PER_LETTER_MAX);
            if (error)
                throw new Error('That letter could not be read.');
            return data.map(itemFromRow);
        },
        async create(owner, name) {
            const { data, error } = await client.from('letters').insert({ owner, name }).select(LETTER_COLUMNS).single();
            if (error)
                throw new Error(error.code === 'P0001' ? types_1.TOO_MANY_LETTERS : 'The letter could not be made.');
            return letterFromRow(data);
        },
        async update(id, patch) {
            const { data, error } = await client.from('letters').update(patchToRow(patch)).eq('id', id).select(LETTER_COLUMNS).single();
            if (error)
                throw new Error('The letter could not be saved.');
            return letterFromRow(data);
        },
        async remove(id) {
            const { error } = await client.from('letters').delete().eq('id', id);
            if (error)
                throw new Error('The letter could not be deleted.');
        },
        async addItem(letterId, thing, at) {
            const { data, error } = await client
                .from('letter_items')
                .insert({ letter_id: letterId, kind: thing.kind, ref: thing.ref, title: thing.title, picture: thing.picture ?? null, ...at })
                .select(ITEM_COLUMNS)
                .single();
            if (error?.code === '23505')
                return 'already';
            if (error)
                throw new Error(error.code === 'P0001' ? types_1.TOO_MANY_ITEMS : 'That could not be added.');
            return itemFromRow(data);
        },
        async placeItems(places) {
            const results = await Promise.all(places.map(({ id, x, y, turn }) => client.from('letter_items').update({ x, y, turn }).eq('id', id)));
            if (results.some((result) => result.error))
                throw new Error('The cards could not all be moved.');
        },
        async removeItem(id) {
            const { error } = await client.from('letter_items').delete().eq('id', id);
            if (error)
                throw new Error('That could not be taken out.');
        },
    };
}
