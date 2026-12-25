import type { PictureFolder } from './files';

/**
 * Members' own projects (SPEC-new-projects.md; the design is the PROJECTS thinker's). DEBASER is not one of these: it
 * stays written in code (`app/lib/projects/`).
 */

/** PRIVATE: its people only. MEMBERS: anyone signed in. EVERYONE: visitors too. Seeing never means editing. */
export type ProjectVisibility = 'private' | 'members' | 'public';

export type ShelfId =
  | 'concepts'
  | 'lore'
  | 'music'
  | 'notes'
  | 'links'
  | 'docs'
  | 'animate'
  | 'board'
  | 'timeline'
  | 'gallery'
  | 'people'
  | 'chat';

/** OWNER (one), MANAGER (settings and people), EDITOR (all shelves, or the ticked ones), READER (sees a private project). */
export type ProjectRole = 'owner' | 'manager' | 'editor' | 'reader';

export type Project = {
  id: string;
  /** The address, `/projects/<slug>`: made from the name once and kept when the project is renamed. */
  slug: string;
  name: string;
  /** One line about it. */
  line: string;
  /** One of the site's ink colours (`lib/profile/name-colours.ts`), or '' for the page's own ink. */
  colour: string;
  visibility: ProjectVisibility;
  /** Where its cover picture is filed, or null for the empty slot. */
  cover: string | null;
  /** The shelves that are on. Turning one off hides it and deletes nothing. */
  shelves: ShelfId[];
  ownerId: string;
  ownerName: string;
  createdAt: string;
  updatedAt: string;
};

/** Somebody who works on a project, besides its owner. The owner just adds them (Luke, 2026-12-23: no invitation to accept). */
export type ProjectPerson = {
  projectId: string;
  personId: string;
  personName: string;
  role: Exclude<ProjectRole, 'owner'>;
  /** A free line for the credit: `INKS`, `LETTERS`. */
  credit: string;
  /** For an editor: the shelves the owner ticked. `null` (not set) is all of them; an empty list is none. */
  shelves: ShelfId[] | null;
};

/** A column of a project's BOARD. */
export type Lane = 'todo' | 'doing' | 'done';

/** One row of a list shelf (NOTES, LINKS, CONCEPTS, GALLERY, BOARD, TIMELINE and MUSIC). */
export type ProjectItem = {
  id: string;
  projectId: string;
  shelf: ShelfId;
  title: string;
  body: string;
  /** A web address, '' where the row has none. */
  url: string;
  /** A filed picture and its small copy (CONCEPTS and GALLERY), or a filed song (MUSIC, no small copy), or null. */
  file: string | null;
  thumb: string | null;
  /** Its place in the order: smaller comes first. */
  position: number;
  /** A BOARD card's column and whom it is for; null on every other shelf (and whom is null for a visitor). */
  lane: Lane | null;
  assignee: string | null;
  /** A TIMELINE event's real day (`2026-12-25`), or null with its time in `dateWords` instead. */
  date: string | null;
  dateWords: string;
  /** A song's running time, where it is known. */
  seconds: number | null;
  addedById: string;
  addedByName: string;
  createdAt: string;
  updatedAt: string;
};

/** Who is asking. A signed-out visitor is `null`. */
export type ProjectViewer = {
  id: string;
  name: string;
  /** The site's moderators can remove a project they can see. */
  moderator?: boolean;
  /** A banned account only reads. */
  banned?: boolean;
};

export type ProjectInput = {
  name: string;
  line: string;
  colour: string;
  visibility: ProjectVisibility;
  shelves: ShelfId[];
};

/** What the owner or a manager says about somebody. `shelves` counts for an EDITOR only: null is all of them. */
export type PersonInput = { role: ProjectPerson['role']; credit: string; shelves: ShelfId[] | null };

/** The owner and the people, as a reader is given them. A visitor gets no id for somebody who hides their name. */
export type ProjectCrew = {
  owner: { id: string | null; name: string };
  people: (Omit<ProjectPerson, 'personId'> & { personId: string | null })[];
};

/** A row's words, and on a picture shelf the picture it is filed with (given when it is added, never changed after). */
/** `lane` is given when a card is made (a move changes it afterwards); `assignee` left out keeps whom it is for. */
export type ItemInput = { title: string; body: string; url: string; picture?: FiledPicture; lane?: Lane | null; assignee?: string | null; date?: string | null; dateWords?: string; sound?: FiledSound };

/** A song already filed under the project (given when the row is added, never changed after). */
export type FiledSound = { file: string; seconds: number | null; bytes: number };

/** A picture already filed under the project: where it and its small copy are. */
export type FiledPicture = { file: string; thumb: string };

/** A project as a reader is given it: what it is, what they are to it, and how much is on each shelf that is on. */
export type OpenProject = {
  project: Project;
  role: ProjectRole | null;
  /** The reader's own row among its people, which says which shelves an editor was ticked for. */
  person: ProjectPerson | null;
  counts: Partial<Record<ShelfId, number>>;
};

export type ProjectsDataSource = 'off' | 'mock' | 'supabase';

export interface ProjectRepository {
  /** Every project the reader may see, newest first. */
  list(): Promise<Project[]>;
  /** One project by its address, or null where there is none the reader may see. */
  open(slug: string): Promise<OpenProject | null>;
  create(input: ProjectInput): Promise<Project>;
  /** Settings: owner and managers. The address never changes. */
  update(id: string, input: ProjectInput): Promise<Project>;
  /** The cover picture, filed first with `filePicture`; null takes it away. The old one's file goes. */
  setCover(id: string, cover: string | null): Promise<Project>;
  /** Files a picture and its small copy under the project. A cover is one small picture: `file` and `thumb` are it. */
  filePicture(projectId: string, folder: PictureFolder, picture: Blob, small: Blob): Promise<FiledPicture>;
  /** Files a song under the project's music folder, and answers where. */
  fileSound(projectId: string, sound: Blob): Promise<string>;
  /** The address a filed picture or song is fetched from. */
  pictureUrl(path: string): string;
  /** The project, everything in it and its files. Owner, or a moderator who can see it. */
  remove(id: string): Promise<void>;
  listPeople(projectId: string): Promise<ProjectCrew>;
  /** Owner and managers. `personName` is for the browser-only store; the database reads the name itself. */
  addPerson(projectId: string, person: { id: string; name: string }, input: PersonInput): Promise<void>;
  /** Owner and managers, never on their own row. */
  updatePerson(projectId: string, personId: string, input: PersonInput): Promise<void>;
  /** Owner and managers take anybody off; anybody takes themself off. */
  removePerson(projectId: string, personId: string): Promise<void>;
  listItems(projectId: string, shelf: ShelfId): Promise<ProjectItem[]>;
  addItem(projectId: string, shelf: ShelfId, input: ItemInput): Promise<ProjectItem>;
  updateItem(id: string, input: ItemInput): Promise<ProjectItem>;
  /** A BOARD card to a column and a place in it, or a TIMELINE event to a place (`order.ts`). One row written. */
  moveItem(id: string, to: { lane?: Lane; position: number }): Promise<void>;
  removeItem(id: string): Promise<void>;
}
