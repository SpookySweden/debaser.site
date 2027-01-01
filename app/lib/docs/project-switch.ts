/**
 * Whether a project has its LORE and DOCS shelves.
 *
 *   NEXT_PUBLIC_PROJECT_DOCS=on      (the drive; the live site once change B is in the database)
 *
 * With nothing set there are no such shelves anywhere, and nothing asks the database for what only change B adds
 * (`project_docs`, `project_doc`, `project_doc_folder`). The site knows the sharing level `project` and the folder kind
 * `project` either way: older code read them as ONLY ME and as a folder of your own, so this has to be live before the
 * first project document exists.
 */
export const PROJECT_DOCS_ON = process.env.NEXT_PUBLIC_PROJECT_DOCS === 'on';

export type DocShelfId = 'lore' | 'docs';

export const isDocShelf = (value: string): value is DocShelfId => value === 'lore' || value === 'docs';
