"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.BROUGHT_CHANGED_KEY = void 0;
exports.subscribeVisits = subscribeVisits;
exports.subscribeSteering = subscribeSteering;
exports.visitsFor = visitsFor;
exports.readVisits = readVisits;
exports.countVisits = countVisits;
exports.readRules = readRules;
exports.removeVisit = removeVisit;
exports.eraseVisits = eraseVisits;
exports.ruleSite = ruleSite;
exports.clearRule = clearRule;
exports.visitsChanged = visitsChanged;
exports.readLearn = readLearn;
exports.setLearn = setLearn;
const history_1 = require("../../recommender/history");
const client_1 = require("../../supabase/client");
const plays_1 = require("../plays");
const repository_1 = require("./repository");
const types_1 = require("./types");
/**
 * The browser's half of the lines brought in: who is asking decides where they are kept (the account's tables, the mock site's copy
 * here, or nowhere for a visitor), and the window redraws after any change. Reads and writes go only to the person's own lines.
 */
const listeners = new Set();
const redraw = () => listeners.forEach((listener) => listener());
function subscribeVisits(listener) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
/**
 * The changes to what suggestions may learn from: the key, a site rule, [ X ] and ERASE, and not an import (it takes
 * effect at the next read, so nothing on screen moves). The word left in storage tells another tab (`suggest.ts`).
 */
const steering = new Set();
exports.BROUGHT_CHANGED_KEY = 'debaser.visits.changed';
function subscribeSteering(listener) {
    steering.add(listener);
    return () => {
        steering.delete(listener);
    };
}
const changed = () => {
    redraw();
    try {
        window.localStorage.setItem(exports.BROUGHT_CHANGED_KEY, `${Date.now()}:${Math.random()}`);
    }
    catch {
        // Another tab learns of it at its next read.
    }
    steering.forEach((listener) => listener());
};
/** The repository for whoever is signed in, or null for a visitor (the window says it needs an account). */
async function visitsFor() {
    return (0, repository_1.visitsRepository)(await (0, plays_1.signedInForHistory)(), () => (0, plays_1.readPlaysPaused)().catch(() => (0, history_1.readPaused)()).catch(() => true));
}
async function readVisits(limit = types_1.MOST_LINES) {
    return (await (await visitsFor())?.list(limit)) ?? [];
}
async function countVisits() {
    return (await (await visitsFor())?.count()) ?? 0;
}
async function readRules() {
    return (await (await visitsFor())?.rules()) ?? [];
}
async function removeVisit(id) {
    const done = (await (await visitsFor())?.remove(id)) ?? false;
    changed();
    return done;
}
/** ERASE one source's lines, or all of them (and every Watch Later line) when `source` is null. */
async function eraseVisits(source) {
    const done = (await (await visitsFor())?.erase(source)) ?? true;
    changed();
    return done;
}
/** FORGET THIS SITE ('forget') or DON'T LEARN FROM THIS SITE ('dont-learn'): lines gone, or null when it could not be done. */
async function ruleSite(site, rule) {
    const gone = (await (await visitsFor())?.setRule(site, rule)) ?? null;
    changed();
    return gone;
}
async function clearRule(site) {
    const done = (await (await visitsFor())?.clearRule(site)) ?? false;
    changed();
    return done;
}
/** After an import: the window redraws. */
function visitsChanged() {
    redraw();
}
/* --- LEARN FROM BROUGHT-IN HISTORY (the PRIVACY tab's switch; `user_history_settings.learn_from_visits`) ----------------- */
const MOCK_LEARN = 'debaser.visits.learn.mock.v1';
/** Whether what was brought in may steer suggestions. On unless switched off; a switch that cannot be read is taken as off. */
async function readLearn() {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        try {
            return window.localStorage.getItem(MOCK_LEARN) !== '0';
        }
        catch {
            return false;
        }
    }
    if (!(await (0, plays_1.signedInForHistory)()))
        return false;
    const { data, error } = await db.from('user_history_settings').select('learn_from_visits').maybeSingle();
    return error === null && data?.learn_from_visits !== false;
}
async function setLearn(on) {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null) {
        try {
            window.localStorage.setItem(MOCK_LEARN, on ? '1' : '0');
        }
        catch {
            return false;
        }
        changed();
        return true;
    }
    const { data } = await db.auth.getSession();
    const person = data.session?.user.id;
    if (!person)
        return false;
    const { error } = await db.from('user_history_settings').upsert({ person, learn_from_visits: on, changed_at: new Date().toISOString() });
    changed();
    return error === null;
}
