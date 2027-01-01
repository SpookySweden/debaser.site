/**
 * A project's chat in the database (change C: supabase/migrations/20261225200000_project_chat.sql). The database's rules
 * decide who reads and writes; this asks and reports, and checks the words first with `rules.ts`.
 */
import type { RealtimeChannel } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '../supabase/client';
import { CHAT_LIMITS, cleanChannel, cleanLine } from './rules';
import type { ChatChannel, ChatLine, ChatRepository } from './types';

const CHANNEL_COLUMNS = 'id, project, name, line, position';
const LINE_COLUMNS = 'id, channel, project, author_id, author_label, body, reply_to, created_at, edited_at';

type ChannelRow = { id: string; project: string; name: string; line: string; position: number };
type LineRow = {
  id: string;
  channel: string;
  project: string;
  author_id: string | null;
  author_label: string;
  body: string;
  reply_to: string | null;
  created_at: string;
  edited_at: string | null;
};

const toChannel = (row: ChannelRow): ChatChannel => ({ id: row.id, projectId: row.project, name: row.name, line: row.line, position: row.position });
const toLine = (row: LineRow): ChatLine => ({
  id: row.id,
  channelId: row.channel,
  projectId: row.project,
  authorId: row.author_id ?? '',
  authorName: row.author_label,
  body: row.body,
  replyTo: row.reply_to,
  createdAt: row.created_at,
  editedAt: row.edited_at,
});

/** The database's own words where it wrote them for a person; anything else is said plainly. */
function fault(error: { message: string; code?: string }, otherwise: string): Error {
  if (error.code === '23505') return new Error('THERE IS ONE BY THAT NAME ALREADY.');
  return new Error(/^(that |you |only |a project )/.test(error.message) ? `${error.message.toUpperCase()}.` : otherwise);
}

function client() {
  const found = getSupabaseBrowserClient();
  if (found === null) throw new Error('THE DATABASE IS NOT SET UP HERE.');
  return found;
}

/** One live subscription a project, however many parts of the page listen. */
const live = new Map<string, { channel: RealtimeChannel; listeners: Set<() => void> }>();

export function createSupabaseChatRepository(): ChatRepository {
  return {
    async channels(projectId) {
      const { data, error } = await client().from('project_channels').select(CHANNEL_COLUMNS).eq('project', projectId).order('position').limit(CHAT_LIMITS.channelsPerProject);
      if (error !== null) throw fault(error, 'THE CHAT DID NOT LOAD.');
      return (data as ChannelRow[]).map(toChannel);
    },

    async addChannel(projectId, input) {
      const clean = cleanChannel(input);
      if (!clean.ok) throw new Error(clean.why);
      const { data, error } = await client().from('project_channels').insert({ project: projectId, ...clean.value }).select(CHANNEL_COLUMNS).single();
      if (error !== null) throw fault(error, 'THE CHANNEL WAS NOT MADE.');
      return toChannel(data as ChannelRow);
    },

    async updateChannel(id, input) {
      const clean = cleanChannel(input);
      if (!clean.ok) throw new Error(clean.why);
      const { data, error } = await client().from('project_channels').update(clean.value).eq('id', id).select('id');
      if (error !== null) throw fault(error, 'THE CHANNEL WAS NOT KEPT.');
      if ((data ?? []).length === 0) throw new Error('ONLY THE OWNER AND MANAGERS CHANGE CHANNELS.');
    },

    async removeChannel(id) {
      const { data, error } = await client().from('project_channels').delete().eq('id', id).select('id');
      if (error !== null) throw fault(error, 'THE CHANNEL WAS NOT REMOVED.');
      if ((data ?? []).length === 0) throw new Error('ONLY THE OWNER AND MANAGERS REMOVE CHANNELS.');
    },

    async lines(channelId, before) {
      const db = client();
      let older: string | null = null;
      if (before !== undefined) {
        const held = await db.from('project_messages').select('created_at').eq('id', before).maybeSingle();
        if (held.error !== null) throw fault(held.error, 'THE OLDER LINES DID NOT LOAD.');
        older = (held.data as { created_at: string } | null)?.created_at ?? null;
      }
      let query = db.from('project_messages').select(LINE_COLUMNS).eq('channel', channelId);
      if (older !== null) query = query.lt('created_at', older);
      // One more than a page, to know whether there are older ones still.
      const { data, error } = await query.order('created_at', { ascending: false }).limit(CHAT_LIMITS.page + 1);
      if (error !== null) throw fault(error, 'THE CHAT DID NOT LOAD.');
      const rows = data as LineRow[];
      return { lines: rows.slice(0, CHAT_LIMITS.page).reverse().map(toLine), more: rows.length > CHAT_LIMITS.page };
    },

    async send(channelId, body, replyTo) {
      const clean = cleanLine(body);
      if (!clean.ok) throw new Error(clean.why);
      // These three alone: who wrote it, in which project and when are the database's.
      const { data, error } = await client().from('project_messages').insert({ channel: channelId, body: clean.value, reply_to: replyTo }).select(LINE_COLUMNS).single();
      if (error !== null) throw fault(error, 'IT WAS NOT SENT.');
      return toLine(data as LineRow);
    },

    async edit(lineId, body) {
      const clean = cleanLine(body);
      if (!clean.ok) throw new Error(clean.why);
      const { data, error } = await client().from('project_messages').update({ body: clean.value }).eq('id', lineId).select('id');
      if (error !== null) throw fault(error, 'IT WAS NOT KEPT.');
      if ((data ?? []).length === 0) throw new Error('ONLY ITS WRITER CHANGES A LINE.');
    },

    async remove(lineId) {
      const { data, error } = await client().from('project_messages').delete().eq('id', lineId).select('id');
      if (error !== null) throw fault(error, 'IT WAS NOT REMOVED.');
      if ((data ?? []).length === 0) throw new Error('YOU CAN\'T REMOVE THIS.');
    },

    async unread(projectId) {
      const { data, error } = await client().rpc('project_unread', { project: projectId });
      if (error !== null) throw fault(error, 'THE CHAT DID NOT LOAD.');
      return Object.fromEntries((data as { channel: string; lines: number }[]).map((row) => [row.channel, row.lines]));
    },

    async markRead(channelId) {
      // A mark that didn't keep only leaves a NEW count standing.
      await client().rpc('project_mark_read', { target: channelId });
    },

    subscribe(projectId, onChange) {
      const db = client();
      let held = live.get(projectId);
      if (held === undefined) {
        const listeners = new Set<() => void>();
        const tell = () => listeners.forEach((listener) => listener());
        const channel = db
          .channel(`project-lines:${projectId}`)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'project_messages', filter: `project=eq.${projectId}` }, tell)
          // A removal carries only the line's id, so no filter can pick it out.
          .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'project_messages' }, tell)
          // What was said before it could hear (the first seconds of a page, or a dropped connection) is read when it can: on joining,
          // and once the database says it is listening, which comes a moment later.
          .on('system', {}, (told: { extension?: string; status?: string }) => {
            if (told.extension === 'postgres_changes' && told.status === 'ok') tell();
          })
          .subscribe((state) => {
            if (state === 'SUBSCRIBED') tell();
          });
        held = { channel, listeners };
        live.set(projectId, held);
      }
      const entry = held;
      entry.listeners.add(onChange);
      return () => {
        entry.listeners.delete(onChange);
        if (entry.listeners.size > 0 || live.get(projectId) !== entry) return;
        live.delete(projectId);
        void db.removeChannel(entry.channel);
      };
    },
  };
}
