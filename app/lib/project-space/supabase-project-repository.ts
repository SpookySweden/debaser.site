/**
 * Members' projects in the database (supabase/migrations/20261224063129_member_projects.sql, change A). The database's
 * rules decide who sees and changes what; this asks and reports, and checks the words first with `rules.ts` so a refusal
 * reads the same here as in the browser-only store.
 *
 * A signed-out visitor may only read named columns that hold no names or account ids; names come from the two functions
 * that hide somebody who has "show my name to visitors" off.
 */
import { getSupabaseBrowserClient } from '../supabase/client';
import { cleanItem, cleanProject, isShelfId, tidyShelves } from './rules';
import type { OpenProject, Project, ProjectItem, ProjectPerson, ProjectRepository, ProjectRole, ProjectViewer, ProjectVisibility, ShelfId } from './types';

const OPEN_COLUMNS = 'id, slug, name, line, colour, visibility, shelves, created_at, updated_at';
const PROJECT_COLUMNS = `${OPEN_COLUMNS}, owner, owner_label`;
const OPEN_ITEM_COLUMNS = 'id, project, shelf, title, body, url, position, created_at, updated_at';
const ITEM_COLUMNS = `${OPEN_ITEM_COLUMNS}, added_by, added_label`;

type ProjectRow = {
  id: string;
  slug: string;
  name: string;
  line: string;
  colour: string;
  visibility: ProjectVisibility;
  shelves: string[];
  created_at: string;
  updated_at: string;
  owner?: string;
  owner_label?: string;
};

type ItemRow = {
  id: string;
  project: string;
  shelf: ShelfId;
  title: string;
  body: string;
  url: string;
  position: number;
  created_at: string;
  updated_at: string;
  added_by?: string | null;
  added_label?: string;
};

type PersonRow = { project: string; person: string; label: string; role: ProjectPerson['role']; credit: string; shelves: string[] | null };

