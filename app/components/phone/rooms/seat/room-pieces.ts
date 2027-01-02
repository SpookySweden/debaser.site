import type { ReactNode, RefObject } from 'react';
import type { MediaItem } from '../../../../lib/media/types';
import type { Playable, QualityControl, SubtitleControl } from '../../../../lib/watch/playable';
import type { ScreenView } from '../../../../lib/watch/canvas';
import type { LanguageTag } from '../../../../lib/web/language';
import type { WatchMember, WatchQueueEntry, WatchRoomRead } from '../../../../lib/watch/types';

/** A switch: how it stands, and the way to turn it. */
type Switch = { on: boolean; set: (on: boolean) => void };

/**
 * What a room hands to another arrangement of itself (WatchRoom.tsx, `Seat`). The room keeps doing everything it does: the player, its
 * keeping in step, who may do what. The arrangement only says where each thing stands. `null` is always "not here, or not yours".
 */
export type RoomPieces = {
  read: WatchRoomRead;
  live: boolean;
  /** Nothing is on. */
  blank: boolean;
  /** One's own to run: the account hosts it. */
  mine: boolean;
  /** A signed-out visitor's own room, kept in this browser: nobody to talk to. */
  visitorRoom: boolean;
  entry: WatchQueueEntry | undefined;
  item: MediaItem | undefined;
  videoRef: RefObject<Playable | null>;
  /** Goes on the box that FULL fills: `picture` and, while it is full, `fullBar` inside it. */
  stageRef: RefObject<HTMLDivElement | null>;
  /** The player and whatever lies over it. One place in the page, always: moved by the style sheet alone, or it starts again. */
  picture: ReactNode;
  fullBar: ReactNode;
  notes: ReactNode;
  windows: ReactNode;
  endings: ReactNode;
  title: string | null;
  titleOf: (row: WatchQueueEntry) => string;
  /** `has`: this player says where it is and can be held. `held`: a still picture, until NEXT. */
  time: { has: boolean; now: number; of: number; paused: boolean; live: boolean; held: boolean };
  steers: boolean;
  /** May put the next thing on, and go back. */
  moves: boolean;
  /** The browser wants a press first: the room's own key lies over the picture. */
  needsPress: boolean;
  onToggle: () => void;
  onSeek: (seconds: number) => void;
  onNext: (() => void) | null;
  onStart: (row: WatchQueueEntry) => void;
  onPlayForAll: (() => void) | null;
  onFull: () => void;
  sound: { quiet: boolean; set: (quiet: boolean) => void } | null;
  waiting: readonly WatchQueueEntry[];
  members: readonly WatchMember[];
  hostName: string;
  openQueue: () => void;
  openSettings: (() => void) | null;
  askLive: (() => void) | null;
  openDevices: (() => void) | null;
  /** Why this phone may not steer: it follows another of one's own devices. */
  devicesHold: string | null;
  subtitles: { source: SubtitleControl | null; play: string | null; seriesId: string | null; burnedIn: LanguageTag | null; inPlayer: boolean };
  quality: QualityControl | null;
  loop: Switch | null;
  playOn: Switch | null;
  screen: ScreenView;
  /** Keys that draw themselves, as the desktop's room has them; most of them nothing, for most people. */
  keys: { end: ReactNode; server: ReactNode; screen: ReactNode; seen: ReactNode };
  /** A player the room can't keep in step: a friend's server's, which the host starts for everybody, or another site's. */
  outOfStep: 'server' | 'site' | null;
  /** UP NEXT's picks, when the queue has run out. */
  picks: ReactNode;
};

/** The same without the two boxes: what the seat's own parts are handed. */
export type RoomWords = Omit<RoomPieces, 'videoRef' | 'stageRef'>;
