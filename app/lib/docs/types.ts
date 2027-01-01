/**
 * DOCS: shared live documents in folders (SPEC-live-docs.md, Luke 2026-11-13).
 *
 * A document is a Yjs document, edited by several people at once over one broadcast channel each
 * (`doc:<id>`), filed in a folder. Lore pages are documents too: they live in the LORE folder, keep
 * their `/lore/<slug>` address, and are PUBLIC. The tables are `docs`, `doc_folders`, `doc_shares`,
 * `doc_comments` and `doc_versions` (supabase/migrations/20261113022846_live_docs.sql), where Row Level
 * Security is the real lock on who sees and changes what; the rules in ./rules.ts only decide what the
 * screen offers.
 */

import type { DocShelfId } from './project-switch';

export type DocsDataSource = 'mock' | 'supabase';

/**
 * Who can see a document. Its owner picks one of the first four; `project` is a document on a member's project, where the
 * project decides and the sharing window has no part (`./project-switch.ts`).
 */
export type DocAccess = 'private' | 'shared' | 'signed_in' | 'public' | 'project';

/** Where a project's document sits, and whether this reader may delete it. */
export type DocPlace = { projectId: string; shelf: DocShelfId; mayRemove: boolean };

/** What the reader may do with one document. */
export type DocRole = 'owner' | 'edit' | 'read';

/** The one shared folder with no owner, which the lore pages live in. Its id is fixed in the migration. */
export const LORE_FOLDER_ID = '00000000-0000-4000-8000-00000000d0c1';

/**
 * Only Luke and moderators start a lore page or move a document into LORE (Luke, 2026-11-30: "Me and moderators
 * (Recommended)"); editing a page already there stays open to members. The database refuses everyone else; this is the words.
 */
export const LORE_STARTERS_ONLY = 'ONLY LUKE AND MODERATORS START LORE PAGES.';

/**
 * The field a document's text is kept under inside the Yjs document.
 *
 * `body`, the same name the lore pages used, so a lore page copied into DOCS opens with its writing in it.
 */
export const DOC_FIELD = 'body';

export type DocFolder = {
  id: string;
  name: string;
  parentId: string | null;
  /** `home`: inside its owner's MY DOCS, seen by them alone. `shared`: seen by everyone signed in. */
  kind: 'home' | 'shared';
  ownerId: string | null;
  ownerLabel: string;
  /** What a new document made in this folder starts as. */
  defaultAccess: DocAccess | null;
  createdAt: string;
};

export type DocSummary = {
  id: string;
  /** Only a lore document has one: its `/lore/<slug>` address. */
  slug: string | null;
  title: string;
  summary: string;
  access: DocAccess;
  folderId: string | null;
  ownerId: string | null;
  ownerLabel: string;
  createdAt: string;
  createdByLabel: string;
  updatedAt: string;
  updatedByLabel: string;
};

export type DocRecord = DocSummary & {
  /** Base64 of the Yjs state, as last saved. Empty until somebody saves. */
  state: string;
  /** The same writing as plain text: what the forum post quotes and a search could read. */
  bodyText: string;
  /** The board post made when it first went PUBLIC or ANYONE SIGNED IN. */
  boardThreadId: string | null;
  /** What this reader may do with it, as the database decides it. */
  role: DocRole;
  /** Set for a project's document only. */
  project?: DocPlace | null;
};

export type DocShare = {
  personId: string;
  personLabel: string;
  canEdit: boolean;
};

export type DocComment = {
  id: string;
  docId: string;
  /** A reply's comment; null for a comment left on words. */
  parentId: string | null;
  authorId: string | null;
  authorLabel: string;
  body: string;
  /** Base64 Yjs relative positions of the words it was left on. A reply has none. */
  anchorFrom: string | null;
  anchorTo: string | null;
  /** What those words said when it was left. */
  quote: string;
  resolved: boolean;
  resolvedByLabel: string | null;
  createdAt: string;
};

export type DocVersion = {
  id: string;
  docId: string;
  name: string | null;
  snippet: string;
  createdByLabel: string;
  createdAt: string;
};

/** Who is reading: an account, or null for a visitor. */
export type DocViewer = { id: string; name: string };

export type CreateDocInput = {
  title: string;
  summary: string;
  folderId: string | null;
  access: DocAccess;
  /** Lore documents only. */
  slug?: string;
  viewer: DocViewer;
};

export type DocPatch = {
  title?: string;
  summary?: string;
  access?: DocAccess;
  folderId?: string | null;
  boardThreadId?: string;
};

