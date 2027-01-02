import { MESSAGE_MAX_LENGTH } from './rules';

/**
 * A comment left at a moment of what is on, told from what is only said in a room. Nothing new is kept for it: a comment's words
 * begin with its moment ("3:12 the wind here") and the line's own second (`mediaSeconds`) is that very moment. Everything else is
 * chat, the lines from before this was there too. A line somebody types that way at that moment is a comment as well, as it reads.
 * Both halves must agree, so "10:30 I am off to bed" stays chat.
 */

/** `3:12`, or `1:03:12` past the hour. */
export function momentWords(seconds: number): string {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const two = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  return hours > 0 ? `${hours}:${two(minutes)}:${two(whole % 60)}` : `${minutes}:${two(whole % 60)}`;
}

/** The line as it is kept: its moment first, never longer than a line may be. */
export function remarkBody(words: string, at: number): string {
  return `${momentWords(at)} ${words.trim()}`.slice(0, MESSAGE_MAX_LENGTH);
}

/** The moment and the words of a comment; null for chat. */
export function readRemark(line: { body: string; mediaSeconds: number }): { at: number; words: string } | null {
  const found = /^((?:\d{1,3}:)?\d{1,2}:\d\d) (\S[\s\S]*)$/.exec(line.body);
  if (found === null || momentWords(line.mediaSeconds) !== found[1]) return null;
  return { at: Math.floor(line.mediaSeconds), words: found[2] };
}
