/**
 * Which ways into the site ask for a name first (docs: the door). One list, pure, read by the door alone:
 *
 *   open  nobody is asked anything, until they do something that is signed with a name
 *   peek  the page somebody was sent can be read; going on to anything else asks for a name
 *   door  a name first
 *
 * Two are settled: MEDIA by its own address and a room by its link stay open. The others are one word each to change.
 */
export type Way = 'open' | 'peek' | 'door';

export const WAYS: readonly { starts: string; way: Way }[] = [
  // Settled.
  { starts: '/media', way: 'open' },
  { starts: '/room/', way: 'open' },
  { starts: '/stream', way: 'open' },
  // Not settled: a page somebody was sent.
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

/** The way for an address as the desktop writes it (`/thread/x`), or as the phone does (`/m/thread/x`, `/m/disc/thread/x`). */
export function wayOf(pathname: string): Way {
  const plain = pathname.replace(/^\/m(\/disc)?(?=\/|$)/, '') || '/';
  return WAYS.find(({ starts }) => plain === starts.replace(/\/$/, '') || plain.startsWith(starts.endsWith('/') ? starts : `${starts}/`))?.way ?? 'door';
}
