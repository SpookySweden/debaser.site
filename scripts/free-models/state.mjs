/*
 * FREE MODELS (SPEC-free-models.md): where the switchboard keeps its things on SERVER, outside the repo.
 * The ledger is one line per call (never the words sent or answered); limits.json says which provider to skip and until when.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Luke's Anthropic API credit: $200 a month, and what is left of a month's does not roll over. January's is there
 * since 1 Jan 2027, unspent; its end is reckoned from the last one's (30 Dec), not read anywhere. Only calls from `from` on
 * count against it. A new month's credit: change `from` and `expires`. A warning line past `warnAt`.
 */
export const CLAUDE_CREDIT = { usd: 200, from: '2026-12-31', warnAt: 180, expires: 'about 30 Jan 2027' };

/** The ledger's lines that this month's credit paid for. */
export const onThisCredit = (lines) => lines.filter((line) => Number(line.usd) > 0 && String(line.at) >= CLAUDE_CREDIT.from);

/** Cents for real money, four places for the fractions of a cent a single call costs. */
export const dollars = (n) => `$${n > 0 && n < 0.1 ? n.toFixed(4) : n.toFixed(2)}`;

/**
 * The credit's lines for `npm run ask -- ledger`: dollars spent today (UTC) and of this credit, from the `usd` each Claude call
 * wrote (the token counts times the price list in providers.mjs), and a WARNING line once more than `warnAt` is spent.
 */
export function claudeSpendLines(lines, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  let today = 0;
  let total = 0;
  let calls = 0;
  for (const line of onThisCredit(lines)) {
    const usd = Number(line.usd);
    calls += 1;
    total += usd;
    if (String(line.at).startsWith(day)) today += usd;
  }
  const out = [`  Claude credit: ${dollars(today)} today (UTC), ${dollars(total)} in all (${calls} calls), of $${CLAUDE_CREDIT.usd.toFixed(2)}; it ends ${CLAUDE_CREDIT.expires}`];
  if (total > CLAUDE_CREDIT.warnAt) out.push(`  WARNING: more than $${CLAUDE_CREDIT.warnAt} of the credit is spent: ${dollars(Math.max(0, CLAUDE_CREDIT.usd - total))} left. Tell the coordinator.`);
  return out;
}

export function defaultStateDir() {
  if (process.env.FM_HOME) return process.env.FM_HOME;
  if (existsSync('I:\\DEBASER')) return 'I:\\DEBASER\\free-models';
  if (existsSync('G:\\DEBASER-HOST')) return 'G:\\DEBASER-HOST\\logs\\free-models';
  return join(tmpdir(), 'debaser-free-models');
}

export function makeState(dir = defaultStateDir()) {
  mkdirSync(dir, { recursive: true });
  const ledgerFile = join(dir, 'ledger.jsonl');
  const limitsFile = join(dir, 'limits.json');

  const readLimits = () => {
    try {
      return JSON.parse(readFileSync(limitsFile, 'utf8'));
    } catch {
      return {};
    }
  };

  return {
    dir,
    ledgerFile,
    record(entry) {
      try {
        appendFileSync(ledgerFile, `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`);
      } catch {
        // A full disk or a pulled drive must not lose the answer.
      }
    },
    ledger() {
      try {
        return readFileSync(ledgerFile, 'utf8')
          .split('\n')
          .filter(Boolean)
          .map((line) => {
            try {
              return JSON.parse(line);
            } catch {
              return null;
            }
          })
          .filter(Boolean);
      } catch {
        return [];
      }
    },
    /** `{ until, why }` while the provider is to be skipped, else null. */
    blocked(name, now = Date.now()) {
      const limit = readLimits()[name];
      return limit && limit.until > now ? limit : null;
    },
    block(name, seconds, why) {
      const limits = readLimits();
      limits[name] = { until: Date.now() + Math.max(1, seconds) * 1000, why };
      try {
        writeFileSync(limitsFile, JSON.stringify(limits, null, 2));
      } catch {
        // Not worth failing a call over.
      }
    },
  };
}
