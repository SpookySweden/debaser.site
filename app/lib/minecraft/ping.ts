/**
 * Is the Minecraft server up, and how many are on it: the game's own server-list ping (what the game's server list asks),
 * spoken over a plain socket. Server-side only. It gives two numbers and nothing else: the ping also names some of the
 * players, and those names are dropped here, never passed on.
 */
import { connect } from 'node:net';

export type ServerCount = { players: number; max: number };

/** Minecraft's number on the wire: seven bits a byte, the top bit says "more to come". */
function varInt(value: number): Buffer {
  const bytes: number[] = [];
  let left = value >>> 0;
  do {
    const low = left & 0x7f;
    left >>>= 7;
    bytes.push(left === 0 ? low : low | 0x80);
  } while (left !== 0);
  return Buffer.from(bytes);
}

/** A number read at `at`, and where the next thing begins; null while its bytes haven't all come. */
function readVarInt(bytes: Buffer, at: number): { value: number; next: number } | null {
  let value = 0;
  for (let i = 0; i < 5; i += 1) {
    if (at + i >= bytes.length) return null;
    value |= (bytes[at + i] & 0x7f) << (7 * i);
    if ((bytes[at + i] & 0x80) === 0) return { value: value >>> 0, next: at + i + 1 };
  }
  throw new Error('not a Minecraft answer');
}

const packet = (body: Buffer) => Buffer.concat([varInt(body.length), body]);

/** "I'd like your status", in the two packets the game sends. */
export function statusAsk(host: string, port: number): Buffer {
  const name = Buffer.from(host, 'utf8');
  const door = Buffer.alloc(2);
  door.writeUInt16BE(port);
  const hello = Buffer.concat([varInt(0), varInt(0), varInt(name.length), name, door, varInt(1)]);
  return Buffer.concat([packet(hello), packet(varInt(0))]);
}

/** The most an answer may hold: the real one is a few thousand bytes, mostly the server's picture. */
const MOST = 256 * 1024;

/** The counts in an answer, or null while it hasn't all come. Throws on anything that isn't one. */
export function readStatus(bytes: Buffer): ServerCount | null {
  const length = readVarInt(bytes, 0);
  if (!length) return null;
  if (length.value > MOST) throw new Error('not a Minecraft answer');
  if (bytes.length < length.next + length.value) return null;
  const id = readVarInt(bytes, length.next);
  if (!id || id.value !== 0) throw new Error('not a Minecraft answer');
  const text = readVarInt(bytes, id.next);
  if (!text) throw new Error('not a Minecraft answer');
  const said = JSON.parse(bytes.toString('utf8', text.next, text.next + text.value)) as { players?: { online?: unknown; max?: unknown } };
  const players = Number(said.players?.online);
  const max = Number(said.players?.max);
  if (!Number.isInteger(players) || !Number.isInteger(max) || players < 0 || max < 0) throw new Error('not a Minecraft answer');
  return { players, max };
}

/** Asks once. Null when nobody answers in time or the answer isn't one. */
export function pingMinecraft({ host = '127.0.0.1', port = 25565, waitMs = 2500 }: { host?: string; port?: number; waitMs?: number } = {}): Promise<ServerCount | null> {
  return new Promise((resolve) => {
    let got: Buffer = Buffer.alloc(0);
    const line = connect({ host, port });
    const end = (answer: ServerCount | null) => {
      clearTimeout(late);
      line.destroy();
      resolve(answer);
    };
    const late = setTimeout(() => end(null), waitMs);
    line.on('connect', () => line.write(statusAsk(host, port)));
    line.on('data', (more: Buffer) => {
      got = Buffer.concat([got, more]);
      try {
        const answer = readStatus(got);
        if (answer) end(answer);
        else if (got.length > MOST) end(null);
      } catch {
        end(null);
      }
    });
    line.on('error', () => end(null));
    line.on('close', () => end(null));
  });
}
