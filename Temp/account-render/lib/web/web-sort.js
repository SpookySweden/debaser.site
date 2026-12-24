"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NO_POPULAR = exports.ORDER_KEYS = exports.SORT_OPTIONS = exports.DEFAULT_SORT = void 0;
exports.orderLabel = orderLabel;
exports.searchOrder = searchOrder;
exports.canSort = canSort;
exports.readSort = readSort;
exports.compareByDate = compareByDate;
exports.takeTurns = takeTurns;
/** The order a search opens in, and the one an address without `sort` means (Luke, 2026-11-03: best match first). */
exports.DEFAULT_SORT = { sort: 'best', dir: 'desc' };
exports.SORT_OPTIONS = [
    { value: 'best', label: 'BEST MATCH' },
    { value: 'popular', label: 'POPULAR' },
    { value: 'date', label: 'DATE' },
];
/**
 * The ORDER keys in the filter panel (Luke, 2026-11-13: "much clearer"): DATE's two directions are two plain keys,
 * NEWEST FIRST and OLDEST FIRST, in place of DATE and a flip arrow. The same three orders underneath.
 */
exports.ORDER_KEYS = [
    { choice: { sort: 'best', dir: 'desc' }, label: 'BEST MATCH' },
    { choice: { sort: 'popular', dir: 'desc' }, label: 'POPULAR' },
    { choice: { sort: 'date', dir: 'desc' }, label: 'NEWEST FIRST' },
    { choice: { sort: 'date', dir: 'asc' }, label: 'OLDEST FIRST' },
];
/** Which ORDER key a choice is. */
function orderLabel(choice) {
    return exports.ORDER_KEYS.find((key) => key.choice.sort === choice.sort && key.choice.dir === choice.dir)?.label ?? exports.ORDER_KEYS[0].label;
}
/** The order a search asks each source for (search/types.ts `SearchOrder`). */
function searchOrder(choice) {
    if (choice.sort === 'best')
        return 'relevance';
    if (choice.sort === 'popular')
        return 'popular';
    return choice.dir === 'asc' ? 'oldest' : 'newest';
}
/**
 * The sources that cannot give POPULAR (Luke: Commons and Openverse have no such order; the saved stream keeps no
 * counts). Kept equal to the providers' own `orders` by `scripts/check-web-sort.cjs`. Every source can give DATE but
 * Anna's Archive, which has no order at all (the server says CAN'T SORT BY DATE for it). The reading kinds (READING in
 * WHERE FROM, SPEC-media-feed.md) keep no counts either: no POPULAR.
 */
exports.NO_POPULAR = ['wikimedia_commons', 'openverse', 'books', 'audiobooks', 'anna', 'stream', 'paper', 'news', 'longread', 'tech'];
/** Whether a source is asked under a sort; one that is not shows one plain line instead. */
function canSort(source, choice) {
    return choice.sort !== 'popular' || !exports.NO_POPULAR.includes(source);
}
/** Read from the address (`?sort=popular`, `?sort=date&dir=asc`); anything unknown is the default. */
function readSort(sort, dir) {
    const value = exports.SORT_OPTIONS.find((option) => option.value === sort?.trim().toLowerCase())?.value;
    if (value === undefined)
        return exports.DEFAULT_SORT;
    return { sort: value, dir: value === 'date' && dir?.trim().toLowerCase() === 'asc' ? 'asc' : 'desc' };
}
/** Date order: newest first (`desc`) or oldest first, ties by id the same way. */
function compareByDate(dir) {
    return (a, b) => {
        const by = a.publishedAt === b.publishedAt ? (a.id === b.id ? 0 : a.id < b.id ? 1 : -1) : a.publishedAt < b.publishedAt ? 1 : -1;
        return dir === 'desc' ? by : -by;
    };
}
/** Several sources' lists, one from each in turn, each in its own order (BEST MATCH and POPULAR). Pure. */
function takeTurns(lists) {
    const out = [];
    const longest = Math.max(0, ...lists.map((list) => list.length));
    for (let index = 0; index < longest; index += 1) {
        for (const list of lists)
            if (index < list.length)
                out.push(list[index]);
    }
    return out;
}
