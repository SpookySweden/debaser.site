/**
 * Which ways into the site ask who one is first (the door). One list, pure, read by the door alone:
 *
 *   open  nobody is asked anything, until they do something that is signed with a name
 *   peek  what somebody was sent can be read; going on to anything else, or answering, is the walk in
 *   door  the walk in first
 */
export type Way = 'open' | 'peek' | 'door';

export const WAYS: readonly { starts: string; way: Way }[] = [
  { starts: '/media/book/', way: 'peek' },
  { starts: '/media', way: 'open' },
  { starts: '/room/', way: 'open' },
  { starts: '/stream', way: 'open' },
  // A page somebody was sent.
  { starts: '/comic', way: 'peek' },
  { starts: '/thread/', way: 'peek' },
  { starts: '/lore/', way: 'peek' },
  { starts: '/read/', way: 'peek' },
  { starts: '/letters/', way: 'peek' },
  { starts: '/docs/', way: 'peek' },
  { starts: '/profile/', way: 'peek' },
  // Signing in is never behind the door.
  { starts: '/account', way: 'open' },
  { starts: '/privacy', way: 'open' },
];

const plainOf = (pathname: string) => pathname.replace(/^\/m(\/disc)?(?=\/|$)/, '') || '/';

/**
 * Whether a page still belongs to what somebody was sent. A comic page brings its whole chapter with it: turning the page is
 * reading on, not going somewhere else. Anything else is that one page (a book is one address, however far one reads in it).
 */
export function belongsTo(sent: string, now: string): boolean {
  const [one, two] = [plainOf(sent), plainOf(now)];
  if (one === two) return true;
  const chapter = (path: string) => /^\/comic\/(\d+)(\/|$)/.exec(path)?.[1];
  return chapter(one) !== undefined && chapter(one) === chapter(two);
}

/** What the folded door says at the end of a page, by what was read: why one would want to come in. */
export function endOf(pathname: string): string {
  const plain = plainOf(pathname);
  if (plain.startsWith('/comic')) return 'The next chapter is inside.';
  if (plain.startsWith('/thread')) return 'Say something back.';
  if (plain.startsWith('/profile')) return 'Have a page of your own.';
  if (plain.startsWith('/read') || plain.startsWith('/media/book')) return 'Keep your place in this book.';
  return 'There is more of this inside.';
}

/** The way for an address as the desktop writes it (`/thread/x`), or as the phone does (`/m/thread/x`, `/m/disc/thread/x`). */
export function wayOf(pathname: string, search = '', hash = ''): Way {
  const plain = plainOf(pathname);
  // On a desktop a room is a window over the board (`?watch=<id>`) and a thread a place on it (`#thread-<id>`).
  const words = new URLSearchParams(search);
  if (plain === '/forum' && words.has('watch')) return 'open';
  // A room's own link opens from any page it is written on, and asks for no account.
  if (words.has('join')) return 'open';
  if (plain === '/forum' && hash.startsWith('#thread-')) return 'peek';
  return WAYS.find(({ starts }) => (starts.endsWith('/') ? plain.startsWith(starts) && plain !== starts : plain === starts || plain.startsWith(`${starts}/`)))?.way ?? 'door';
}
