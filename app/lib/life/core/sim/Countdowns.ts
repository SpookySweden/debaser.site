// Saved countdowns: what a system is waiting to do, as plain data, stepped by the world's own steps.
//
// A one-off Phaser timer (`scene.time.delayedCall`) can't be saved: what it would do is a function, not data, so a
// world saved while one is waiting loses it on loading and carries on differently (docs/MASTER_PLAN.md step 10).
// Here a system keeps a list of {kind, left, arg} instead, and decides in its own `fire(kind, arg)` what each kind
// does. The list is ordinary data, so the engine's live state (src/dev/LiveState.ts) captures it and lays it back,
// and a loaded world is in the middle of exactly the same waits. `update(delta)` is called once a world step (from
// World.step, through the system's own update), with `delta` ms of world time.

export interface Due<K extends string = string> {
  kind: K;
  left: number; // ms of world time still to wait
  arg?: unknown; // plain data the kind needs (a number, a string): never an object the save can't see
}

export class Countdowns<K extends string = string> {
  list: Due<K>[] = [];

  // Waits `ms` of world time, then fires `kind` (with `arg`). Several of the same kind may wait at once.
  after(ms: number, kind: K, arg?: unknown): void {
    this.list.push(arg === undefined ? { kind, left: ms } : { kind, left: ms, arg });
  }

  // Forgets every wait of that kind (like cancelling a timer).
  cancel(kind: K): void {
    this.list = this.list.filter((d) => d.kind !== kind);
  }

  // Is one of that kind waiting?
  waiting(kind: K): boolean {
    return this.list.some((d) => d.kind === kind);
  }

  // One step of the world: every wait comes `delta` closer, and those that are due fire, in the order they were
  // added (like Phaser's timers: those due in the same step go off in list order). A wait added while firing starts
  // counting from the next step.
  update(delta: number, fire: (kind: K, arg: unknown) => void): void {
    if (!this.list.length) return;
    for (const d of this.list) d.left -= delta;
    const due = this.list.filter((d) => d.left <= 0);
    if (!due.length) return;
    this.list = this.list.filter((d) => d.left > 0);
    for (const d of due) fire(d.kind, d.arg);
  }
}
