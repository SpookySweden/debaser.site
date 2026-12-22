/**
 * Whether what someone typed in the /web search box is a pasted address rather than words (SPEC-web-search.md,
 * paste-a-link). Pure and client-safe: the page uses it to send a link to the server in either scope; the
 * server (`app/lib/web/search/link.ts`) decides what, if anything, the link is.
 */

/** Long enough for a real address with its tracking parameters; the server cuts nothing, it refuses. */
export const MAX_LINK_LENGTH = 600;

export function looksLikeLink(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const text = raw.trim();
  return text.length > 0 && text.length <= MAX_LINK_LENGTH && !/\s/.test(text) && /^(https?:\/\/|www\.|m\.|youtu\.be\/|vimeo\.com\/|archive\.org\/|commons\.wikimedia\.org\/)/i.test(text);
}

/** The parts of an address: a scheme; a site's or a computer's name, or its number, with something after it; an email; a port; a `?token=...`. */
const ADDRESS_PARTS: readonly RegExp[] = [
  /:\/\//,
  /^[^/?#]*\.[^/?#.]{2,}[/?#]./,
  /(?:^|[^\p{L}\p{N}.-])(?:localhost|\d{1,3}(?:\.\d{1,3}){3}|\[[\da-f:.]*:[\da-f:.]*\])(?::\d+)?[/?#]./iu,
  /^[^@]+@[^@]+\.[^@]+$/,
  // With a letter or a dot before the port: `10:30` is a time.
  /^(?=[^/:]*[\p{L}.])[^/]*:\d{2,5}(?:\/|$)/u,
  /\?[\p{L}\p{N}]|[?#&;][^\s=?#&;]+=/u,
];

/**
 * Whether some text holds an address, whole or part of one: `https://...`, `site.net/reset?token=...`, `localhost/x`, `reset?token=...`,
 * somebody's email. It may be private, so WEB never searches for it. Wider than `looksLikeLink`, which knows only the links MEDIA can play.
 * What can't be told from words is a one-word name with only slashes after it (`router/reset/abc`, as `and/or/not`).
 * A name alone (`node.js`) is words, and so is a question: what ends or closes a word (`?`, a quote mark) is left out of the judging.
 */
export function holdsAddress(text: string): boolean {
  const link: boolean = looksLikeLink(text);
  return link || text.split(/\s+/).some((part) => ADDRESS_PARTS.some((shape) => shape.test(part.replace(/[?!.,;:'"’”)\]]+$/, ''))));
}
