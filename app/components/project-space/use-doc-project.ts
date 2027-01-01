'use client';

import { useEffect, useState } from 'react';
import type { DocPlace } from '../../lib/docs/types';
import { projectPath, shelfInfo } from '../../lib/project-space/rules';
import { useProjectViewer } from './use-project-space';

/** The way back from a project's document: its shelf's address and the words for the key. Null until known. */
export function useDocProject(place: DocPlace | null): { path: string; label: string } | null {
  const { repository, ready } = useProjectViewer();
  const projectId = place?.projectId ?? null;
  const shelf = place?.shelf ?? null;
  const [found, setFound] = useState<{ path: string; label: string } | null>(null);

  useEffect(() => {
    if (!ready || projectId === null || shelf === null) return;
    let cancelled = false;
    repository
      .list()
      .then((projects) => {
        const project = projects.find((row) => row.id === projectId);
        if (!cancelled && project !== undefined) setFound({ path: projectPath(project.slug, shelf), label: `${project.name} ${shelfInfo(shelf).label}` });
      })
      // Without it the key goes to the list of projects.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [projectId, ready, repository, shelf]);

  return projectId === null ? null : found;
}
