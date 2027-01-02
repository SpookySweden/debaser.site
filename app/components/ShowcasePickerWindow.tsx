'use client';

import { useEffect, useMemo, useState } from 'react';
import { songOwner } from '../lib/audio/song-notes';
import { getMusicRepository } from '../lib/audio/repository';
import type { AudioTrack } from '../lib/audio/tracks';
import { getAuthRepository } from '../lib/auth/auth-repository';
import { getMediaRepository } from '../lib/media/repository';
import type { MediaItem } from '../lib/media/types';
import { pickIdOk, SHOWCASE_KINDS, SHOWCASE_LABELS, type ShowcaseKind, type ShowcasePick } from '../lib/profile/showcase';
import { FIELD, PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { searchEverywhere } from '../lib/web/everywhere-client';
import type { WebItem } from '../lib/web/types';
import { useForum } from './ForumProvider';
import PopoutWindow from './PopoutWindow';

/** One line of the picker's list: what it is, and the pick it makes. */
type Choice = { pick: ShowcasePick; title: string; credit: string };

const TABS: Record<ShowcaseKind, string> = { file: 'FILES', book: 'BOOKS', song: 'SONGS', post: 'POSTS' };
/** The most lines a tab lists at once: a search narrows it. */
const SHOWN = 40;

const matches = (words: string, ...fields: string[]) => {
  const asked = words.trim().toLowerCase();
  return asked.length === 0 || fields.some((field) => field.toLowerCase().includes(asked));
};

/**
 * The SHOWCASE PICKER (SPEC-profile-pages.md, push 5b): four tabs, each a search over what the site already lists for
 * everybody. FILES (the FILES catalogue), BOOKS (the MEDIA page's book search), SONGS (the music catalogue), POSTS (the
 * board's posts). Anyone's public things, the owner's own included (Luke: "Anything public").
 *
 * Each list leaves out what the look-up would never show: things of the site's hidden test accounts and of banned
 * accounts, a moderator's hidden posts and private records. The editor then checks the pick itself through the same
 * look-up before it goes into the slot, so this list is a convenience, not the lock.
 */
export default function ShowcasePickerWindow({ picked, onPick, onClose }: { picked: ShowcasePick[]; onPick: (pick: ShowcasePick) => void; onClose: () => void }) {
  const [tab, setTab] = useState<ShowcaseKind>('file');
  const [words, setWords] = useState('');
  const forum = useForum();

  // Hidden and banned accounts, whose things are never offered.
  const [left, setLeft] = useState<Set<string>>(new Set());
  const [files, setFiles] = useState<MediaItem[] | null>(null);
  const [songs, setSongs] = useState<AudioTrack[] | null>(null);
  useEffect(() => {
    let live = true;
    void Promise.resolve(getAuthRepository().listAccounts?.() ?? [])
      .then((accounts) => live && setLeft(new Set(accounts.filter((account) => account.hidden === true || account.banned === true).map((account) => account.id))))
      .catch(() => undefined);
    void getMediaRepository()
      .listItems()
      .then(({ items }) => live && setFiles(items))
      .catch(() => live && setFiles([]));
    void getMusicRepository()
      .listTracks()
      .then((tracks) => live && setSongs(tracks))
      .catch(() => live && setSongs([]));
    return () => {
      live = false;
    };
  }, []);

  // BOOKS asks the MEDIA page's book search when the words are sent, not at every key.
  const [books, setBooks] = useState<{ asked: string; items: WebItem[] | null } | null>(null);
  const searchBooks = () => {
    const asked = words.trim();
    if (asked.length === 0) return;
    setBooks({ asked, items: null });
    searchEverywhere(asked, null, 'books')
      .then((page) => setBooks({ asked, items: page.items as WebItem[] }))
      .catch(() => setBooks({ asked, items: [] }));
  };

  const choices: Choice[] | null = useMemo(() => {
    if (tab === 'file') {
      if (files === null) return null;
      return files
        .filter((item) => (item.uploadedBy === null || !left.has(item.uploadedBy)) && matches(words, item.title, item.credit))
        .map((item) => ({ pick: { kind: 'file' as const, id: item.id }, title: item.title || 'A FILE', credit: `${item.kind.toUpperCase()}${item.credit ? ` :: ${item.credit}` : ''}` }));
    }
    if (tab === 'song') {
      if (songs === null) return null;
      return songs
        .filter((track) => pickIdOk('song', track.id) && !left.has(songOwner(track.id) ?? '') && matches(words, track.title, track.credit))
        .map((track) => ({ pick: { kind: 'song' as const, id: track.id }, title: track.title, credit: track.credit }));
    }
    if (tab === 'post') {
      return forum.threads
        .filter(
          (thread) =>
            thread.hidden === undefined &&
            thread.privateRecord === undefined &&
            thread.stampedPrivate !== true &&
            thread.author.banned !== true &&
            !left.has(thread.author.id ?? '') &&
            pickIdOk('post', thread.id) &&
            matches(words, thread.title, thread.author.displayName),
        )
        .map((thread) => ({ pick: { kind: 'post' as const, id: thread.id }, title: thread.title || 'A POST', credit: `BY ${thread.author.displayName}` }));
    }
    if (books === null || books.items === null) return books === null ? [] : null;
    return books.items
      .filter((item) => pickIdOk('book', item.id))
      .map((item) => ({ pick: { kind: 'book' as const, id: item.id }, title: item.title, credit: item.creator ?? '' }));
  }, [tab, files, songs, forum.threads, books, left, words]);

  const isPicked = (pick: ShowcasePick) => picked.some((each) => each.kind === pick.kind && each.id === pick.id);

  return (
    <PopoutWindow title="SHOWCASE PICKER" onClose={onClose} maxWidth="max-w-xl" status="ANYTHING PUBLIC ON THE SITE :: A PICK POINTS AT THE THING, NOTHING IS COPIED">
      <div className="flex flex-col gap-2 p-3 text-label text-ink" data-showcase-picker>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="WHAT TO PICK">
          {SHOWCASE_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              role="tab"
              aria-selected={tab === kind}
              className={tab === kind ? PLATE_PRESSED : PLATE}
              onClick={() => setTab(kind)}
              data-picker-tab={kind}
              {...explain(`Lists ${TABS[kind]} anyone may see.`)}
            >
              [ {TABS[kind]} ]
            </button>
          ))}
        </div>
        <form
          className="flex gap-1"
          onSubmit={(event) => {
            event.preventDefault();
            if (tab === 'book') searchBooks();
          }}
        >
          <input
            className={FIELD}
            value={words}
            onChange={(event) => setWords(event.target.value)}
            placeholder={tab === 'book' ? 'A BOOK\'S TITLE OR AUTHOR, THEN SEARCH' : `SEARCH ${TABS[tab]}`}
            aria-label={`Search ${TABS[tab]}`}
            data-picker-search
          />
          {tab === 'book' ? (
            <button type="submit" className={PLATE} {...explain('Searches the MEDIA page\'s books.')}>
              [ SEARCH ]
            </button>
          ) : null}
        </form>
        {choices === null ? (
          <p className="text-ink-quiet">READING...</p>
        ) : choices.length === 0 ? (
          <p className="text-ink-quiet">{tab === 'book' && books === null ? 'SEARCH FOR A BOOK.' : 'NOTHING FOUND.'}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {choices.slice(0, SHOWN).map((choice) => (
              <li key={choice.pick.id} className="flex items-center gap-2" data-picker-choice={`${choice.pick.kind}:${choice.pick.id}`}>
                <button
                  type="button"
                  className={PLATE}
                  disabled={isPicked(choice.pick)}
                  onClick={() => onPick(choice.pick)}
                  {...explain(`Puts this ${SHOWCASE_LABELS[choice.pick.kind]} in your SHOWCASE.`, 'Its maker gets no notice. In the layout editor nothing is saved until SAVE LAYOUT.')}
                >
                  {isPicked(choice.pick) ? '[ PICKED ]' : '[ PICK ]'}
                </button>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{choice.title}</span>
                  {choice.credit.length > 0 ? <span className="block truncate text-ink-quiet">{choice.credit}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PopoutWindow>
  );
}
