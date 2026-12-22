import type { ItemDef } from '../shapes';

// Where a character keeps spare food (and eats from first): the player's bag, or another character's pouch.
export interface FoodBag {
  takeFood(): ItemDef | null;
  add(id: string): boolean;
}

// Another character's small pouch of spare food: up to `size` items. It can give food away (trading).
export class Pouch implements FoodBag {
  readonly items: ItemDef[] = [];

  constructor(
    private byId: Map<string, ItemDef>,
    private size: number,
  ) {}

  get hasFood(): boolean {
    return this.items.length > 0;
  }

  // No room for more.
  get full(): boolean {
    return this.items.length >= this.size;
  }

  takeFood(): ItemDef | null {
    return this.items.shift() ?? null;
  }

  // Takes out one of a particular item (for bartering), if it has one.
  take(id: string): ItemDef | null {
    const i = this.items.findIndex((item) => item.id === id);
    return i < 0 ? null : this.items.splice(i, 1)[0];
  }

  has(id: string): boolean {
    return this.items.some((item) => item.id === id);
  }

  add(id: string): boolean {
    const item = this.byId.get(id);
    if (!item || this.items.length >= this.size) return false;
    this.items.push(item);
    return true;
  }
}
