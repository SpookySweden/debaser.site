'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { applyMoves, type Move } from '../../lib/project-space/order';
import { getProjectRepository } from '../../lib/project-space/repository';
import type { OpenProject, ProjectItem, ProjectRepository, ProjectViewer, ShelfId } from '../../lib/project-space/types';
import { useAuth } from '../AuthProvider';
import { useModeration } from '../ModerationProvider';

/** Who is asking, and whether that is known yet: nothing is read until it is, so a private project never flashes as missing. */
export function useProjectViewer(): { viewer: ProjectViewer | null; repository: ProjectRepository; ready: boolean } {
  const { user, status } = useAuth();
  const { role, standing, roleKnown } = useModeration();
  const id = user?.id ?? null;
  const name = user?.displayName ?? '';
  const moderator = role.moderator;
  const banned = standing.banned;
  const viewer = useMemo<ProjectViewer | null>(() => (id === null ? null : { id, name, moderator, banned }), [id, name, moderator, banned]);
  const repository = useMemo(() => getProjectRepository(viewer), [viewer]);
  return { viewer, repository, ready: status !== 'loading' && roleKnown };
}

export const faultWords = (caught: unknown, otherwise: string) => (caught instanceof Error ? caught.message : otherwise);

/** One project by its address. `open` is undefined while it is being read and null where there is none to see. */
export function useOpenProject(slug: string) {
  const { viewer, repository, ready } = useProjectViewer();
  const [open, setOpen] = useState<OpenProject | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    repository
      .open(slug)
      .then((found) => {
        if (cancelled) return;
        setOpen(found);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(faultWords(caught, 'THE PROJECT DID NOT LOAD.'));
      });
    return () => {
      cancelled = true;
    };
  }, [asked, ready, repository, slug]);

  const refresh = useCallback(() => setAsked((value) => value + 1), []);
  return { viewer, repository, ready, open, error, refresh };
}

/** The rows of one shelf, read again after every change. */
export function useShelfItems(repository: ProjectRepository, projectId: string, shelf: ShelfId, onChanged: () => void) {
  const [items, setItems] = useState<ProjectItem[] | null>(null);
  // Two faults, kept apart: one of reading goes when a reading works, one of doing stays until something else is done.
  const [readFault, setReadFault] = useState<string | null>(null);
  const [fault, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    let cancelled = false;
    repository
      .listItems(projectId, shelf)
      .then((rows) => {
        if (cancelled) return;
        setItems(rows);
        setReadFault(null);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setReadFault(faultWords(caught, 'THE SHELF DID NOT LOAD.'));
      });
    return () => {
      cancelled = true;
    };
  }, [asked, projectId, repository, shelf]);

  /** Reads the rows again, where the number of them has not changed. */
  const reread = useCallback(() => setAsked((value) => value + 1), []);
  const changed = useCallback(() => {
    setError(null);
    reread();
    onChanged();
  }, [onChanged, reread]);

  return { items, setItems, error: fault ?? readFault, setError, changed, reread };
}

type MoveTarget = { setItems: Dispatch<SetStateAction<ProjectItem[] | null>>; setError: (words: string | null) => void; reread: () => void };

/** Draws a move at once, saves moves one after another, and reads the rows again once the last is in. */
export function useMoves(repository: ProjectRepository, { setItems, setError, reread }: MoveTarget) {
  const saving = useRef<Promise<void>>(Promise.resolve());
  const waiting = useRef(0);

  return useCallback(
    (rows: ProjectItem[], moves: Move[]) => {
      if (moves.length === 0) return;
      setItems(applyMoves(rows, moves));
      setError(null);
      waiting.current += 1;
      saving.current = saving.current.then(async () => {
        let fault: string | null = null;
        try {
          for (const one of moves) await repository.moveItem(one.id, one);
        } catch (caught: unknown) {
          fault = faultWords(caught, 'IT WAS NOT MOVED.');
        }
        waiting.current -= 1;
        if (waiting.current === 0) reread();
        if (fault !== null) setError(fault);
      });
    },
    [repository, reread, setError, setItems],
  );
}
