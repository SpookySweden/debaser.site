'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { dropPortrait, heldPortrait, knownPortrait, readPortrait, subscribeToPortrait } from './portrait-cache';
import { getProfileCharacterRepository, subscribeToShownCharacters, type ShownCharacter } from './profile-character-repository';

const noPerson = () => () => {};

/**
 * The character `person` shows, for a portrait beside their name (SPEC-character-everywhere.md): read through the
 * batched portrait cache, so a page's authors go in one read. `undefined` while it is being read (the server, and a
 * first read), `null` for nobody shown or a read that failed. Read again when its owner changes it in this browser.
 */
export function usePortrait(person: string | null): ShownCharacter | null | undefined {
  const subscribe = useCallback((change: () => void) => (person === null ? noPerson() : subscribeToPortrait(person, change)), [person]);
  const shown = useSyncExternalStore(
    subscribe,
    () => (person === null ? null : knownPortrait(person)),
    () => (person === null ? null : undefined),
  );
  const [failed, setFailed] = useState<string | null>(null);

  useEffect(() => {
    if (person === null) return;
    let live = true;
    const read = () =>
      void readPortrait(getProfileCharacterRepository(), person).then(
        () => {
          if (live) setFailed(null);
        },
        () => {
          if (live) setFailed(person);
        },
      );
    if (heldPortrait(person) === undefined) read();
    const stop = subscribeToShownCharacters((changed) => {
      if (changed !== person) return;
      dropPortrait(person);
      read();
    });
    return () => {
      live = false;
      stop();
    };
  }, [person]);

  if (shown === undefined && failed === person) return null;
  return shown;
}
