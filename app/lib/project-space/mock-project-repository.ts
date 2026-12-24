import { createLocalId } from '../forum/ids';
import { LIMITS, canEditShelf, canManage, canRead, canReadShelf, canRemove, cleanItem, cleanProject, projectAddress, roleFor } from './rules';
import type { ItemInput, OpenProject, Project, ProjectInput, ProjectItem, ProjectPerson, ProjectRepository, ProjectViewer, ShelfId } from './types';

/**
 * Projects kept in this browser only, so the pages can be built and driven before the database holds them. It asks
 * `rules.ts` the same questions the database's rules answer. It is never on the live site (`repository.ts`).
 */

export const MOCK_PROJECTS_KEY = 'debaser.projects.mock.v1';

type Store = { projects: Project[]; people: ProjectPerson[]; items: ProjectItem[] };

const EMPTY: Store = { projects: [], people: [], items: [] };

function read(): Store {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const saved = JSON.parse(window.localStorage.getItem(MOCK_PROJECTS_KEY) ?? 'null') as Partial<Store> | null;
    if (saved === null) return { projects: [], people: [], items: [] };
    return { projects: saved.projects ?? [], people: saved.people ?? [], items: saved.items ?? [] };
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

const refuse = (why = 'YOU CAN\'T DO THAT HERE.') => new Error(why);
const now = () => new Date().toISOString();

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

    async remove(id) {
      const store = read();
      const held = seen(store, id);
      if (held === null || !canRemove(held.project, held.role, viewer)) throw refuse();
      write({
        projects: store.projects.filter((row) => row.id !== id),
        people: store.people.filter((row) => row.projectId !== id),
        items: store.items.filter((row) => row.projectId !== id),
      });
    },

    async listItems(projectId, shelf) {
      const store = read();
      const held = seen(store, projectId);
      if (held === null || !canReadShelf(held.project, held.role, viewer, shelf)) return [];
      return store.items.filter((item) => item.projectId === projectId && item.shelf === shelf).sort((a, b) => a.position - b.position);
    },

    async addItem(projectId, shelf, input: ItemInput) {
      const store = read();
      editable(store, projectId, shelf);
      const clean = cleanItem(shelf, input);
      if (!clean.ok) throw refuse(clean.why);
      const rows = store.items.filter((item) => item.projectId === projectId);
      if (rows.length >= LIMITS.itemsPerProject) throw refuse(`A PROJECT HOLDS ${LIMITS.itemsPerProject} ROWS AT MOST.`);
      const at = now();
      const item: ProjectItem = {
        id: createLocalId('item'),
        projectId,
        shelf,
        ...clean.value,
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
      const item: ProjectItem = { ...row, ...clean.value, updatedAt: now() };
      write({ ...store, items: store.items.map((held) => (held.id === id ? item : held)) });
      return item;
    },

    async removeItem(id) {
      const store = read();
      const row = store.items.find((item) => item.id === id);
      if (row === undefined) return;
      editable(store, row.projectId, row.shelf);
      write({ ...store, items: store.items.filter((held) => held.id !== id) });
    },
  };
}
