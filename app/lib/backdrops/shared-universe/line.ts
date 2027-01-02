/** ONE SHARED UNIVERSE: a page's end of the line (`app/api/omega/shared`). It hears the list, puts this computer's clock right by SERVER's, and sends what was done here. In the browser only. */
import type { Why } from '../starfieldplus/shared-pace';
import { ROOM, isId, type Ask, type Hole, type News } from './deeds';

const WHERE = '/api/omega/shared';
/** At work, it is said again this often (ms); not heard for so long, SERVER is taken as away. */
const [AGAIN, AWAY] = [10_000, 40_000];

export type Line = { send: (out: { holes: readonly Hole[]; work?: Why }) => void; words: () => string; close: () => void };
/** `hear`: the news and how far SERVER's clock is ahead of this one's (ms); null: SERVER is not heard any more. `no`: a hole that was not taken. */
export function openLine(hear: (news: News | null, off: number) => void, no: (id: string) => void, changed: () => void): Line {
  let [off, last, heardAt, away, closed]: [number | null, News | null, number, boolean, boolean] = [null, null, Date.now(), false, false];
  let [work, note, noteTill]: [Why, string, number] = ['', '', 0];
  const pass = (): void => {
    if (closed || off === null || last === null) return;
    hear(last, off);
    changed();
  };
  /** SERVER's hour: asked three times, by the quickest answer. */
  const hour = async (): Promise<void> => {
    let best = Infinity, found: number | null = null;
    for (let n = 0; n < 3; n += 1) {
      const from = performance.now(), said = await fetch(`${WHERE}?hour=1`, { cache: 'no-store' }).then((r) => (r.ok ? (r.json() as Promise<{ now?: unknown }>) : null)).catch(() => null), took = performance.now() - from;
      if (typeof said?.now === 'number' && took < best) [best, found] = [took, said.now + took / 2 - Date.now()];
    }
    // (A hair's breadth is left as it is: a clock put right is a small leap.)
    if (found !== null && (off === null || Math.abs(found - off) > 250)) off = found;
    else off ??= 0;
  };
  const say = (ask: Ask): Promise<{ ok?: boolean; why?: string; wait?: number } | null> =>
    fetch(WHERE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ask), keepalive: true }).then((r) => r.json() as Promise<{ ok?: boolean }>).catch(() => null);
  const source = new EventSource(WHERE);
  source.onmessage = (event: MessageEvent<string>) => {
    const news = JSON.parse(event.data) as News;
    // (Lines that came before the clock was known are not lost: they are joined to what waits.)
    last = last !== null && !news.whole && off === null ? { ...news, whole: last.whole, turns: [...last.turns, ...news.turns] } : news;
    [heardAt, away] = [Date.now(), false];
    pass();
  };
  void hour().then(pass);
  const beat = setInterval(() => {
    if (work !== '') void say({ work });
    if (source.readyState === EventSource.OPEN) heardAt = Date.now();
    else if (!away && Date.now() - heardAt > AWAY) {
      away = true;
      hear(null, off ?? 0);
      changed();
    }
    // (Shut for good by an answer that was no stream: knocked at again by a page opened anew.)
  }, AGAIN);
  const again = setInterval(() => void hour(), 600_000);
  const refusal = (why: string, wait: number): string => (why === 'full' ? `THE WEB HOLDS ${ROOM.all} DROPPED HOLES, NOT MORE · ROOM IN ${wait} S` : why === 'yours' ? `${ROOM.one} OF YOUR HOLES STAND ALREADY · ROOM IN ${wait} S` : why === 'soon' ? `ONE HOLE AT A TIME · WAIT ${wait} S` : 'THAT HOLE WAS NOT TAKEN');
  return {
    send: (out) => {
      if (out.work !== undefined) {
        void say({ work: out.work });
        // (Something done is done once; being somewhere is said again.)
        work = out.work === 'deed' ? work : out.work;
      }
      for (const hole of out.holes) if (isId(hole.id)) void say({ hole: { id: hole.id, x: hole.x, y: hole.y } }).then((said) => {
        if (said?.ok === true) return;
        no(hole.id);
        [note, noteTill] = [said === null ? 'SERVER DID NOT ANSWER: THE HOLE IS GONE' : refusal(said.why ?? '', said.wait ?? 0), Date.now() + 8000];
        changed();
      });
    },
    words: () => {
      if (note !== '' && Date.now() < noteTill) return note;
      if (last === null || off === null) return 'ONE SHARED UNIVERSE · ASKING SERVER';
      if (away) return 'ON ITS OWN: SERVER DOES NOT ANSWER, NOBODY ELSE IS SEEN';
      const holes = last.holes.length;
      return `ONE SHARED UNIVERSE · ${last.here} ${last.here === 1 ? 'PAGE' : 'PAGES'} OPEN · ${holes === 0 ? 'PRESS IN THE VOID TO DROP A BLACK HOLE, SEEN BY ALL' : `${holes} ${holes === 1 ? 'HOLE' : 'HOLES'} DROPPED`}`;
    },
    close: () => {
      closed = true;
      source.close();
      clearInterval(beat);
      clearInterval(again);
      if (work !== '') void say({ work: '' });
    },
  };
}
