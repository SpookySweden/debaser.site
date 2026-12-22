'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { type ReactNode, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { folderLabel, type FolderPath } from '../lib/audio/archive-tree';
import { MUSIC_HREF } from '../lib/audio/music-window';
import { getMusicRepository } from '../lib/audio/repository';
import { playsLabel } from '../lib/audio/vanity';
import { audioTagKey } from '../lib/audio/tags';
import type { AudioTrack } from '../lib/audio/tracks';
import { useArchiveFolders } from '../lib/audio/use-archive-folders';
import { useStreamFolds } from '../lib/watch/use-stream-folds';
import type { StreamFold } from '../lib/watch/types';
import { catalogueTrack, KIND_LABELS, useCatalogue } from '../lib/media/catalogue';
import { type Category, SECTIONS, categorise, categoryWords, folderCategoryId, groupMatches, tagCounts } from '../lib/media/categories';
import { getMediaRepository } from '../lib/media/repository';
import { STORAGE_CEILING_BYTES, formatBytes } from '../lib/media/rules';
import type { CatalogueEntry, MediaItem, MediaKind } from '../lib/media/types';
import { FIELD_TIGHT, PLATE, PLATE_LINK, PLATE_MAIN, PLATE_PRESSED, TITLE_BAR } from '../lib/ui/controls';
import { closeFloatingIfMine, floatingState, playFloating, subscribeToFloating } from '../lib/ui/floating-player';
import AudioTagChooser from './AudioTagChooser';
import AudioTagPill from './AudioTagPill';
import { useAuth } from './AuthProvider';
import { useForum } from './ForumProvider';
import MediaUploadWindow from './MediaUploadWindow';
import { useMusicPlayer } from './MusicPlayerProvider';
import NewArchiveFileWindow from './NewArchiveFileWindow';
import NewArchiveFolderWindow from './NewArchiveFolderWindow';
import PlayerBox, { PipKey, usePlayingHere } from './PlayerBox';
import ProfileLink from './ProfileLink';
import SheetImage from './SheetImage';
import { useMusicLibrary } from './MusicLibraryProvider';
import { BarredTitle, SongMenuKey, SongMenuPanel } from './SongMenu';
import StreamChatFolds from './StreamChatFolds';
import TimeStamp from './TimeStamp';
import { SendToBarKey, useBarDrag } from './BarDrop';
import { useQueueHalf } from './QueueHalf';
import QueuePictureKey from './QueuePictureKey';
import WatchInRoomKey from './WatchInRoomKey';
import AddToLetterKey from './AddToLetterKey';
import { fileMade } from '../lib/forum/made-filing';
import { explain, NOTE } from '../lib/ui/explain';

type Sort = 'newest' | 'title' | 'used';

const SORT_LABELS: Record<Sort, string> = { newest: 'NEWEST', title: 'TITLE', used: 'MOST USED' };

/** The glyph a row without a picture leads with. */
const KIND_MARKS: Record<MediaKind, string> = { image: '▦', audio: '♪', video: '▶' };

/** The section the address asks for (`/files?kind=audio`), or null for the front page. */
function kindRequested(value: string | null): MediaKind | null {
  return value === 'image' || value === 'audio' || value === 'video' ? value : null;
}

/** The tag keys the address asks for: `/files?kind=audio&tag=lo-fi`, or `&tag=lo-fi,ambient`. */
function parseTagKeys(wanted: string | null): string[] {
  if (wanted === null || wanted.length === 0) return [];

  return wanted
    .split(',')
    .map((raw) => audioTagKey(raw))
    .filter((key) => key.length > 0);
}

/** A folder as its shelf is titled: the path's own words, `HEXHAM / GRIDLOCK`, without the root's name. */
function shelfName(path: string): string {
  return path.split('/').filter((part) => part.length > 0).join(' / ');
}

/**
 * The profile a track is the song of, if any (Luke, 2026-10-25: tracks uploaded to a profile were all
 * listed as UNFILED). The owner's name is the one the use was recorded with (`SWEDEN'S PROFILE TRACK`),
 * and the version is the profile's own (`<user id>:v2`), which orders the shelf. A track somebody also
 * filed into a folder shows on both shelves (Luke, same day).
 */
