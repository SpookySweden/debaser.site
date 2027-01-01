'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { PROJECT_DOCS_ON, isDocShelf } from '../../lib/docs/project-switch';
import { pluralise } from '../../lib/forum/format';
import { CHAT_ON } from '../../lib/project-chat/switch';
import { VISIBILITY_WORDS, canEditShelf, canManage, canReadShelf, canRemove, projectPath, shelfInfo } from '../../lib/project-space/rules';
import type { ShelfId } from '../../lib/project-space/types';
import { PLATE, TITLE_BAR } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import ConfirmKey from '../ConfirmKey';
import ProfileLink from '../ProfileLink';
import BoardShelf from './BoardShelf';
import ChatShelf from './chat/ChatShelf';
import ConceptsShelf from './ConceptsShelf';
import DocShelf from './DocShelf';
import GalleryShelf from './GalleryShelf';
import LinksShelf from './LinksShelf';
import MusicShelf from './MusicShelf';
import NotesShelf from './NotesShelf';
import PeopleShelf from './PeopleShelf';
import ProjectName, { CoverSlot } from './ProjectName';
import ProjectSettingsWindow, { removedWords } from './ProjectSettingsWindow';
import ProjectShelfNav from './ProjectShelfNav';
import TimelineShelf from './TimelineShelf';
import { faultWords, useOpenProject } from './use-project-space';

const SAYS = 'p-3 text-label font-bold text-ink';

