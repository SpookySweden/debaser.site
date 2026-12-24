"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canGoForward = exports.canGoBack = exports.STOPS_MOST = exports.TABS_MOST = void 0;
exports.newTab = newTab;
exports.freshTabs = freshTabs;
exports.frontTab = frontTab;
exports.stopOf = stopOf;
exports.tabName = tabName;
exports.addTab = addTab;
exports.closeTab = closeTab;
exports.showTab = showTab;
exports.visit = visit;
exports.step = step;
exports.withDraft = withDraft;
exports.withLens = withLens;
exports.cleanTitle = cleanTitle;
exports.withTitle = withTitle;
exports.withAddress = withAddress;
exports.storedTabs = storedTabs;
exports.tabsFromStored = tabsFromStored;
/**
 * BROWSER's tabs (SPEC-seeing-machine.md, answer 4): up to eight, each with its own back and forward. Pure: every change takes the tabs
 * as they are and gives back the tabs as they become, or the same object when nothing changes.
 */
const address_1 = require("./address");
const names_1 = require("./lenses/names");
exports.TABS_MOST = 8;
/** How far back one tab remembers. */
exports.STOPS_MOST = 50;
const TITLE_MOST = 80;
function newTab(id) {
    return { id, stops: [], at: -1, lens: names_1.DEFAULT_LENS, draft: null };
}
function freshTabs(id) {
    return { tabs: [newTab(id)], front: id };
}
function frontTab(state) {
    return state.tabs.find((tab) => tab.id === state.front) ?? state.tabs[0];
}
function stopOf(tab) {
    return tab.stops[tab.at] ?? null;
}
function tabName(tab) {
    const stop = stopOf(tab);
    if (stop === null)
        return 'NEW TAB';
    return stop.title ?? (0, address_1.shortName)(stop.address);
}
const canGoBack = (tab) => tab.at > 0;
exports.canGoBack = canGoBack;
const canGoForward = (tab) => tab.at >= 0 && tab.at < tab.stops.length - 1;
exports.canGoForward = canGoForward;
function changed(state, id, change) {
    const tabs = state.tabs.map((tab) => (tab.id === id ? change(tab) : tab));
    return tabs.every((tab, index) => tab === state.tabs[index]) ? state : { ...state, tabs };
}
function addTab(state, id) {
    if (state.tabs.length >= exports.TABS_MOST)
        return state;
    return { tabs: [...state.tabs, newTab(id)], front: id };
}
/** The tab to its right comes to the front, else the one to its left. Closing the last one leaves a new tab. */
function closeTab(state, id, freshId) {
    const at = state.tabs.findIndex((tab) => tab.id === id);
    if (at === -1)
        return state;
    const tabs = state.tabs.filter((tab) => tab.id !== id);
    if (tabs.length === 0)
        return freshTabs(freshId);
    return { tabs, front: state.front === id ? (tabs[at] ?? tabs[at - 1]).id : state.front };
}
function showTab(state, id) {
    return state.front === id || !state.tabs.some((tab) => tab.id === id) ? state : { ...state, front: id };
}
/** Goes to a page in this tab: what was ahead of it is forgotten, as in any browser. The page it is already at is not written twice. */
function visit(state, id, address) {
    return changed(state, id, (tab) => {
        if (stopOf(tab)?.address === address)
            return tab.draft === null ? tab : { ...tab, draft: null };
        const stops = [...tab.stops.slice(0, tab.at + 1), { address, title: null }].slice(-exports.STOPS_MOST);
        return { ...tab, stops, at: stops.length - 1, draft: null };
    });
}
function step(state, id, by) {
    return changed(state, id, (tab) => ((by === -1 ? (0, exports.canGoBack)(tab) : (0, exports.canGoForward)(tab)) ? { ...tab, at: tab.at + by, draft: null } : tab));
}
function withDraft(state, id, draft) {
    return changed(state, id, (tab) => (tab.draft === draft ? tab : { ...tab, draft }));
}
function withLens(state, id, lens) {
    return changed(state, id, (tab) => (tab.lens === lens ? tab : { ...tab, lens }));
}
/** A page's own title, as plain text: control characters out, one line, cut short. */
function cleanTitle(text) {
    const title = text.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim();
    return title.length === 0 ? null : title.slice(0, TITLE_MOST);
}
/** Only while the tab is still at the page the title came from. */
function withTitle(state, id, address, title) {
    return changed(state, id, (tab) => {
        const stop = stopOf(tab);
        const clean = cleanTitle(title);
        if (stop === null || stop.address !== address || stop.title === clean)
            return tab;
        return { ...tab, stops: tab.stops.map((each, index) => (index === tab.at ? { ...each, title: clean } : each)) };
    });
}
/** Where a page was sent on to: the stop is renamed, not added to, so back does not land on it again. */
function withAddress(state, id, from, to) {
    const read = (0, address_1.readAddress)(to);
    return changed(state, id, (tab) => {
        const stop = stopOf(tab);
        if (!read.ok || stop === null || stop.address !== from || read.address === from)
            return tab;
        return { ...tab, stops: tab.stops.map((each, index) => (index === tab.at ? { ...each, address: read.address } : each)) };
    });
}
/** What the browser keeps: no drafts. */
function storedTabs(state) {
    return JSON.stringify({ front: state.front, tabs: state.tabs.map(({ id, stops, at, lens }) => ({ id, stops, at, lens })) });
}
const ID = /^[a-z0-9-]{1,40}$/i;
/** Read back through one door: whatever isn't a whole, sensible tab is dropped, and nothing left is nothing stored. */
function tabsFromStored(raw) {
    if (raw === null)
        return null;
    let value;
    try {
        value = JSON.parse(raw);
    }
    catch {
        return null;
    }
    if (typeof value !== 'object' || value === null)
        return null;
    const { front, tabs } = value;
    if (!Array.isArray(tabs))
        return null;
    const read = [];
    for (const each of tabs) {
        if (read.length === exports.TABS_MOST)
            break;
        if (typeof each !== 'object' || each === null)
            continue;
        const { id, stops, at, lens } = each;
        if (typeof id !== 'string' || !ID.test(id) || read.some((tab) => tab.id === id) || !Array.isArray(stops))
            continue;
        const kept = [];
        let place = -1;
        for (const [index, stop] of stops.entries()) {
            if (typeof stop !== 'object' || stop === null)
                continue;
            const { address, title } = stop;
            const good = typeof address === 'string' ? (0, address_1.readAddress)(address) : null;
            if (good === null || !good.ok)
                continue;
            kept.push({ address: good.address, title: typeof title === 'string' ? cleanTitle(title) : null });
            if (typeof at === 'number' && index <= at)
                place = kept.length - 1;
        }
        const most = kept.slice(-exports.STOPS_MOST);
        const dropped = kept.length - most.length;
        read.push({
            id,
            stops: most,
            at: most.length === 0 ? -1 : Math.min(Math.max(place - dropped, 0), most.length - 1),
            lens: (0, names_1.isLensId)(lens) ? lens : names_1.DEFAULT_LENS,
            draft: null,
        });
    }
    if (read.length === 0)
        return null;
    return { tabs: read, front: typeof front === 'string' && read.some((tab) => tab.id === front) ? front : read[0].id };
}
