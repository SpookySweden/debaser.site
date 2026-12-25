import { createLocalId } from '../forum/ids';
import { MOCK_MODERATION_KEY } from '../moderation/mock-moderation-repository';
import { picturePath, pictureRefusal, soundPath, soundRefusal } from './files';
import { isLane } from './order';
import { LIMITS, PICTURE_SHELVES, canEditShelf, canManage, canRead, canReadShelf, canRemove, cleanItem, cleanPerson, cleanProject, projectAddress, roleFor } from './rules';
import type { ItemInput, OpenProject, Project, ProjectInput, ProjectItem, ProjectPerson, ProjectRepository, ProjectRole, ProjectViewer, ShelfId } from './types';

/**
 * Projects kept in this browser only, so the pages can be built and driven before the database holds them. It asks
 * `rules.ts` the same questions the database's rules answer. It is never on the live site (`repository.ts`).
 */

export const MOCK_PROJECTS_KEY = 'debaser.projects.mock.v1';
/** The pictures, each a data address under the path the database would file it at. */
export const MOCK_FILES_KEY = 'debaser.projects.mock.files.v1';

type Store = { projects: Project[]; people: ProjectPerson[]; items: ProjectItem[] };

const EMPTY: Store = { projects: [], people: [], items: [] };

function read(): Store {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const saved = JSON.parse(window.localStorage.getItem(MOCK_PROJECTS_KEY) ?? 'null') as Partial<Store> | null;
    if (saved === null) return { projects: [], people: [], items: [] };
    return { projects: saved.projects ?? [], people: saved.people ?? [], items: (saved.items ?? []).map((item) => ({ ...item, lane: item.lane ?? null, assignee: item.assignee ?? null, date: item.date ?? null, dateWords: item.dateWords ?? '', seconds: item.seconds ?? null })) };
  } catch {
    return { projects: [], people: [], items: [] };
  }
}

function write(store: Store): void {
  try {
    window.localStorage.setItem(MOCK_PROJECTS_KEY, JSON.stringify(store));
  } catch {
    throw new Error('THIS BROWSER COULD NOT KEEP IT.');
  }
}

function readFiles(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    return (JSON.parse(window.localStorage.getItem(MOCK_FILES_KEY) ?? 'null') as Record<string, string> | null) ?? {};
  } catch {
    return {};
  }
}

function writeFiles(files: Record<string, string>): void {
  try {
    window.localStorage.setItem(MOCK_FILES_KEY, JSON.stringify(files));
  } catch {
    throw new Error('THIS BROWSER COULD NOT KEEP THE FILE.');
  }
}

function dropFiles(paths: (string | null)[]): void {
  const files = readFiles();
  for (const path of paths) if (path !== null) delete files[path];
  writeFiles(files);
}

async function dataAddress(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = '';
  for (let at = 0; at < bytes.length; at += 0x8000) text += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  return `data:${blob.type};base64,${btoa(text)}`;
}

/** Whether `person` has blocked `by`: the mock moderation store's list. */
function hasBlocked(person: string, by: string): boolean {
  try {
    const saved = JSON.parse(window.localStorage.getItem(MOCK_MODERATION_KEY) ?? 'null') as { blocks?: Record<string, string[]> } | null;
    return saved?.blocks?.[person]?.includes(by) ?? false;
  } catch {
    return false;
  }
}

const refuse = (why = 'YOU CAN\'T DO THAT HERE.') => new Error(why);
const now = () => new Date().toISOString();

/** A project this reader may open, with what they are to it: what the browser-only chat asks (`project-chat/`). */
export function mockProjectFor(viewer: ProjectViewer | null, projectId: string): { project: Project; role: ProjectRole | null; person: ProjectPerson | null } | null {
  const store = read();
  const project = store.projects.find((row) => row.id === projectId);
  if (project === undefined) return null;
  const person = viewer === null ? null : (store.people.find((row) => row.projectId === projectId && row.personId === viewer.id) ?? null);
  const role = roleFor(project, person, viewer?.id ?? null);
  return canRead(project, role, viewer) ? { project, role, person } : null;
}

