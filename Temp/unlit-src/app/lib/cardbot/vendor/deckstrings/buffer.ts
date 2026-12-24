/*
 * Vendored from `deckstrings` 3.1.2 (HearthSim/npm-deckstrings, tag v3.1.2, src/buffer.ts and src/base64.ts), ISC License,
 * Copyright (c) 2017-2018, Benedict Etzel (./LICENSE). Changed: the `varint` package upstream bundles is replaced by the
 * two small functions below (unsigned LEB128, the same bytes), and base64 uses the platform's atob/btoa, which browsers and
 * Node 16+ both have (./README-DEBASER.md).
 */

/** Unsigned LEB128, as the `varint` package writes it: 7 bits a byte, low bits first, the top bit set on all but the last. */
function varintEncode(value: number, out: number[], offset: number): number {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError(`Could not encode varint ${value}`);
  let at = offset;
  let rest = value;
  while (rest >= 0x80) {
    out[at++] = (rest % 0x80) | 0x80;
    rest = Math.floor(rest / 0x80);
  }
  out[at++] = rest;
  return at - offset;
}

function varintDecode(buffer: Uint8Array, offset: number): { value: number; bytes: number } {
  let value = 0;
  let scale = 1;
  let at = offset;
  for (;;) {
    if (at >= buffer.length || scale > 2 ** 49) throw new RangeError('Could not decode varint');
    const byte = buffer[at++];
    value += (byte & 0x7f) * scale;
    scale *= 0x80;
    if (byte < 0x80) break;
  }
  return { value, bytes: at - offset };
}

export class Iterator {
  index: number;

  constructor() {
    this.index = 0;
  }

  public next(repeat = 1): void {
    this.index += repeat;
  }
}

export class BufferWriter extends Iterator {
  buffer: number[];

  constructor() {
    super();
    this.buffer = [];
  }

  public null(): void {
    this.buffer[this.index] = 0;
    this.next();
  }

  public varint(value: number): void {
    this.next(varintEncode(value, this.buffer, this.index));
  }

  public toString(): string {
    const binary = String.fromCharCode(...this.buffer);
    return btoa(binary);
  }
}

export class BufferReader extends Iterator {
  buffer: Uint8Array;

  constructor(text: string) {
    super();
    const binary = atob(text);
    const buffer = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      buffer[i] = binary.charCodeAt(i);
    }
    this.buffer = buffer;
  }

  /** Whether any byte is left to read. */
  public hasMore(): boolean {
    return this.index < this.buffer.length;
  }

  public nextByte(): number {
    if (this.index >= this.buffer.length) throw new RangeError('Deckstring ended early');
    const value = this.buffer[this.index];
    this.next();
    return value;
  }

  public nextVarint(): number {
    const { value, bytes } = varintDecode(this.buffer, this.index);
    this.next(bytes);
    return value;
  }
}
