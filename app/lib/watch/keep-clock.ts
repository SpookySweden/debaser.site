import type { WatchRepository } from './repository';
import { hostPosition } from './rules';
import type { WatchRoom } from './types';

/**
 * Any write to a room's row stamps it anew, and the room's clock runs from that stamp (the database's
 * `watch_rooms_guard`). The settings cog's save and GUESTS CAN TALK walk the saved place forward in the database; GO LIVE,
 * WHO CAN JOIN and CHAT ON DISCUSSION don't, so the host writes what the clock reads first, or what is on goes back to
 * where the room last heard of it (R1130-11, R1130-25). The host's alone: only the host may write the clock.
 */
export async function writeClockFirst(repository: Pick<WatchRepository, 'writePlayback'>, room: WatchRoom): Promise<void> {
  if (room.endedAt !== null || room.currentEntryId === null || !room.isPlaying) return;
  await repository.writePlayback(room.id, { currentEntryId: room.currentEntryId, positionSeconds: hostPosition(room, Date.now()), isPlaying: true });
}
