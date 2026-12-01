/**
 * Saved builds, kept in this browser and nowhere else (SPEC-leaguebot-20.md, push 2; the SPEC's default "remembered in
 * this browser only": no table, no account). Up to `BUILDS_KEPT`, by name: saving under a name already used replaces
 * that build. COPY AS TEXT (`buildText`) is how one travels to another device.
 */

import { cleanBuild, type Build } from './build';
import type { KeyValue } from './review-store';

export const BUILDS_KEPT = 12;
export const BUILDS_KEY = 'debaser.leaguebot.builds.v1';
/** The build on the planner as it was last left (LIVE's APPLY writes it too, R1201-37). */
export const BUILD_DRAFT_KEY = 'debaser.leaguebot.build.draft.v1';
/** The level a new build starts at. */
export const BUILD_START_LEVEL = 11;

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The saved builds, oldest first. Anything in storage that isn't a whole, named build is left out. */
export function savedBuilds(storage: KeyValue | null, where = BUILDS_KEY): Build[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(where);
    const list: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    const out: Build[] = [];
    for (const entry of list) {
      const build = cleanBuild(entry);
      if (build && build.name.length > 0 && !out.some((held) => sameName(held.name, build.name))) out.push(build);
    }
    return out.slice(-BUILDS_KEPT);
  } catch {
    return [];
  }
}

export type Saved = { ok: true; builds: Build[]; replaced: boolean } | { ok: false; why: string };

/** Saves a build under its name. Says why when it can't (no name, the shelf is full, the browser refuses). */
export function saveBuild(storage: KeyValue | null, build: Build, where = BUILDS_KEY): Saved {
  const clean = cleanBuild(build);
  if (!clean || clean.name.length === 0) return { ok: false, why: 'Give the build a name first.' };
  if (!storage) return { ok: false, why: 'This browser keeps nothing for the site, so the build could not be saved. COPY AS TEXT still works.' };
  const held = savedBuilds(storage, where);
  const replaced = held.some((entry) => sameName(entry.name, clean.name));
  if (!replaced && held.length >= BUILDS_KEPT) return { ok: false, why: `${BUILDS_KEPT} builds are saved already: delete one first.` };
  const builds = replaced ? held.map((entry) => (sameName(entry.name, clean.name) ? clean : entry)) : [...held, clean];
  try {
    storage.setItem(where, JSON.stringify(builds));
    return { ok: true, builds, replaced };
  } catch {
    return { ok: false, why: 'This browser has no room left, so the build could not be saved. COPY AS TEXT still works.' };
  }
}

/** Deletes the build of that name. The list as it now stands, or null when the browser refused. */
export function deleteBuild(storage: KeyValue | null, name: string, where = BUILDS_KEY): Build[] | null {
  if (!storage) return null;
  const builds = savedBuilds(storage, where).filter((entry) => !sameName(entry.name, name));
  try {
    storage.setItem(where, JSON.stringify(builds));
    return builds;
  } catch {
    return null;
  }
}
