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

/** One row of a list shelf (NOTES and LINKS today; CONCEPTS, GALLERY, MUSIC, BOARD and TIMELINE later). */
export type ProjectItem = {
  id: string;
  projectId: string;
  shelf: ShelfId;
  title: string;
  body: string;
  /** A web address, '' where the row has none. */
  url: string;
  /** Its place in the order: smaller comes first. */
  position: number;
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

export type ItemInput = { title: string; body: string; url: string };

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
  /** The project and everything in it. Owner, or a moderator who can see it. */
  remove(id: string): Promise<void>;
  listItems(projectId: string, shelf: ShelfId): Promise<ProjectItem[]>;
  addItem(projectId: string, shelf: ShelfId, input: ItemInput): Promise<ProjectItem>;
  updateItem(id: string, input: ItemInput): Promise<ProjectItem>;
  removeItem(id: string): Promise<void>;
}