export type CreateFolderInput = {
  name: string;
  parentId: string | null;
  kind: 'home' | 'shared';
  defaultAccess: DocAccess | null;
  viewer: DocViewer;
};

export type NewCommentInput = {
  docId: string;
  parentId: string | null;
  body: string;
  anchorFrom: string | null;
  anchorTo: string | null;
  quote: string;
  viewer: DocViewer;
};

/**
 * One message on a document's channel.
 *
 * The lore pages' five (a joiner asks, someone answers with the whole document, then one update per
 * change, presence, and goodbye), plus two: `pointer`, where someone's mouse is, and `saved`, said
 * after a save so a reader who missed a change can read the saved copy again.
 */
export type DocChannelMessage =
  | { kind: 'sync-request'; from: number }
  | { kind: 'sync-response'; from: number; to: number; state: string }
  | { kind: 'update'; from: number; update: string }
  | { kind: 'awareness'; from: number; update: string }
  | { kind: 'gone'; from: number }
  | { kind: 'pointer'; from: number; at: string | null; dx: number; dy: number }
  | { kind: 'saved'; from: number };

/** Which documents a list asks for. */
export type DocScope = { folderId?: string | null; ownerId?: string };

/** A document's live channel: the transport stops at this line (./session.ts is the rest). */
export type DocRoom = {
  name: string;
  /** Called when the channel comes back after dropping, so the session can ask for what it missed. */
  onRejoin?: (handler: () => void) => () => void;
  send: (message: DocChannelMessage) => void;
  listen: (handler: (message: DocChannelMessage) => void) => () => void;
  close: () => void;
};

export type DocsRepository = {
  readonly source: DocsDataSource;
  /** The folders this reader may see. */
  listFolders(): Promise<DocFolder[]>;
  /**
   * The documents this reader may see, newest first, at most 500: in one folder (`folderId`, null for no folder),
   * by one owner, or all of them.
   */
  listDocs(scope?: DocScope): Promise<DocSummary[]>;
  /** The saved Yjs state alone, for merging before a save; null when it cannot be read. */
  readState(id: string): Promise<string | null>;
  getDoc(id: string): Promise<DocRecord | null>;
  getDocBySlug(slug: string): Promise<DocRecord | null>;
  createDoc(input: CreateDocInput): Promise<DocSummary>;
  /** Files the writing as it stands; answers with when. */
  saveDoc(input: { id: string; state: string; bodyText: string; viewer: DocViewer }): Promise<string>;
  updateDoc(id: string, patch: DocPatch): Promise<void>;
  deleteDoc(id: string): Promise<void>;
  createFolder(input: CreateFolderInput): Promise<DocFolder>;
  updateFolder(id: string, patch: { name?: string; defaultAccess?: DocAccess | null }): Promise<void>;
  deleteFolder(id: string): Promise<void>;
  /** The owner sees every share; anybody else only their own. */
  listShares(docId: string): Promise<DocShare[]>;
  setShare(docId: string, share: DocShare): Promise<void>;
  removeShare(docId: string, personId: string): Promise<void>;
  listComments(docId: string): Promise<DocComment[]>;
  addComment(input: NewCommentInput): Promise<DocComment>;
  setResolved(commentId: string, resolved: boolean, viewer: DocViewer): Promise<void>;
  deleteComment(commentId: string): Promise<void>;
  listVersions(docId: string): Promise<DocVersion[]>;
  versionState(versionId: string): Promise<string | null>;
  /** The owner removes a kept version (to make room for another named one). */
  deleteVersion(versionId: string): Promise<void>;
  /** Keeps a copy. An unnamed one is refused within the hour of the last, and answers null. */
  keepVersion(input: { docId: string; state: string; snippet: string; name: string | null; viewer: DocViewer }): Promise<DocVersion | null>;
  /** A picture for a document: shrunk already, filed, and answered with its address. */
  uploadPicture(file: Blob, viewer: DocViewer): Promise<string>;
  /** Removes this account's own pictures, by address. */
  removePictures(addresses: string[]): Promise<void>;
  openRoom(docId: string): DocRoom;
  /** A project's LORE or DOCS folder, made the first time somebody who writes there needs it. Switch on only. */
  projectDocFolder(projectId: string, shelf: DocShelfId): Promise<string>;
  /** The documents on a project's shelf, newest first, for whoever may read it. Switch on only. */
  listProjectDocs(projectId: string, shelf: DocShelfId): Promise<DocSummary[]>;
};
