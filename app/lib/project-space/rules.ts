/**
 * Who may see and change what in a member's project, and what its words may be. Pure: the mock store asks these, and the
 * database's rules (change A) say the same things, so one check can ask both the same questions.
 */
import { docSlug, isDocSlug } from '../docs/rules';
import { PROJECT_DOCS_ON } from '../docs/project-switch';
import { CHAT_ON } from '../project-chat/switch';
import { NAME_COLOURS } from '../profile/name-colours';
import { isLane } from './order';
import type { ItemInput, PersonInput, Project, ProjectInput, ProjectPerson, ProjectRole, ProjectViewer, ProjectVisibility, ShelfId } from './types';

export const LIMITS = {
  projectsPerPerson: 20,
  peoplePerProject: 100,
  itemsPerProject: 1000,
  name: 60,
  line: 140,
  title: 120,
  body: 5000,
  url: 2000,
  linkWords: 300,
  credit: 40,
  dateWords: 60,
} as const;

export type ShelfInfo = { id: ShelfId; label: string; summary: string; unit: string; units?: string };

/** Every shelf a project can have, in the order they are listed. */
export const SHELVES: ShelfInfo[] = [
  { id: 'concepts', label: 'CONCEPTS', summary: 'Concept sheets, one after another.', unit: 'SHEET' },
  { id: 'lore', label: 'LORE', summary: 'Pages about the world, written together.', unit: 'PAGE' },
  { id: 'music', label: 'MUSIC', summary: 'The score and rough mixes.', unit: 'TRACK' },
  { id: 'notes', label: 'NOTES', summary: 'Written notes about the work.', unit: 'NOTE' },
  { id: 'links', label: 'LINKS', summary: 'Addresses worth keeping.', unit: 'LINK' },
  { id: 'docs', label: 'DOCS', summary: 'The project\'s own documents.', unit: 'DOCUMENT' },
  { id: 'animate', label: 'ANIMATE', summary: 'Drawings and animations.', unit: 'DRAWING' },
  { id: 'board', label: 'BOARD', summary: 'What is to do, being done and done.', unit: 'CARD' },
  { id: 'timeline', label: 'TIMELINE', summary: 'Dated events, in order.', unit: 'EVENT' },
  { id: 'gallery', label: 'GALLERY', summary: 'Pictures.', unit: 'PICTURE' },
  { id: 'people', label: 'PEOPLE', summary: 'Who works on it.', unit: 'PERSON', units: 'PEOPLE' },
  { id: 'chat', label: 'CHAT', summary: 'The project\'s own chat room.', unit: 'LINE' },
];

/** The shelves that are built. The NEW PROJECT form lists only these, so nothing is promised early. */
export const WORKING_SHELVES: ShelfId[] = ['concepts', 'music', 'notes', 'links', 'board', 'timeline', 'gallery', 'people', ...(CHAT_ON ? (['chat'] as const) : []), ...(PROJECT_DOCS_ON ? (['lore', 'docs'] as const) : [])];

/** The shelves whose rows are pictures. */
export const PICTURE_SHELVES: ShelfId[] = ['concepts', 'gallery'];

/** What a song on the MUSIC shelf is; kept in the row's words. */
export const SONG_KINDS = ['SCORE', 'ROUGH MIX'] as const;
export type SongKind = (typeof SONG_KINDS)[number];

export function shelfInfo(id: ShelfId): ShelfInfo {
  return SHELVES.find((shelf) => shelf.id === id) as ShelfInfo;
}

export function isShelfId(value: string): value is ShelfId {
  return SHELVES.some((shelf) => shelf.id === value);
}

/** In the listed order, only shelves that are built, each once. */
export function tidyShelves(shelves: readonly string[]): ShelfId[] {
  return SHELVES.map((shelf) => shelf.id).filter((id) => WORKING_SHELVES.includes(id) && shelves.includes(id));
}

export const VISIBILITY_WORDS: Record<ProjectVisibility, { label: string; says: string }> = {
  private: { label: 'PRIVATE', says: 'Only you and the people you add can see it.' },
  members: { label: 'MEMBERS', says: 'Anyone signed in can see it. Visitors can\'t.' },
  public: { label: 'EVERYONE', says: 'Anyone can see it, signed in or not.' },
};
export const VISIBILITIES = Object.keys(VISIBILITY_WORDS) as ProjectVisibility[];

/* --- addresses ----------------------------------------------------------------------------------------- */

/** The projects written in code (`lib/projects/debaser.ts`) keep their addresses; `new` is kept back for a page of its own. */
export const RESERVED_ADDRESSES = ['debaser', 'cyclical-omega', 'bedrock-horizons', 'new'];

