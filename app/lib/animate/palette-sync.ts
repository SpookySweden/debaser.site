/**
 * MY PALETTES follow you (SPEC-pixel-mode.md, push 5 "palettes follow you"). The browser list stays the one the page reads; signed in, it
 * is merged with the server's once, then every keep, rename, star, move and delete goes up as it happens.
 * - On the server and here: the server's copy wins (a rename in another browser shows here).
 * - Here with a server id the server no longer has: it was deleted in another browser, so it goes here too.
 * - On the server only: it comes down, after the ones here.
 * - Here only: it goes up and becomes this account's.
 * - A palette that went up from ANOTHER account in this browser is left as it is: never sent to this account, never removed.
 * The server keeps colours only (#rrggbb, 1 to 256), so swatch names come back as their colours in another browser.
 */
import { replacePalettes, swatchesOf, useLibrary, loadLibrary, type KeptPalette } from './palette-library';
import { PALETTE_COLOUR, type AnimateServerRepository, type PaletteFacts, type ServerPalette } from './server-repository';

export function paletteFacts(palette: KeptPalette, position: number): PaletteFacts {
  const colours = palette.swatches.map((swatch) => swatch.colour.toLowerCase()).filter((colour) => PALETTE_COLOUR.test(colour));
  return { name: palette.name.slice(0, 60) || 'MY PALETTE', colours: colours.slice(0, 256), source: null, position, starred: palette.starred };
}

const localId = () => `pal_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function fromServer(row: ServerPalette, owner: string, id = localId()): KeptPalette {
  return { id, name: row.name, swatches: swatchesOf(row.colours), starred: row.starred, serverId: row.id, serverOwner: owner };
}

/** The list after signing in, and which of its palettes still have to go up. */
export function mergePalettes(local: KeptPalette[], server: ServerPalette[], owner: string): { palettes: KeptPalette[]; upload: string[] } {
  const byId = new Map(server.map((row) => [row.id, row]));
  const seen = new Set<string>();
  const palettes: KeptPalette[] = [];
  const upload: string[] = [];
  for (const palette of local) {
    if (palette.serverId !== undefined && palette.serverOwner !== undefined && palette.serverOwner !== owner) {
      palettes.push(palette); // Another account's: left alone.
      continue;
    }
    if (palette.serverId !== undefined) {
      const row = byId.get(palette.serverId);
      if (row === undefined) continue; // Deleted in another browser.
      seen.add(row.id);
      palettes.push(fromServer(row, owner, palette.id));
      continue;
    }
    palettes.push(palette);
    upload.push(palette.id);
  }
  for (const row of server) if (!seen.has(row.id)) palettes.push(fromServer(row, owner));
  return { palettes, upload };
}

export type PaletteStep = { kind: 'add'; id: string; facts: PaletteFacts } | { kind: 'change'; serverId: string; facts: PaletteFacts } | { kind: 'delete'; serverId: string };

/**
 * What to send after the list changed here: `sent` is each server id's facts as last sent. Palettes of another account are skipped;
 * `adding` holds the browser ids already on their way up, so one is never added twice.
 */
export function planPaletteSteps(palettes: KeptPalette[], sent: Map<string, string>, owner: string, adding: Set<string>): PaletteStep[] {
  const steps: PaletteStep[] = [];
  const still = new Set<string>();
  palettes.forEach((palette, position) => {
    if (palette.serverOwner !== undefined && palette.serverOwner !== owner) return;
    const facts = paletteFacts(palette, position);
    if (facts.colours.length === 0) return;
    if (palette.serverId === undefined) {
      if (!adding.has(palette.id)) steps.push({ kind: 'add', id: palette.id, facts });
      return;
    }
    still.add(palette.serverId);
    if (sent.get(palette.serverId) !== JSON.stringify(facts)) steps.push({ kind: 'change', serverId: palette.serverId, facts });
  });
  for (const serverId of sent.keys()) if (!still.has(serverId)) steps.push({ kind: 'delete', serverId });
  return steps;
}

class PaletteKeeper {
  private repo: AnimateServerRepository | null = null;
  private sent = new Map<string, string>();
  private adding = new Set<string>();
  private unsubscribe: (() => void) | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private queue: Promise<void> = Promise.resolve();

  async start(repo: AnimateServerRepository): Promise<void> {
    this.stop();
    this.repo = repo;
    loadLibrary();
    const rows = await repo.listPalettes();
    if (!rows.ok || this.repo !== repo) return;
    const merged = mergePalettes(useLibrary.getState().palettes, rows.value, repo.owner);
    // What came from the server counts as sent as it stands, so only real changes go back up.
    this.sent = new Map();
    merged.palettes.forEach((palette, position) => {
      if (palette.serverId !== undefined && palette.serverOwner === repo.owner) this.sent.set(palette.serverId, JSON.stringify(paletteFacts(palette, position)));
    });
    replacePalettes(merged.palettes);
    this.unsubscribe = useLibrary.subscribe((state, previous) => {
      if (state.palettes !== previous.palettes) this.soon();
    });
    this.soon(0);
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.repo = null;
    this.sent = new Map();
    this.adding = new Set();
  }

  /** Resolves once everything asked so far has been sent (for the checks and the drive). */
  settled(): Promise<void> {
    return this.queue;
  }

  private soon(wait = 800): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.queue = this.queue.then(() => this.send());
    }, wait);
  }

  private async send(): Promise<void> {
    const repo = this.repo;
    if (repo === null) return;
    const steps = planPaletteSteps(useLibrary.getState().palettes, this.sent, repo.owner, this.adding);
    for (const step of steps) {
      if (this.repo !== repo) return;
      if (step.kind === 'add') {
        this.adding.add(step.id);
        const added = await repo.addPalette(step.facts);
        this.adding.delete(step.id);
        if (!added.ok || this.repo !== repo) continue;
        this.sent.set(added.value.id, JSON.stringify(step.facts));
        replacePalettes(useLibrary.getState().palettes.map((p) => (p.id === step.id ? { ...p, serverId: added.value.id, serverOwner: repo.owner } : p)));
      } else if (step.kind === 'change') {
        const changed = await repo.changePalette(step.serverId, step.facts);
        if (changed.ok) this.sent.set(step.serverId, JSON.stringify(step.facts));
      } else {
        const deleted = await repo.deletePalette(step.serverId);
        if (deleted.ok) this.sent.delete(step.serverId);
      }
    }
  }
}

export const paletteKeeper = new PaletteKeeper();
