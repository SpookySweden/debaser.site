import { isSupabaseConfigured } from '../supabase/client';
import { createMockProjectRepository } from './mock-project-repository';
import { createSupabaseProjectRepository } from './supabase-project-repository';
import type { ProjectRepository, ProjectViewer, ProjectsDataSource } from './types';

/**
 * Whether members can make projects, and where they are kept.
 *
 *   NEXT_PUBLIC_PROJECTS_DATA_SOURCE=supabase      (or `mock`, for the drive)
 *
 * With nothing set there are no member projects at all: no NEW PROJECT key, and `/projects/<name>` is not a page. The
 * live site must never fall back to the mock store, which would tell people their work was kept when it was only in
 * their own browser. `supabase` needs change A in the database first.
 */
export const PROJECTS_DATA_SOURCE: ProjectsDataSource =
  process.env.NEXT_PUBLIC_PROJECTS_DATA_SOURCE === 'mock' ? 'mock' : process.env.NEXT_PUBLIC_PROJECTS_DATA_SOURCE === 'supabase' && isSupabaseConfigured ? 'supabase' : 'off';

export const PROJECTS_ON = PROJECTS_DATA_SOURCE !== 'off';

export function getProjectRepository(viewer: ProjectViewer | null): ProjectRepository {
  return PROJECTS_DATA_SOURCE === 'supabase' ? createSupabaseProjectRepository(viewer) : createMockProjectRepository(viewer);
}