function profileShelf({ item, uses }: CatalogueEntry): { owner: string; name: string; version: number } | null {
  if (item.kind !== 'audio') return null;

  const songs = uses
    .filter((use) => use.useKind === 'profile_song')
    .sort((a, b) => a.usedAt.localeCompare(b.usedAt));
  if (songs.length === 0) return null;

  const [owner, versionPart] = songs[0].useId.split(':v');
  const name = songs[0].label.replace(/'S PROFILE TRACK$/i, '').trim();
  return { owner, name: name.length === 0 ? 'SOMEONE' : name.toUpperCase(), version: Number(versionPart) || 0 };
}

/** Whether a profile song was on the site before or besides the profile: filed in a folder, or used elsewhere. */
function hasSource({ item, uses }: CatalogueEntry): boolean {
  return (item.folderPath ?? '').length > 0 || uses.some((use) => use.useKind !== 'profile_song');
}

/** Each person whose profile songs are on the shelf, A to Z, with their songs in the order they used them. */
function profilePeople(entries: CatalogueEntry[]): { key: string; title: string; entries: CatalogueEntry[] }[] {
  const byOwner = new Map<string, { name: string; songs: { version: number; entry: CatalogueEntry }[] }>();
  for (const entry of entries) {
    const profile = profileShelf(entry);
    if (profile === null) continue;
    const shelf = byOwner.get(profile.owner) ?? { name: profile.name, songs: [] };
    shelf.songs.push({ version: profile.version, entry });
    byOwner.set(profile.owner, shelf);
  }

  return [...byOwner.entries()]
    .sort(([, a], [, b]) => a.name.localeCompare(b.name))
    .map(([owner, shelf]) => ({
      key: `profile:${owner}`,
      title: shelf.name,
      entries: shelf.songs.sort((a, b) => a.version - b.version).map((song) => song.entry),
    }));
}

const fileCount = (count: number) => `${count} FILE${count === 1 ? '' : 'S'}`;

/**
 * The media catalogue (SPEC-media-catalogue.md): every file the site holds, searchable, each row opening
 * onto the file itself and the places it is used.
 *
 * It opens on categories, not files (Luke, 2026-10-31: "everything needs to be collapsed and organised").
 * The front page is the categories as keys under PICTURES / MUSIC / VIDEO, then every tag in use;
 * nothing is listed until one is pressed. The categories are worked out from each file
 * (`lib/media/categories.ts`), so nobody has to file anything for this.
 *
 * Where the reader is lives in the address, so the back key works and a link lands in the right place:
 * `?cat=<id>` is one category, `?kind=audio` one section with its categories folded (the music window's
 * ARCHIVE link still lands on the music), `?tag=lo-fi` every file wearing the tag. A search covers
 * everything and lists its matches under their categories, wherever the reader is standing.
 */
export default function MediaCatalogue() {
  const search = useSearchParams();
  const pathname = usePathname();
  const { user } = useAuth();
  const forum = useForum();
  const catalogue = useCatalogue();
  const player = useMusicPlayer();
  const folders = useArchiveFolders();

  /** Public play counts by file (SPEC-vanity.md: capped, numbers only), read once for the page. */
  const [plays, setPlays] = useState<ReadonlyMap<string, number>>(new Map());
  useEffect(() => {
    let alive = true;
    void getMusicRepository()
      .playCounts()
      .then((counts) => {
        if (alive) setPlays(counts);
      });
    return () => {
      alive = false;
    };
  }, []);

  const kind = kindRequested(search.get('kind'));
  const categoryId = search.get('cat');
  const tagKeys = useMemo(() => parseTagKeys(search.get('tag')), [search]);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('newest');
  const [openId, setOpenId] = useState<string | null>(null);
  /** The folds that are open: categories (`cat:<id>`), sub-folders (`folder:<path>`), people (`profile:<id>`). */
  const [openShelves, setOpenShelves] = useState<ReadonlySet<string>>(new Set());
  const [uploading, setUploading] = useState(false);
  const [creating, setCreating] = useState<{ kind: 'file' | 'folder'; parent: FolderPath | null } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  /**
   * `?item=<id>` (the PERSONAL SCREEN's DETAILS): that file's row, found and opened the way a new upload's is. The word leaves the
   * address once it is done, so the same key works a second time.
   */
  const asked = search.get('item');
  const [shownAsked, setShownAsked] = useState<string | null>(null);
  const askedItem = asked === null || asked === shownAsked ? undefined : catalogue.items.find((item) => item.id === asked);
  if (asked === null && shownAsked !== null) setShownAsked(null);
  if (askedItem !== undefined) {
    setShownAsked(askedItem.id);
    setQuery(askedItem.title);
    setOpenId(`|${askedItem.id}`);
  }
  useEffect(() => {
    if (shownAsked === null) return;
    const address = new URL(window.location.href);
    if (!address.searchParams.has('item')) return;
    address.searchParams.delete('item');
    window.history.replaceState(null, '', `${address.pathname}${address.search}`);
  }, [shownAsked]);

  const searching = query.trim().length > 0;

  const sorted = useMemo(
    () =>
      [...catalogue.entries].sort((a, b) => {
        if (sort === 'title') return a.item.title.localeCompare(b.item.title);
        if (sort === 'used') return b.uses.length - a.uses.length || b.item.createdAt.localeCompare(a.item.createdAt);
        return b.item.createdAt.localeCompare(a.item.createdAt);
      }),
    [catalogue.entries, sort],
  );

  const folderPaths = useMemo(() => folders.folders.map((folder) => folder.path), [folders.folders]);
  const categories = useMemo(() => categorise(sorted, folderPaths), [sorted, folderPaths]);
  /** The video playing as the reader arrived: its shelf and its fold start open, so its row can take the video back. */
  const [arrivedPlaying] = useState(() => floatingState().entry?.id ?? null);
  /** Until the reader presses a fold: after that, shutting one is their choice, and the video floats. */
  const [arrivalFolds, setArrivalFolds] = useState(true);
  const arrivalShelf = useMemo(() => {
    const holding = categories.find((candidate) => candidate.entries.some(({ item }) => `file:${item.id}` === arrivedPlaying));
    return holding === undefined ? null : `cat:${holding.id}`;
  }, [categories, arrivedPlaying]);
  const tags = useMemo(() => tagCounts(catalogue.entries, audioTagKey), [catalogue.entries]);

  /** A search or a tag: the matches, grouped under their categories. Null when neither is asked for. */
  const matches = useMemo(() => {
    if (!searching && tagKeys.length === 0) return null;

    const needle = query.trim().toLowerCase();
    const needleKey = audioTagKey(query);
    const found = sorted.filter((entry) => {
      const { item } = entry;
      if (tagKeys.length > 0 && !item.tags.some((tag) => tagKeys.includes(audioTagKey(tag)))) return false;
      if (needle.length === 0) return true;

      return (
        item.title.toLowerCase().includes(needle) ||
        item.credit.toLowerCase().includes(needle) ||
        item.uploadedByLabel.toLowerCase().includes(needle) ||
        (item.folderPath ?? '').toLowerCase().includes(needle) ||
        categoryWords(entry).includes(needle) ||
        item.tags.some((tag) => audioTagKey(tag) === needleKey || tag.toLowerCase().includes(needle))
      );
    });

    return { count: found.length, groups: groupMatches(found, categories) };
  }, [searching, tagKeys, query, sorted, categories]);

  /** Every stream that played a video, for the STREAM CHAT folds under each (SPEC-watch-together.md). */
  const videoIds = useMemo(() => catalogue.entries.filter(({ item }) => item.kind === 'video').map(({ item }) => item.id), [catalogue.entries]);
  const streamFolds = useStreamFolds(videoIds);

  // A music folder's address is its own name, so one not found yet (the folder list still loading, or
  // nothing filed in it) is shown empty rather than NOT FOUND.
  const category: Category | undefined =
    categoryId === null
      ? undefined
      : (categories.find((candidate) => candidate.id === categoryId) ??
        (categoryId.startsWith(folderCategoryId('')) && categoryId.length > folderCategoryId('').length
          ? { id: categoryId, kind: 'audio', label: categoryId.slice(folderCategoryId('').length), entries: [], folderPath: categoryId.slice(folderCategoryId('').length) }
          : undefined));
  /** The music is being looked at: the shelf's own keys (new folder, new file) take UPLOAD's place. */
  const onMusic = kind === 'audio' || category?.kind === 'audio';

  const share = Math.min(1, catalogue.bytesUsed / STORAGE_CEILING_BYTES);

  /** Opens a fold that is shut, or shuts it. */
  const toggleShelf = (key: string) =>
    setOpenShelves((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });

  const rowFor = (entry: CatalogueEntry, shelf?: { key: string; number?: number; source: boolean }) => {
    const rowId = `${shelf?.key ?? ''}|${entry.item.id}`;
    const track = entry.item.kind === 'audio' ? catalogueTrack(entry.item, player.queue) : undefined;
    const rowOpen = openId === rowId || (arrivalFolds && openId === null && arrivedPlaying === `file:${entry.item.id}`);

    return (
      <CatalogueRow
        key={entry.item.id}
        entry={entry}
        number={shelf?.number}
        source={shelf?.source ?? false}
        open={rowOpen}
        onToggle={() => {
          setArrivalFolds(false);
          setOpenId(rowOpen ? null : rowId);
        }}
        viewerId={user?.id ?? null}
        onChanged={(message) => {
          setNotice(message);
          catalogue.reload();
        }}
        track={track}
        onPlay={(candidate) => player.play(candidate, { origin: 'shelf', href: MUSIC_HREF, where: 'THE FILES PAGE' })}
        folds={entry.item.kind === 'video' ? streamFolds[entry.item.id] : undefined}
        plays={entry.item.kind === 'audio' ? (plays.get(entry.item.src) ?? 0) : 0}
      />
    );
  };

  const rows = (entries: CatalogueEntry[], key: string) =>
    entries.length === 0 ? (
      <p className="text-label text-ink-quiet">EMPTY.</p>
    ) : (
      <ul aria-label="Files">{entries.map((entry) => rowFor(entry, { key, source: false }))}</ul>
    );

  /** A fold: a title line whose name opens and shuts what is under it. Starts shut. */
  const fold = (key: string, title: string, count: string, body: () => ReactNode, extra?: ReactNode) => {
    // Pressing it flips it, whichever way it started.
    const open = openShelves.has(key) !== (key === arrivalShelf);
    return (
      <section key={key} aria-label={title} className="mt-1">
        <div className={TITLE_BAR}>
          <button type="button" onClick={() => toggleShelf(key)} aria-expanded={open} className="cursor-pointer text-left hover:underline max-sm:min-h-tap" {...explain(open ? 'Folds this part of the shelf away.' : 'Opens this part and lists what is in it.', open ? 'To keep the page short.' : 'Nothing in it is shown until you do.')}>
            {open ? '[-]' : '[+]'} {title}
          </button>
          <span className="text-label text-ink">
            {count}
            {extra}
          </span>
        </div>
        {open ? <div className="pl-4 max-sm:pl-2">{body()}</div> : null}
      </section>
    );
  };

  /** `[ + FILE ]` into a music folder, for an account. */
  const fileInto = (path: string) =>
    user === null ? null : (
      <button type="button" onClick={() => setCreating({ kind: 'file', parent: path })} className={`${PLATE} ml-2`} {...explain('Opens a window to add audio into this folder.', 'It is filed straight there.')}>
        [ + FILE ]
      </button>
    );

  /**
   * What a category holds. A music folder: its own files, then each folder inside it folded. Profile
   * music: a fold per person, their songs numbered in the order the profile used them. Anything else:
   * its files.
   */
  const contents = (shown: Category) => {
    if (shown.id === 'music-profile') {
      return profilePeople(shown.entries).map((person) =>
        fold(person.key, person.title, fileCount(person.entries.length), () => (
          <ul aria-label="Files">
            {person.entries.map((entry, index) => rowFor(entry, { key: person.key, number: index + 1, source: hasSource(entry) }))}
          </ul>
        )),
      );
    }

    if (shown.folderPath !== undefined) {
      const top = shown.folderPath;
      const inner = new Set<string>();
      for (const path of folderPaths) if (path.startsWith(`${top}/`)) inner.add(path);
      for (const { item } of shown.entries) if ((item.folderPath ?? '').startsWith(`${top}/`)) inner.add(item.folderPath ?? '');
      const own = shown.entries.filter(({ item }) => item.folderPath === top);

      return (
        <>
          {own.length > 0 || inner.size === 0 ? rows(own, top) : null}
          {[...inner]
            .sort((a, b) => a.localeCompare(b))
            .map((path) => {
              const held = shown.entries.filter(({ item }) => item.folderPath === path);
              // A folder that only holds other folders is a path, not a shelf: a line saying 0 FILES over
              // the shelf that is not empty. One that holds nothing at all still shows, to file into.
              if (held.length === 0 && [...inner].some((other) => other.startsWith(`${path}/`))) return null;
              return fold(`folder:${path}`, shelfName(path.slice(top.length + 1)), fileCount(held.length), () => rows(held, path), fileInto(path));
            })}
        </>
      );
    }

    return rows(shown.entries, shown.id);
  };

  /** The way back to the front page, and the title of what is open. */
  const header = (title: string, count: string, extra?: ReactNode) => (
    <>
      <Link href={pathname} className={`${PLATE_LINK} mt-3 inline-block`} {...explain('Goes back to the front page of FILES.', 'Where every category is listed.')}>
        [ ← ALL CATEGORIES ]
      </Link>
      <div className={`${TITLE_BAR} mt-1`}>
        <h2>{title}</h2>
        <span className="text-label text-ink">
          {count}
          {extra}
        </span>
      </div>
    </>
  );

  /** The front page: the categories as keys under their sections, then the tags. */
  const frontPage = () => (
    <>
      {SECTIONS.map((section) => {
        const inSection = categories.filter((candidate) => candidate.kind === section.kind);
        if (inSection.length === 0) return null;
        const total = catalogue.entries.filter(({ item }) => item.kind === section.kind).length;

        return (
          <section key={section.kind} aria-label={section.label} className="mt-3">
            <div className={TITLE_BAR}>
              <h2>{section.label}</h2>
              <Link href={`${pathname}?kind=${section.kind}`} className={PLATE_LINK} {...explain('Lists everything of this kind.', 'The front page shows only a part of it.')}>
                [ ALL {total} ]
              </Link>
            </div>
            <ul className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-3" aria-label={`${section.label} categories`}>
              {inSection.map((candidate) => (
                <li key={candidate.id} className="min-w-0">
                  <Link
                    href={`${pathname}?cat=${encodeURIComponent(candidate.id)}`}
                    className={`${PLATE_LINK} block w-full text-left wrap-anywhere`}
                    {...explain('Lists what is filed in this category.', 'The number is how many things it holds.')}
                  >
                    [ {candidate.label} ({candidate.entries.length}) ]
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <section aria-label="Tags" className="mt-3">
        <div className={TITLE_BAR}>
          <h2>TAGS</h2>
        </div>
        {tags.length === 0 ? (
          <p className="text-label text-ink-quiet">NO TAGS YET.</p>
        ) : (
          <p className="mt-1 flex flex-wrap gap-1">
            {tags.map((tag) => (
              <AudioTagPill key={tag.key} tag={tag.tag} count={tag.count} />
            ))}
          </p>
        )}
      </section>
    </>
  );

  const body = () => {
    if (catalogue.loading) return <p className="mt-3 text-label font-bold text-ink">READING THE CATALOGUE...</p>;

    if (matches !== null) {
      return (
        <>
          {tagKeys.length === 0 ? null : (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-label font-bold text-ink">
              <span>TAGGED {tagKeys.map((key) => key.toUpperCase()).join(', ')}:</span>
              <span>{fileCount(matches.count)}</span>
              <Link href={pathname} className={PLATE} {...explain('Stops filtering by these tags.', 'To see everything again.')}>
                [ CLEAR ]
              </Link>
            </p>
          )}
          {matches.groups.length === 0 ? (
            <p className="mt-3 text-label font-bold text-ink">NO FILE MATCHES.</p>
          ) : (
            matches.groups.map((group) => (
              <section key={group.id} aria-label={group.label} className="mt-3">
                <div className={TITLE_BAR}>
                  <h2>{group.label}</h2>
                  <span className="text-label text-ink">{fileCount(group.entries.length)}</span>
                </div>
                <ul aria-label="Files">{group.entries.map((entry) => rowFor(entry))}</ul>
              </section>
            ))
          )}
        </>
      );
    }

    if (categoryId !== null) {
      if (category === undefined) {
        return (
          <>
            {header('NOT FOUND', '')}
            <p className="text-label font-bold text-ink">NOTHING FILED HERE.</p>
          </>
        );
      }

      return (
        <section aria-label={category.label}>
          {header(category.label, fileCount(category.entries.length), category.folderPath === undefined ? null : fileInto(category.folderPath))}
          {contents(category)}
        </section>
      );
    }

    if (kind !== null) {
      const section = SECTIONS.find((candidate) => candidate.kind === kind);
      const inSection = categories.filter((candidate) => candidate.kind === kind);
      const total = catalogue.entries.filter(({ item }) => item.kind === kind).length;

      return (
        <section aria-label={section?.label}>
          {header(section?.label ?? '', fileCount(total))}
          {inSection.length === 0 ? (
            <p className="text-label font-bold text-ink">NOTHING FILED HERE YET.</p>
          ) : (
            inSection.map((candidate) =>
              fold(
                `cat:${candidate.id}`,
                candidate.label,
                fileCount(candidate.entries.length),
                () => contents(candidate),
                candidate.folderPath === undefined ? null : fileInto(candidate.folderPath),
              ),
            )
          )}
        </section>
      );
    }

    return catalogue.entries.length === 0 && categories.length === 0 ? (
      <p className="mt-3 text-label font-bold text-ink">NOTHING FILED HERE YET.</p>
    ) : (
      frontPage()
    );
  };

  return (
    <section aria-label="Media catalogue">
      {/* The search first: it covers everything, wherever the reader is. Then the one main key: filing.
          A guest sees why there is none. */}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="media-search" className="sr-only">
          Search the catalogue
        </label>
        <input
          id="media-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search everything..."
          className={`${FIELD_TIGHT} min-w-0 flex-1 max-sm:basis-full`}
        />
        <label htmlFor="media-sort" className="text-label font-bold text-ink">
          SORT:
        </label>
        <select id="media-sort" value={sort} onChange={(event) => setSort(event.target.value as Sort)} className={FIELD_TIGHT}>
          {(Object.keys(SORT_LABELS) as Sort[]).map((option) => (
            <option key={option} value={option}>
              {SORT_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        {/* How full the catalogue is: the free tier's ceiling is the one number that decides whether
            video can keep being filed (SPEC-media-catalogue.md, risks). Sheets ship with the site and
            count nothing. */}
        <p className="text-label font-bold text-ink-quiet" title="Past 80%, video is refused.">
          CATALOGUE: {formatBytes(catalogue.bytesUsed)} OF {formatBytes(STORAGE_CEILING_BYTES)} ({Math.round(share * 100)}%)
        </p>

        {user === null ? (
          <span className="text-label font-bold text-ink-quiet">
            <Link href="/account" className={PLATE_LINK} {...explain('Goes to the account page to sign in.', 'Adding files needs an account.')}>
              [ LOG IN ]
            </Link>{' '}
            TO FILE
          </span>
        ) : onMusic ? (
          /* The shelf's own two ways of adding something, in the place the other screens keep UPLOAD. */
          <span className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setCreating({ kind: 'folder', parent: null })} className={PLATE} {...explain('Opens a window to make a new folder.', 'To sort the music on the shelf.')}>
              [ + NEW FOLDER ]
            </button>
            <button type="button" onClick={() => setCreating({ kind: 'file', parent: category?.folderPath ?? null })} className={PLATE_MAIN} data-main-key {...explain('Opens a window to add new audio to the shelf.', 'If a folder is open it is filed there.')}>
              + NEW FILE
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setUploading(true)} className={PLATE_MAIN} data-main-key {...explain('Opens a window to upload a new file.', 'It is then listed here for everyone.')}>
            + UPLOAD
          </button>
        )}
      </div>

      {notice === null ? null : (
        <p className="mt-1 w-fit text-label font-bold text-ink" role="status">
          OK: {notice}
        </p>
      )}

      {!catalogue.answered ? (
        <p className="mt-3 w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar" role="alert">
          CATALOGUE OFFLINE - SHOWING BUILT-IN FILES ONLY.
        </p>
      ) : null}

      {body()}

      {uploading ? (
        <MediaUploadWindow
          uploader={user === null ? null : { id: user.id, displayName: user.displayName }}
          items={catalogue.items}
          bytesUsed={catalogue.bytesUsed}
          onClose={() => setUploading(false)}
          onFiled={(item, note) => {
            setUploading(false);
            setNotice(note);
            catalogue.reload();
            // Find it for them: the new file is the newest, so the search for its title lists it first.
            setQuery(item.title);
            setOpenId(`|${item.id}`);
            // A file of theirs, new on /files: their MADE row for the day (SPEC-forum-v3.md, M2B). The same bytes filed
            // before by somebody else are their file, not this person's.
            if (user !== null && item.uploadedBy === user.id) void fileMade(item.kind === 'audio' ? 'tracks' : 'files');
          }}
          onAudioWanted={() => {
            setUploading(false);
            if (user !== null) setCreating({ kind: 'file', parent: null });
          }}
        />
      ) : null}

      {creating !== null && creating.kind === 'file' ? (
        <NewArchiveFileWindow
          parent={creating.parent}
          folders={folders.folders.map((folder) => ({ path: folder.path }))}
          author={forum.author}
          createFolder={folders.create}
          onClose={() => setCreating(null)}
          onCreated={(track) => {
            setCreating(null);
            player.refresh();
            folders.refresh();
            catalogue.reload();
            setNotice(`FILED :: ${track.title}`);
            // A track of theirs on the shelf: their MADE row for the day (SPEC-forum-v3.md, M2B).
            void fileMade('tracks');
            // Open it: filing a file and then having to find it would be a poor sort of shelf.
            player.play(track, { origin: 'shelf', href: MUSIC_HREF, where: 'THE FILES PAGE' });
          }}
        />
      ) : null}

      {creating !== null && creating.kind === 'folder' ? (
        <NewArchiveFolderWindow
          parent={creating.parent}
          author={forum.author}
          create={folders.create}
          onClose={() => setCreating(null)}
          onCreated={(folder) => {
            setCreating(null);
            folders.refresh();
            setNotice(`FOLDER MADE :: ${folderLabel(folder.path)}`);
          }}
        />
      ) : null}
    </section>
  );
}

/** One file: the row, and under it when opened, the file itself and the places it is used. */
function CatalogueRow({
  entry,
  number,
  source,
  open,
  onToggle,
  viewerId,
  onChanged,
  track,
  onPlay,
  folds,
  plays,
}: {
  entry: CatalogueEntry;
  /** Its place on a numbered shelf (a profile's songs: 1, 2, 3); undefined on every other shelf. */
  number?: number;
  /** A profile song that was on the site already: its row ends in a key to where it came from. */
  source: boolean;
  open: boolean;
  onToggle: () => void;
  viewerId: string | null;
  onChanged: (message: string) => void;
  /** The player's own record of an audio row; undefined for a picture or a video. */
  track?: AudioTrack;
  onPlay: (track: AudioTrack) => void;
  /** A video's streams, for its STREAM CHAT folds; undefined for anything never streamed. */
  folds?: StreamFold[];
  /** Public plays of an audio file; 0 draws nothing. */
  plays: number;
}) {
  const { item, uses } = entry;
  const [editing, setEditing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const barred = useMusicLibrary().barredSrcs.has(item.src);
  const playId = `file:${item.id}`;
  // A video on the PERSONAL bar stays in the bar and its own window: an open row here never takes the picture from them.
  const onPersonalBar = useSyncExternalStore(subscribeToFloating, () => floatingState().entry?.bar === 'personal' && floatingState().entry?.id === playId, () => false);
  const playingHere = usePlayingHere(playId) && !onPersonalBar;
  const barPlayer = useMusicPlayer();
  // DRAG TO THE BAR (SPEC-player-bars.md, step 1): a track goes to the music bar by the player's own queue and play; a video to the room's queue by the queue half.
  const videoQueue = useQueueHalf({ bar: null, room: item.kind === 'video' ? { mediaItemId: item.id } : undefined, playId, title: item.title });
  const barDrag = useBarDrag({
    title: item.title,
    // A song goes by the player's own queue and play; a video (step 5) has no queue on the personal bar, only PLAY NOW, which puts it on the bar's own screen.
    music:
      track !== undefined
        ? { queue: () => barPlayer.enqueue(track, 'end'), playNow: () => onPlay(track) }
        : item.kind === 'video'
          ? { queue: null, playNow: () => playFloating({ id: playId, title: item.title, shape: 'video', bar: 'personal', room: { mediaItemId: item.id }, player: { kind: 'file', src: item.src }, details: { from: item.src } }) }
          : null,
    stream:
      item.kind === 'video' && videoQueue !== null
        ? { queue: () => videoQueue.press?.(), playNow: () => playFloating({ id: playId, title: item.title, shape: 'video', room: { mediaItemId: item.id }, player: { kind: 'file', src: item.src } }) }
        : null,
  });
  const canEdit = viewerId !== null && item.uploadedBy === viewerId && item.source !== 'sheet';

  return (
    <li className="rule-pixel py-2" {...barDrag.grip} onKeyDown={(event) => { if ((event.key === 'b' || event.key === 'B') && !event.altKey && !event.ctrlKey && !event.metaKey && event.target instanceof HTMLElement && event.target.closest('input, textarea, select') === null && (track !== undefined || item.kind === 'video')) { event.preventDefault(); barDrag.send(); } }}>
      {/* `flex-wrap` for the phone: a track's keys drop to their own line under the words there,
          rather than squeezing the title to a word a line beside them. */}
      <div className="flex flex-wrap items-start gap-2">
        {/* The picture itself, small; a glyph for sound and video, which have no face. */}
        {item.kind === 'image' ? (
          <button type="button" onClick={onToggle} className="shrink-0 cursor-pointer" title={open ? 'Close' : 'Open'} {...explain(open ? 'Folds this file shut again.' : 'Opens this file to see it bigger.', open ? 'The small picture stays.' : 'With where it is used underneath.')}>
            <span className="block w-12 rounded-none border border-ink bg-paper">
              <SheetImage src={item.src} alt={item.title} width={item.width ?? 48} height={item.height ?? 48} sizes="48px" compact />
            </span>
          </button>
        ) : (
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center border border-ink bg-paper text-key font-bold text-ink" aria-hidden="true">
            {KIND_MARKS[item.kind]}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <button type="button" onClick={onToggle} aria-expanded={open} className="min-w-0 cursor-pointer text-left text-sm font-bold text-ink hover:underline" {...explain(open ? 'Folds this file shut again.' : 'Opens this file and shows more about it.', open ? 'To get back to the list.' : 'And the places on the site that use it.')}>
              {open ? '[-]' : '[+]'} {number === undefined ? null : <span className="mr-1">{number}</span>} {barred ? <BarredTitle>{item.title}</BarredTitle> : item.title}
            </button>
            <span className="text-label font-bold text-ink-quiet">{KIND_LABELS[item.kind]}</span>
            {item.length.length === 0 ? null : <span className="text-label text-ink">{item.length}</span>}
            {item.bytes === 0 ? null : <span className="text-label text-ink">{formatBytes(item.bytes)}</span>}
            <span className="text-label font-bold text-ink">
              {uses.length === 0 ? 'NOT USED YET' : `IN ${uses.length} PLACE${uses.length === 1 ? '' : 'S'}`}
            </span>
            {plays > 0 ? <span className="text-label text-ink">{playsLabel(plays)}</span> : null}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-label text-ink">
            {item.credit.length === 0 ? null : <span>CREDIT: {item.credit}</span>}
            <span>
              FILED BY{' '}
              <ProfileLink author={{ id: item.uploadedBy, displayName: item.uploadedByLabel }} className="font-bold" />{' '}
              <TimeStamp at={item.createdAt} />
            </span>
            {item.tags.map((tag) => (
              <AudioTagPill key={tag} tag={tag} compact />
            ))}
          </div>
        </div>

        {/* A video's way into a room (SPEC-floating-player.md, part 3). Accounts only. */}
        {item.kind === 'video' && viewerId !== null ? (
          <span className="flex shrink-0 items-center justify-end gap-1 max-sm:w-full max-sm:justify-start max-sm:pl-14">
            <WatchInRoomKey source={{ mediaItemId: item.id }} playId={playId} title={item.title} />
          </span>
        ) : null}

        <span className="flex shrink-0 items-center justify-end gap-1 max-sm:w-full max-sm:justify-start max-sm:pl-14">
          {/* A picture takes a turn in a queue, and holds the screen until NEXT (SPEC-rooms-queues.md, phase 5). */}
          {item.kind === 'image' ? <QueuePictureKey url={item.src} title={item.title} /> : null}
          {item.kind === 'video' ? <SendToBarKey title={item.title} onSend={(from) => barDrag.send(from)} /> : null}
          <AddToLetterKey thing={{ kind: 'file', ref: item.id, title: item.title, picture: item.kind === 'image' ? item.src : undefined }} />
        </span>

        {/* A track's two keys: the song settings panel (`./SongMenu.tsx`: lists, like, queue, link,
            post, folder), and play through the site's one player. */}
        {track === undefined ? null : (
          <span className="flex shrink-0 flex-wrap items-center justify-end gap-1 max-sm:w-full max-sm:justify-start max-sm:pl-14">
            <SongMenuKey open={menuOpen} onToggle={() => setMenuOpen((current) => !current)} title={track.title} />
            <SendToBarKey title={item.title} onSend={(from) => barDrag.send(from)} />
            <button type="button" onClick={() => onPlay(track)} className={PLATE} {...explain('Plays this in the music player.', 'It carries on while you move about the site.')}>
              [ ▶ PLAY ]
            </button>
            {source ? (
              <button
                type="button"
                onClick={onToggle}
                aria-expanded={open}
                className={open ? PLATE_PRESSED : PLATE}
                {...explain(open ? 'Folds this file shut again.' : 'Opens this file to show where it comes from.', open ? 'To get back to the list.' : 'And the places on the site that use it.')}
              >
                [ SOURCE ]
              </button>
            ) : null}
          </span>
        )}
      </div>

      {track !== undefined && menuOpen ? (
        <div className="pl-14 max-sm:pl-0">
          <SongMenuPanel track={track} fromShelf onClose={() => setMenuOpen(false)} />
        </div>
      ) : null}

      {item.kind === 'video' ? <StreamChatFolds folds={folds} mediaId={item.id} /> : null}

      {open ? (
        <div className="mt-2 pl-14 max-sm:pl-0">
          {item.kind === 'image' ? (
            <div className="max-w-md rounded-none border border-ink bg-paper">
              <SheetImage src={item.src} alt={item.title} width={item.width ?? 352} height={item.height ?? 352} sizes="(max-width: 640px) 90vw, 448px" />
            </div>
          ) : null}

          {item.kind === 'video' ? (
            /* A plain player: what was uploaded is what plays (SPEC-media-catalogue.md, out of scope: transcoding). It
               is the site's one floating player (FloatingPlayer.tsx), so opening a fold never stops another video;
               only PLAY does. */
            playingHere ? (
              <>
                <PlayerBox id={playId} title={item.title} className="aspect-video w-full max-w-md border border-ink bg-ink-plate" />
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  <button type="button" onClick={() => closeFloatingIfMine(playId)} aria-label={`Close the player for "${item.title}"`} className={PLATE_PRESSED} {...explain('Closes the player for this video.', 'The video stops.')}>
                    [ ■ CLOSE ]
                  </button>
                  <PipKey id={playId} title={item.title} />
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={() => playFloating({ id: playId, title: item.title, shape: 'video', room: { mediaItemId: item.id }, player: { kind: 'file', src: item.src } })}
                aria-label={`Play "${item.title}" here`}
                className={PLATE}
                {...explain('Plays this video here on the page.', 'It carries on floating if you move on.')}
              >
                [ ▶ PLAY ]
              </button>
            )
          ) : null}

          <p className="mt-1 text-label text-ink-quiet wrap-anywhere">
            {item.width !== undefined && item.height !== undefined ? `${item.width}x${item.height} :: ` : ''}
            {item.folderPath ? `${shelfName(item.folderPath)} :: ` : ''}
            {item.mime.length === 0 ? '' : `${item.mime} :: `}
            <a href={item.src} className="underline decoration-dotted hover:bg-ice" target="_blank" rel="noreferrer">
              OPEN
            </a>
          </p>

          {source ? (
            <>
              <p className={`${TITLE_BAR} mt-2`}>SOURCE</p>
              <p className="text-label text-ink">
                {item.folderPath ? (
                  <>
                    FILED IN <span className="font-bold">{shelfName(item.folderPath)}</span> BY{' '}
                  </>
                ) : (
                  'FILED BY '
                )}
                <ProfileLink author={{ id: item.uploadedBy, displayName: item.uploadedByLabel }} className="font-bold" />{' '}
                <TimeStamp at={item.createdAt} />
              </p>
            </>
          ) : null}

          <p className={`${TITLE_BAR} mt-2`}>WHERE IT IS USED</p>
          {uses.length === 0 ? (
            <p className="text-label font-bold text-ink">
              NOWHERE YET.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {uses.map((use) => (
                <li key={use.id} className="text-label">
                  <Link href={use.href} className="font-bold underline decoration-dotted hover:bg-ice">
                    {use.label}
                  </Link>{' '}
                  <span className="text-ink-quiet">
                    {use.useKind.replace('_', ' ').toUpperCase()} :: <TimeStamp at={use.usedAt} />
                  </span>
                </li>
              ))}
            </ul>
          )}

          {canEdit ? (
            editing ? (
              <EditItemForm item={item} onClose={() => setEditing(false)} onSaved={(message) => { setEditing(false); onChanged(message); }} />
            ) : (
              <button type="button" onClick={() => setEditing(true)} className={`${PLATE} mt-2`} {...explain('Opens a form to change what this file says about itself.', 'Its name, credit and tags.')}>
                [ EDIT ]
              </button>
            )
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

/** Title, credit and tags: the three things an uploader may change after filing. */
function EditItemForm({ item, onClose, onSaved }: { item: MediaItem; onClose: () => void; onSaved: (message: string) => void }) {
  const [title, setTitle] = useState(item.title);
  const [credit, setCredit] = useState(item.credit);
  const [tags, setTags] = useState<string[]>(item.tags);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (title.trim().length === 0) {
      setError('THE FILE NEEDS A TITLE.');
      return;
    }

    setBusy(true);
    setError(null);

    try {
      await getMediaRepository().updateItem(item.id, { title, credit, tags });
      onSaved('SAVED');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'THE CHANGE WAS REFUSED.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="mt-2"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label htmlFor={`edit-title-${item.id}`} className="block text-label font-bold text-ink">
        TITLE
      </label>
      <input id={`edit-title-${item.id}`} value={title} onChange={(event) => setTitle(event.target.value)} className={`${FIELD_TIGHT} mt-1 w-full`} />
      <label htmlFor={`edit-credit-${item.id}`} className="mt-2 block text-label font-bold text-ink">
        CREDITED TO
      </label>
      <input id={`edit-credit-${item.id}`} value={credit} onChange={(event) => setCredit(event.target.value)} className={`${FIELD_TIGHT} mt-1 w-full`} />
      <AudioTagChooser id={`edit-tags-${item.id}`} value={tags} onChange={setTags} />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="submit" disabled={busy} className={PLATE_MAIN} {...explain('Saves your changes to this file.', 'Everyone then sees the new details.', NOTE.others)}>
          {busy ? '[ SAVING... ]' : '[ SAVE ]'}
        </button>
        <button type="button" onClick={onClose} className={PLATE} {...explain('Closes the form without saving.', 'The file stays as it was.')}>
          [ CANCEL ]
        </button>
        {error === null ? null : <span className="bg-bubble-pale px-1 text-label font-bold text-ink-bar">{error}</span>}
      </div>
    </form>
  );
}
