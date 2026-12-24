// What the drawing side reads off a character record once a frame (src/view/SpriteView.ts): where it stands (its
// feet), which way it faces, its picture, how it holds itself and whether it's jumping. The rules write these; the
// sprite only draws them (docs/MASTER_PLAN.md step 15: characters are data).
export type Pose = 'stand' | 'walk' | 'sleep';

export interface Drawn {
  x: number;
  y: number;
  flipX: boolean;
  readonly texture: string;
  readonly pose: Pose;
  readonly hopping: boolean;
}

// What a character record needs to know about its art, without a scene: how many pixels its picture is drawn with
// (its heart), how wide its frame is (so it stays inside the stage), and whether its sheet has a lying-down
// animation (so it lies down to sleep). The scene implements it (MainScene.looks).
export interface Looks {
  pixels(texture: string): number;
  frameWidth(texture: string): number;
  canLie(texture: string): boolean;
  drawn(texture: string): ReadonlySet<string>; // its drawn pixels in frame 0, as "x,y" (art.ts drawnPixels)
  bounds(texture: string): { x: number; y: number; w: number; h: number }; // the box round them (art.ts artBounds)
}

// (A whole number from min to max, and a number kept between two: src/sim/maths.ts, Phaser's formulas.)
export { between, clamp } from '../sim/maths';
