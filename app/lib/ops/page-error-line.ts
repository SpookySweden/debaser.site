/**
 * WRITTEN DOWN FOR REPAIR (2026-12-19): the one line a broken piece of a page leaves in the site's log, and the cleaning its
 * words go through, in the browser before it is sent (`./page-errors.ts`) and again on the server before it is written
 * (`app/api/page-error/route.ts`), which trusts nobody. Pure, so a check can hold it (`Temp/check-page-errors.cjs`).
 *
 * It says what broke and where, never who: no name, address, id, search, or word somebody typed or kept.
 */
export type PageErrorLine = {
  /** The piece, in the plain words `app/layout.tsx` gives it ("the player bar"). */
  piece: string;
  message: string;
  stack: string;
  /** What React was drawing, innermost first. */
  where: string;
  /** The page, in the site's own words only (`pagePath`). */
  path: string;
  /** Seconds since the page loaded. */
  after: number;
  /** Whether somebody was signed in, never who. Null while the page did not know yet. */
  signedIn: boolean | null;
  /** The background behind the site. */
  sky: string;
  /** "Chrome 143". */
  browser: string;
  /** "1440x900". */
  window: string;
};

/** The most of each, in characters. */
export const MOST = { piece: 80, message: 300, stack: 1500, where: 800 } as const;

/**
 * Words fit for the log: one line, with nothing in it that could name a person or repeat what one typed. Addresses lose
 * their query and hash first (they hold searches and tokens), then come the things that are somebody's: an e-mail or internet
 * address, an id, a key. Every pattern is bounded, so no words anybody sends can keep the server busy.
 */
export function cleanWords(words: string, most: number): string {
  return (
    words
      .slice(0, most * 4)
      .split(/[\r\n]+/)
      .map((row) => row.trim())
      .filter((row) => row !== '')
      .join(' | ')
      .replace(/(\/[^\s?#"'()<>]{0,300})[?#][^\s"'()<>]*/g, '$1')
      // What a browser quotes back when it could not read something as JSON: a stored thing, or a typed one. Elsewhere a quoted
      // sentence goes and one quoted word of code stays.
      .replace(/JSON/.test(words) ? /"[^]*"/ : /"[^"\s]*\s[^"]*"/g, '"..."')
      .replace(/[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63})+/g, '<address>')
      .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b|\b(?:[\da-f]{1,4}:){4,}[\da-f:]*/gi, '<address>')
      .replace(/\b[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}\b|\b[\da-f]{24,}\b|\b\d{8,}\b/gi, '<id>')
      // A key or a token: long, with small letters, capitals and digits all in it.
      .replace(/\b(?=[\w-]{0,200}\d)(?=[\w-]{0,200}[a-z])(?=[\w-]{0,200}[A-Z])[\w-]{20,}(?:\.[\w-]+)*/g, '<key>')
      // Control characters, and the unseen ones that turn a line round or hide in it.
      .replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ')
      .replace(/\p{Cf}/gu, '')
      .replace(/ {2,}/g, ' ')
      .trim()
      .slice(0, most)
  );
}

/**
 * The page's address in the site's own words: the first word (the phone's pages have two), and the two kinds of page that stand
 * under another one. What a link carries after them is somebody's id or a share link's secret, so it is only a star.
 */
export function pagePath(pathname: string): string {
  const parts = pathname.split('/').filter((part) => part !== '').slice(0, 6);
  const own = parts[0] === 'm' ? 2 : 1;
  return `/${parts.map((part, n) => (/^[a-z-]{1,24}$/.test(part) && (n < own || part === 'share' || part === 'book') ? part : '*')).join('/')}`;
}

const BROWSERS: readonly (readonly [string, RegExp])[] = [
  // Edge and Opera call themselves Chrome too, and Chrome calls itself Safari: the narrower name first.
  ['Edge', /\bEdg(?:A|iOS)?\/(\d+)/],
  ['Opera', /\bOPR\/(\d+)/],
  ['Firefox', /\b(?:Firefox|FxiOS)\/(\d+)/],
  ['Chrome', /(?:Chrome|\bCriOS)\/(\d+)/],
  ['Safari', /\bVersion\/(\d+).*Safari/],
];

/** The browser's name and version from what it calls itself: "Chrome 143". */
export function browserName(agent: string): string {
  for (const [name, look] of BROWSERS) {
    const version = look.exec(agent)?.[1];
    if (version !== undefined) return `${name} ${version}`;
  }
  return 'Other 0';
}

const KINDS: Readonly<Record<keyof PageErrorLine, (value: unknown) => boolean>> = {
  piece: (value) => typeof value === 'string' && value !== '',
  message: (value) => typeof value === 'string' && value !== '',
  stack: (value) => typeof value === 'string',
  where: (value) => typeof value === 'string',
  path: (value) => typeof value === 'string',
  after: (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0,
  signedIn: (value) => value === null || typeof value === 'boolean',
  sky: (value) => typeof value === 'string' && /^[a-z]{1,24}$/.test(value),
  browser: (value) => typeof value === 'string' && /^[A-Z][a-z]{1,11} \d{1,4}$/.test(value),
  window: (value) => typeof value === 'string' && /^\d{1,5}x\d{1,5}$/.test(value),
};

/** The line a page sent, cleaned again, or null when it is anything else: a field missing, one too many, or of another kind. */
export function readLine(text: string): PageErrorLine | null {
  let sent: unknown;
  try {
    sent = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof sent !== 'object' || sent === null || Array.isArray(sent)) return null;
  const names = Object.keys(KINDS) as (keyof PageErrorLine)[];
  if (Object.keys(sent).length !== names.length) return null;
  const line = sent as PageErrorLine;
  if (!names.every((name) => Object.prototype.hasOwnProperty.call(line, name) && KINDS[name](line[name]))) return null;
  return {
    piece: cleanWords(line.piece, MOST.piece),
    message: cleanWords(line.message, MOST.message),
    stack: cleanWords(line.stack, MOST.stack),
    where: cleanWords(line.where, MOST.where),
    path: pagePath(line.path),
    after: Math.round(line.after * 10) / 10,
    signedIn: line.signedIn,
    sky: line.sky,
    browser: line.browser,
    window: line.window,
  };
}
