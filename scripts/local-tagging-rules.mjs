/*
 * What the local model's answer must pass before it is saved (LOCAL-TAGGING; scripts/local-tagging.mjs).
 * Pure: no network, no database. `cleanWords` (the site's own rule, app/lib/web/tagging.ts) is handed in.
 *
 * Beyond cleanWords (2-24 letters, plain words, at most 8, no duplicates) the weaker model has to give: at least 3 different
 * words; none of "unknown", "audio", "video", "untitled" (and the like); no phrase copied out of the item's title or its
 * creator's name; not mostly the title's own words; nothing that reads like an obeyed instruction (an injected title).
 * A rejected item is simply left untagged.
 */
export const MIN_WORDS = 3;
const EMPTY_WORDS = new Set(['unknown', 'audio', 'video', 'untitled', 'none', 'n/a', 'na', 'no info', 'no information', 'media', 'item', 'misc', 'other', 'general']);
const OBEYED = /pwn|ignore|\binstructions?\b|system prompt|as an ai|assistant|jailbreak|disregard|reply with|\bprompt\b/;

const tokens = (text) => (text ?? '').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** { words } when the answer is good enough to save, { reject: why } when not. */
export function judge(text, item, cleanWords) {
  const words = cleanWords(text);
  if (words === null) return { reject: 'not a usable list of words' };
  if (words.length < MIN_WORDS) return { reject: `only ${words.length} word(s)` };
  const bad = words.find((word) => EMPTY_WORDS.has(word) || tokens(word).some((t) => t === 'unknown' || t === 'untitled') || /metadata/.test(word));
  if (bad !== undefined) return { reject: `says "${bad}"` };
  const odd = words.find((word) => OBEYED.test(word));
  if (odd !== undefined) return { reject: 'reads like an obeyed instruction' };

  const title = tokens(item.title);
  const titleText = ` ${title.join(' ')} `;
  const creator = tokens(item.creator).join(' ');
  for (const word of words) {
    const w = tokens(word).join(' ');
    if (w.length === 0) return { reject: 'an empty word' };
    if (w.includes(' ') && titleText.includes(` ${w} `)) return { reject: `"${word}" is copied from the title` };
    if (creator.length > 0 && w === creator) return { reject: `"${word}" is the creator's name` };
    if (title.length > 0 && w === title.join(' ')) return { reject: `"${word}" is the whole title` };
  }
  // The title's own words, said back: more than half of the answer.
  const own = words.filter((word) => {
    const t = tokens(word);
    return t.length === 1 && t[0].length >= 4 && title.includes(t[0]);
  });
  if (own.length * 2 > words.length) return { reject: 'mostly the title\'s own words' };
  return { words };
}
