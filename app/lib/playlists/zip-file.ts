import { createReadStream } from 'node:fs';
import { open } from 'node:fs/promises';
import { crc32 } from 'node:zlib';

/**
 * A playlist zip written to disk (SPEC-downloads-playlists.md build 7). Server-only.
 *
 * Each entry STORED, not deflated: songs are already compressed (M4A, MP3, Opus), so packing them again would spend
 * SERVER's processor for nothing. Read from disk a piece at a time, so a zip of 50 songs never sits in memory (the site's
 * other zip writer, `extension-files.ts` `zipOf`, builds a few small files in memory, deflated; its header layout is the
 * one used here). Names are UTF-8 (flag 0x0800). A plain zip, no ZIP64: the whole is held under 4 GB by the caller
 * (`ZIP_MAX_BYTES`), so every size and offset fits.
 */

export type ZipEntry = { name: string } & ({ path: string } | { text: string });

/** Under the plain zip's 4 GB limit, with room for the list at the end. */
export const ZIP_MAX_BYTES = 3.5 * 1024 ** 3;

async function crcAndSize(entry: ZipEntry, signal?: AbortSignal): Promise<{ crc: number; size: number }> {
  if ('text' in entry) {
    const bytes = Buffer.from(entry.text, 'utf8');
    return { crc: crc32(bytes), size: bytes.byteLength };
  }
  let crc = 0;
  let size = 0;
  for await (const chunk of createReadStream(/* turbopackIgnore: true */ entry.path, { signal })) {
    crc = crc32(chunk as Buffer, crc);
    size += (chunk as Buffer).byteLength;
  }
  return { crc, size };
}

/** Writes the zip; resolves to its size in bytes. Throws when stopped (`signal`) or when it would pass the 4 GB limit. */
export async function writeZip(out: string, entries: readonly ZipEntry[], signal?: AbortSignal): Promise<number> {
  const file = await open(/* turbopackIgnore: true */ out, 'w');
  const central: Buffer[] = [];
  let at = 0;
  try {
    for (const entry of entries) {
      signal?.throwIfAborted();
      const { crc, size } = await crcAndSize(entry, signal);
      const called = Buffer.from(entry.name, 'utf8');
      if (at + size + 30 + called.byteLength > ZIP_MAX_BYTES) throw new Error('zip: past its size limit');
      const head = Buffer.alloc(26);
      head.writeUInt16LE(20, 0); // version needed
      head.writeUInt16LE(0x0800, 2); // names in UTF-8
      head.writeUInt16LE(0, 4); // stored
      head.writeUInt16LE(0, 6); // time
      head.writeUInt16LE(0x21, 8); // date: 1980-01-01, a zip's first day
      head.writeUInt32LE(crc >>> 0, 10);
      head.writeUInt32LE(size, 14);
      head.writeUInt32LE(size, 18);
      head.writeUInt16LE(called.byteLength, 22);
      await file.write(Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), head, called]));
      if ('text' in entry) await file.write(Buffer.from(entry.text, 'utf8'));
      else for await (const chunk of createReadStream(/* turbopackIgnore: true */ entry.path, { signal })) await file.write(chunk as Buffer);
      const tail = Buffer.alloc(14);
      tail.writeUInt32LE(at, 10); // where its local header starts
      central.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), head, tail, called);
      at += 4 + head.byteLength + called.byteLength + size;
    }
    const list = Buffer.concat(central);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(entries.length, 8);
    end.writeUInt16LE(entries.length, 10);
    end.writeUInt32LE(list.byteLength, 12);
    end.writeUInt32LE(at, 16);
    await file.write(Buffer.concat([list, end]));
    return at + list.byteLength + end.byteLength;
  } finally {
    await file.close();
  }
}
