'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { continueHref, shelves } from '../lib/books/reading-places';
import { getBooksRepository } from '../lib/books/repository';
import type { BookPlace } from '../lib/books/types';
import { getDocsRepository } from '../lib/docs/repository';
import { docPath } from '../lib/docs/rules';
import type { DocSummary } from '../lib/docs/types';
import { commentDomId, threadDomId } from '../lib/forum/anchors';
import { displayTitle } from '../lib/forum/site-author';
import { useCatalogue } from '../lib/media/catalogue';
import { detailsLine, fileDetails, itemDetails, withFacts } from '../lib/search/row-details';
import type { SourceFacts } from '../lib/web/source-facts';
import { laterResult, queueResult, type Said } from '../lib/search/row-actions';
import { useIcons } from '../lib/search/use-icons';
import { setSearchPictures, useSearchPictures } from '../lib/search/pictures-setting';
import { arrange, type Only, type Ranks, type Sort } from '../lib/search/sort';
import { countOf, isEmpty, moreWords, TAB_PAGE, TABS, type Section, type Tab } from '../lib/search/sections';
import { useOutside, type Outside } from '../lib/search/use-outside';
import { mayAskTyped, useRested } from '../lib/search/use-rested';
import { ROWS, useSearchKeys } from '../lib/search/use-search-keys';
import { browserHref } from '../lib/seeing/address';
import { SeeLine } from './SeeKey';
import { extensionVersion } from '../lib/seeing/own-eye';
import { keptAddress, pageWords } from '../lib/seeing/pages';
import { keptPages, keptPagesOnServer, openKeptPagesOf, subscribeToKeptPages } from '../lib/seeing/pages-store';
import { useRecommendationList } from '../lib/recommendations/store';
import {
  closeSearch,
  GROUP_LIMIT,
  matchesWords,
  openSearch,
  resultLine,
  searchRequested,
  searchWindowServerState,
  searchWindowState,
  searchWords,
  subscribeToSearchWindow,
  toggleSearch,
} from '../lib/search/site-search';
import { FIELD, PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { MODULES, moduleIsOn } from '../lib/ui/modules';
import { modulesState, serverModules, subscribeToModules } from '../lib/ui/modules-slot';
import { getCanvasRepository, type StreamArtPiece } from '../lib/watch/canvas-repository';
import type { WebStreamItem } from '../lib/web/dedupe';
import { PLATFORM_LOGOS, siteLogo } from '../lib/web/icons/hosts';
import { holdsAddress } from '../lib/web/link-shape';
import { forgetAllSiteSearches, forgetSiteSearch, rememberSiteSearch, useSiteRecentSearches } from '../lib/web/recent-searches';
import { PLATFORM_LABELS } from '../lib/web/types';
import { useAuth } from './AuthProvider';
import { useComms } from './CommsProvider';
import DockWindow from './DockWindow';
import { useForum } from './ForumProvider';
import { PROBLEM_WORDS, canRetry } from './media-card/site-results';
import { RecentSearches } from './media-search/SearchPieces';
import { useSites } from './media-card/use-sites';
import { useModeration } from './ModerationProvider';
import SearchPreview from './search/SearchPreview';
import SearchRow, { type Row, type RowPick } from './search/SearchRow';
import SearchSort from './search/SearchSort';
import SearchSuggest from './search/SearchSuggest';
import SearchTabs from './search/SearchTabs';
import TmdbCredit from './search/TmdbCredit';
import { useWatchLater } from './WatchLaterKey';
import { useResting } from '../lib/ui/resting';

/**
 * The SEARCH window (SPEC-forum-v3.md, S1B and S2A): one box for the whole site, opened by `[ ⌕ SEARCH ]` on the top bar or
 * Ctrl+K from any page. The site's own groups answer at once, from the lists this browser already holds or reads through
 * each page's own store; the outside platforms (MEDIA's search) arrive after as MEDIA and FILMS & SHOWS, and web sites as
 * SITES, so a slow one never holds the rest back. Results come as you type (use-rested.ts). Keys along the top show one kind alone (SPEC-search-everything.md). Every
 * other search box on the site stays as it is (S3A).
 */
export default function SearchWindow() {
  const state = useSyncExternalStore(subscribeToSearchWindow, searchWindowState, searchWindowServerState);
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const asked = search.toString();
  const query = asked.length === 0 ? '' : `?${asked}`;

  useEffect(() => {
    if (searchRequested(query)) openSearch(search.get('search') === '1' ? '' : (search.get('search') ?? ''));
  }, [query, search]);

  // However it was shut (its [ × ], the top bar's key, Ctrl+K), `?search=` is spent with it, or the next change of the
  // address would open it again.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (state.open) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    if (!searchRequested(query)) return;
    const rest = new URLSearchParams(asked);
    rest.delete('search');
    const left = rest.toString();
    router.replace(left.length === 0 ? pathname : `${pathname}?${left}`);
  }, [state.open, query, asked, pathname, router]);

  // Ctrl+K (or Cmd+K) from anywhere, unless a page keeps that key for itself (the beat box, the workbench).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('[data-own-undo], .debaser-beatbox') !== null && target !== null) return;
      // Not while typing somewhere else (a post, a doc, a field): the search box itself is the one place it may close from.
      const typing = target !== null && target.id !== 'site-search-box' && (target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]') !== null);
      if (typing) return;
      event.preventDefault();
      toggleSearch();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Closing spends `?search=` and nothing else of the address.
  const close = useCallback(() => {
    closeSearch();
    if (!searchRequested(query)) return;
    const rest = new URLSearchParams(asked);
    rest.delete('search');
    const left = rest.toString();
    router.replace(left.length === 0 ? pathname : `${pathname}?${left}`);
  }, [asked, pathname, query, router]);

  if (!state.open) return null;

  return (
    <DockWindow title="SEARCH" foldKey="search" onClose={close} id="search" defaultSize={{ w: 560, h: 640 }} minSize={{ w: 360, h: 260 }}>
      <SearchBody initial={state.words} onLeave={close} />
    </DockWindow>
  );
}

