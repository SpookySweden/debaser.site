"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.readTagColours = readTagColours;
exports.rememberTagColour = rememberTagColour;
exports.tagColourFor = tagColourFor;
const tag_vocabulary_1 = require("./tag-vocabulary");
/**
 * Chosen tag colours, remembered per canonical tag key.
 *
 * The colour picker writes here, so a tag keeps the colour someone gave it on
 * every later post - and rows filed before the picker existed still pick the
 * colour up, because it is looked up by tag key rather than stored on the post.
 */
const STORAGE_KEY = 'debaser.forum.tag-colours.v1';
const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;
let cache = null;
function hasStorage() {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}
/** Every remembered colour, keyed by canonical tag key. */
function readTagColours() {
    if (cache !== null)
        return cache;
    if (!hasStorage())
        return {};
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw === null || raw.length === 0) {
            cache = {};
            return cache;
        }
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null) {
            cache = {};
            return cache;
        }
        const clean = {};
        for (const [key, value] of Object.entries(parsed)) {
            if (typeof value === 'string' && HEX_PATTERN.test(value))
                clean[key] = value;
        }
        cache = clean;
        return cache;
    }
    catch {
        cache = {};
        return cache;
    }
}
/** Stores the colour picked for a tag. */
function rememberTagColour(label, colour) {
    const key = (0, tag_vocabulary_1.tagKey)(label);
    if (key.length === 0 || !HEX_PATTERN.test(colour))
        return;
    const next = { ...readTagColours(), [key]: colour };
    cache = next;
    if (!hasStorage())
        return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    }
    catch {
        // Storage disabled: the colour still applies for this session.
    }
}
/** The colour picked for a tag, if one was ever chosen. */
function tagColourFor(label) {
    return readTagColours()[(0, tag_vocabulary_1.tagKey)(label)];
}