/** Whether a project is there at all, whoever asks: a deleted one's documents go home (`lib/docs`). */
export function mockProjectExists(projectId: string): boolean {
  return read().projects.some((row) => row.id === projectId);
}

export function createMockProjectRepository(viewer: ProjectViewer | null): ProjectRepository {
  const personIn = (store: Store, projectId: string) =>
    viewer === null ? null : (store.people.find((row) => row.projectId === projectId && row.personId === viewer.id) ?? null);

  /** A project the reader may see, with what they are to it. Unseen and missing answer the same: nothing. */
  function seen(store: Store, projectId: string) {
    const project = store.projects.find((row) => row.id === projectId);
    if (project === undefined) return null;
    const person = personIn(store, project.id);
    const role = roleFor(project, person, viewer?.id ?? null);
    return canRead(project, role, viewer) ? { project, person, role } : null;
  }

  function editable(store: Store, projectId: string, shelf: ShelfId) {
    const held = seen(store, projectId);
    if (held === null || !canEditShelf(held.project, held.person, viewer, shelf)) throw refuse();
    return held;
  }

  /** A card is for somebody on the project (the database's own guard says the same). */
  function onProject(store: Store, projectId: string, personId: string): boolean {
    return store.projects.some((row) => row.id === projectId && row.ownerId === personId) || store.people.some((row) => row.projectId === projectId && row.personId === personId);
  }

  return {
    async list() {
      const store = read();
      return store.projects.filter((project) => seen(store, project.id) !== null).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    async open(slug): Promise<OpenProject | null> {
      const store = read();
      const found = store.projects.find((project) => project.slug === slug);
      const held = found === undefined ? null : seen(store, found.id);
      if (held === null) return null;
      const counts: OpenProject['counts'] = {};
      for (const shelf of held.project.shelves) counts[shelf] = store.items.filter((item) => item.projectId === held.project.id && item.shelf === shelf).length;
      // PEOPLE counts its people and the owner.
      if (held.project.shelves.includes('people')) counts.people = store.people.filter((row) => row.projectId === held.project.id).length + 1;
      return { project: held.project, person: held.person, role: held.role, counts };
    },

    async create(input: ProjectInput) {
      if (viewer === null || viewer.banned === true) throw refuse('SIGN IN TO MAKE A PROJECT.');
      const clean = cleanProject(input);
      if (!clean.ok) throw refuse(clean.why);
      const store = read();
      if (store.projects.filter((project) => project.ownerId === viewer.id).length >= LIMITS.projectsPerPerson) {
        throw refuse(`YOU HAVE ${LIMITS.projectsPerPerson} PROJECTS, THE MOST ONE PERSON CAN.`);
      }
      const at = now();
      const project: Project = {
        id: createLocalId('project'),
        slug: projectAddress(clean.value.name, (slug) => store.projects.some((row) => row.slug === slug)),
        ...clean.value,
        cover: null,
        ownerId: viewer.id,
        ownerName: viewer.name,
        createdAt: at,
        updatedAt: at,
      };
      write({ ...store, projects: [...store.projects, project] });
      return project;
    },

    async update(id, input) {
      const store = read();
      const held = seen(store, id);
      if (held === null || !canManage(held.role, viewer)) throw refuse();
      const clean = cleanProject(input);
      if (!clean.ok) throw refuse(clean.why);
      const project: Project = { ...held.project, ...clean.value, updatedAt: now() };
      write({ ...store, projects: store.projects.map((row) => (row.id === id ? project : row)) });
      return project;
    },

    async setCover(id, cover) {
      const store = read();
      const held = seen(store, id);
      if (held === null || !canManage(held.role, viewer)) throw refuse();
      if (cover !== null && !cover.startsWith(`${id}/cover/`)) throw refuse();
      const project: Project = { ...held.project, cover, updatedAt: now() };
      write({ ...store, projects: store.projects.map((row) => (row.id === id ? project : row)) });
      if (held.project.cover !== cover) dropFiles([held.project.cover ?? null]);
      return project;
    },

    async filePicture(projectId, folder, picture, small) {
      const store = read();
      const held = seen(store, projectId);
      const may = held !== null && (folder === 'cover' ? canManage(held.role, viewer) : canEditShelf(held.project, held.person, viewer, folder));
      if (!may) throw refuse();
      const why = pictureRefusal(picture) ?? pictureRefusal(small);
      if (why !== null) throw refuse(why);
      const file = picturePath(projectId, folder, picture.type);
      // A cover is the small copy alone.
      const thumb = folder === 'cover' ? file : picturePath(projectId, folder, small.type);
      const added = { [file]: await dataAddress(picture), ...(thumb === file ? {} : { [thumb]: await dataAddress(small) }) };
      writeFiles({ ...readFiles(), ...added });
      return { file, thumb };
    },

    async fileSound(projectId, sound) {
      const held = seen(read(), projectId);
      if (held === null || !canEditShelf(held.project, held.person, viewer, 'music')) throw refuse();
      const why = soundRefusal(sound);
      if (why !== null) throw refuse(why);
      const file = soundPath(projectId, sound.type);
      writeFiles({ ...readFiles(), [file]: await dataAddress(sound) });
      return file;
    },

    pictureUrl(path) {
      return readFiles()[path] ?? '';
    },

    async remove(id) {
      const store = read();
      const held = seen(store, id);
      if (held === null || !canRemove(held.project, held.role, viewer)) throw refuse();
      // The files go first: afterwards nobody could be told they may delete them.
      dropFiles([held.project.cover ?? null, ...store.items.filter((row) => row.projectId === id).flatMap((row) => [row.file ?? null, row.thumb ?? null])]);
      write({
        projects: store.projects.filter((row) => row.id !== id),
        people: store.people.filter((row) => row.projectId !== id),
        items: store.items.filter((row) => row.projectId !== id),
      });
    },

    async listPeople(projectId) {
      const store = read();
      const held = seen(store, projectId);
      if (held === null) return { owner: { id: null, name: '' }, people: [] };
      // Signed out, the database names nobody who hides their name (off by default): this store names nobody.
      const named = viewer !== null;
      const owner = { id: named ? held.project.ownerId : null, name: named ? held.project.ownerName : 'ANONYMOUS' };
      const shown = canReadShelf(held.project, held.role, viewer, 'people');
      const rows = store.people.filter((row) => row.projectId === projectId && (shown || row.personId === viewer?.id));
      return { owner, people: rows.map((row) => (named ? row : { ...row, personId: null, personName: 'ANONYMOUS' })) };
    },

    async addPerson(projectId, person, input) {
      const store = read();
      const held = seen(store, projectId);
      if (held === null || !canManage(held.role, viewer)) throw refuse('ONLY THE OWNER AND MANAGERS ADD PEOPLE.');
      const clean = cleanPerson(input);
      if (!clean.ok) throw refuse(clean.why);
      if (person.id === held.project.ownerId) throw refuse('THE OWNER IS ALREADY ON IT.');
      if (hasBlocked(person.id, viewer!.id)) throw refuse('YOU CAN\'T ADD THIS PERSON.');
      const rows = store.people.filter((row) => row.projectId === projectId);
      if (rows.some((row) => row.personId === person.id)) throw refuse('THEY ARE ON IT ALREADY.');
      if (rows.length >= LIMITS.peoplePerProject) throw refuse(`A PROJECT HOLDS ${LIMITS.peoplePerProject} PEOPLE AT MOST.`);
      write({ ...store, people: [...store.people, { projectId, personId: person.id, personName: person.name, ...clean.value }] });
    },

    async updatePerson(projectId, personId, input) {
      const store = read();
      const held = seen(store, projectId);
      if (held === null || !canManage(held.role, viewer)) throw refuse();
      if (personId === viewer!.id) throw refuse('NOBODY CHANGES THEIR OWN ROLE.');
      const clean = cleanPerson(input);
      if (!clean.ok) throw refuse(clean.why);
      write({ ...store, people: store.people.map((row) => (row.projectId === projectId && row.personId === personId ? { ...row, ...clean.value } : row)) });
    },

    async removePerson(projectId, personId) {
      const store = read();
      const held = seen(store, projectId);
      const leaving = viewer !== null && personId === viewer.id;
      if (held === null || (!leaving && !canManage(held.role, viewer))) throw refuse();
      write({ ...store, people: store.people.filter((row) => !(row.projectId === projectId && row.personId === personId)) });
    },

    async listItems(projectId, shelf) {
      const store = read();
      const held = seen(store, projectId);
      if (held === null || !canReadShelf(held.project, held.role, viewer, shelf)) return [];
      const rows = store.items.filter((item) => item.projectId === projectId && item.shelf === shelf).sort((a, b) => a.position - b.position);
      return viewer === null ? rows.map((row) => ({ ...row, assignee: null })) : rows;
    },

    async addItem(projectId, shelf, input: ItemInput) {
      const store = read();
      editable(store, projectId, shelf);
      const clean = cleanItem(shelf, input);
      if (!clean.ok) throw refuse(clean.why);
      const picture = input.picture;
      const sound = input.sound;
      if ((shelf === 'music') !== (sound !== undefined)) throw refuse('CHOOSE A SOUND FILE.');
      if (sound !== undefined && !sound.file.startsWith(`${projectId}/music/`)) throw refuse();
      const assignee = clean.value.assignee ?? null;
      if (assignee !== null && !onProject(store, projectId, assignee)) throw refuse('THAT PERSON IS NOT ON THE PROJECT.');
      if (PICTURE_SHELVES.includes(shelf) !== (picture !== undefined)) throw refuse('CHOOSE A PICTURE.');
      if (picture !== undefined && ![picture.file, picture.thumb].every((path) => path.startsWith(`${projectId}/${shelf}/`))) throw refuse();
      const rows = store.items.filter((item) => item.projectId === projectId);
      if (rows.length >= LIMITS.itemsPerProject) throw refuse(`A PROJECT HOLDS ${LIMITS.itemsPerProject} ROWS AT MOST.`);
      const at = now();
      const item: ProjectItem = {
        id: createLocalId('item'),
        projectId,
        shelf,
        title: clean.value.title,
        body: clean.value.body,
        url: clean.value.url,
        lane: shelf === 'board' ? (clean.value.lane ?? 'todo') : null,
        assignee,
        date: clean.value.date ?? null,
        dateWords: clean.value.dateWords ?? '',
        seconds: sound?.seconds ?? null,
        file: picture?.file ?? sound?.file ?? null,
        thumb: picture?.thumb ?? null,
        position: rows.reduce((most, row) => Math.max(most, row.position), 0) + 1,
        addedById: viewer!.id,
        addedByName: viewer!.name,
        createdAt: at,
        updatedAt: at,
      };
      write({ ...store, items: [...store.items, item] });
      return item;
    },

    async updateItem(id, input) {
      const store = read();
      const row = store.items.find((item) => item.id === id);
      if (row === undefined) throw refuse('THAT ROW IS GONE.');
      editable(store, row.projectId, row.shelf);
      const clean = cleanItem(row.shelf, input);
      if (!clean.ok) throw refuse(clean.why);
      const whom = clean.value.assignee;
      if (whom !== undefined && whom !== null && whom !== row.assignee && !onProject(store, row.projectId, whom)) throw refuse('THAT PERSON IS NOT ON THE PROJECT.');
      const item: ProjectItem = { ...row, ...clean.value, updatedAt: now() };
      write({ ...store, items: store.items.map((held) => (held.id === id ? item : held)) });
      return item;
    },

    async moveItem(id, to) {
      const store = read();
      const row = store.items.find((item) => item.id === id);
      if (row === undefined) throw refuse('THAT ROW IS GONE.');
      editable(store, row.projectId, row.shelf);
      // A card always has a column and an event never does.
      const fits = row.shelf === 'board' ? isLane(to.lane) : row.shelf === 'timeline' && to.lane === undefined;
      if (!fits || !Number.isFinite(to.position)) throw refuse();
      const lane = to.lane ?? null;
      write({ ...store, items: store.items.map((held) => (held.id === id ? { ...held, lane, position: to.position, updatedAt: now() } : held)) });
    },

    async removeItem(id) {
      const store = read();
      const row = store.items.find((item) => item.id === id);
      if (row === undefined) return;
      editable(store, row.projectId, row.shelf);
      write({ ...store, items: store.items.filter((held) => held.id !== id) });
      dropFiles([row.file ?? null, row.thumb ?? null]);
    },
  };
}
