/**
 * Who may read and say what in a project's chat. Pure: the mock store asks these, and change C's rules in the database
 * say the same.
 *
 * Luke, 2026-12-23: chat is for "anyone who can see it": any signed-in person the project is open to reads and talks,
 * whether or not they are on it. Signed-out visitors see no chat, since every line on the site is signed.
 */
import { canManage, canRead, type Checked } from '../project-space/rules';
import type { Project, ProjectRole, ProjectViewer } from '../project-space/types';
import type { ChannelInput, ChatLine } from './types';

export const CHAT_LIMITS = {
  channelsPerProject: 30,
  name: 30,
  line: 140,
  body: 2000,
  page: 50,
} as const;

type Open = Pick<Project, 'ownerId' | 'visibility' | 'shelves'>;

export function canSeeChat(project: Open, role: ProjectRole | null, viewer: ProjectViewer | null): boolean {
  // Turned off, it is hidden from everybody but those who can turn it on again, like any shelf.
  return viewer !== null && canRead(project, role, viewer) && (project.shelves.includes('chat') || role === 'owner' || role === 'manager');
}

export function canTalk(project: Open, role: ProjectRole | null, viewer: ProjectViewer | null): boolean {
  return canSeeChat(project, role, viewer) && project.shelves.includes('chat') && viewer!.banned !== true;
}

export function canEditLine(line: Pick<ChatLine, 'authorId'>, viewer: ProjectViewer | null): boolean {
  return viewer !== null && viewer.banned !== true && line.authorId === viewer.id;
}

export function canRemoveLine(line: Pick<ChatLine, 'authorId'>, role: ProjectRole | null, viewer: ProjectViewer | null): boolean {
  if (viewer === null) return false;
  if (viewer.moderator === true) return true;
  return viewer.banned !== true && (line.authorId === viewer.id || canManage(role, viewer));
}

const no = (why: string) => ({ ok: false as const, why });

export function cleanChannel(input: ChannelInput): Checked<ChannelInput> {
  // A channel's name reads like Discord's: small words joined by dashes, shown with a # before it.
  const name = input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const line = input.line.replace(/\s+/g, ' ').trim();
  if (name.length === 0) return no('GIVE THE CHANNEL A NAME.');
  if (name.length > CHAT_LIMITS.name) return no(`A CHANNEL NAME IS ${CHAT_LIMITS.name} LETTERS AT MOST.`);
  if (line.length > CHAT_LIMITS.line) return no(`THE LINE IS ${CHAT_LIMITS.line} LETTERS AT MOST.`);
  return { ok: true, value: { name, line } };
}

export function cleanLine(body: string): Checked<string> {
  const value = body.replace(/\r\n?/g, '\n').trim();
  if (value.length === 0) return no('SAY SOMETHING.');
  if (value.length > CHAT_LIMITS.body) return no(`A LINE IS ${CHAT_LIMITS.body} LETTERS AT MOST.`);
  return { ok: true, value };
}
