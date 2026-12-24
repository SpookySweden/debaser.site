import { open, type FileHandle } from 'node:fs/promises';
import { crc32 } from 'node:zlib';
import { checkZipName } from '../playlists/zip-file';

/**
 * DOWNLOAD MY THINGS' zip, written as it streams (SPEC-download-my-things.md push 2; the coordinator's add 3: "uploads
 * stream into the zip"). Server-only.
 *
 * Same layout as the playlist zip (`playlists/zip-file.ts`): every entry STORED (pictures and songs are already
 * compressed), names in UTF-8, a plain zip with no ZIP64, so the whole stays under `ZIP_MAX_BYTES`. The difference: an
 * upload is not saved to disk first. Its local header is written with a blank size and checksum, the bytes go straight
 * from the fetch into the zip a piece at a time (a piece is all that is ever in memory), and the header is filled in
 * afterwards at its place in the file. An upload that fails part way, or passes its limit, is cut off again
 * (the file truncated back to where its header began) and the zip goes on without it.
 */

export class ZipEntryTooBig extends Error {}

type Written = { name: Buffer; head: Buffer; at: number };

export type ZipStream = {
  /** A small text entry (the data file, README.txt). */
  addText(name: string, text: string): Promise<void>;
  /**
   * An entry from a stream of bytes, held to `maxBytes`. Resolves to its size. On any failure (the stream breaks, it
   * passes `maxBytes`, `signal` stops it) the entry is taken out again and the failure thrown: `ZipEntryTooBig` for size.
   */
  addStream(name: string, source: AsyncIterable<Uint8Array>, maxBytes: number, signal?: AbortSignal): Promise<number>;
  /** Bytes written so far. */
  written(): number;
  /** Writes the list at the end; resolves to the zip's size. */
  close(): Promise<number>;
  /** Closes the file without finishing it (the caller deletes it). */
  abandon(): Promise<void>;
};

function header(called: Buffer, crc: number, size: number): Buffer {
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
  return head;
}

export async function openZipStream(out: string, limitBytes: number): Promise<ZipStream> {
  const file: FileHandle = await open(/* turbopackIgnore: true */ out, 'w');
  const seen = new Set<string>();
  const entries: Written[] = [];
  let at = 0;

  async function begin(name: string, size: number): Promise<{ called: Buffer; start: number }> {
    checkZipName(name, seen);
    const called = Buffer.from(name, 'utf8');
    if (at + 30 + called.byteLength + size > limitBytes) throw new ZipEntryTooBig('zip: past its size limit');
    const start = at;
    await file.write(Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), header(called, 0, size), called]), 0, undefined, start);
    at += 30 + called.byteLength;
    return { called, start };
  }

  async function cutBack(name: string, start: number): Promise<void> {
    seen.delete(name.toLowerCase());
    at = start;
    await file.truncate(start);
  }

  return {
    async addText(name, text) {
      const bytes = Buffer.from(text, 'utf8');
      const { called, start } = await begin(name, bytes.byteLength);
      await file.write(bytes, 0, bytes.byteLength, at);
      at += bytes.byteLength;
      const head = header(called, crc32(bytes), bytes.byteLength);
      await file.write(head, 0, head.byteLength, start + 4);
      entries.push({ name: called, head, at: start });
    },
    async addStream(name, source, maxBytes, signal) {
      const { called, start } = await begin(name, 0);
      let crc = 0;
      let size = 0;
      try {
        for await (const piece of source) {
          signal?.throwIfAborted();
          const chunk = Buffer.from(piece.buffer, piece.byteOffset, piece.byteLength);
          size += chunk.byteLength;
          if (size > maxBytes || at + chunk.byteLength > limitBytes) throw new ZipEntryTooBig('zip: an upload past its limit');
          crc = crc32(chunk, crc);
          await file.write(chunk, 0, chunk.byteLength, at);
          at += chunk.byteLength;
        }
        signal?.throwIfAborted();
      } catch (failure) {
        await cutBack(name, start);
        throw failure;
      }
      const head = header(called, crc, size);
      await file.write(head, 0, head.byteLength, start + 4);
      entries.push({ name: called, head, at: start });
      return size;
    },
    written: () => at,
    async close() {
      const central: Buffer[] = [];
      for (const entry of entries) {
        const tail = Buffer.alloc(14);
        tail.writeUInt32LE(entry.at, 10); // where its local header starts
        central.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), entry.head, tail, entry.name);
      }
      const list = Buffer.concat(central);
      const end = Buffer.alloc(22);
      end.writeUInt32LE(0x06054b50, 0);
      end.writeUInt16LE(entries.length, 8);
      end.writeUInt16LE(entries.length, 10);
      end.writeUInt32LE(list.byteLength, 12);
      end.writeUInt32LE(at, 16);
      const tail = Buffer.concat([list, end]);
      await file.write(tail, 0, tail.byteLength, at);
      await file.close();
      return at + tail.byteLength;
    },
    async abandon() {
      await file.close().catch(() => undefined);
    },
  };
}