const toProject = (row: ProjectRow): Project => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  line: row.line,
  colour: row.colour,
  visibility: row.visibility,
  shelves: tidyShelves(row.shelves),
  ownerId: row.owner ?? '',
  ownerName: row.owner_label ?? '',
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toItem = (row: ItemRow): ProjectItem => ({
  id: row.id,
  projectId: row.project,
  shelf: row.shelf,
  title: row.title,
  body: row.body,
  url: row.url,
  position: row.position,
  addedById: row.added_by ?? '',
  addedByName: row.added_label ?? 'ANONYMOUS',
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toPerson = (row: PersonRow): ProjectPerson => ({
  projectId: row.project,
  personId: row.person,
  personName: row.label,
  role: row.role,
  credit: row.credit,
  shelves: row.shelves === null ? null : row.shelves.filter(isShelfId),
});

/** The database's own words only where it wrote them for a person (its guards); anything else is said plainly. */
function fault(error: { message: string }, otherwise: string): Error {
  return new Error(/^(that |you |nobody |only )/.test(error.message) ? `${error.message.toUpperCase()}.` : otherwise);
}

function client() {
  const found = getSupabaseBrowserClient();
  if (found === null) throw new Error('THE DATABASE IS NOT SET UP HERE.');
  return found;
}

export function createSupabaseProjectRepository(viewer: ProjectViewer | null): ProjectRepository {
  const projectColumns = viewer === null ? OPEN_COLUMNS : PROJECT_COLUMNS;
  const itemColumns = viewer === null ? OPEN_ITEM_COLUMNS : ITEM_COLUMNS;

  return {
    async list() {
      const { data, error } = await client().from('projects').select(projectColumns).order('created_at', { ascending: false }).limit(200);
      if (error !== null) throw fault(error, 'THE PROJECTS DID NOT LOAD.');
      return (data as unknown as ProjectRow[]).map(toProject);
    },

    async open(slug): Promise<OpenProject | null> {
      const db = client();
      const found = await db.from('projects').select(projectColumns).eq('slug', slug).maybeSingle();
      if (found.error !== null) throw fault(found.error, 'THE PROJECT DID NOT LOAD.');
      if (found.data === null) return null;
      let project = toProject(found.data as unknown as ProjectRow);

      const [mine, items, credits] = await Promise.all([
        viewer === null ? null : db.from('project_people').select('project, person, label, role, credit, shelves').eq('project', project.id).eq('person', viewer.id).maybeSingle(),
        db.from('project_items').select('shelf').eq('project', project.id).limit(1000),
        viewer === null ? db.rpc('project_credits', { project: project.id }) : null,
      ]);
      if (mine !== null && mine.error !== null) throw fault(mine.error, 'THE PROJECT DID NOT LOAD.');
      if (items.error !== null) throw fault(items.error, 'THE PROJECT DID NOT LOAD.');
      if (credits !== null) {
        if (credits.error !== null) throw fault(credits.error, 'THE PROJECT DID NOT LOAD.');
        const owner = (credits.data as { part: string; person: string | null; name: string }[]).find((row) => row.part === 'owner');
        project = { ...project, ownerId: owner?.person ?? '', ownerName: owner?.name ?? 'ANONYMOUS' };
      }

      const person = mine === null || mine.data === null ? null : toPerson(mine.data as unknown as PersonRow);
      const role: ProjectRole | null = viewer === null ? null : project.ownerId === viewer.id ? 'owner' : (person?.role ?? null);
      const counts: OpenProject['counts'] = {};
      for (const shelf of project.shelves) counts[shelf] = (items.data as { shelf: string }[]).filter((row) => row.shelf === shelf).length;
      return { project, person, role, counts };
    },

    async create(input) {
      const clean = cleanProject(input);
      if (!clean.ok) throw new Error(clean.why);
      const { data, error } = await client().from('projects').insert(clean.value).select(PROJECT_COLUMNS).single();
      if (error !== null) throw fault(error, 'THE PROJECT WAS NOT MADE.');
      return toProject(data as unknown as ProjectRow);
    },

    async update(id, input) {
      const clean = cleanProject(input);
      if (!clean.ok) throw new Error(clean.why);
      const { data, error } = await client().from('projects').update(clean.value).eq('id', id).select(PROJECT_COLUMNS).maybeSingle();
      if (error !== null) throw fault(error, 'THE SETTINGS WERE NOT KEPT.');
      if (data === null) throw new Error('YOU CAN\'T CHANGE THIS.');
      return toProject(data as unknown as ProjectRow);
    },

    async remove(id) {
      // The files go with it from P3 on; until then a project has none.
      const { data, error } = await client().from('projects').delete().eq('id', id).select('id');
      if (error !== null) throw fault(error, 'IT WAS NOT DELETED.');
      if ((data ?? []).length === 0) throw new Error('YOU CAN\'T DELETE THIS.');
    },

    async listItems(projectId, shelf) {
      const db = client();
      const [rows, names] = await Promise.all([
        db.from('project_items').select(itemColumns).eq('project', projectId).eq('shelf', shelf).order('position').limit(1000),
        viewer === null ? db.rpc('project_item_names', { project: projectId }) : null,
      ]);
      if (rows.error !== null) throw fault(rows.error, 'THE SHELF DID NOT LOAD.');
      if (names !== null && names.error !== null) throw fault(names.error, 'THE SHELF DID NOT LOAD.');
      const said = new Map((names === null ? [] : (names.data as { item: string; name: string }[])).map((row) => [row.item, row.name]));
      return (rows.data as unknown as ItemRow[]).map((row) => toItem({ ...row, added_label: row.added_label ?? said.get(row.id) }));
    },

    async addItem(projectId, shelf, input) {
      const clean = cleanItem(shelf, input);
      if (!clean.ok) throw new Error(clean.why);
      const { data, error } = await client().from('project_items').insert({ project: projectId, shelf, ...clean.value }).select(ITEM_COLUMNS).single();
      if (error !== null) throw fault(error, 'IT WAS NOT ADDED.');
      return toItem(data as unknown as ItemRow);
    },

    async updateItem(id, input) {
      const db = client();
      const held = await db.from('project_items').select('shelf').eq('id', id).maybeSingle();
      if (held.error !== null) throw fault(held.error, 'IT WAS NOT KEPT.');
      if (held.data === null) throw new Error('THAT ROW IS GONE.');
      const clean = cleanItem((held.data as { shelf: ShelfId }).shelf, input);
      if (!clean.ok) throw new Error(clean.why);
      const { data, error } = await db.from('project_items').update(clean.value).eq('id', id).select(ITEM_COLUMNS).maybeSingle();
      if (error !== null) throw fault(error, 'IT WAS NOT KEPT.');
      if (data === null) throw new Error('YOU CAN\'T CHANGE THIS.');
      return toItem(data as unknown as ItemRow);
    },

    async removeItem(id) {
      const { data, error } = await client().from('project_items').delete().eq('id', id).select('id');
      if (error !== null) throw fault(error, 'IT WAS NOT REMOVED.');
      if ((data ?? []).length === 0) throw new Error('YOU CAN\'T REMOVE THIS.');
    },
  };
}
