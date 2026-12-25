'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState(0);

  useEffect(() => {
    let cancelled = false;
    repository
      .listItems(projectId, shelf)
      .then((rows) => {
        if (cancelled) return;
        setItems(rows);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(faultWords(caught, 'THE SHELF DID NOT LOAD.'));
      });
    return () => {
      cancelled = true;
    };
  }, [asked, projectId, repository, shelf]);

  /** Reads the rows again, where the number of them has not changed. */
  const reread = useCallback(() => setAsked((value) => value + 1), []);
  const changed = useCallback(() => {
    reread();
    onChanged();
  }, [onChanged, reread]);

  return { items, setItems, error, setError, changed, reread };
}
