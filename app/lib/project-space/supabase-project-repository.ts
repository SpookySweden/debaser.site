/**
 * Members' projects in the database (supabase/migrations/20261224063129_member_projects.sql, change A). The database's
 * rules decide who sees and changes what; this asks and reports, and checks the words first with `rules.ts` so a refusal
 * reads the same here as in the browser-only store.
 *
 * A signed-out visitor may only read named columns that hold no names or account ids; names come from the two functions
 * that hide somebody who has "show my name to visitors" off.
 */
import { getSupabaseBrowserClient } from '../supabase/client';
import { PROJECT_FILES_BUCKET, picturePath, pictureRefusal, soundPath, soundRefusal } from './files';
import { PICTURE_SHELVES, cleanItem, cleanPerson, cleanProject, isShelfId, tidyShelves } from './rules';
import type { ItemInput, Lane, OpenProject, Project, ProjectCrew, ProjectItem, ProjectPerson, ProjectRepository, ProjectRole, ProjectViewer, ProjectVisibility, ShelfId } from './types';

const OPEN_COLUMNS = 'id, slug, name, line, cover, colour, visibility, shelves, created_at, updated_at';
const PROJECT_COLUMNS = `${OPEN_COLUMNS}, owner, owner_label`;
const OPEN_ITEM_COLUMNS = 'id, project, shelf, title, body, url, file, thumb, seconds, lane, on_date, date_words, position, created_at, updated_at';
const ITEM_COLUMNS = `${OPEN_ITEM_COLUMNS}, assignee, added_by, added_label`;

/** Every folder a project's files can be in (the storage rules' own list). */
const FOLDERS = ['concepts', 'gallery', 'music', 'cover'];

