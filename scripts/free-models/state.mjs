/*
 * FREE MODELS (SPEC-free-models.md): where the switchboard keeps its things on SERVER, outside the repo.
 * The ledger is one line per call (never the words sent or answered); limits.json says which provider to skip and until when.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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
