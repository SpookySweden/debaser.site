/**
 * Whether projects have a CHAT.
 *
 *   NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE=mock      (the drive)
 *
 * With nothing set there is no CHAT shelf anywhere: not in the NEW PROJECT form, not on a project's page. The database's
 * tables are change C (the design's P10); until it is in, the live site sets nothing, since a browser-only chat would
 * tell people they were talking to each other when they were not.
 */
export const CHAT_ON = process.env.NEXT_PUBLIC_PROJECT_CHAT_DATA_SOURCE === 'mock';
