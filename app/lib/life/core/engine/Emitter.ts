// The engine's own event emitter: how the world's systems tell each other that something happened (a character
// added or gone, food picked, a beast beaten, a heart changed), without Phaser (docs/MASTER_PLAN.md step 14: the rules
// must run anywhere, in the page, in plain Node, on a server). It has the shape the code already used of Phaser's
// (eventemitter3): on / once / off / emit, listeners fired in the order they were added, an optional `this` for a
// listener. The listener table is a private field, so the live-state capture (src/dev/LiveState.ts), which walks every
// own field of a system, never sees it: listeners are code, not world state, and a loaded world has its own.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Listener = (...args: any[]) => void;

interface Entry {
  fn: Listener;
  context: unknown;
  once: boolean;
}

export class Emitter {
  #listeners = new Map<string, Entry[]>();

  // Calls `fn` every time `event` is emitted (with `context` as its `this`).
  on(event: string, fn: Listener, context?: unknown): this {
    return this.#add(event, fn, context, false);
  }

  // Calls `fn` the first time `event` is emitted, then forgets it.
  once(event: string, fn: Listener, context?: unknown): this {
    return this.#add(event, fn, context, true);
  }

  // Forgets `fn` for `event` (every listener of `event` with no `fn`; only those with that `context` if one is given).
  off(event: string, fn?: Listener, context?: unknown): this {
    const list = this.#listeners.get(event);
    if (!list) return this;
    const kept = fn ? list.filter((e) => !(e.fn === fn && (context === undefined || e.context === context))) : [];
    if (kept.length) this.#listeners.set(event, kept);
    else this.#listeners.delete(event);
    return this;
  }

  removeAllListeners(event?: string): this {
    if (event === undefined) this.#listeners.clear();
    else this.#listeners.delete(event);
    return this;
  }

  listenerCount(event: string): number {
    return this.#listeners.get(event)?.length ?? 0;
  }

  // Tells every listener of `event`, in the order they were added (a listener added while emitting hears the next
  // one). Returns whether anyone was listening.
  emit(event: string, ...args: unknown[]): boolean {
    const list = this.#listeners.get(event);
    if (!list || !list.length) return false;
    const now = list.slice();
    for (const e of now) {
      if (e.once) this.off(event, e.fn, e.context);
      e.fn.apply(e.context, args);
    }
    return true;
  }

  // (a private method, so a system with an `add` of its own, like Chat or Orders, can extend this)
  #add(event: string, fn: Listener, context: unknown, once: boolean): this {
    const list = this.#listeners.get(event);
    const entry = { fn, context, once };
    if (list) list.push(entry);
    else this.#listeners.set(event, [entry]);
    return this;
  }
}
