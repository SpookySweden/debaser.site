"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readGpl = readGpl;
exports.writeGpl = writeGpl;
exports.readHex = readHex;
exports.writeHex = writeHex;
exports.readPal = readPal;
exports.writePal = writePal;
exports.readPaintNet = readPaintNet;
exports.writePaintNet = writePaintNet;
exports.readPaletteFile = readPaletteFile;
exports.lospecSlug = lospecSlug;
exports.lospecUrl = lospecUrl;
exports.readLospecJson = readLospecJson;
exports.readCoolorsLink = readCoolorsLink;
const HEX6 = /^[0-9a-f]{6}$/i;
const clamp8 = (n) => Math.max(0, Math.min(255, Math.round(n)));
const h2 = (n) => clamp8(n).toString(16).padStart(2, '0');
/** "#rrggbb" from three channels. */
function rgbHex(r, g, b) {
    return `#${h2(r)}${h2(g)}${h2(b)}`;
}
/** A swatch for a colour with no name of its own: the hex in capitals. */
function plain(hex6) {
    return { name: hex6.toUpperCase(), colour: `#${hex6.toLowerCase()}` };
}
/** A written colour back to "rrggbb" (lowercase, no #); anything unreadable becomes black. */
function bare(colour) {
    const m = /^#?([0-9a-f]{6})/i.exec(colour.trim());
    return m ? m[1].toLowerCase() : '000000';
}
function channels(colour) {
    const b = bare(colour);
    return [parseInt(b.slice(0, 2), 16), parseInt(b.slice(2, 4), 16), parseInt(b.slice(4, 6), 16)];
}
function lines(text) {
    return text.replace(/^﻿/, '').split(/\r\n|\r|\n/);
}
// ── GIMP palette (.gpl) ────────────────────────────────────────────────────────────────────────
/** Reads a GIMP palette: a "GIMP Palette" line, Name:/Columns: headers, "#" comments, then "R G B<space or tab>name" lines. */
function readGpl(text) {
    const out = [];
    const all = lines(text);
    if (!/^\s*GIMP Palette/i.test(all[0] ?? ''))
        return out;
    for (let i = 1; i < all.length; i += 1) {
        const line = all[i].trim();
        if (!line || line.startsWith('#') || /^(name|columns)\s*:/i.test(line))
            continue;
        const m = /^(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})(?:\s+(.*))?$/.exec(line);
        if (!m)
            continue;
        const colour = rgbHex(+m[1], +m[2], +m[3]);
        const name = (m[4] ?? '').trim();
        out.push({ name: name || colour.slice(1).toUpperCase(), colour });
    }
    return out;
}
/** Writes a GIMP palette the way GIMP does: channels padded to three characters, a tab, then the name. */
function writeGpl(name, swatches) {
    const rows = swatches.map((s) => {
        const [r, g, b] = channels(s.colour);
        return `${String(r).padStart(3, ' ')} ${String(g).padStart(3, ' ')} ${String(b).padStart(3, ' ')}\t${s.name}`;
    });
    return ['GIMP Palette', `Name: ${name}`, '#', ...rows].join('\n') + '\n';
}
// ── Lospec .hex ────────────────────────────────────────────────────────────────────────────────
/** Reads a .hex palette: one rrggbb a line (a leading # is tolerated). */
function readHex(text) {
    const out = [];
    for (const raw of lines(text)) {
        const line = raw.trim().replace(/^#/, '');
        if (HEX6.test(line))
            out.push(plain(line));
    }
    return out;
}
/** Writes a .hex palette: one lowercase rrggbb a line, no #. */
function writeHex(swatches) {
    return swatches.map((s) => bare(s.colour)).join('\n') + '\n';
}
// ── JASC-PAL (.pal) ────────────────────────────────────────────────────────────────────────────
/** Reads a JASC palette: "JASC-PAL", "0100", the count, then "R G B" lines. */
function readPal(text) {
    const all = lines(text).map((l) => l.trim());
    if (all[0] !== 'JASC-PAL')
        return [];
    const out = [];
    const count = parseInt(all[2] ?? '', 10);
    for (let i = 3; i < all.length; i += 1) {
        const m = /^(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})/.exec(all[i]);
        if (!m)
            continue;
        out.push(plain(rgbHex(+m[1], +m[2], +m[3]).slice(1)));
        if (Number.isFinite(count) && out.length >= count)
            break;
    }
    return out;
}
/** Writes a JASC palette with CRLF line ends, as JASC's own files have. */
function writePal(swatches) {
    const rows = swatches.map((s) => channels(s.colour).join(' '));
    return ['JASC-PAL', '0100', String(swatches.length), ...rows].join('\r\n') + '\r\n';
}
// ── Paint.NET (.txt) ───────────────────────────────────────────────────────────────────────────
/** Reads a Paint.NET palette: ";" comment lines, then AARRGGBB (or plain RRGGBB) a line. The alpha is dropped. */
function readPaintNet(text) {
    const out = [];
    for (const raw of lines(text)) {
        const line = raw.trim();
        if (!line || line.startsWith(';'))
            continue;
        if (/^[0-9a-f]{8}$/i.test(line))
            out.push(plain(line.slice(2)));
        else if (HEX6.test(line))
            out.push(plain(line));
    }
    return out;
}
/** Writes a Paint.NET palette: two comment lines, then FFRRGGBB in capitals, CRLF line ends. */
function writePaintNet(swatches) {
    const rows = swatches.map((s) => `FF${bare(s.colour).toUpperCase()}`);
    return ['; paint.net Palette File', '; Colors are written as AARRGGBB, one a line', ...rows].join('\r\n') + '\r\n';
}
// ── By file name ───────────────────────────────────────────────────────────────────────────────
/** Reads a palette file by its extension (.gpl .hex .pal .txt). Null when the kind is unknown or nothing could be read. */
function readPaletteFile(fileName, text) {
    const dot = fileName.lastIndexOf('.');
    const ext = dot < 0 ? '' : fileName.slice(dot + 1).toLowerCase();
    let swatches;
    if (ext === 'gpl')
        swatches = readGpl(text);
    else if (ext === 'hex')
        swatches = readHex(text);
    else if (ext === 'pal')
        swatches = readPal(text);
    else if (ext === 'txt')
        swatches = readPaintNet(text);
    else
        return null;
    return swatches.length ? swatches : null;
}
// ── Lospec ─────────────────────────────────────────────────────────────────────────────────────
/** A Lospec slug from a palette name ("Endesga 32" -> "endesga-32") or a palette-list link (with or without .json). */
function lospecSlug(input) {
    const s = input.trim();
    if (!s)
        return null;
    let slug;
    if (/^(https?:\/\/|www\.|lospec\.com)/i.test(s)) {
        const m = /^(?:https?:\/\/)?(?:www\.)?lospec\.com\/palette-list\/([^/?#]+)/i.exec(s);
        if (!m)
            return null;
        slug = m[1].replace(/\.(json|hex|png|gpl|pal|txt|ase)$/i, '');
    }
    else {
        slug = s;
    }
    slug = slug
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return slug || null;
}
/** The public file for a slug. */
function lospecUrl(slug) {
    return `https://lospec.com/palette-list/${slug}.json`;
}
/** Reads Lospec's palette JSON: { name, author, colors: ["rrggbb", ...] }. */
function readLospecJson(json) {
    if (!json || typeof json !== 'object')
        return null;
    const o = json;
    if (!Array.isArray(o.colors))
        return null;
    const swatches = [];
    for (const c of o.colors) {
        const t = typeof c === 'string' ? c.trim().replace(/^#/, '') : '';
        if (HEX6.test(t))
            swatches.push(plain(t));
    }
    if (!swatches.length)
        return null;
    return { name: typeof o.name === 'string' ? o.name : '', author: typeof o.author === 'string' ? o.author : '', swatches };
}
// ── Coolors ────────────────────────────────────────────────────────────────────────────────────
/** Reads a coolors.co link ("/264653-2a9d8f-e9c46a" or "/palette/264653-..."): the colours are in the link's own text, nothing is fetched. */
function readCoolorsLink(input) {
    const m = /^(?:https?:\/\/)?(?:www\.)?coolors\.co\/([^?#]*)/i.exec(input.trim());
    if (!m)
        return null;
    for (const seg of m[1].split('/')) {
        if (/^[0-9a-f]{6}(?:-[0-9a-f]{6})*$/i.test(seg))
            return seg.split('-').map(plain);
    }
    return null;
}
