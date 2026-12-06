/**
 * ANIMATE's server door (SPEC-pixel-mode.md "The server plan", push 5): one shape, two doors. `mock-server-repository.ts` keeps
 * everything in this browser (or in memory for a Node check), with the same rules as the database; `supabase-server-repository.ts`
 * (after Luke's OK to the migration `20261206185736_animate_server.sql`) uses the `animate_*` tables and the private `animate` folder.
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

export interface AnimateServerRepository {
  readonly kind: 'mock' | 'supabase';
  readonly owner: string;
  listProjects(): Promise<Saved<ServerProject[]>>;
  /** The project's row, made the first time (by its browser id) and brought up to date after. */
  upsertProject(facts: ProjectFacts): Promise<Saved<ServerProject>>;
  changeProject(id: string, change: ProjectChange): Promise<Saved<ServerProject>>;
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
}

export const filePath = (owner: string, project: string, fingerprint: string): string => `${owner}/${project}/files/${fingerprint}`;
export const manifestPath = (owner: string, project: string, version: string): string => `${owner}/${project}/versions/${version}.json`;

/** The words the person sees when the server can't take a save. Their work is still in this browser. */
export const SERVER_WORDS = {
  full: 'THE SERVER IS NEARLY FULL: YOUR WORK IS SAFE IN THIS BROWSER, SAVE A FILE TOO',
  failed: 'COULD NOT KEEP IT ON THE SERVER: YOUR WORK IS SAFE IN THIS BROWSER',
  signedOut: 'SIGN IN TO KEEP IT ON THE SERVER',
  tooBig: 'ONE PART IS OVER 64 MB, SO THE SERVER CAN\'T TAKE IT: SAVE A FILE',
} as const;