/** Whether a row could have a picture: an outside result, or a picture of the site's own. */
const hasPicture = (row: Row): boolean => row.about?.item !== undefined || row.about?.picture !== undefined;

function Group({ title, rows, onLeave, empty, note, after, pick, pictures }: { title: string; rows: Row[]; onLeave: () => void; empty?: ReactNode; note?: string; after?: ReactNode; pick: (row: Row) => RowPick; pictures: boolean }) {
  if (rows.length === 0 && empty === undefined) return null;
  return (
    <section className="mb-2" data-search-group={title}>
      <h3 className="title-line text-label font-bold text-ink">
        {title}
        {note ? <span className="font-normal text-ink-quiet"> · {note}</span> : null}
      </h3>
      {rows.length === 0 ? <p className="py-0.5 text-label text-ink">{empty}</p> : null}
      {rows.map((row) => (
        <SearchRow key={row.key} row={row} onLeave={onLeave} pick={pick(row)} pictures={pictures && rows.some(hasPicture)} />
      ))}
      {after}
    </section>
  );
}

/**
 * Whether a found web site opens in BROWSER rather than a new tab: BROWSER is on this reader's bar, and it has a way to show
 * it (the DEBASER extension, or the server's eye, which is the owner's).
 */
function useSitesInBrowser(): boolean {
  const choices = useSyncExternalStore(subscribeToModules, modulesState, serverModules);
  const browser = MODULES.find((module) => module.key === 'browser');
  const onBar = browser !== undefined && moduleIsOn(browser, choices);
  const owner = useModeration().role.moderator;
  const [extension, setExtension] = useState(false);
  useEffect(() => {
    if (!onBar || owner) return;
    let live = true;
    void extensionVersion().then((version) => live && setExtension(version !== null));
    return () => {
      live = false;
    };
  }, [onBar, owner]);
  return onBar && (owner || extension);
}