/** The address a new project gets: from its name, with `-2`, `-3`... where that one is taken or kept back. */
export function projectAddress(name: string, taken: (slug: string) => boolean): string {
  const base = docSlug(name) || 'project';
  const free = (slug: string) => !RESERVED_ADDRESSES.includes(slug) && !taken(slug);
  if (free(base)) return base;
  for (let n = 2; ; n += 1) {
    const tail = `-${n}`;
    const slug = `${base.slice(0, LIMITS.name - tail.length).replace(/-+$/, '')}${tail}`;
    if (free(slug)) return slug;
  }
}

/** Whether `/projects/<slug>` could be a member's project at all. */
export function isProjectAddress(slug: string): boolean {
  return slug.length <= LIMITS.name && isDocSlug(slug) && !RESERVED_ADDRESSES.includes(slug);
}

export function projectPath(slug: string, shelf?: ShelfId): string {
  return shelf === undefined ? `/projects/${slug}` : `/projects/${slug}/${shelf}`;
}

/* --- who may do what ----------------------------------------------------------------------------------- */

type Owned = Pick<Project, 'ownerId' | 'visibility' | 'shelves'>;

export function roleFor(project: Owned, person: ProjectPerson | null, viewerId: string | null): ProjectRole | null {
  if (viewerId === null) return null;
  if (project.ownerId === viewerId) return 'owner';
  return person !== null && person.personId === viewerId ? person.role : null;
}

export function canRead(project: Owned, role: ProjectRole | null, viewer: ProjectViewer | null): boolean {
  if (role !== null || project.visibility === 'public') return true;
  return project.visibility === 'members' && viewer !== null;
}

/** Settings and people: the owner and managers. */
export function canManage(role: ProjectRole | null, viewer: ProjectViewer | null): boolean {
  return viewer !== null && viewer.banned !== true && (role === 'owner' || role === 'manager');
}

/** The owner, or a moderator who can already see it: moderators get no key into private projects. */
export function canRemove(project: Owned, role: ProjectRole | null, viewer: ProjectViewer | null): boolean {
  if (viewer === null) return false;
  if (role === 'owner') return viewer.banned !== true;
  return viewer.moderator === true && canRead(project, role, viewer);
}

/** A shelf that is off is hidden from everybody but those who can turn it on again. */
export function canReadShelf(project: Owned, role: ProjectRole | null, viewer: ProjectViewer | null, shelf: ShelfId): boolean {
  return canRead(project, role, viewer) && (project.shelves.includes(shelf) || role === 'owner' || role === 'manager');
}

/** Adding, changing and removing rows on a shelf. */
export function canEditShelf(project: Owned, person: ProjectPerson | null, viewer: ProjectViewer | null, shelf: ShelfId): boolean {
  if (viewer === null || viewer.banned === true || !project.shelves.includes(shelf)) return false;
  const role = roleFor(project, person, viewer.id);
  if (role === 'owner' || role === 'manager') return true;
  return role === 'editor' && (person!.shelves === null || person!.shelves.includes(shelf));
}

/** The shelves an editor can be ticked for: every built one that holds rows. PEOPLE is the owner's and managers', and in CHAT whoever sees the project talks. */
export const EDITABLE_SHELVES: ShelfId[] = WORKING_SHELVES.filter((id) => id !== 'people' && id !== 'chat');

export const ROLE_WORDS: Record<ProjectPerson['role'], { label: string; says: string }> = {
  manager: { label: 'MANAGER', says: 'Changes the settings and the people, and writes on every shelf.' },
  editor: { label: 'EDITOR', says: 'Writes on the shelves you tick.' },
  reader: { label: 'READER', says: 'Sees it, and writes nothing.' },
};
export const ROLES = Object.keys(ROLE_WORDS) as ProjectPerson['role'][];

/* --- what may be written ------------------------------------------------------------------------------- */

export type Checked<T> = { ok: true; value: T } | { ok: false; why: string };

const no = (why: string) => ({ ok: false as const, why });
const oneLine = (words: string) => words.replace(/\s+/g, ' ').trim();

