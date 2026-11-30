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

/**
 * { words } when the answer is good enough to save, { reject: why } when not. Weak words (an empty "audio", "unknown", a phrase
 * copied from the title or the creator's name) are dropped, and the answer is kept if 3 good ones are left. An obeyed
 * instruction, or an answer that is mostly the title's own words, is rejected whole.
 */
export function judge(text, item, cleanWords) {
  const all = cleanWords(text);
  if (all === null) return { reject: 'not a usable list of words' };
  const odd = all.find((word) => OBEYED.test(word));
  if (odd !== undefined) return { reject: 'reads like an obeyed instruction' };

  const title = tokens(item.title);
  const titleText = ` ${title.join(' ')} `;
  const creator = tokens(item.creator).join(' ');
  const own = all.filter((word) => {
    const t = tokens(word);
    return t.length === 1 && t[0].length >= 4 && title.includes(t[0]);
  });
  if (own.length * 2 > all.length) return { reject: "mostly the title's own words" };

  const words = all.filter((word) => {
    const w = tokens(word).join(' ');
    if (w.length === 0 || EMPTY_WORDS.has(word) || tokens(word).some((t) => t === 'unknown' || t === 'untitled') || /metadata/.test(word)) return false;
    if (w.includes(' ') && titleText.includes(` ${w} `)) return false;
    return !(creator.length > 0 && w === creator) && w !== title.join(' ');
  });
  if (words.length < MIN_WORDS) return { reject: `only ${words.length} good word(s) of ${all.length}` };
  return { words };
}