/** The window is this wide or wider: PREVIEW stands beside the results. */
const PREVIEW_FROM = 820;
function useWide(root: RefObject<HTMLElement | null>): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const node = root.current;
    if (node === null || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(([entry]) => setWide(entry.contentRect.width >= PREVIEW_FROM));
    watch.observe(node);
    return () => watch.disconnect();
  }, [root]);
  return wide;
}

export function SearchBody({ initial, onLeave }: { initial: string; onLeave: () => void }) {
  const [text, setText] = useState(initial);
  const current = text.trim();
  /** What was last searched with Enter; web sites and films are asked for these words alone. */
  const [asked, setAsked] = useState(initial.trim());
  /** What the outside platforms were last asked for. */
  const [rested, askOutside] = useRested(current, initial.trim());
  const recent = useSiteRecentSearches();
  /** Goes up with every press of SEARCH, so a web search that failed is asked again. */
  const [turn, setTurn] = useState(0);
  const [tab, setTab] = useState<Tab>('all');
  const [sort, setSort] = useState<Sort>('best');
  const [only, setOnly] = useState<Only | null>(null);
  /** How many of a section its own tab shows so far. */
  const [shown, setShown] = useState(TAB_PAGE);
  const tabsTop = useRef<HTMLDivElement>(null);
  const pick = (next: Tab) => {
    setTab(next);
    setShown(TAB_PAGE);
    setSaid(null);
    // A MORE key is at the foot of the list: the tab it opens starts at its keys.
    requestAnimationFrame(() => tabsTop.current?.scrollIntoView({ block: 'nearest' }));
  };
  const box = useRef<HTMLInputElement>(null);
  // On opening, and on coming back from a fold, the keyboard is in the box.
  const resting = useResting();
  useEffect(() => {
    if (!resting) box.current?.focus({ preventScroll: true });
  }, [resting]);
  const root = useRef<HTMLDivElement>(null);
  const wide = useWide(root);
  const pictures = useSearchPictures();
  /** The row the PREVIEW shows, and the one tab stop among the rows. */
  const [picked, setPicked] = useState<string | null>(null);
  /** What Q or L just did, until another row or tab is picked. */
  const [said, setSaid] = useState<Said | null>(null);
  /** Goes up when ← or → changes tab, so its first row takes the keyboard once it is drawn. */
  const [walked, setWalked] = useState(0);
  useEffect(() => {
    if (walked === 0) return;
    const first = root.current?.querySelector<HTMLElement>(ROWS);
    (first ?? box.current)?.focus();
  }, [walked]);
  const { me: laterMe, later } = useWatchLater();
  // The site's own things follow every letter.
  const typed = useDeferredValue(text);
  const words = useMemo(() => searchWords(typed), [typed]);
  const { user } = useAuth();
  const me = user?.id ?? null;

  // The lists the site's own groups read, each through its page's own store (and so its own database rules).
  const forum = useForum();
  const { accounts } = useComms();
  const catalogue = useCatalogue();
  const recommendations = useRecommendationList('public', me);
  const [docs, setDocs] = useState<DocSummary[]>([]);
  const [places, setPlaces] = useState<BookPlace[]>([]);
  /** The art shelf's drawings (SPEC-forum-v3.md: DRAWINGS, with MADE), read once like the docs. */
  const [drawings, setDrawings] = useState<StreamArtPiece[]>([]);
  useEffect(() => {
    let live = true;
    void getCanvasRepository()
      .listPieces({ includeHidden: false })
      .then((found) => live && setDrawings(found))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  // BROWSER's kept pages.
  const kept = useSyncExternalStore(subscribeToKeptPages, keptPages, keptPagesOnServer);
  useEffect(() => void openKeptPagesOf(me), [me]);
  useEffect(() => {
    let live = true;
    void getDocsRepository(me)
      .listDocs()
      .then((found) => live && setDocs(found))
      .catch(() => undefined);
    if (me !== null)
      void getBooksRepository()
        .places(me)
        .then((found) => live && setPlaces(found))
        .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [me]);

  const groups = useMemo(() => {
    if (words.length === 0) return null;
    const posts: Row[] = [];
    for (const thread of forum.threads) {
      if (matchesWords(words, displayTitle(thread), thread.body, thread.author.displayName))
        posts.push({ key: thread.id, href: `/forum#${threadDomId(thread.id)}`, text: `${displayTitle(thread)} · ${thread.author.displayName}`, about: { words: resultLine(thread.body, 300) }, ranks: { at: Date.parse(thread.createdAt) } });
      for (const comment of thread.comments)
        if (matchesWords(words, comment.body, comment.author.displayName))
          posts.push({ key: comment.id, href: `/forum#${commentDomId(comment.id)}`, text: `${comment.author.displayName}: "${resultLine(comment.body, 70)}" in ${displayTitle(thread)}`, about: { words: resultLine(comment.body, 300) }, ranks: { at: Date.parse(comment.createdAt) } });
    }
    // The directory's accounts, and anybody with an account who has written on the board (the directory may not list them yet).
    const named = new Map<string, string>();
    for (const account of accounts) named.set(account.id, account.displayName);
    for (const thread of forum.threads) {
      if (thread.author.id !== null && !named.has(thread.author.id)) named.set(thread.author.id, thread.author.displayName);
      for (const comment of thread.comments) if (comment.author.id !== null && !named.has(comment.author.id)) named.set(comment.author.id, comment.author.displayName);
    }
    const people = [...named]
      .filter(([, name]) => matchesWords(words, name))
      .map(([id, name]) => ({ key: id, href: `/profile/${encodeURIComponent(id)}`, text: name }));
    const docRows = docs
      .filter((doc) => matchesWords(words, doc.title, doc.summary))
      .map((doc) => ({ key: doc.id, href: docPath(doc), text: `${doc.title}${doc.slug === null ? '' : ' · LORE'}`, about: { words: doc.summary } }));
    const files = catalogue.items
      .filter((item) => matchesWords(words, item.title, item.kind))
      .map((item) => ({ key: item.id, href: `/files?kind=${item.kind}`, text: item.title, source: item.kind.toUpperCase(), details: detailsLine(fileDetails(item)), about: { words: item.credit, picture: item.kind === 'image' ? item.src : undefined }, ranks: { at: Date.parse(item.createdAt) || undefined, is: item.kind === 'video' ? (['video'] as const) : [] } }));
    const drawingRows = drawings
      .filter((piece) => matchesWords(words, piece.canvas.title, piece.canvas.hostLabel, piece.canvas.savedByLabel ?? ''))
      .map((piece) => ({ key: piece.canvas.id, href: '/media?art=1', text: `${piece.canvas.title || 'A DRAWING'} · ${piece.canvas.savedByLabel ?? piece.canvas.hostLabel}` }));
    const recs = (recommendations.value ?? [])
      .filter((rec) => matchesWords(words, rec.title, rec.message, rec.senderName))
      .map((rec) => ({ key: rec.id, href: rec.forumThreadId === null ? '/recommendations' : `/forum#${threadDomId(rec.forumThreadId)}`, text: `${rec.title}${rec.senderName ? ` · ${rec.senderName}` : ''}`, about: { words: rec.message } }));
    const { reading, read } = shelves(places);
    const books = [...reading, ...read]
      .filter((place) => matchesWords(words, place.title))
      .map((place) => ({ key: place.bookRef, href: continueHref(place.bookRef), text: place.title || 'A BOOK', ranks: { is: ['book'] as const } }));
    const pages = kept
      .filter((page) => !page.tags.includes('OWN WEB') && matchesWords(words, ...pageWords(page)))
      .map((page) => ({ key: page.id, href: browserHref(null), see: page.hasCopy ? keptAddress(page.id) : page.address, text: `${page.title} · ${page.site}` }));
    return { posts, people, docRows, files, drawingRows, recs, books, pages };
  }, [kept, words, forum.threads, accounts, docs, catalogue.items, drawings, recommendations.value, places]);

  // Never an address to the web search or the film search; MEDIA's own search takes a pasted link.
  const siteWords = asked.length === 0 || holdsAddress(asked) ? null : asked;
  // MEDIA: its own search, shown after the site's groups (S1B).
  const media = useOutside(rested, undefined, rested !== asked);
  /** MEDIA has, or is about to have, something to say about what is in the box. */
  const outside = current === asked || mayAskTyped(current);
  const waiting = media.asking || (current !== rested && media.items.length === 0);
  /** The box still holds what was searched with Enter. */
  const entered = current === asked;
  // FILMS & SHOWS: the search above never asks KINO (TMDB's films and shows), so it is asked on its own, for the release
  // year and the seasons (Luke, 2026-12-23: "media needs its date attatched like rarbg does").
  const films = useOutside(siteWords ?? '', 'kino');

  // SITES: web pages for the words, asked only once they are searched for (never while typing).
  const sites = useSites(siteWords, turn);
  const inBrowser = useSitesInBrowser();
  const found = sites.answer !== null && 'sites' in sites.answer ? sites.answer : null;
  const problem = sites.answer !== null && 'problem' in sites.answer ? sites.answer.problem : null;
  const siteRows: Row[] = (found?.sites ?? []).map((site) => {
    // The route sends each site with the pass for its logo (api/web/sites).
    const logo = siteLogo(site.address, (site as { pass?: string }).pass) ?? undefined;
    return inBrowser
      ? { key: site.address, href: browserHref(site.address), see: site.address, text: site.title, maker: site.site, logo, about: { words: site.says }, ranks: { is: ['site'] as const } }
      : { key: site.address, href: site.address, outside: true, text: site.title, maker: site.site, logo, about: { words: site.says }, ranks: { is: ['site'] as const } };
  });
  // The shared words for a slow search speak of MEDIA's results, which this window does not call that.
  const siteLine = problem === 'slow' ? 'THE WEB SEARCH TOOK TOO LONG.' : problem !== null ? PROBLEM_WORDS[problem] : found !== null ? 'NO SITES FOUND.' : sites.slow ? 'STILL ASKING THE WEB...' : 'ASKING THE WEB...';

  const total = groups === null ? 0 : Object.values(groups).reduce((sum, rows) => sum + rows.length, 0);

  const sections: Section[] =
    groups === null
      ? []
      : [
          { title: 'POSTS & REPLIES', tab: 'posts', rows: groups.posts },
          { title: 'PEOPLE', tab: 'people', rows: groups.people },
          { title: 'DOCS & LORE', tab: 'docs', rows: groups.docRows },
          { title: 'FILES & TRACKS', tab: 'files', rows: groups.files },
          { title: 'DRAWINGS', tab: 'yours', rows: groups.drawingRows },
          { title: 'RECOMMENDATIONS', tab: 'yours', rows: groups.recs },
          { title: 'YOUR BOOKS', tab: 'books', rows: groups.books },
          { title: 'PAGES', tab: 'yours', rows: groups.pages },
          {
            title: 'MEDIA',
            tab: 'media',
            rows: outside ? media.items.map((item) => mediaRow(item, media.facts[item.id])) : [],
            empty: !outside ? (holdsAddress(current) ? 'PRESS ENTER TO LOOK UP AN ADDRESS.' : 'TYPE 3 LETTERS, OR PRESS ENTER.') : waiting ? 'ASKING THE OUTSIDE PLATFORMS...' : media.failed ? 'THE OUTSIDE PLATFORMS DID NOT ANSWER.' : 'NOTHING OUTSIDE.',
            more: outside && media.more,
            asking: outside && waiting,
          },
          ...(holdsAddress(current)
            ? []
            : !entered || siteWords === null
              ? ([{ title: 'SITES', tab: 'sites', rows: [], empty: 'PRESS ENTER FOR WEB SITES, FILMS AND SHOWS.' }] satisfies Section[])
              : ([
                {
                  title: 'FILMS & SHOWS',
                  tab: 'media',
                  rows: films.items.map(filmRow),
                  empty: films.asking ? 'ASKING FOR FILMS AND SHOWS...' : films.failed ? 'THE FILM SEARCH DID NOT ANSWER.' : 'NO FILMS OR SHOWS.',
                  more: films.more,
                  asking: films.asking,
                },
                { title: 'SITES', tab: 'sites', rows: siteRows, empty: siteLine, note: found !== null && siteRows.length > 0 ? `VIA ${found.source}` : undefined, asking: sites.answer === null },
              ] satisfies Section[])),
        ];

  // SORT and the filters apply to every section before the tabs count them. Filtered to nothing, a section says nothing.
  const arranged = sections.map((section) => {
    const rows = arrange(section.rows, sort, only);
    return { ...section, rows, empty: only !== null && rows.length === 0 && !section.asking ? undefined : section.empty };
  });

  /** Where a section's next page comes from, for those whose source has pages. */
  const pages: Partial<Record<string, Outside>> = { MEDIA: media, 'FILMS & SHOWS': films };
  /** What stands under a section's rows besides its MORE key. */
  const extras: Partial<Record<string, ReactNode>> = {
    'FILMS & SHOWS': films.items.length > 0 ? <TmdbCredit /> : null,
    SITES:
      entered && problem !== null && canRetry(problem) ? (
        <button type="button" onClick={sites.retry} className={PLATE} {...explain('Asks the web search again for the same words.', 'For when it was busy, slow or did not answer.')}>
          [ TRY AGAIN ]
        </button>
      ) : null,
  };

  /** A section's MORE key: in ALL it opens the section's tab; in the tab it shows the next ones, then asks the source for more. */
  const moreKey = (section: Section, held: number) => {
    const source = pages[section.title];
    if (held === 0 && section.more !== true) return null;
    const press = tab === 'all' ? () => pick(section.tab) : held > 0 ? () => setShown((count) => count + TAB_PAGE) : source?.askMore;
    return (
      <button
        type="button"
        onClick={press}
        disabled={tab !== 'all' && held === 0 && source?.askingMore === true}
        className={PLATE}
        data-search-more={section.title}
        {...explain('Shows more of this section.', 'From ALL it opens the tab that holds it; inside a tab it lists the next ones.')}
      >
        {moreWords(held, section.more === true)}
      </button>
    );
  };

  const drawn = arranged.filter((section) => (tab === 'all' || section.tab === tab) && (section.rows.length > 0 || section.empty !== undefined));
  const limit = tab === 'all' ? GROUP_LIMIT : shown;
  // The logos of the rows on screen, filled in as SERVER has them.
  const onShow = drawn.flatMap((section) => section.rows.slice(0, limit));
  const icons = useIcons(onShow.flatMap((row) => row.logo ?? []), onShow.flatMap((row) => row.makerIcon?.ref ?? []));
  const rowsOf = (section: Section) =>
    section.rows.slice(0, limit).map((row) => ({
      ...row,
      ...(row.logo === undefined ? {} : { logo: { ...row.logo, src: icons[row.logo.host] } }),
      ...(row.makerIcon === undefined ? {} : { makerIcon: { ...row.makerIcon, src: icons[row.makerIcon.ref] } }),
    }));
  const rowId = (section: Section, row: Row) => `${section.title}|${row.key}`;
  const onScreen = drawn.flatMap((section) => rowsOf(section).map((row) => ({ id: rowId(section, row), row })));
  // The picked row, or the first when nothing is picked or what was picked has gone.
  const at = onScreen.find((each) => each.id === picked) ?? onScreen[0];

  const pickRow = (id: string) => {
    if (id === picked) return;
    setPicked(id);
    setSaid(null);
  };
  const itemOf = (id: string) => onScreen.find((each) => each.id === id)?.row.about?.item;
  const queue = (item: WebStreamItem) => void queueResult(item, user?.id ?? null).then(setSaid);
  const onKeyDown = useSearchKeys(root, box, {
    step: (by) => {
      const open = TABS.filter((each) => each.id === 'all' || each.id === tab || !isEmpty(countOf(arranged, each.id)));
      const next = open[(open.findIndex((each) => each.id === tab) + by + open.length) % open.length];
      pick(next.id);
      setWalked((times) => times + 1);
    },
    queue: (id) => {
      const item = itemOf(id);
      if (item === undefined) setSaid({ words: 'THIS ONE CAN’T GO IN A QUEUE.', fault: true });
      else queue(item);
    },
    later: (id) => {
      const item = itemOf(id);
      if (item === undefined) setSaid({ words: 'ONLY OUTSIDE VIDEO, SOUND, PICTURES AND READING GO ON WATCH LATER.', fault: true });
      else void laterResult(item, laterMe, later).then(setSaid);
    },
    leave: onLeave,
  });

  /** Enter, [ SEARCH ], a recent search or a suggestion: everything is asked, and the words are kept as recent. */
  const searchFor = (next: string) => {
    const words = next.trim();
    setText(next);
    setAsked(words);
    askOutside(words);
    setTurn((now) => now + 1);
    setShown(TAB_PAGE);
    setSaid(null);
    rememberSiteSearch(words);
  };
  /** A result was opened: what was typed to find it is worth keeping too. */
  const opened = () => {
    rememberSiteSearch(current);
    onLeave();
  };
  const pickSearch = (next: string) => {
    searchFor(next);
    box.current?.focus();
  };

  return (
    // ESC is this window's: back to the box first, then shut (DockWindow `keepsEscape` leaves it to us).
    <div data-site-search data-keeps-escape ref={root} onKeyDown={onKeyDown}>
      <form
        className="mb-2 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          searchFor(text);
        }}
      >
        <label htmlFor="site-search-box" className="sr-only">
          Search the whole site
        </label>
        <input
          id="site-search-box"
          ref={box}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setShown(TAB_PAGE);
            setSaid(null);
          }}
          placeholder="POSTS, PEOPLE, DOCS, FILES, BOOKS..."
          className={`${FIELD} min-w-0 flex-1`}
          maxLength={200}
        />
        <button type="submit" className={PLATE} {...explain('Searches the whole site for what you typed in the box.', 'The site\x27s own things and the outside platforms already follow as you type; this, or Enter in the box, also asks for web sites, films and shows.')}>
          [ SEARCH ]
        </button>
      </form>
      <SeeLine words={text} onLeave={onLeave} />
      {/* Recent searches while the box is empty, suggestions for a search made. The line keeps its height as they come. */}
      <div className="mb-1 min-h-6">
        {current === '' ? <RecentSearches recent={recent} onPick={pickSearch} onForget={forgetSiteSearch} onForgetAll={forgetAllSiteSearches} /> : null}
        <SearchSuggest words={entered && siteWords !== null ? siteWords : ''} onPick={pickSearch} />
      </div>

      {groups === null ? (
        <p className="p-1 text-label text-ink">THE SITE&apos;S OWN THINGS FIRST, THEN THE OUTSIDE PLATFORMS AND THE WEB. CTRL+K OPENS THIS FROM ANY PAGE.</p>
      ) : (
        <>
          <div ref={tabsTop}>
            <SearchTabs sections={arranged} current={tab} onPick={pick} />
            <SearchSort
              sort={sort}
              only={only}
              onSort={(next) => {
                setSort(next);
                setShown(TAB_PAGE);
              }}
              onOnly={(next) => {
                setOnly(next);
                setShown(TAB_PAGE);
              }}
            />
            <div className="mb-1 flex justify-end">
              <button type="button" aria-pressed={pictures} onClick={() => setSearchPictures(!pictures)} className={pictures ? PLATE_PRESSED : PLATE} data-search-pictures={pictures ? 'on' : 'off'} {...explain('Starts each result with a small picture, or takes them away.', 'Off at first, as pictures change how the list looks. This browser remembers your choice.')}>
                [ PICTURES ]
              </button>
            </div>
          </div>
          {/* The key hint and what Q or L did share one place, so nothing under them moves. */}
          <div className="mb-1 grid text-label">
            <p className={`col-start-1 row-start-1 text-ink-quiet max-sm:hidden ${said === null ? '' : 'invisible'}`}>↑ ↓ WALK · ← → TABS · ENTER OPENS · Q QUEUES · L SAVES · ESC BACK</p>
            <p role="status" className={`col-start-1 row-start-1 ${said?.fault ? 'w-fit self-start bg-bubble-pale px-1 text-ink-bar' : 'text-ink'}`} data-search-said>
              {said?.words}
            </p>
          </div>
          <div className={wide ? 'flex items-start gap-3' : undefined}>
            <div className="min-w-0 flex-1">
          {tab === 'all' && total === 0 ? <p className="p-1 text-key font-bold text-ink">NOTHING ON THE SITE MATCHES.</p> : null}
          {tab !== 'all' && drawn.length === 0 ? <p className="p-1 text-key font-bold text-ink">NOTHING IN {TABS.find((each) => each.id === tab)?.label}.</p> : null}
          {drawn.map((section) => {
            const rows = rowsOf(section);
            return (
              <Group
                key={section.title}
                pick={(row) => ({ id: rowId(section, row), tabbable: at?.id === rowId(section, row), shown: wide && at?.id === rowId(section, row), onPick: pickRow })}
                title={section.title}
                pictures={pictures}
                note={section.note}
                rows={rows}
                onLeave={opened}
                empty={section.empty}
                after={
                  <>
                    {moreKey(section, section.rows.length - rows.length)}
                    {extras[section.title]}
                  </>
                }
              />
            );
          })}
          {tab === 'all' || tab === 'media' ? (
            <p className="pt-1">
              <Link href={`/media?q=${encodeURIComponent(current)}`} onClick={opened} className={PLATE} {...explain('Goes to MEDIA with the same search, to see every outside result.', 'This window shows the first pages from the outside platforms. MEDIA shows them all, with its filters and players.')}>
                [ ALL OF IT IN MEDIA → ]
              </Link>
            </p>
          ) : null}
            </div>
            {wide ? <SearchPreview row={at?.row ?? null} onLeave={opened} onQueue={queue} /> : null}
          </div>
        </>
      )}
    </div>
  );
}

