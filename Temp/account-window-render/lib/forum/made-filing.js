"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerMadeFiler = registerMadeFiler;
exports.fileMade = fileMade;
const account_settings_1 = require("../settings/account-settings");
const made_1 = require("./made");
const made_things_1 = require("./made-things");
let filer = null;
/** Days this tab already filed (or is filing) a row for, so two quick makes in one tab never file two. */
const filed = new Set();
function registerMadeFiler(next) {
    filer = next;
}
/** Waits, a few seconds at most, for the account's settings: the switches decide, and a guess never files. */
function settingsRead() {
    if ((0, account_settings_1.accountSettingsLoaded)())
        return Promise.resolve(true);
    return new Promise((resolve) => {
        const timer = setTimeout(() => {
            unsubscribe();
            resolve((0, account_settings_1.accountSettingsLoaded)());
        }, 8000);
        const unsubscribe = (0, account_settings_1.subscribeToAccountSettingsLoaded)(() => {
            if (!(0, account_settings_1.accountSettingsLoaded)())
                return;
            clearTimeout(timer);
            unsubscribe();
            resolve(true);
        });
    });
}
/** This person's row for today, if the board holds one (the first filed, as the board shows). */
function todaysRow(current, person) {
    const anchorId = (0, made_1.madeAnchor)(person, (0, made_1.madeDay)()).id;
    const rows = current.threads().filter((thread) => thread.anchor.kind === 'board' && thread.anchor.id === anchorId);
    if (rows.length === 0)
        return null;
    return rows.reduce((first, row) => (Date.parse(row.createdAt) < Date.parse(first.createdAt) ? row : first));
}
/** Today's row lists the kinds switched on now: rewritten only when they differ. */
async function keepRowKinds() {
    const current = filer;
    const me = current?.person() ?? null;
    if (current === null || me === null || !(0, account_settings_1.accountSettingsLoaded)())
        return;
    const row = todaysRow(current, me.id);
    const body = (0, made_1.madeBody)((0, account_settings_1.madeSwitches)());
    if (row === null || row.body.trim() === body)
        return;
    await current.update(row.id, body).catch(() => undefined);
}
if (typeof window !== 'undefined') {
    // A switch pressed in PRIVACY: today's row stops (or starts) listing that kind at once.
    (0, account_settings_1.subscribeToMadeSwitches)(() => void keepRowKinds());
}
/** Something of this kind was just made public by whoever is signed in. Never throws: a row that cannot be filed is not. */
async function fileMade(kind) {
    try {
        const current = filer;
        const me = current?.person() ?? null;
        if (current === null || me === null)
            return;
        // Their own row reads again, whether or not one is filed now: the thing is new.
        (0, made_things_1.forgetMadeThings)();
        if (!(await settingsRead()))
            return;
        const day = (0, made_1.madeDay)();
        const key = `${me.id}|${day}`;
        if (!(0, made_1.shouldFileMade)({ person: me.id, switchOn: (0, account_settings_1.madeSwitches)()[kind], day, threads: current.threads() })) {
            // A row is already up (or this kind is switched off): it only needs to list the kinds switched on now.
            await keepRowKinds();
            return;
        }
        if (filed.has(key))
            return;
        filed.add(key);
        await current.create({ title: (0, made_1.madeThreadTitle)(me.displayName, day), body: (0, made_1.madeBody)((0, account_settings_1.madeSwitches)()), anchor: (0, made_1.madeAnchor)(me.id, day) }).catch(() => {
            filed.delete(key);
        });
    }
    catch {
        // The thing itself is made; only its line on the board is missing.
    }
}
