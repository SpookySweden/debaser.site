"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LIST_LIMIT = exports.RECOMMENDATION_MESSAGE_MAX = exports.RECOMMENDATION_PEOPLE_MAX = exports.RECOMMENDATION_ITEMS_MAX = void 0;
exports.letterFrom = letterFrom;
exports.recommendationTitle = recommendationTitle;
/** A letter copy from the database, checked field by field; null for anything that isn't one. */
function letterFrom(value) {
    if (!value || typeof value !== 'object')
        return null;
    const record = value;
    if (typeof record.name !== 'string' || record.name.length === 0)
        return null;
    const number = (field, fallback, low, high) => typeof field === 'number' && Number.isFinite(field) ? Math.min(high, Math.max(low, field)) : fallback;
    const places = Array.isArray(record.places)
        ? record.places.map((place) => {
            const spot = place && typeof place === 'object' ? place : {};
            return { x: number(spot.x, 0.5, 0, 1), y: number(spot.y, 0.5, 0, 1), turn: number(spot.turn, 0, -15, 15) };
        })
        : [];
    return {
        name: record.name.slice(0, 40),
        description: typeof record.description === 'string' ? record.description.slice(0, 200) : '',
        textColour: typeof record.textColour === 'string' && /^#[0-9a-fA-F]{6}$/.test(record.textColour) ? record.textColour : undefined,
        stampUrl: typeof record.stampUrl === 'string' && record.stampUrl.length <= 500 && (record.stampUrl.startsWith('https://') || (record.stampUrl.startsWith('/') && !record.stampUrl.startsWith('//'))) ? record.stampUrl : undefined,
        stampOpacity: number(record.stampOpacity, 30, 0, 100),
        stampDensity: number(record.stampDensity, 4, 1, 10),
        places,
    };
}
exports.RECOMMENDATION_ITEMS_MAX = 50;
exports.RECOMMENDATION_PEOPLE_MAX = 20;
exports.RECOMMENDATION_MESSAGE_MAX = 200;
exports.LIST_LIMIT = 100;
/** Luke's rule, the same as the database's: the message is the title; one thing, or no message, and the thing's own is. */
function recommendationTitle(message, things) {
    const first = things[0]?.title.trim().slice(0, 200) || 'SOMETHING';
    if (things.length <= 1)
        return first;
    const said = message.trim();
    return said.length > 0 ? said : `${first} AND ${things.length - 1} MORE`;
}
