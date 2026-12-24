/**
 * ANIMATE's server door (SPEC-pixel-mode.md "The server plan", push 5): one shape, two doors. `mock-server-repository.ts` keeps
 * everything in this browser (or in memory for a Node check), with the same rules as the database; `supabase-server-repository.ts`
 * (the migration `20261206185736_animate_server.sql`) uses the `animate_*` tables and the private `animate` folder.
 * One door per signed-in person: every path starts with their id, as the folder's rules ask.
 */
export type Saved<T> = { ok: true; value: T } | { ok: false; why: string };

export type ServerProject = {
  id: string;
  localId: string;
  name: string;
  width: number;
  height: number;
  frames: number;
  fps: number;
  pixel: boolean;
  createdAt: string;
  updatedAt: string;
  headVersion: string | null;
  totalBytes: number;
  thumbPath: string | null;
  binnedAt: string | null;
};

export type ProjectFacts = Pick<ServerProject, 'localId' | 'name' | 'width' | 'height' | 'frames' | 'fps' | 'pixel'>;
export type ProjectChange = Partial<Pick<ServerProject, 'name' | 'width' | 'height' | 'frames' | 'fps' | 'pixel' | 'headVersion' | 'totalBytes' | 'thumbPath' | 'binnedAt'>>;

export type ServerVersion = {
  id: string;
  project: string;
  createdAt: string;
  kept: boolean;
  bytes: number;
  files: number;
  manifestPath: string;
};

/** One kept palette on the server (animate_palettes): colours only, each #rrggbb in small letters, 1 to 256 of them. */
export type ServerPalette = {
  id: string;
  name: string;
  colours: string[];
  source: string | null;
  position: number;
  starred: boolean;
  updatedAt: string;
};

export type PaletteFacts = Pick<ServerPalette, 'name' | 'colours' | 'source' | 'position' | 'starred'>;

/** The table's own shape rules, so both doors refuse the same palettes. */
export const PALETTE_COLOUR = /^#[0-9a-f]{6}$/;
export function paletteFactsOk(facts: Partial<PaletteFacts>): boolean {
  if (facts.name !== undefined && (facts.name.length < 1 || facts.name.length > 60)) return false;
  if (facts.colours !== undefined && (facts.colours.length < 1 || facts.colours.length > 256 || !facts.colours.every((c) => PALETTE_COLOUR.test(c)))) return false;
  return true;
}

/** A SHARE LINK (animate_shares). The link's secret is never stored: only its SHA-256 (`tokenHash`, 64 hex letters). */
export type ServerShare = {
  id: string;
  project: string;
  version: string | null;
  isOn: boolean;
  allowDownload: boolean;
  createdAt: string;
  updatedAt: string;
  opens: number;
};

/** What a visitor gets for a link that is on (animate_share_open). */
export type ShareOpen = { name: string; width: number; height: number; fps: number; frames: number; pixel: boolean; manifest: string; allowDownload: boolean };

/** The visitor's side of a link: no account, no session. Opens only with the whole secret; reads only files an on link lists. */
export interface AnimateShareVisitor {
  open(token: string): Promise<ShareOpen | 'busy' | null>;
  readFile(path: string): Promise<Saved<Blob>>;
}

export interface AnimateServerRepository {
  readonly kind: 'mock' | 'supabase';
  readonly owner: string;
  listProjects(): Promise<Saved<ServerProject[]>>;
  /** The project's row by its browser id, or null when the server hasn't got it. */
  projectOf(localId: string): Promise<Saved<ServerProject | null>>;
  /** The project's row, made the first time (by its browser id) and brought up to date after. */
  upsertProject(facts: ProjectFacts): Promise<Saved<ServerProject>>;
  /**
   * With `expectedHead` the change is made only while that is still the project's newest version, in one step with the change itself, so two
   * browsers can't both move it. Somebody else moved it: SERVER_WORDS.newer, and nothing changed.
   */
  changeProject(id: string, change: ProjectChange, expectedHead?: string | null): Promise<Saved<ServerProject>>;
  /** The row, its versions and its links go; its files are removed by the caller (`deleteFiles`). */
  deleteProject(id: string): Promise<Saved<true>>;
  listVersions(project: string): Promise<Saved<ServerVersion[]>>;
  /** The manifest goes up first, then the row: a row never points at a missing manifest. */
  addVersion(project: string, id: string, manifest: Blob, facts: { kept: boolean; bytes: number; files: number }): Promise<Saved<ServerVersion>>;
  keepVersion(id: string, kept: boolean): Promise<Saved<ServerVersion>>;
  /** The row and its manifest. */
  deleteVersion(version: ServerVersion): Promise<Saved<true>>;
  /** Every fingerprint already in the project's folder. */
  listFiles(project: string): Promise<Saved<Set<string>>>;
  putFile(project: string, fingerprint: string, blob: Blob, type: string): Promise<Saved<true>>;
  readFile(path: string): Promise<Saved<Blob>>;
  deleteFiles(project: string, fingerprints: string[]): Promise<Saved<true>>;
  /** MY PALETTES on the server, in their order. */
  listPalettes(): Promise<Saved<ServerPalette[]>>;
  addPalette(facts: PaletteFacts): Promise<Saved<ServerPalette>>;
  changePalette(id: string, change: Partial<PaletteFacts>): Promise<Saved<ServerPalette>>;
  deletePalette(id: string): Promise<Saved<true>>;
  /** The project's newest link (on or off), or null. */
  getShare(project: string): Promise<Saved<ServerShare | null>>;
  /** A new link: any other link of the project goes off first (one on per project). `files`: every path the version needs. */
  makeShare(project: string, version: string, tokenHash: string, files: string[]): Promise<Saved<ServerShare>>;
  /** UPDATE LINK: the same link, now showing another version of the project, and only that version's files. */
  updateShare(id: string, version: string, files: string[]): Promise<Saved<ServerShare>>;
  changeShare(id: string, change: { isOn?: boolean; allowDownload?: boolean }): Promise<Saved<ServerShare>>;
}

/** A link's secret: 32 random bytes as 43 base64url letters (what animate_share_open accepts). */
export const SHARE_TOKEN = /^[A-Za-z0-9_-]{43}$/;

/** The link's secret as the table keeps it: SHA-256 of its letters, as 64 hex letters. */
export async function shareTokenHash(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The rate limit on opening one link (animate_share_open): 60 a minute, 600 an hour. */
export const SHARE_OPENS = { minute: 60, hour: 600 } as const;

export const filePath = (owner: string, project: string, fingerprint: string): string => `${owner}/${project}/files/${fingerprint}`;
export const manifestPath = (owner: string, project: string, version: string): string => `${owner}/${project}/versions/${version}.json`;

/** The words the person sees when the server can't take a save. Their work is still in this browser. */
export const SERVER_WORDS = {
  full: 'THE SERVER IS NEARLY FULL: YOUR WORK IS SAFE IN THIS BROWSER, SAVE A FILE TOO',
  failed: 'COULD NOT KEEP IT ON THE SERVER: YOUR WORK IS SAFE IN THIS BROWSER',
  signedOut: 'SIGN IN TO KEEP IT ON THE SERVER',
  gone: 'THAT IS GONE FROM THE SERVER',
  newer: 'THERE IS NEWER WORK ON THE SERVER: OPEN IT, OR STAY HERE',
  linked: 'A LINK SHOWS THAT VERSION: UPDATE THE LINK OR TURN IT OFF FIRST',
  tooBig: 'ONE PART IS OVER 64 MB, SO THE SERVER CAN\'T TAKE IT: SAVE A FILE',
} as const;
