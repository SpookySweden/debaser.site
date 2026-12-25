/**
 * METRE in a helper thread: it is told the world and the FIELD pieces, and makes one piece after another, in short steps, so that a message in between is heard. It holds nothing of what it made: a piece
 * hangs on its parents alone. Nothing on the site starts it.
 */
import type { World } from '../planet';
import { makeLand, type Land } from '../grown/pieces';
import type { Deep } from '../grown/deep';
import { metreSteps, parentsReady, type Metre } from './make';

export type ToMetre =
  | { type: 'metre-init'; world: World }
  /** FIELD pieces (whole: they may be handed over); and those that may go. */
  | { type: 'metre-have'; fields: Deep[] }
  | { type: 'metre-forget'; names: number[] }
  | { type: 'metre-make'; id: number; name: number }
  | { type: 'metre-drop'; id: number };
export type FromMetre =
  | { type: 'metre-piece'; id: number; piece: Metre; ms: number }
  /** These FIELD pieces must be there first: ask again when they are. */
  | { type: 'metre-lacks'; id: number; names: number[] }
  | { type: 'metre-failed'; id: number };

/** So long it works between two messages, at the most and but for a step begun (milliseconds). */
const SLICE = 6;
export function makeMetreHelper(post: (msg: FromMetre, transfer: Transferable[]) => void, later: (run: () => void) => void, now: () => number = () => performance.now()): (msg: ToMetre) => void {
  let land: Land | null = null;
  let jobs: { id: number; name: number }[] = [];
  let doing: { id: number; steps: Generator<undefined, Metre>; ms: number } | null = null;
  let going = false;
  const slice = (): void => {
    going = false;
    if (land === null) return;
    if (doing === null) {
      const job = jobs.shift();
      if (job === undefined) return;
      const names = [...parentsReady(land, job.name)];
      if (names.length > 0) {
        post({ type: 'metre-lacks', id: job.id, names }, []);
        go();
        return;
      }
      doing = { id: job.id, steps: metreSteps(land, job.name), ms: 0 };
    }
    const from = now();
    const { id } = doing;
    try {
      let s = doing.steps.next();
      while (s.done !== true && now() - from < SLICE) s = doing.steps.next();
      doing.ms += now() - from;
      if (s.done === true) {
        const piece = s.value;
        const { ms } = doing;
        doing = null;
        post({ type: 'metre-piece', id, piece, ms }, Object.values(piece).filter((v) => ArrayBuffer.isView(v)).map((v) => (v as Float32Array).buffer as ArrayBuffer));
      }
    } catch {
      doing = null;
      post({ type: 'metre-failed', id }, []);
    }
    go();
  };
  const go = (): void => {
    if (going || (doing === null && jobs.length === 0)) return;
    going = true;
    later(slice);
  };
  return (msg) => {
    if (msg.type === 'metre-init') {
      land = makeLand(msg.world);
      land.deep = new Map();
      jobs = [];
      doing = null;
    } else if (msg.type === 'metre-have') for (const p of msg.fields) land?.deep?.set(p.name, p);
    else if (msg.type === 'metre-forget') for (const n of msg.names) land?.deep?.delete(n);
    else if (msg.type === 'metre-drop') {
      jobs = jobs.filter((j) => j.id !== msg.id);
      if (doing?.id === msg.id) doing = null;
    } else {
      jobs.push({ id: msg.id, name: msg.name });
      go();
    }
  };
}
