import { readStars, readTile, type StarTile, type Tile } from './cloth-file';

/**
 * THE APPROACH, the post: fetches and unpacks tiles on a helper of its own, so that the drawing never waits for them. It always
 * works from the newest list: what is no longer wanted is not begun.
 */
export type PostAsked = { kind: 'from'; base: string } | { kind: 'want'; names: string[] };
export type PostSent = { name: string; tile?: Tile; stars?: StarTile; failed?: boolean };

/** So many at once. */
const AT_ONCE = 10;

export class ClothPost {
  private list: string[] = [];
  private readonly going = new Set<string>();
  /** A tile that did not come is asked for again after a while. */
  private readonly resting = new Map<string, number>();

  constructor(private readonly base: string, private readonly send: (sent: PostSent) => void, private readonly fetcher: (url: string) => Promise<Response> = (url) => fetch(url)) {}

  want(names: string[]): void { this.list = names; this.more(); }

  private more(): void {
    while (this.going.size < AT_ONCE && this.list.length > 0) {
      const name = this.list.shift() as string;
      if (this.going.has(name) || (this.resting.get(name) ?? 0) > Date.now()) continue;
      this.going.add(name);
      void this.one(name);
    }
  }

  private async one(name: string): Promise<void> {
    try {
      const answer = await this.fetcher(`${this.base}/${name}.bin`);
      if (!answer.ok) throw new Error(String(answer.status));
      const bytes = new Uint8Array(await answer.arrayBuffer());
      if (name.includes('stars')) this.send({ name, stars: await readStars(bytes) });
      else this.send({ name, tile: await readTile(bytes) });
    } catch {
      this.resting.set(name, Date.now() + 4000);
      this.send({ name, failed: true });
    }
    this.going.delete(name);
    this.more();
  }
}
