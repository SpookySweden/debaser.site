'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { NEUTRAL_NAME } from '../../lib/auth/neutral-name';
import { DROPPED_WORDS, leftWords, pageOf, UNREAD_WORDS, type Part } from '../../lib/door/bring';
import { colourOfDye, isNew, keepPicture, keepSong, meOf } from '../../lib/door/keep';
import { tidyName } from '../../lib/door/try-people';
import { arrive, dyeFor, JOINING_MS, LOADED_AT, setReal, setWritten, stick, useSketch, walk, type Me } from '../../lib/door/try-store';
import { emptyProfile } from '../../lib/profile/mock-profile-repository';
import { usePublicProfile } from '../../lib/profile/use-public-profile';
import { authorLabel } from '../../lib/auth/author';
import { useAuth } from '../AuthProvider';
import { useForum } from '../ForumProvider';

const wordsOf = (failure: unknown) => (failure instanceof Error ? failure.message : 'That was not kept. Try again.');

/**
 * Who somebody really is, for the door (`try-store.ts`, `real`): told from their account and their profile, and what they change is
 * kept there. When somebody comes back with a key it puts what they chose on the walk on their new account. Draws nothing.
 */
export default function RealDoor() {
  const { user, status, updateDisplayName } = useAuth();
  const { draft, tries = 0 } = useSketch();
  const router = useRouter();
  const { profile, ready, read, repository, refresh } = usePublicProfile(user?.id ?? null);
  // What is being kept this moment shows at once.
  const [over, setOver] = useState<Partial<Me>>({});
  const here = ready && read;

  const name = here ? profile.displayName : (user?.displayName ?? '');
  const told = user === null ? 'null' : JSON.stringify({ ...(here ? meOf(profile, name) : { name, dye: dyeFor(name), picture: null, words: '', song: null, kept: true }), ...over });
  // (Told apart by what it says: a profile nobody has filled in is a new empty one at every drawing, and the door would draw itself without end.)
  const me = useMemo(() => JSON.parse(told) as Me | null, [told]);

  const keepName = useCallback(
    async (userId: string, name: string) => {
      await repository.saveProfile(userId, { displayName: name });
      const answer = await updateDisplayName(name);
      if (!answer.ok) throw new Error(answer.error);
    },
    [repository, updateDisplayName],
  );

  const keep = useCallback(
    async (patch: Partial<Me>): Promise<string | null> => {
      if (user === null) return 'Nobody is signed in.';
      setOver((before) => ({ ...before, ...patch }));
      try {
        if (patch.name !== undefined) await keepName(user.id, patch.name);
        if (patch.words !== undefined) await repository.saveProfile(user.id, { status: patch.words });
        if (patch.dye !== undefined) await repository.saveProfile(user.id, { nameColour: colourOfDye(patch.dye) });
        if (patch.picture) await keepPicture(user.id, patch.picture, profile.avatar.versions.length);
        if (patch.song) await keepSong(user.id, patch.song);
        await refresh();
        return null;
      } catch (failure) {
        return wordsOf(failure);
      } finally {
        // (Only what this one put there: a second change may have come over it.)
        setOver((before) => Object.fromEntries(Object.entries(before).filter(([key, value]) => patch[key as keyof Me] !== value)));
      }
    },
    [user, keepName, repository, profile.avatar.versions.length, refresh],
  );

  useLayoutEffect(() => setReal(me, status !== 'loading', keep), [me, status, keep]);

  const { threads } = useForum();
  useEffect(
    () =>
      setWritten(
        [...threads]
          .sort((one, two) => two.createdAt.localeCompare(one.createdAt))
          .slice(0, 5)
          .map((each) => ({ who: authorLabel(each.author), words: `wrote: ${each.title}` })),
      ),
    [threads],
  );

  // Back with a key: what was chosen goes on the account, once. What does not is said, and can be tried again.
  const joining = draft.joining ?? null;
  const at = useRef('');
  useEffect(() => {
    if (joining === null || status === 'loading') return;
    const again = joining.left !== undefined;
    // (What was still to come for an account is for nobody else who signs in here.)
    if (again && user?.id !== joining.who) return walk({ joining: null });
    if (!again && Date.now() - joining.at > JOINING_MS) return walk({ joining: null });
    if (user === null) {
      // Loaded again since, and nobody is signed in: they turned back at the other site. The walk waits where they left it.
      if (joining.at > LOADED_AT) return;
      walk({ joining: null, ...(draft.dropped && draft.picture === null ? { step: 'face' as const } : {}) });
      if (window.location.pathname + window.location.search !== joining.from) router.replace(joining.from);
      return;
    }
    const turn = `${joining.at} ${tries}`;
    if (at.current === turn) return;
    at.current = turn;
    const { picture, song } = draft;
    const name = tidyName(draft.name).toUpperCase();
    void (async () => {
      let parts = joining.left ?? null;
      if (parts === null) {
        const page = await pageOf(() => repository.getProfile(user.id), () => emptyProfile(user.id, user.displayName));
        if (page === null) {
          walk({ joining: { ...joining, who: user.id, left: null } });
          return stick(UNREAD_WORDS);
        }
        // (Whoever came by the way for people who were here before, and was not, has chosen no name yet.)
        if (!isNew(user.createdAt, page, joining.at)) return arrive(null);
        parts = ['name', ...(picture === null ? [] : ['picture' as const]), ...(song === null ? [] : ['song' as const])];
      }
      const bring: Record<Part, () => Promise<unknown>> = {
        name: () => keepName(user.id, [...name].length >= 2 ? name : NEUTRAL_NAME),
        picture: async () => picture !== null && keepPicture(user.id, picture, 0),
        song: async () => song !== null && keepSong(user.id, song),
      };
      // (What is still to come is written down before each, so that a page closed half way goes on where it was.)
      let left = parts;
      const tell = () => walk({ joining: { ...joining, who: user.id, left } });
      tell();
      for (const part of parts) {
        const came = await bring[part]().then(() => true, () => false);
        if (!came) continue;
        left = left.filter((each) => each !== part);
        tell();
      }
      await refresh().catch(() => undefined);
      if (left.length > 0) return stick(leftWords(left));
      arrive(draft.dropped && picture === null ? DROPPED_WORDS : null);
    })();
  }, [joining, status, user, draft, tries, keepName, repository, refresh, router]);

  return null;
}