/** One member's project: its own page with its shelves, or one shelf of it. */
export default function ProjectBody({ slug, shelf }: { slug: string; shelf?: ShelfId }) {
  const router = useRouter();
  const { viewer, repository, open, error, refresh } = useOpenProject(slug);
  const [settings, setSettings] = useState(false);
  const [fault, setFault] = useState<string | null>(null);

  if (error !== null) return <p className={SAYS} role="alert">{error}</p>;
  if (open === undefined) return <p className={SAYS}>OPENING...</p>;
  if (open === null) {
    return (
      <div className={SAYS} data-project-missing="">
        <p>THERE IS NO SUCH PROJECT, OR IT IS NOT YOURS TO SEE.{viewer === null ? ' SIGNING IN MAY SHOW IT.' : ''}</p>
        <p className="mt-2">
          <Link href="/projects" className="underline hover:bg-pointed" {...explain('Goes back to the list of projects.')}>
            [ &lt; PROJECTS ]
          </Link>
        </p>
      </div>
    );
  }

  const { project, role, person, counts } = open;
  const manages = canManage(role, viewer);
  const moderates = role !== 'owner' && canRemove(project, role, viewer);
  // A visitor sees no chat (every line on the site is signed), so no key to it either.
  const listed = viewer === null ? { ...project, shelves: project.shelves.filter((id) => id !== 'chat') } : project;

  async function removeAsModerator(): Promise<void> {
    try {
      await repository.remove(project.id);
      router.push('/projects');
    } catch (caught: unknown) {
      setFault(faultWords(caught, 'IT WAS NOT REMOVED.'));
    }
  }

  async function leave(): Promise<void> {
    try {
      await repository.removePerson(project.id, viewer!.id);
      router.push('/projects');
    } catch (caught: unknown) {
      setFault(faultWords(caught, 'YOU ARE STILL ON IT.'));
    }
  }

  let shelfBody: ReactNode = null;
  if (shelf !== undefined) {
    if (!canReadShelf(project, role, viewer, shelf)) {
      shelfBody = <p className={SAYS}>THAT SHELF IS OFF.</p>;
    } else {
      const canEdit = canEditShelf(project, person, viewer, shelf);
      shelfBody = (
        <>
          {project.shelves.includes(shelf) ? null : <p className={SAYS}>THIS SHELF IS OFF: NOBODY ELSE SEES IT. TURN IT ON IN SETTINGS.</p>}
          {shelf === 'notes' ? <NotesShelf repository={repository} projectId={project.id} canEdit={canEdit} onChanged={refresh} /> : null}
          {shelf === 'links' ? <LinksShelf repository={repository} projectId={project.id} canEdit={canEdit} onChanged={refresh} /> : null}
          {shelf === 'board' ? <BoardShelf repository={repository} projectId={project.id} canEdit={canEdit} onChanged={refresh} /> : null}
          {shelf === 'timeline' ? <TimelineShelf repository={repository} projectId={project.id} canEdit={canEdit} onChanged={refresh} /> : null}
          {isDocShelf(shelf) && PROJECT_DOCS_ON ? <DocShelf projectId={project.id} shelf={shelf} viewer={viewer} canEdit={canEdit} /> : null}
          {shelf === 'chat' && CHAT_ON ? <ChatShelf project={project} role={role} viewer={viewer} repository={repository} /> : null}
          {shelf === 'music' ? <MusicShelf repository={repository} projectId={project.id} projectName={project.name} canEdit={canEdit} onChanged={refresh} /> : null}
          {shelf === 'concepts' ? <ConceptsShelf repository={repository} projectId={project.id} canEdit={canEdit} onChanged={refresh} /> : null}
          {shelf === 'gallery' ? <GalleryShelf repository={repository} projectId={project.id} canEdit={canEdit} onChanged={refresh} /> : null}
          {shelf === 'people' ? <PeopleShelf repository={repository} projectId={project.id} viewerId={viewer?.id ?? null} manages={manages} onChanged={refresh} /> : null}
        </>
      );
    }
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-start gap-3">
        <CoverSlot name={project.name} src={project.cover === null ? null : repository.pictureUrl(project.cover)} />
        <div className="min-w-0 flex-1">
          <h2 className="text-title font-bold" data-project-name="">
            <ProjectName name={project.name} colour={project.colour} />
          </h2>
          {project.line === '' ? null : <p className="max-w-prose text-prose text-ink">{project.line}</p>}
          <p className="flex flex-wrap items-center gap-2 text-label font-bold text-ink">
            <span className="border border-ink-plate px-1" title={VISIBILITY_WORDS[project.visibility].says}>{VISIBILITY_WORDS[project.visibility].label}</span>
            <span>
              BY <ProfileLink author={{ id: project.ownerId || null, displayName: project.ownerName }}>{project.ownerName}</ProfileLink>
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {manages ? (
            <button type="button" className={PLATE} onClick={() => setSettings(true)} {...explain('Opens the project\'s settings.', 'Its name, colour, who can see it and which shelves it has.')}>
              [ SETTINGS ]
            </button>
          ) : null}
          {viewer !== null && role !== null && role !== 'owner' ? (
            <ConfirmKey label="[ LEAVE ]" question="[ LEAVE IT? ]" onConfirm={() => void leave()} className={PLATE} what="Takes you off this project, after asking once more." askingWhat="Takes you off it. Somebody would have to add you again." />
          ) : null}
          {moderates ? (
            <ConfirmKey label="[ REMOVE ]" question={`[ REMOVE ${removedWords(counts)}? ]`} onConfirm={() => void removeAsModerator()} className={PLATE} what="Removes this project as a moderator, after asking once more." askingWhat="Removes it for good, with everything in it." />
          ) : null}
        </div>
      </div>
      {fault === null ? null : <p className="w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar" role="alert">{fault}</p>}

      {shelf === undefined ? (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2" data-project-shelves="">
          {listed.shelves.map((id) => {
            const info = shelfInfo(id);
            const count = counts[id] ?? 0;
            return (
              <Link key={id} href={projectPath(project.slug, id)} className="block hover:bg-pointed" {...explain(`Opens the ${info.label} shelf of this project.`, info.summary)}>
                <div className={TITLE_BAR}>
                  <span>{info.label}</span>
                  {id === 'chat' || isDocShelf(id) ? null : (
                    <span>
                      {count} {pluralise(count, info.unit, info.units)}
                    </span>
                  )}
                </div>
                <div className="space-y-1 p-3 text-label font-bold">
                  <p className="text-key">{info.summary}</p>
                </div>
              </Link>
            );
          })}
          {listed.shelves.length === 0 ? <p className={SAYS}>NO SHELVES ARE ON.</p> : null}
        </div>
      ) : (
        <>
          <ProjectShelfNav project={listed} current={shelf} />
          {shelfBody}
        </>
      )}

      {settings && viewer !== null ? <ProjectSettingsWindow open={open} viewer={viewer} repository={repository} onSaved={refresh} onClose={() => setSettings(false)} /> : null}
    </>
  );
}
