'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getMusicRepository } from '../lib/audio/repository';
import {
  addSong,
  draftFromPage,
  draftFromPlaylist,
  markGone,
  offersAny,
  draftFromRead,
  draftFromVideos,
  move,
  moveTo,
  pick,
  playlistItems,
  progress,
  rename,
  setIncluded,
  withFailed,
  withMatches,
  withWaiting,
  type ImportDraft,
} from '../lib/playlists/import-draft';
import { askByHand, askMatches, dropDraft, keepDraft, loadDraft, readPagePlaylist, readYouTubePlaylist } from '../lib/playlists/import-client';
import { MAX_IMPORT_SONGS, readImport, songFromLine } from '../lib/playlists/import-parse';
import { progressWords } from '../lib/playlists/import-view';
import type { MatchCandidate } from '../lib/playlists/match';
import { siteCandidates, withSiteMatches } from '../lib/playlists/source-debaser';
import { closeImport, importWindowServerState, importWindowState, settleImportPlaylist, subscribeToImportWindow } from '../lib/playlists/import-window';
import { MAX_PLAYLIST_NAME, playlistId as playlistIdFor } from '../lib/audio/library';
import { closeFloating, floatingState } from '../lib/ui/floating-player';
import { FIELD, FIELD_TIGHT, PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { NOTE, explain } from '../lib/ui/explain';
import { useAuth } from './AuthProvider';
import ConfirmKey from './ConfirmKey';
import DockWindow from './DockWindow';
import { useMusicLibrary } from './MusicLibraryProvider';
import PlaylistImportSection, { type SectionActions } from './PlaylistImportSection';

/**
 * IMPORT A PLAYLIST (SPEC-downloads-playlists.md part 3, card R1201-43; Luke, 2026-12-01: "you can now also import
 * playlists from other platforms, if its something like spotify use a pristine alogrithm to find the alternatives, list
 * them and give options on which to include, with the ability to play each to choose one, make the list orgaNised and
 * neatly sectioned for eahc while stilly being user friednly and aesthettic, imported playlists are customizable from the
 * whole process").
 *
 * FROM: paste a YouTube / YouTube Music playlist link or songs ("Artist - Title" a line), or choose a CSV, .m3u or .txt
 * file. Then one section per song (PlaylistImportSection.tsx), filled in as matches arrive, the window's head saying how
 * far it has got; rename, reorder, skip, re-pick, search by hand and add songs throughout. The draft stays in this
 * browser (closing keeps it; START OVER drops it). SAVE PLAYLIST saves it to the account, PRIVATE, onto the PLAYLISTS
 * shelf. Drawn once in `layout.tsx`; signed-in members only.
 */
const IMPORT_WINDOW = { size: { w: 760, h: 640 }, min: { w: 460, h: 320 } };
/** How long a busy match route is left before it is asked again. */
const BUSY_WAIT_MS = 8000;

export default function PlaylistImportWindow() {
  const state = useSyncExternalStore(subscribeToImportWindow, importWindowState, importWindowServerState);
  const { user, status } = useAuth();
  const member = user !== null && status === 'signed-in';
  if (!state.open || !member) return null;
  return (
    <DockWindow title="IMPORT A PLAYLIST" onClose={closeImport} id="playlist-import" defaultSize={IMPORT_WINDOW.size} minSize={IMPORT_WINDOW.min} status="KEPT IN THIS BROWSER UNTIL SAVED">
      <ImportBody key={user.id} userId={user.id} playlistId={state.playlistId} gone={state.gone} />
    </DockWindow>
  );
}

function ImportBody({ userId, playlistId, gone }: { userId: string; playlistId: string | null; gone: readonly string[] }) {
  const library = useMusicLibrary();
  const [draft, setDraft] = useState<ImportDraft | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const draftRef = useRef<ImportDraft | null>(null);
  // Each new start (READ, RE-PICK, START OVER) begins a new round: a match answer from an older round is dropped.
  const round = useRef(0);
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const change = useCallback((edit: (current: ImportDraft) => ImportDraft) => {
    setDraft((current) => (current === null ? current : edit(current)));
  }, []);

  // The draft left in this browser, read once when the window opens.
  useEffect(() => {
    let live = true;
    void loadDraft(userId).then((kept) => {
      if (!live) return;
      setDraft((current) => current ?? kept);
      setLoaded(true);
    });
    return () => {
      live = false;
    };
  }, [userId]);

  // Opened from a saved playlist's RE-PICK: with no draft in progress it becomes the draft at once; with one, the window
  // asks first (below).
  const reopening = playlistId !== null ? (library.playlists.find((list) => list.id === playlistId) ?? null) : null;
  const askReplace = loaded && reopening !== null && draft !== null && draft.playlistId !== reopening.id;
  if (loaded && reopening !== null && draft === null) {
    // Adopted while rendering (React's way to set state from what a render finds), not in an effect. No new round: with
    // no draft there is nothing in flight (START OVER began one already). An old SAVED line or problem belongs to what was
    // here before, so it goes.
    setNotice(null);
    setProblem(null);
    setDraft(draftFromPlaylist(reopening, gone));
  }
  const adopted = loaded && reopening !== null && draft !== null && draft.playlistId === reopening.id;
  // FIND ANOTHER (R1205-22) on a playlist already being re-picked here: its gone songs are marked and looked for again in
  // the draft as it stands (the picks made so far kept), once: after it nothing offers a gone video any more.
  if (adopted && draft !== null && gone.length > 0 && offersAny(draft, gone)) setDraft(markGone(draft, gone));
  useEffect(() => {
    if (adopted) settleImportPlaylist();
  }, [adopted]);

  // Kept in this browser half a second after each change.
  // A change not yet kept when the window closes is kept then.
  const unkept = useRef<ImportDraft | null>(null);
  useEffect(() => {
    if (!loaded || draft === null) {
      unkept.current = null;
      return;
    }
    unkept.current = draft;
    const timer = window.setTimeout(() => {
      unkept.current = null;
      void keepDraft(draft);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [draft, loaded]);
  useEffect(
    () => () => {
      if (unkept.current !== null) void keepDraft(unkept.current);
    },
    [],
  );

  // The site's own songs, matched here (source-debaser.ts): the shelf is read once, when the first batch goes.
  const siteShelf = useRef<Promise<MatchCandidate[]> | null>(null);
  const readSiteShelf = useCallback(
    () =>
      (siteShelf.current ??= getMusicRepository()
        .listTracks()
        .then(siteCandidates, () => [])),
    [],
  );

  // The matching: one batch in flight at a time, the next sent when it answers.
  const inFlight = useRef(false);
  const [wake, setWake] = useState(0);
  const waiting = draft?.sections.filter((one) => one.state === 'waiting').length ?? 0;
  useEffect(() => {
    if (inFlight.current || waiting === 0 || draftRef.current === null) return;
    const batch = draftRef.current.sections.filter((one) => one.state === 'waiting').slice(0, 6);
    const asked = round.current;
    inFlight.current = true;
    void Promise.all([askMatches(batch.map((one) => one.song), userId), readSiteShelf()]).then(([answer, site]) => {
      inFlight.current = false;
      // START OVER or a new import came first: this answer belongs to a draft that is gone.
      if (round.current !== asked) return setWake((n) => n + 1);
      if ('refused' in answer) {
        if (answer.refused === 'busy') {
          window.setTimeout(() => setWake((n) => n + 1), BUSY_WAIT_MS);
          return;
        }
        setProblem(answer.words);
        // The site's own songs still answer when the server did not.
        change((current) =>
          batch.reduce((next, one) => {
            const ours = withSiteMatches(one.song, [], site);
            return ours.length > 0 ? withMatches(next, one.key, ours) : withFailed(next, one.key);
          }, current),
        );
        return;
      }
      setProblem(null);
      change((current) =>
        batch.reduce((next, one, index) => {
          const result = answer.results[index];
          const ours = withSiteMatches(one.song, 'matches' in result ? result.matches : [], site);
          return 'matches' in result || ours.length > 0 ? withMatches(next, one.key, ours) : withFailed(next, one.key);
        }, current),
      );
    });
  }, [waiting, wake, userId, change, readSiteShelf]);

  const startFrom = (next: ImportDraft) => {
    round.current += 1;
    setProblem(null);
    setNotice(null);
    setDraft(next);
  };

  const startOver = async () => {
    const playing = floatingState().entry?.id ?? '';
    if (playing.startsWith('import:')) closeFloating();
    round.current += 1;
    setDraft(null);
    setProblem(null);
    await dropDraft(userId);
  };

  async function save() {
    const current = draftRef.current;
    if (current === null) return;
    const name = current.name.trim();
    if (!name) return setProblem('THE PLAYLIST NEEDS A NAME.');
    const items = playlistItems(current, new Date().toISOString());
    if (items.length === 0) return setProblem('NOTHING TO SAVE YET: PICK A VERSION FOR AT LEAST ONE INCLUDED SONG.');
    // A playlist's address is made from its name (LATE NIGHT and late-night! are one address), so saving under a name
    // already used would replace that list.
    const address = playlistIdFor(userId, name);
    const clash = library.playlists.find((list) => list.id === address && list.id !== current.playlistId);
    if (clash !== undefined) return setProblem(`YOU ALREADY HAVE A PLAYLIST CALLED ${clash.name.toUpperCase()}. RENAME THIS ONE FIRST.`);
    setSaving(true);
    setProblem(null);
    try {
      const saved = await getMusicRepository().savePlaylist({ ownerId: userId, name, items });
      library.reload();
      // A re-picked list keeps PUBLIC if it was; a re-picked list saved under a new name is a new list, the old one kept.
      const before = current.playlistId !== undefined ? library.playlists.find((list) => list.id === current.playlistId) : undefined;
      const kept = before !== undefined && before.id !== saved.id ? ` ${before.name.toUpperCase()} IS STILL THERE AS IT WAS.` : '';
      const said = `SAVED: ${saved.name.toUpperCase()}, ${items.length} SONG${items.length === 1 ? '' : 'S'}. IT IS ON YOUR PLAYLISTS SHELF, ${saved.isPublic === true ? 'PUBLIC' : 'PRIVATE'}.${kept}`;
      const looking = current.sections.filter((one) => one.state === 'waiting').length;
      if (looking > 0) {
        // Songs still being looked for are not dropped: the draft stays, now this playlist's, so a second SAVE adds them.
        change((now) => ({ ...now, playlistId: saved.id }));
        setNotice(`${said} STILL LOOKING FOR ${looking}: SAVE AGAIN WHEN THEY ARE IN.`);
      } else {
        await dropDraft(userId);
        setDraft(null);
        setNotice(said);
      }
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : 'IT COULD NOT BE SAVED. TRY AGAIN.');
    } finally {
      setSaving(false);
    }
  }

  const actions: SectionActions = {
    pick: (key, matchId) => change((current) => pick(current, key, matchId)),
    include: (key, included) => change((current) => setIncluded(current, key, included)),
    move: (key, by) => change((current) => move(current, key, by)),
    dropOn: (dragged, target) => change((current) => moveTo(current, dragged, current.sections.findIndex((one) => one.key === target))),
    again: (key) => change((current) => withWaiting(current, key)),
    search: async (key, words) => {
      const section = draftRef.current?.sections.find((one) => one.key === key);
      if (!section) return null;
      const answer = await askByHand(words, section.song, userId);
      if ('words' in answer) return answer.words;
      if (answer.matches.length === 0) return 'NOTHING FOUND FOR THOSE WORDS.';
      change((current) => withMatches(current, key, answer.matches));
      return null;
    },
  };

  if (!loaded) return <p className="p-2 text-label font-bold text-ink">READING YOUR IMPORT…</p>;

  if (askReplace && reopening !== null) {
    return (
      <div className="flex flex-col gap-2 p-2" data-import-replace>
        <p className="text-label font-bold text-ink">ANOTHER IMPORT IS IN PROGRESS: {draft?.name.toUpperCase()}.</p>
        <p className="text-label text-ink">RE-PICKING {reopening.name.toUpperCase()} REPLACES IT.</p>
        <div className="flex flex-wrap gap-1">
          <ConfirmKey
            label="[ RE-PICK INSTEAD ]"
            question="[ YES, DROP THE OTHER IMPORT ]"
            onConfirm={() => {
              round.current += 1;
              setDraft(draftFromPlaylist(reopening, gone));
              settleImportPlaylist();
            }}
            what="Asks first, then drops the import in progress and opens this playlist to re-pick."
            askingWhat="Drops the import in progress now."
            why="One import at a time is kept in this browser."
            note={NOTE.undo}
            className={PLATE}
            data-import-replace-yes
          />
          <button type="button" className={PLATE} onClick={() => settleImportPlaylist()} data-import-replace-no {...explain('Keeps the import in progress; the playlist stays as it is.')}>
            [ KEEP THE OTHER ONE ]
          </button>
        </div>
      </div>
    );
  }

  if (draft === null) {
    return <ImportFrom userId={userId} notice={notice} onRead={startFrom} />;
  }

  const counts = progress(draft);
  // SAVE counts everything it would save (with the playlist's other songs on a RE-PICK); LEFT OUT counts the sections
  // skipped or with nothing picked.
  const picked = playlistItems(draft, '').length;
  const leftOut = draft.sections.filter((one) => !one.included || one.picked === null).length;
  return (
    <div className="flex flex-col gap-2" data-import-draft>
      <div className="flex flex-wrap items-end gap-2 px-1">
        <label className="min-w-0 flex-1 text-label font-bold text-ink">
          NAME
          <input
            type="text"
            className={FIELD}
            value={draft.name}
            maxLength={MAX_PLAYLIST_NAME}
            onChange={(event) => change((current) => ({ ...current, name: event.target.value.slice(0, MAX_PLAYLIST_NAME) }))}
            onBlur={(event) => change((current) => rename(current, event.target.value))}
            data-import-name
          />
        </label>
        <button type="button" className={PLATE_MAIN} disabled={saving || picked === 0} onClick={() => void save()} data-import-save {...explain('Saves the included songs, each as the version picked, as a playlist of yours.', 'It starts PRIVATE on your PLAYLISTS shelf; you can make it public there.')}>
          {saving ? '[ SAVING… ]' : `[ SAVE PLAYLIST (${picked}) ]`}
        </button>
        <ConfirmKey
          label="[ START OVER ]"
          question="[ YES, DROP THIS IMPORT ]"
          onConfirm={() => void startOver()}
          what="Asks first, then drops this import and its picks."
          askingWhat="Drops this import now."
          why="Nothing saved is touched: only the import in progress."
          note={NOTE.undo}
          className={PLATE}
          data-import-start-over
        />
      </div>
      <p className="px-1 text-label font-bold text-ink" role="status" aria-live="polite" data-import-progress>
        {progressWords(counts)}
        {leftOut > 0 ? ` · ${leftOut} LEFT OUT` : ''}
      </p>
      {draft.note !== undefined ? (
        <p className="px-1 text-label text-ink" data-import-note>
          {draft.note}
        </p>
      ) : null}
      {notice !== null ? (
        <p className="px-1 text-label font-bold text-ink" role="status" data-import-saved>
          {notice}
        </p>
      ) : null}
      {problem !== null ? (
        <p className="px-1 text-label font-bold text-ink" role="alert" data-import-problem>
          {problem}
        </p>
      ) : null}
      {draft.sections.length === 0 ? <p className="px-1 text-label text-ink">NO SONGS YET: ADD ONE BELOW.</p> : null}
      {draft.others !== undefined && draft.others.length > 0 ? (
        <p className="px-1 text-label text-ink" data-import-others>
          {draft.others.length} MORE IN THIS PLAYLIST (THE SITE&apos;S OWN SONGS OR OTHER LINKS) STAY AS THEY ARE, AT THE END.
        </p>
      ) : null}
      <ol aria-label="The songs, in order" data-import-sections>
        {draft.sections.map((one, index) => (
          <PlaylistImportSection key={one.key} section={one} place={index} total={draft.sections.length} actions={actions} />
        ))}
      </ol>
      <AddSong full={draft.sections.length >= MAX_IMPORT_SONGS} onAdd={(song) => change((current) => addSong(current, song))} />
    </div>
  );
}

/** FROM: a link, pasted songs, or a file. */
function ImportFrom({ userId, notice, onRead }: { userId: string; notice: string | null; onRead: (draft: ImportDraft) => void }) {
  const [text, setText] = useState('');
  const [said, setSaid] = useState<string | null>(null);
  const [reading, setReading] = useState(false);

  async function read(input: string, fileName?: string) {
    setSaid(null);
    const what = readImport(input, fileName);
    if (what.kind === 'refused') return setSaid(what.words);
    if (what.kind === 'youtube') {
      setReading(true);
      const answer = await readYouTubePlaylist(what.list);
      setReading(false);
      if ('words' in answer) return setSaid(answer.words);
      return onRead(draftFromVideos(answer.name, answer.videos, userId));
    }
    if (what.kind === 'page') {
      setReading(true);
      const answer = await readPagePlaylist(what.link, userId);
      setReading(false);
      if ('words' in answer) return setSaid(answer.words);
      return onRead(draftFromPage(answer.read, answer.info, userId));
    }
    if (what.read.songs.length === 0) return setSaid('NO SONGS FOUND IN THAT. ONE SONG A LINE, LIKE: ARTIST - TITLE.');
    onRead(draftFromRead(what.read, userId));
  }

  return (
    <div className="flex flex-col gap-2 p-1" data-import-from>
      {notice !== null ? (
        <p className="text-label font-bold text-ink" role="status" data-import-saved>
          {notice}
        </p>
      ) : null}
      <label className="text-label font-bold text-ink">
        PASTE A PLAYLIST LINK, OR SONGS (ONE A LINE: ARTIST - TITLE)
        <textarea
          className={`${FIELD} min-h-40`}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={'https://open.spotify.com/playlist/...\nhttps://music.apple.com/.../playlist/...\nhttps://www.youtube.com/playlist?list=...\n\nor\n\nQueen - Bohemian Rhapsody\nDaft Punk - Get Lucky'}
          spellCheck={false}
          data-import-text
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={PLATE_MAIN} disabled={reading || text.trim() === ''} onClick={() => void read(text)} data-import-read {...explain('Reads what you pasted: a playlist link or a list of songs.', 'Then each song is looked for on YouTube Music, YouTube, the Internet Archive and the site’s own songs, and you choose.')}>
          {reading ? '[ READING… ]' : '[ READ ]'}
        </button>
        <label className={PLATE} data-import-file-key {...explain('Reads a playlist file: a CSV (Exportify makes one from a Spotify playlist), an .m3u or a .txt list.', 'The file stays on your computer: only its words are read, here in your browser.')}>
          [ CHOOSE A FILE ]
          <input
            type="file"
            accept=".csv,.tsv,.txt,.m3u,.m3u8,text/csv,text/plain"
            className="sr-only"
            data-import-file
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (!file) return;
              if (file.size > 2_000_000) return setSaid('THAT FILE IS OVER 2 MB: TOO BIG FOR A PLAYLIST LIST.');
              void file.text().then((body) => read(body, file.name));
            }}
          />
        </label>
      </div>
      {said !== null ? (
        <p className="text-label font-bold text-ink" role="alert" data-import-said>
          {said}
        </p>
      ) : null}
      <p className="text-label text-ink" data-import-links-said>
        SPOTIFY, APPLE MUSIC, YOUTUBE AND YOUTUBE MUSIC PLAYLIST (OR ALBUM) LINKS ARE READ HERE, IF THE LIST IS PUBLIC. SPOTIFY AND APPLE MUSIC ARE READ FROM THEIR OWN WEB PAGES, WHICH THEY CAN CHANGE WITHOUT WARNING; IF ONE STOPS READING, PASTE THE SONGS (ONE A LINE) OR UPLOAD A CSV: THAT ALWAYS WORKS.
      </p>
    </div>
  );
}

/** A song added by hand at the end of the list. */
function AddSong({ full, onAdd }: { full: boolean; onAdd: (song: NonNullable<ReturnType<typeof songFromLine>>) => void }) {
  const [line, setLine] = useState('');
  return (
    <form
      className="flex flex-wrap items-center gap-1 px-1 pb-2"
      onSubmit={(event) => {
        event.preventDefault();
        const song = songFromLine(line);
        if (song === null) return;
        onAdd(song);
        setLine('');
      }}
      data-import-add
    >
      <input type="text" className={`${FIELD_TIGHT} min-w-0 flex-1`} value={line} onChange={(event) => setLine(event.target.value)} placeholder="ADD A SONG: ARTIST - TITLE" aria-label="Add a song: artist - title" maxLength={300} disabled={full} data-import-add-line />
      <button type="submit" className={PLATE} disabled={full || line.trim() === ''} data-import-add-go {...explain('Adds this song at the end of the list and looks for it.')}>
        [ ADD ]
      </button>
    </form>
  );
}
