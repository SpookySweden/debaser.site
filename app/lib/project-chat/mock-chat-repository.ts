import { createLocalId } from '../forum/ids';
import { mockProjectFor } from '../project-space/mock-project-repository';
import type { ProjectViewer } from '../project-space/types';
import { CHAT_LIMITS, canEditLine, canRemoveLine, canSeeChat, canTalk, cleanChannel, cleanLine } from './rules';
import type { ChatChannel, ChatLine, ChatRepository } from './types';
import { canManage } from '../project-space/rules';

/** A project's chat kept in this browser only, so the room can be built and driven before the database holds it. */

export const MOCK_CHAT_KEY = 'debaser.projects.chat.mock.v1';
/** Said in this tab when it writes; other tabs hear the browser's own `storage` event. */
const CHANGED = 'debaser:project-chat';

type Store = { channels: ChatChannel[]; lines: ChatLine[]; reads: Record<string, string> };

function read(): Store {
  if (typeof window === 'undefined') return { channels: [], lines: [], reads: {} };
  try {
    const saved = JSON.parse(window.localStorage.getItem(MOCK_CHAT_KEY) ?? 'null') as Partial<Store> | null;
    return { channels: saved?.channels ?? [], lines: saved?.lines ?? [], reads: saved?.reads ?? {} };
  } catch {
    return { channels: [], lines: [], reads: {} };
  }
}

function write(store: Store, said = true): void {
  try {
    window.localStorage.setItem(MOCK_CHAT_KEY, JSON.stringify(store));
  } catch {
    throw new Error('THIS BROWSER COULD NOT KEEP IT.');
  }
  if (said && typeof window.dispatchEvent === 'function' && typeof Event !== 'undefined') window.dispatchEvent(new Event(CHANGED));
}

const refuse = (why = 'YOU CAN\'T DO THAT HERE.') => new Error(why);
/** Later than every line kept, so two said within one millisecond still have an order. */
function stamp(lines: ChatLine[]): string {
  const last = lines.reduce((most, line) => Math.max(most, Date.parse(line.createdAt)), 0);
  return new Date(Math.max(Date.now(), last + 1)).toISOString();
}

