"use strict";
/**
 * The project file: a plain ZIP, so a person's work can leave the browser and any zip tool can open it. Pictures are PNGs (already
 * compressed), so nothing is compressed on write; a reader still understands deflate, because a person may re-zip one. Pure: no DOM.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.crc32 = crc32;
exports.zipParts = zipParts;
exports.zipList = zipList;
exports.zipRead = zipRead;
exports.zipExtract = zipExtract;
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
        let c = n;
        for (let k = 0; k < 8; k += 1)
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        table[n] = c >>> 0;
    }
    return table;
})();
function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1)
        c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
}
/** The parts of a ZIP holding these entries, in order: hand them to a Blob so nothing is copied into one big array. */
function zipParts(entries) {
    const encoder = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;
    for (const entry of entries) {
        const name = encoder.encode(entry.name);
        const crc = crc32(entry.bytes);
        const size = entry.bytes.length;
        const local = new Uint8Array(30 + name.length);
        const l = new DataView(local.buffer);
        l.setUint32(0, 0x04034b50, true);
        l.setUint16(4, 20, true);
        l.setUint16(6, 0x0800, true); // Names are UTF-8.
        l.setUint16(8, 0, true); // Stored.
        l.setUint32(14, crc, true);
        l.setUint32(18, size, true);
        l.setUint32(22, size, true);
        l.setUint16(26, name.length, true);
        local.set(name, 30);
        parts.push(local, entry.bytes);
        const head = new Uint8Array(46 + name.length);
        const c = new DataView(head.buffer);
        c.setUint32(0, 0x02014b50, true);
        c.setUint16(4, 20, true);
        c.setUint16(6, 20, true);
        c.setUint16(8, 0x0800, true);
        c.setUint16(10, 0, true);
        c.setUint32(16, crc, true);
        c.setUint32(20, size, true);
        c.setUint32(24, size, true);
        c.setUint16(28, name.length, true);
        c.setUint32(42, offset, true);
        head.set(name, 46);
        central.push(head);
        offset += local.length + size;
    }
    const centralSize = central.reduce((sum, part) => sum + part.length, 0);
    const end = new Uint8Array(22);
    const e = new DataView(end.buffer);
    e.setUint32(0, 0x06054b50, true);
    e.setUint16(8, entries.length, true);
    e.setUint16(10, entries.length, true);
    e.setUint32(12, centralSize, true);
    e.setUint32(16, offset, true);
    return [...parts, ...central, end];
}
/** The entries a ZIP says it holds. Throws on what isn't a ZIP. */
function zipList(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i -= 1) {
        if (view.getUint32(i, true) === 0x06054b50) {
            end = i;
            break;
        }
    }
    if (end < 0)
        throw new Error('not a zip');
    const count = view.getUint16(end + 10, true);
    let at = view.getUint32(end + 16, true);
    const decoder = new TextDecoder();
    const out = [];
    for (let i = 0; i < count; i += 1) {
        if (view.getUint32(at, true) !== 0x02014b50)
            throw new Error('bad zip directory');
        const method = view.getUint16(at + 10, true);
        const crc = view.getUint32(at + 16, true);
        const compressedSize = view.getUint32(at + 20, true);
        const size = view.getUint32(at + 24, true);
        const nameLength = view.getUint16(at + 28, true);
        const extraLength = view.getUint16(at + 30, true);
        const commentLength = view.getUint16(at + 32, true);
        const offset = view.getUint32(at + 42, true);
        const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength));
        out.push({ name, method, offset, compressedSize, size, crc });
        at += 46 + nameLength + extraLength + commentLength;
    }
    return out;
}
/** One entry's stored bytes; deflated ones are returned still deflated, with `method` saying so. */
function zipRead(bytes, entry) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (view.getUint32(entry.offset, true) !== 0x04034b50)
        throw new Error('bad zip entry');
    const nameLength = view.getUint16(entry.offset + 26, true);
    const extraLength = view.getUint16(entry.offset + 28, true);
    const start = entry.offset + 30 + nameLength + extraLength;
    return bytes.subarray(start, start + entry.compressedSize);
}
/** An entry's real bytes, inflating with the browser's own decompressor when it was deflated. */
async function zipExtract(bytes, entry) {
    const raw = zipRead(bytes, entry);
    if (entry.method === 0)
        return raw;
    if (entry.method !== 8)
        throw new Error('unknown zip compression');
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
}
