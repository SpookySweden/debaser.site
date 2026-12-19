/**
 * Anna's Archive's mirror hosts, in a file the page may import: shadow-books.ts (which fetches from them) imports node:net and undici and so can
 * never be loaded by the browser, yet MEDIA's ORIGIN keys must know which kept pages are Anna's (media-origin.ts `sourcesOfSite`).
 */
export const ANNAS_HOSTS = ['annas-archive.gd', 'annas-archive.gl', 'annas-archive.pk'] as const;
