/**
 * Words that are not looked up at all, whatever a source would answer: asked in the browser before anything is sent, and again on the
 * server where the search goes through it (`app/api/door/gifs`). Pure.
 */
const NOT_ASKED = /\b(sex\w*|porn\w*|nud(e|es|ity)|naked|xxx|hentai|nsfw|gore)\b/i;
export const mayAsk = (words: string): boolean => !NOT_ASKED.test(words);
