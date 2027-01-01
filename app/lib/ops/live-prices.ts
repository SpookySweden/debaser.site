/**
 * What an answer cost, for working out who took what share of Claude (LIVE on /admin/ops). Anthropic's published list
 * prices per million tokens, as read on 1 January 2027 (platform.claude.com/docs/en/about-claude/pricing), in this order:
 * new input, written to the cache for 5 minutes, written to the cache for an hour, read from the cache, output. Only
 * ratios matter (the page says "about" and never a total), so a price that changes moves the shares a little and no more.
 * Pure: a browser may import it.
 */

export type Tokens = { input: number; write5: number; write1h: number; read: number; output: number };
type Price = readonly [input: number, write5: number, write1h: number, read: number, output: number];

const PRICES: readonly [RegExp, Price][] = [
  [/fable-5-2/, [8, 10, 16, 0.2, 40]],
  [/fable-5-1/, [10, 12.5, 20, 0.25, 50]],
  [/fable-5(?!-)/, [10, 12.5, 20, 1, 50]],
  [/fable/, [8, 10, 16, 0.2, 40]],
  [/opus-5-[56]/, [4, 5, 8, 0.2, 20]],
  [/opus-5(?!-)|opus-4-[5-8]/, [5, 6.25, 10, 0.5, 25]],
  [/opus-4-1|opus-4(?!-)/, [15, 18.75, 30, 1.5, 75]],
  [/opus/, [4, 5, 8, 0.2, 20]],
  [/sonnet-5-[56]/, [2, 2.5, 4, 0.1, 10]],
  [/sonnet-5(?!-)/, [2, 2.5, 4, 0.2, 10]],
  [/sonnet-4/, [3, 3.75, 6, 0.3, 15]],
  [/sonnet/, [2, 2.5, 4, 0.1, 10]],
];

/** Haiku 5.5 costs five times as much once a question is over 100,000 tokens long. */
const HAIKU_SHORT: Price = [0.1, 0.125, 0.2, 0.01, 0.5];
const HAIKU_LONG: Price = [0.5, 0.625, 1, 0.05, 2.5];

function priceOf(model: string, tokens: Tokens): Price | null {
  if (/haiku-4-5/.test(model)) return [1, 1.25, 2, 0.1, 5];
  if (/haiku/.test(model)) return tokens.input + tokens.write5 + tokens.write1h + tokens.read > 100_000 ? HAIKU_LONG : HAIKU_SHORT;
  return PRICES.find(([name]) => name.test(model))?.[1] ?? null;
}

/** The three things an answer spends on: reading the same chat again, reading something new, writing. Null: no price. */
export type Spend = { again: number; fresh: number; wrote: number };

export function spendOf(model: string, tokens: Tokens): Spend | null {
  const price = priceOf(model, tokens);
  if (price === null) return null;
  const [input, write5, write1h, read, output] = price;
  return {
    again: (tokens.read * read) / 1_000_000,
    fresh: (tokens.input * input + tokens.write5 * write5 + tokens.write1h * write1h) / 1_000_000,
    wrote: (tokens.output * output) / 1_000_000,
  };
}

/** The family a model's name belongs to, as the page says it. */
export function familyOf(model: string): 'Opus' | 'Sonnet' | 'Haiku' | 'Fable' | 'Other' {
  if (/opus/.test(model)) return 'Opus';
  if (/sonnet/.test(model)) return 'Sonnet';
  if (/haiku/.test(model)) return 'Haiku';
  if (/fable/.test(model)) return 'Fable';
  return 'Other';
}
