'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { VISIBILITY_WORDS, projectPath } from '../../lib/project-space/rules';
import type { Project } from '../../lib/project-space/types';
import { PLATE_MAIN } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import NewProjectWindow from './NewProjectWindow';
import ProjectName, { CoverSlot } from './ProjectName';
import { faultWords, useProjectViewer } from './use-project-space';

/** On PROJECTS, under DEBASER: the members' projects the reader may see, and the key that makes one. */
export default function MemberProjects() {
  const { viewer, repository, ready } = useProjectViewer();
  const [projects, setProjects] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [making, setMaking] = useState(false);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    repository
      .list()
      .then((rows) => {
        if (cancelled) return;
        setProjects(rows);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(faultWords(caught, 'THE PROJECTS DID NOT LOAD.'));
      });
    return () => {
      cancelled = true;
    };
  }, [ready, repository]);

  return (
    <>
      {projects.length === 0 ? null : (
        <ul data-member-projects="">
          {projects.map((project) => (
            <li key={project.id} className="rule-pixel">
              <Link href={projectPath(project.slug)} className="flex gap-3 p-3 text-label font-bold hover:bg-pointed" {...explain(`Opens the ${project.name} project's own page.`)}>
                <CoverSlot name={project.name} src={project.cover === null ? null : repository.pictureUrl(project.cover)} />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm">
                      <ProjectName name={project.name} colour={project.colour} />
                    </span>
                    {project.visibility === 'public' ? null : <span className="border border-ink-plate px-1">{VISIBILITY_WORDS[project.visibility].label}</span>}
                  </span>
                  <span className="mt-1 block max-w-prose font-normal text-ink">{project.line}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {error === null ? null : <p className="p-3 text-label font-bold text-ink" role="alert">{error}</p>}
      {viewer === null || viewer.banned === true ? null : (
        <div className="p-3">
          <button type="button" className={PLATE_MAIN} onClick={() => setMaking(true)} {...explain('Opens the window that makes a project of your own.', 'A project has a page with its own shelves; you choose who can see it.')}>
            [ + NEW PROJECT ]
          </button>
        </div>
      )}
      {making ? <NewProjectWindow repository={repository} onClose={() => setMaking(false)} /> : null}
    </>
  );
}
