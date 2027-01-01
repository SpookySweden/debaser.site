/*
 * PROGRAMS OF OURS ON THE GAMING PC THAT BELONG TO NO RUNNING JOB (NIGHT SHIFT part 4, 2027-01-01): a job ends itself,
 * but a runner ended from outside takes nothing with it. Every half hour the filler asks the PC to end such programs
 * (`worker-slots.cjs` there, found by job folders only, never by a program's name) and writes down what it ended.
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const SESSIONS = 'I:\\DEBASER\\sessions';

/** One look. Always false: it is due again in half an hour, whatever it found. */
export async function strayRound({ pc, sessions = process.env.FM_SESSIONS_DIR || SESSIONS, now = () => new Date(), say = console.log }) {
  const found = await pc.strays();
  if (!found?.ended?.length) return false;
  const line = `${now().toISOString()} ended on the gaming PC, programs of ours with no running job: ${found.ended.join(', ')}`;
  mkdirSync(join(sessions, 'night'), { recursive: true });
  appendFileSync(join(sessions, 'night', 'pc-strays.log'), `${line}\n`);
  say(`filler: ${line.slice(0, 300)}`);
  return false;
}
