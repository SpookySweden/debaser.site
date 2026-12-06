'use client';

import { songOwner } from '../audio/song-notes';
import { getMusicRepository } from '../audio/repository';
import { getAuthRepository } from '../auth/auth-repository';
import { locallyBannedAccountIds } from '../auth/mock-auth';
import { getForumRepository } from '../forum/repository';
import { getMediaRepository } from '../media/repository';
import { getModerationStore } from '../moderation/repository';
import { hiddenKey } from '../moderation/types';
import type { GuestFile, GuestPerson, GuestPost, GuestSong, ShowcaseGuestReader } from './showcase';

/*
 * The SHOWCASE look-up's reader on the MOCK data source (SPEC-profile-pages.md, push 5b). The mock stores live in each
 * browser, where the server can't read them, so the page asks them here and hands the answers to the same
 * `lookUpShowcase` the route uses. It answers what a guest would be sent: a moderator's hide and a private record are
 * marked (the look-up then says GONE), as the database's row rules leave them out; bans and hidden accounts come from
 * the mock account store, where the hidden mock test account and this browser's bans live.
 */
export function mockGuestReader(): ShowcaseGuestReader {
  return {
    async posts(ids): Promise<GuestPost[]> {
      const marks = getModerationStore().hiddenMarks();
      const threads = await getForumRepository().listThreads();
      return threads
        .filter((thread) => ids.includes(thread.id))
        .map((thread) => ({
          id: thread.id,
          title: thread.title,
          body: thread.body,
          authorId: thread.author.id,
          authorLabel: thread.author.displayName,
          createdAt: thread.createdAt,
          hidden: thread.hidden !== undefined || marks[hiddenKey('thread', thread.id)] !== undefined,
          private: thread.privateRecord !== undefined || thread.stampedPrivate === true,
          media: thread.media ?? null,
        }));
    },
    async files(ids): Promise<GuestFile[]> {
      const { items } = await getMediaRepository().listItems();
      return items
        .filter((item) => ids.includes(item.id))
        .map((item) => ({ id: item.id, title: item.title, credit: item.credit, kind: item.kind, src: item.src, width: item.width ?? 480, height: item.height ?? 480, uploadedBy: item.uploadedBy }));
    },
    async songs(ids): Promise<GuestSong[]> {
      const tracks = await getMusicRepository().listTracks();
      return tracks
        .filter((track) => ids.includes(track.id))
        .map((track) => ({ id: track.id, title: track.title, credit: track.credit, src: track.src, length: track.length, owner: songOwner(track.id) }));
    },
    async people(ids): Promise<GuestPerson[]> {
      // Every author has a readable profile on the database; the mock board's seeded authors have no account row, so
      // somebody the account store doesn't know is read as an ordinary, unbanned person.
      const accounts = (await getAuthRepository().listAccounts?.()) ?? [];
      const banned = new Set(locallyBannedAccountIds());
      return ids.map((id) => {
        const account = accounts.find((each) => each.id === id);
        return { id, banned: banned.has(id) || account?.banned === true, hidden: account?.hidden === true };
      });
    },
  };
}
