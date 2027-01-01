import type { ProjectViewer } from '../project-space/types';
import { createMockChatRepository } from './mock-chat-repository';
import { createSupabaseChatRepository } from './supabase-chat-repository';
import { CHAT_SOURCE } from './switch';
import type { ChatRepository } from './types';

export function getChatRepository(viewer: ProjectViewer | null): ChatRepository {
  return CHAT_SOURCE === 'supabase' ? createSupabaseChatRepository() : createMockChatRepository(viewer);
}
