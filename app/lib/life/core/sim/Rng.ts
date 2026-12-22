// Random numbers that come from a seed, with a state that can be saved and put back, so the same seed (and the same
// saved state) always gives the same rolls. The minds (Brain.ts) roll with one of these, never Math.random: a
// world can be run again exactly from a save (docs/MASTER_PLAN.md: "no Math.random inside simulation code").
// sfc32, started from the seed by splitmix32 (the same generator the year simulator seeds Math.random with).
export class Rng {
  private s: [number, number, number, number];

  constructor(seed: number) {
    this.s = Rng.start(seed);
  }

  // A number from 0 (included) to 1 (not included).
  next(): number {
    let [a, b, c, d] = this.s;
    a >>>= 0;
    b >>>= 0;
    c >>>= 0;
    d >>>= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    this.s = [a, b, c, d];
    return (t >>> 0) / 4294967296;
  }

  // A whole number from 0 to n - 1.
  int(n: number): number {
    return Math.floor(this.next() * n);
  }

  // Where it has got to (to save), and putting that back.
  get state(): number[] {
    return [...this.s];
  }

  set state(s: number[]) {
    if (s.length === 4 && s.every((n) => Number.isFinite(n))) this.s = [s[0] | 0, s[1] | 0, s[2] | 0, s[3] | 0];
  }

  private static start(seed: number): [number, number, number, number] {
    let x = seed >>> 0;
    const split = () => {
      x = (x + 0x9e3779b9) | 0;
      let z = x;
      z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
      z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
      return (z ^ (z >>> 16)) | 0;
    };
    return [split(), split(), split(), split()];
  }
}

// A number from a text (FNV-1a): a seed for each stage, worked out from its name.
export function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}
