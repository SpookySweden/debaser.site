import type { Emitter } from './engine/Emitter';
import type { GoneCause, NpcData, StageData, WorldData } from './shapes';
import type { Spot } from './sim/Needs';
import type { Npc } from './world/Npc';
import type { Site } from './world/Sites';

// The ground the rules stand on, in place of the game's scene: who is here, where food grows, and how someone comes or
// goes. OMEGA's own terrain can stand here later; `village.ts` makes the first one.
export interface Stage {
  readonly others: readonly Npc[]; // those in full detail
  readonly everyone: readonly Npc[];
  readonly worldEvents: Emitter;
  readonly worldData: WorldData;
  readonly currentStage: StageData;
  readonly stageWidth: number;
  readonly walkArea: { top: number; bottom: number };
  readonly chunkPx: number;
  readonly foodSpots: readonly Spot[];
  readonly sites: readonly Site[];
  readonly embodied: boolean; // a user's body stands in the world (never here)
  readonly playerPos: { x: number; y: number };
  hasFood(spot: Spot): boolean;
  setFood(spot: Spot, food: boolean): void;
  nearestFood(from: { x: number; y: number }, area?: { x: number; y: number; radius: number }, counts?: (spot: Spot) => boolean): Spot | null;
  onField(x: number, y: number): boolean;
  staying(from: { x: number; y: number }, x: number, y: number, margin: number): { x: number; y: number };
  noteStanding(npc: Npc): void;
  stageAt(x: number, y: number): { id: string; name: string };
  addNpc(data: NpcData, id?: string): Npc;
  removeNpc(npc: Npc, left?: boolean, cause?: GoneCause): void;
}
