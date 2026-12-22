import type { Spot } from './sim/Needs';

// The shapes the lifted rules name but whose own systems stayed in the game (its bag, chat window, armour, dreams,
// orders and dev tools), kept only as far as a character's record or a rule reads them.

export const LAKE_FISH = 'lake_fish';

/** The game's old-rule switches: all off, for good. */
export const dev = { toggles: { oldCrowding: false, oldFoodGrowth: false, oldSplitting: false, oldStashRoom: false } } as const;

export type Activity = 'dream' | 'eat' | 'drink' | 'fish' | 'forage' | 'search' | 'hunt' | 'follow' | 'chat' | 'give' | 'collect' | 'forge' | 'out' | 'fight' | 'flee' | 'stash' | 'home' | 'befriend' | 'leave' | 'anvil' | 'visit' | 'family' | 'avoid' | 'move' | 'trade' | 'plead' | 'steal' | 'band';

/** Why a character left the world (left = too crowded; hungry = left starving, to find food). */
export type GoneCause = 'starved' | 'crowding' | 'old' | 'left' | 'hungry' | 'eaten' | 'swallowed' | 'killed' | 'exploded' | 'hunted' | 'quest' | 'travelled' | 'dev' | 'other';

export interface ItemDef {
  id: string;
  name: string;
  sprite: string;
  description: string;
  food?: boolean;
  heal?: number;
  drink?: boolean;
  gold?: number;
  gift?: boolean;
}

export interface Answer {
  label: string;
  act: () => void;
}

export interface GameEvent {
  day: number;
  time: string;
  text: string;
  who: string[];
}

/** What the rules say aloud: a village keeps its notes and drops the chatter. */
export interface Chat {
  note(text: string, who?: string[], show?: boolean): void;
  characterSay(name: string, text: string): void;
  ask(text: string, answers: Answer[]): void;
  readonly notes: GameEvent[];
}

export interface NpcData {
  name: string;
  says: string[];
  texture: string;
  x: number;
  y: number;
  speed: number;
  wander: number;
  pauseMs: [number, number];
  hostility?: number;
  eatMe?: boolean;
  monster?: boolean;
  portrait?: string;
  beast?: { kind: string }; // (none come over)
}

export interface StageData {
  id: string;
  name: string;
  widthChunks: number;
  npcs: NpcData[];
  neighbours?: { left?: string | null; right?: string | null };
}

export interface WorldData {
  seed: number;
  chunkWidthTiles: number;
  walkArea: { top: number; bottom: number };
}

export type Material = 'cloth' | 'metal';
export type ArmourPiece = { id: string };

export interface DreamRecord {
  user: string;
  request: string;
  at: number;
  took: string[];
  dropped: string[];
  images: number;
  acted: string[];
}

export interface DreamIdea {
  nudge?: boolean;
  user: string;
  request: string;
  ev: number;
  kind: 'do' | 'go';
  act: string;
  place?: string;
  target?: string;
  weight: number;
  from: number;
  until: number;
  to?: { x: number; y: number };
  met?: boolean;
  acted?: boolean;
}

export interface Deference {
  user: string;
  at: number;
  amount: number;
  hue: string;
}

export interface NudgeRecord {
  user: string;
  request: string;
  at: number;
  act: string;
  outcome: string;
}

export interface CreatorOrder {
  order: string;
  target: string | null;
  x: number | null;
  y: number | null;
  started: number;
  phase: 'go' | 'there';
  user: string | null;
}

export interface Standing {
  kind: 'follow' | 'stay' | 'home' | 'come' | 'fight' | 'pick' | 'talk' | 'give' | 'gather' | 'gift';
  target?: string;
  spot?: Spot;
}