/** A result's date for NEWEST: its own, never the moment it was read. */
function dated(item: WebStreamItem): number | undefined {
  const released = item.media?.details?.date;
  if (released !== undefined) return Date.parse(released) || undefined;
  return item.publishedAt === item.fetchedAt ? undefined : Date.parse(item.publishedAt) || undefined;
}

const BOOKS: readonly string[] = ['books', 'audiobooks', 'standard_ebooks', 'ipfs', 'anna'];

/** One of MEDIA's results as a row, with what its source also said. */
function mediaRow(item: WebStreamItem, facts: SourceFacts = {}): Row {
  const ranks: Ranks = { at: dated(item), count: facts.count, source: item.platform, is: [...(item.live ? (['live'] as const) : []), ...(item.kind === 'video' ? (['video'] as const) : []), ...(BOOKS.includes(item.platform) || item.kind === 'text' ? (['book'] as const) : [])] };
  const makerIcon = facts.makerIcon === undefined ? undefined : { ref: facts.makerIcon };
  return { key: `${item.platform}-${item.id}`, href: item.url, text: item.title, maker: item.creator, makerIcon, source: PLATFORM_LABELS[item.platform], logo: PLATFORM_LOGOS[item.platform], details: detailsLine(withFacts(itemDetails(item), item, facts)), outside: true, about: { words: item.description, item }, ranks };
}

/** A film or show: its row opens MEDIA's KINO search for the title, where the WATCH key lists every way to watch it. */
function filmRow(item: WebStreamItem): Row {
  return {
    key: item.id,
    href: `/media?${new URLSearchParams({ q: item.title, in: 'kino' })}`,
    text: item.title,
    source: item.media?.type === 'tv' ? 'SHOW' : 'FILM',
    details: detailsLine(itemDetails(item)),
    ranks: { at: dated(item), is: [item.media?.type === 'tv' ? 'show' : 'film'] },
    about: { words: item.description, item },
  };
}
