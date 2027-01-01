/**
 * A project's CHAT (SPEC-new-projects.md: "its own discord server style chatroom"): channels, and lines said in them.
 * It is its own storage, not COMMS: a comms group holds 12 people and every page load reads all of its messages.
 */

export type ChatChannel = {
  id: string;
  projectId: string;
  name: string;
  /** One line about what it is for. */
  line: string;
  position: number;
};

export type ChatLine = {
  id: string;
  channelId: string;
  projectId: string;
  authorId: string;
  authorName: string;
  body: string;
  /** The line this one answers, or null. It may have been removed since. */
  replyTo: string | null;
  createdAt: string;
  editedAt: string | null;
};

/** The newest lines, oldest first, and whether there are older ones above them. */
export type ChatPage = { lines: ChatLine[]; more: boolean };

export type ChannelInput = { name: string; line: string };

export interface ChatRepository {
  /** The project's channels, in order. A project always has at least one. */
  channels(projectId: string): Promise<ChatChannel[]>;
  addChannel(projectId: string, input: ChannelInput): Promise<ChatChannel>;
  updateChannel(id: string, input: ChannelInput): Promise<void>;
  /** The channel and its lines. Never the last one. */
  removeChannel(id: string): Promise<void>;
  /** The newest lines of a channel, or those older than the line `before`. */
  lines(channelId: string, before?: string): Promise<ChatPage>;
  send(channelId: string, body: string, replyTo: string | null): Promise<ChatLine>;
  /** The reader's own line only. */
  edit(lineId: string, body: string): Promise<void>;
  /** Its writer, the project's owner and managers, or a moderator. */
  remove(lineId: string): Promise<void>;
  /** How many lines of others are new in each channel since the reader last looked. */
  unread(projectId: string): Promise<Record<string, number>>;
  markRead(channelId: string): Promise<void>;
  /** Told when anything in the project's chat changes, from here or from somebody else. */
  subscribe(projectId: string, onChange: () => void): () => void;
}
