import { DEBASER_PROJECT, type ArchiveProject } from './debaser';

/**
 * The music a project owns: top folders of the MP3 archive, by name (SPEC-vanity.md, "Project folders"). Written here by request, with no
 * screen for it. A folder is in one project at most; everything filed anywhere under it is that project's. VANITY's FOR YOU then offers the
 * project as it offers an artist. A name here that the archive does not hold yet is simply nobody's music until it does.
 */
export const PROJECT_FOLDERS: readonly { project: ArchiveProject; folders: readonly string[] }[] = [
  { project: DEBASER_PROJECT, folders: ['HEXHAM'] },
];

/** The project that owns the folder a song is filed in, by the path's first name, whatever its capitals. Null for a song in no folder. */
export function projectOfFolder(folderPath: string | null | undefined, owned: typeof PROJECT_FOLDERS = PROJECT_FOLDERS): ArchiveProject | null {
  const top = (folderPath ?? '').split('/').map((part) => part.trim()).find((part) => part !== '')?.toUpperCase();
  if (top === undefined) return null;
  return owned.find((each) => each.folders.some((name) => name.toUpperCase() === top))?.project ?? null;
}