type ProjectRow = {
  id: string;
  slug: string;
  name: string;
  line: string;
  cover: string | null;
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
  file: string | null;
  thumb: string | null;
  position: number;
  lane: Lane | null;
  assignee?: string | null;
  on_date: string | null;
  date_words: string;
  seconds: number | null;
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
  cover: row.cover,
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
  file: row.file,
  thumb: row.thumb,
  position: row.position,
  lane: row.lane,
  assignee: row.assignee ?? null,
  date: row.on_date,
  dateWords: row.date_words,
  seconds: row.seconds,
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

/** A checked row's words under the database's own column names. */
function toColumns({ date, dateWords, ...words }: ItemInput) {
  return { ...words, ...(date === undefined ? {} : { on_date: date }), ...(dateWords === undefined ? {} : { date_words: dateWords }) };
}

/** The database's own words only where it wrote them for a person (its guards); anything else is said plainly. */
function fault(error: { message: string }, otherwise: string): Error {
  return new Error(/^(that |you |nobody |only |the owner |no such account)/.test(error.message) ? `${error.message.toUpperCase()}.` : otherwise);
}

function client() {
  const found = getSupabaseBrowserClient();
  if (found === null) throw new Error('THE DATABASE IS NOT SET UP HERE.');
  return found;
}

/** Deletes filed pictures and answers how many went. One already gone, or one the rules keep, is not counted or an error. */
async function dropFiles(paths: (string | null)[]): Promise<number> {
  let gone = 0;
  const wanted = [...new Set(paths.filter((path): path is string => path !== null))];
  for (let at = 0; at < wanted.length; at += 100) {
    const { data, error } = await client().storage.from(PROJECT_FILES_BUCKET).remove(wanted.slice(at, at + 100));
    if (error !== null) throw new Error('THE PICTURES WERE NOT DELETED, SO NOTHING ELSE WAS.');
    gone += (data ?? []).length;
  }
  return gone;
}

export function createSupabaseProjectRepository(viewer: ProjectViewer | null): ProjectRepository {
  const projectColumns = viewer === null ? OPEN_COLUMNS : PROJECT_COLUMNS;
  const itemColumns = viewer === null ? OPEN_ITEM_COLUMNS : ITEM_COLUMNS;

  async function listPeople(projectId: string): Promise<ProjectCrew> {
    const db = client();
    if (viewer === null) {
      const { data, error } = await db.rpc('project_credits', { project: projectId });
      if (error !== null) throw fault(error, 'THE PEOPLE DID NOT LOAD.');
      const rows = data as { part: string; person: string | null; name: string; role: ProjectPerson['role'] | 'owner'; credit: string }[];
      const owner = rows.find((row) => row.part === 'owner');
      return {
        owner: { id: owner?.person ?? null, name: owner?.name ?? 'ANONYMOUS' },
        people: rows.filter((row) => row.part === 'person').map((row) => ({ projectId, personId: row.person, personName: row.name, role: row.role as ProjectPerson['role'], credit: row.credit, shelves: null })),
      };
    }
    const [held, rows] = await Promise.all([
      db.from('projects').select('owner, owner_label').eq('id', projectId).maybeSingle(),
      db.from('project_people').select('project, person, label, role, credit, shelves').eq('project', projectId).order('added_at').limit(100),
    ]);
    if (held.error !== null) throw fault(held.error, 'THE PEOPLE DID NOT LOAD.');
    if (rows.error !== null) throw fault(rows.error, 'THE PEOPLE DID NOT LOAD.');
    const owner = held.data as { owner: string; owner_label: string } | null;
    return { owner: { id: owner?.owner ?? null, name: owner?.owner_label ?? '' }, people: (rows.data as unknown as PersonRow[]).map(toPerson) };
  }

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
      // PEOPLE counts its people and the owner.
      if (project.shelves.includes('people')) counts.people = (await listPeople(project.id)).people.length + 1;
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

    async setCover(id, cover) {
      const db = client();
      const held = await db.from('projects').select('cover').eq('id', id).maybeSingle();
      if (held.error !== null) throw fault(held.error, 'THE COVER WAS NOT KEPT.');
      const { data, error } = await db.from('projects').update({ cover }).eq('id', id).select(PROJECT_COLUMNS).maybeSingle();
      if (error !== null) throw fault(error, 'THE COVER WAS NOT KEPT.');
      if (data === null) throw new Error('YOU CAN\'T CHANGE THIS.');
      const old = (held.data as { cover: string | null } | null)?.cover ?? null;
      // The new one is kept already; an old file left behind is only untidy.
      if (old !== cover) await dropFiles([old]).catch(() => {});
      return toProject(data as unknown as ProjectRow);
    },

    async filePicture(projectId, folder, picture, small) {
      const why = pictureRefusal(picture) ?? pictureRefusal(small);
      if (why !== null) throw new Error(why);
      const bucket = client().storage.from(PROJECT_FILES_BUCKET);
      const send = async (blob: Blob) => {
        const path = picturePath(projectId, folder, blob.type);
        const { error } = await bucket.upload(path, blob, { contentType: blob.type, upsert: false });
        // The storage rule says no to the wrong person, a full project (2 GB), a flood, or a drive not read lately.
        if (error !== null) throw new Error(/row-level security|unauthorized/i.test(error.message) ? 'THE PICTURE WAS REFUSED: THE PROJECT MAY BE FULL, OR TRY AGAIN IN A FEW MINUTES.' : 'THE PICTURE WAS NOT FILED.');
        return path;
      };
      // A cover is the small copy alone.
      if (folder === 'cover') {
        const file = await send(small);
        return { file, thumb: file };
      }
      const file = await send(picture);
      return { file, thumb: await send(small) };
    },

    async fileSound(projectId, sound) {
      const why = soundRefusal(sound);
      if (why !== null) throw new Error(why);
      const path = soundPath(projectId, sound.type);
      const { error } = await client().storage.from(PROJECT_FILES_BUCKET).upload(path, sound, { contentType: sound.type, upsert: false });
      if (error !== null) throw new Error(/row-level security|unauthorized/i.test(error.message) ? 'THE SONG WAS REFUSED: THE PROJECT MAY BE FULL, OR TRY AGAIN IN A FEW MINUTES.' : 'THE SONG WAS NOT FILED.');
      return path;
    },

    pictureUrl(path) {
      return client().storage.from(PROJECT_FILES_BUCKET).getPublicUrl(path).data.publicUrl;
    },

    async remove(id) {
      const db = client();
      // The files go first: afterwards nobody could be told they may delete them. Read off the folders, not the rows, so a
      // picture no row names (a failed add) goes too. The owner and moderators are shown every file of the project.
      for (const folder of FOLDERS) {
        for (;;) {
          const { data: held, error: listed } = await db.storage.from(PROJECT_FILES_BUCKET).list(`${id}/${folder}`, { limit: 100 });
          if (listed !== null) throw new Error('THE PICTURES WERE NOT DELETED, SO NOTHING ELSE WAS.');
          if (held.length === 0) break;
          const gone = await dropFiles(held.map((file) => `${id}/${folder}/${file.name}`));
          if (held.length < 100) break;
          // A full page of which nothing went would be listed again for ever.
          if (gone === 0) throw new Error('THE PICTURES WERE NOT DELETED, SO NOTHING ELSE WAS.');
        }
      }
      const { data, error } = await db.from('projects').delete().eq('id', id).select('id');
      if (error !== null) throw fault(error, 'IT WAS NOT DELETED.');
      if ((data ?? []).length === 0) throw new Error('YOU CAN\'T DELETE THIS.');
    },

    listPeople,

    async addPerson(projectId, person, input) {
      const clean = cleanPerson(input);
      if (!clean.ok) throw new Error(clean.why);
      const { error } = await client().from('project_people').insert({ project: projectId, person: person.id, ...clean.value });
      if (error !== null) throw (error as { code?: string }).code === '23505' ? new Error('THEY ARE ON IT ALREADY.') : fault(error, 'THEY WERE NOT ADDED.');
    },

    async updatePerson(projectId, personId, input) {
      const clean = cleanPerson(input);
      if (!clean.ok) throw new Error(clean.why);
      const { data, error } = await client().from('project_people').update(clean.value).eq('project', projectId).eq('person', personId).select('person');
      if (error !== null) throw fault(error, 'IT WAS NOT KEPT.');
      if ((data ?? []).length === 0) throw new Error('YOU CAN\'T CHANGE THIS.');
    },

    async removePerson(projectId, personId) {
      const { data, error } = await client().from('project_people').delete().eq('project', projectId).eq('person', personId).select('person');
      if (error !== null) throw fault(error, 'THEY WERE NOT TAKEN OFF.');
      if ((data ?? []).length === 0) throw new Error('YOU CAN\'T DO THAT HERE.');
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
      if (PICTURE_SHELVES.includes(shelf) !== (input.picture !== undefined)) throw new Error('CHOOSE A PICTURE.');
      if ((shelf === 'music') !== (input.sound !== undefined)) throw new Error('CHOOSE A SOUND FILE.');
      const picture = input.picture === undefined ? {} : { file: input.picture.file, thumb: input.picture.thumb };
      const sound = input.sound === undefined ? {} : { file: input.sound.file, seconds: input.sound.seconds, file_bytes: input.sound.bytes };
      const { data, error } = await client().from('project_items').insert({ project: projectId, shelf, ...toColumns(clean.value), ...picture, ...sound }).select(ITEM_COLUMNS).single();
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
      const { data, error } = await db.from('project_items').update(toColumns(clean.value)).eq('id', id).select(ITEM_COLUMNS).maybeSingle();
      if (error !== null) throw fault(error, 'IT WAS NOT KEPT.');
      if (data === null) throw new Error('YOU CAN\'T CHANGE THIS.');
      return toItem(data as unknown as ItemRow);
    },

    async moveItem(id, to) {
      const { data, error } = await client().from('project_items').update(to.lane === undefined ? { position: to.position } : { lane: to.lane, position: to.position }).eq('id', id).select('id');
      if (error !== null) throw fault(error, 'IT WAS NOT MOVED.');
      if ((data ?? []).length === 0) throw new Error('YOU CAN\'T MOVE THIS.');
    },

    async removeItem(id) {
      const { data, error } = await client().from('project_items').delete().eq('id', id).select('id, file, thumb');
      if (error !== null) throw fault(error, 'IT WAS NOT REMOVED.');
      if ((data ?? []).length === 0) throw new Error('YOU CAN\'T REMOVE THIS.');
      const gone = (data as { file: string | null; thumb: string | null }[])[0];
      // The row is gone already; a file left behind is only untidy.
      await dropFiles([gone.file, gone.thumb]).catch(() => {});
    },
  };
}