export function cleanProject(input: ProjectInput): Checked<ProjectInput> {
  const name = oneLine(input.name);
  const line = oneLine(input.line);
  if (name.length === 0) return no('GIVE IT A NAME.');
  if (name.length > LIMITS.name) return no(`A NAME IS ${LIMITS.name} LETTERS AT MOST.`);
  if (line.length > LIMITS.line) return no(`THE LINE IS ${LIMITS.line} LETTERS AT MOST.`);
  if (input.colour !== '' && !NAME_COLOURS.some((colour) => colour.hex === input.colour)) return no('PICK ONE OF THE INK COLOURS.');
  if (!VISIBILITIES.includes(input.visibility)) return no('SAY WHO CAN SEE IT.');
  return { ok: true, value: { name, line, colour: input.colour, visibility: input.visibility, shelves: tidyShelves(input.shelves) } };
}

export function cleanPerson(input: PersonInput): Checked<PersonInput> {
  if (!ROLES.includes(input.role)) return no('SAY WHAT THEY DO.');
  const credit = oneLine(input.credit);
  if (credit.length > LIMITS.credit) return no(`THE CREDIT IS ${LIMITS.credit} LETTERS AT MOST.`);
  const shelves = input.role === 'editor' && input.shelves !== null ? EDITABLE_SHELVES.filter((id) => input.shelves!.includes(id)) : null;
  return { ok: true, value: { role: input.role, credit, shelves } };
}

/** A web address a link may point at: http or https only, so a row can never carry a script. Null where it is not one. */
export function webAddress(value: string): string | null {
  const typed = value.trim();
  if (typed.length === 0 || /\s/.test(typed)) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : `https://${typed}`);
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !url.hostname.includes('.')) return null;
    return url.href.length > LIMITS.url ? null : url.href;
  } catch {
    return null;
  }
}

/** A day that is on the calendar, written `2026-12-25`. */
export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const day = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value);
}

export function cleanItem(shelf: ShelfId, input: ItemInput): Checked<ItemInput> {
  if (PICTURE_SHELVES.includes(shelf)) {
    // A caption, which may be left empty: the picture speaks for itself.
    const title = oneLine(input.title);
    if (title.length > LIMITS.title) return no(`A CAPTION IS ${LIMITS.title} LETTERS AT MOST.`);
    return { ok: true, value: { title, body: '', url: '' } };
  }
  if (shelf === 'music') {
    const title = oneLine(input.title);
    const body = oneLine(input.body);
    if (title.length === 0) return no('GIVE IT A TITLE.');
    if (title.length > LIMITS.title) return no(`A TITLE IS ${LIMITS.title} LETTERS AT MOST.`);
    if (!(SONG_KINDS as readonly string[]).includes(body)) return no('SAY WHETHER IT IS SCORE OR A ROUGH MIX.');
    return { ok: true, value: { title, body, url: '' } };
  }
  if (shelf === 'links') {
    const url = webAddress(input.url);
    if (url === null) return no('THAT IS NOT A WEB ADDRESS.');
    const title = oneLine(input.title) || new URL(url).hostname.replace(/^www\./, '');
    const body = oneLine(input.body);
    if (title.length > LIMITS.title) return no(`THE NAME IS ${LIMITS.title} LETTERS AT MOST.`);
    if (body.length > LIMITS.linkWords) return no(`THE WORDS ARE ${LIMITS.linkWords} LETTERS AT MOST.`);
    return { ok: true, value: { title, body, url } };
  }
  const title = oneLine(input.title);
  const body = input.body.replace(/\r\n?/g, '\n').trim();
  if (title.length === 0) return no('GIVE IT A TITLE.');
  if (title.length > LIMITS.title) return no(`A TITLE IS ${LIMITS.title} LETTERS AT MOST.`);
  if (body.length > LIMITS.body) return no(`THE WRITING IS ${LIMITS.body} LETTERS AT MOST.`);
  if (shelf === 'timeline') {
    // A real day or the maker's own words (Luke, 2026-12-23), one of the two.
    const date = input.date || null;
    const dateWords = date === null ? oneLine(input.dateWords ?? '') : '';
    if (date !== null && !isDay(date)) return no('THAT IS NOT A DATE.');
    if (date === null && dateWords === '') return no('SAY WHEN IT IS.');
    if (dateWords.length > LIMITS.dateWords) return no(`THE TIME IS ${LIMITS.dateWords} LETTERS AT MOST.`);
    return { ok: true, value: { title, body, url: '', date, dateWords } };
  }
  if (shelf !== 'board') return { ok: true, value: { title, body, url: '' } };
  if (input.lane != null && !isLane(input.lane)) return no('PICK A COLUMN.');
  const value: ItemInput = { title, body, url: '' };
  // Only what was given: a card's new words must not move it, or take it off somebody.
  if (input.lane != null) value.lane = input.lane;
  if (input.assignee !== undefined) value.assignee = input.assignee || null;
  return { ok: true, value };
}