export function createMockChatRepository(viewer: ProjectViewer | null): ChatRepository {
  /** The project, where this reader may see its chat. Unseen and missing answer the same. */
  function open(projectId: string) {
    const held = mockProjectFor(viewer, projectId);
    if (held === null || !canSeeChat(held.project, held.role, viewer)) throw refuse('THE CHAT IS NOT YOURS TO SEE.');
    return held;
  }

  const channelIn = (store: Store, id: string) => {
    const channel = store.channels.find((row) => row.id === id);
    if (channel === undefined) throw refuse('THAT CHANNEL IS GONE.');
    return { channel, held: open(channel.projectId) };
  };

  const ordered = (store: Store, projectId: string) => store.channels.filter((row) => row.projectId === projectId).sort((a, b) => a.position - b.position);
  const readKey = (channelId: string) => `${viewer?.id}:${channelId}`;

  return {
    async channels(projectId) {
      open(projectId);
      const store = read();
      const found = ordered(store, projectId);
      if (found.length > 0) return found;
      // The database will make the first one when the shelf is turned on.
      const first: ChatChannel = { id: createLocalId('channel'), projectId, name: 'general', line: 'Anything about the project.', position: 1 };
      write({ ...store, channels: [...store.channels, first] }, false);
      return [first];
    },

    async addChannel(projectId, input) {
      const held = open(projectId);
      if (!canManage(held.role, viewer)) throw refuse('ONLY THE OWNER AND MANAGERS MAKE CHANNELS.');
      const clean = cleanChannel(input);
      if (!clean.ok) throw refuse(clean.why);
      const store = read();
      const found = ordered(store, projectId);
      if (found.length >= CHAT_LIMITS.channelsPerProject) throw refuse(`A PROJECT HOLDS ${CHAT_LIMITS.channelsPerProject} CHANNELS AT MOST.`);
      if (found.some((row) => row.name === clean.value.name)) throw refuse('THERE IS ONE BY THAT NAME ALREADY.');
      const channel: ChatChannel = { id: createLocalId('channel'), projectId, ...clean.value, position: (found.at(-1)?.position ?? 0) + 1 };
      write({ ...store, channels: [...store.channels, channel] });
      return channel;
    },

    async updateChannel(id, input) {
      const store = read();
      const { channel, held } = channelIn(store, id);
      if (!canManage(held.role, viewer)) throw refuse('ONLY THE OWNER AND MANAGERS CHANGE CHANNELS.');
      const clean = cleanChannel(input);
      if (!clean.ok) throw refuse(clean.why);
      if (ordered(store, channel.projectId).some((row) => row.id !== id && row.name === clean.value.name)) throw refuse('THERE IS ONE BY THAT NAME ALREADY.');
      write({ ...store, channels: store.channels.map((row) => (row.id === id ? { ...row, ...clean.value } : row)) });
    },

    async removeChannel(id) {
      const store = read();
      const { channel, held } = channelIn(store, id);
      if (!canManage(held.role, viewer)) throw refuse('ONLY THE OWNER AND MANAGERS REMOVE CHANNELS.');
      if (ordered(store, channel.projectId).length === 1) throw refuse('A PROJECT KEEPS AT LEAST ONE CHANNEL.');
      write({ ...store, channels: store.channels.filter((row) => row.id !== id), lines: store.lines.filter((row) => row.channelId !== id) });
    },

    async lines(channelId, before) {
      const store = read();
      channelIn(store, channelId);
      const all = store.lines.filter((row) => row.channelId === channelId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const end = before === undefined ? all.length : Math.max(0, all.findIndex((row) => row.id === before));
      const from = Math.max(0, end - CHAT_LIMITS.page);
      return { lines: all.slice(from, end), more: from > 0 };
    },

    async send(channelId, body, replyTo) {
      const store = read();
      const { channel, held } = channelIn(store, channelId);
      if (!canTalk(held.project, held.role, viewer)) throw refuse('YOU CAN\'T TALK HERE.');
      const clean = cleanLine(body);
      if (!clean.ok) throw refuse(clean.why);
      if (replyTo !== null && !store.lines.some((row) => row.id === replyTo && row.channelId === channelId)) throw refuse('THAT LINE IS GONE.');
      const line: ChatLine = {
        id: createLocalId('line'),
        channelId,
        projectId: channel.projectId,
        authorId: viewer!.id,
        authorName: viewer!.name,
        body: clean.value,
        replyTo,
        createdAt: stamp(store.lines),
        editedAt: null,
      };
      write({ ...store, lines: [...store.lines, line], reads: { ...store.reads, [readKey(channelId)]: line.createdAt } });
      return line;
    },

    async edit(lineId, body) {
      const store = read();
      const line = store.lines.find((row) => row.id === lineId);
      if (line === undefined) throw refuse('THAT LINE IS GONE.');
      open(line.projectId);
      if (!canEditLine(line, viewer)) throw refuse('ONLY ITS WRITER CHANGES A LINE.');
      const clean = cleanLine(body);
      if (!clean.ok) throw refuse(clean.why);
      write({ ...store, lines: store.lines.map((row) => (row.id === lineId ? { ...row, body: clean.value, editedAt: new Date().toISOString() } : row)) });
    },

    async remove(lineId) {
      const store = read();
      const line = store.lines.find((row) => row.id === lineId);
      if (line === undefined) return;
      const held = open(line.projectId);
      if (!canRemoveLine(line, held.role, viewer)) throw refuse();
      write({ ...store, lines: store.lines.filter((row) => row.id !== lineId) });
    },

    async unread(projectId) {
      open(projectId);
      const store = read();
      const counts: Record<string, number> = {};
      for (const channel of ordered(store, projectId)) {
        const seen = store.reads[readKey(channel.id)] ?? '';
        counts[channel.id] = store.lines.filter((row) => row.channelId === channel.id && row.authorId !== viewer!.id && row.createdAt > seen).length;
      }
      return counts;
    },

    async markRead(channelId) {
      const store = read();
      channelIn(store, channelId);
      const newest = store.lines.filter((row) => row.channelId === channelId).reduce((most, row) => (row.createdAt > most ? row.createdAt : most), '');
      if (newest === '' || store.reads[readKey(channelId)] === newest) return;
      write({ ...store, reads: { ...store.reads, [readKey(channelId)]: newest } });
    },

    subscribe(_projectId, onChange) {
      const elsewhere = (event: StorageEvent) => {
        if (event.key === MOCK_CHAT_KEY) onChange();
      };
      window.addEventListener('storage', elsewhere);
      window.addEventListener(CHANGED, onChange);
      return () => {
        window.removeEventListener('storage', elsewhere);
        window.removeEventListener(CHANGED, onChange);
      };
    },
  };
}
