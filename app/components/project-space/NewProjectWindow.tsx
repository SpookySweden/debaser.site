'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { projectPath } from '../../lib/project-space/rules';
import type { ProjectRepository } from '../../lib/project-space/types';
import PopoutWindow from '../PopoutWindow';
import ProjectForm, { EMPTY_PROJECT } from './ProjectForm';

/** Making a project. It opens on the new project's own page. */
export default function NewProjectWindow({ repository, onClose }: { repository: ProjectRepository; onClose: () => void }) {
  const router = useRouter();
  const [dirty, setDirty] = useState(false);

  return (
    <PopoutWindow title="NEW PROJECT" onClose={onClose} maxWidth="max-w-2xl" dismissOnBackdrop={!dirty}>
      <ProjectForm
        initial={EMPTY_PROJECT}
        submit="CREATE"
        submitWhat="Makes the project and opens its page."
        onDirty={() => setDirty(true)}
        onCancel={onClose}
        onSubmit={async (input) => {
          const project = await repository.create(input);
          router.push(projectPath(project.slug));
        }}
      />
    </PopoutWindow>
  );
}
