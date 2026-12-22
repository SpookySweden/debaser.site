// Checks the tutorial's rules (src/sim/Tutorial.ts, public/data/tutorial.json): (Temp/check-life-core.cjs). Each lesson once per
// user, only after its trigger and caused by it, only to the user it's for, never with a figure in its words, and it
// clears when the user acts.
import { readFileSync } from 'node:fs';
import { factMatches, Tutorial, type TutorialData } from '../core/sim/Tutorial';

type F = { id: string; tick: number; type: string; actor: string | null; target: string | null; place: null; users: string[]; details: Record<string, unknown>; caused_by: string | null };
let fails = 0;
const ok = (good: boolean, what: string) => {
  if (!good) {
    fails++;
    console.error(`FAIL: ${what}`);
  }
};

const data = JSON.parse(readFileSync('app/lib/life/data/tutorial.json', 'utf8')) as TutorialData;
const ids = data.lessons.map((l) => l.id);
ok(new Set(ids).size === ids.length && data.lessons.every((l) => l.id && l.when && l.title && l.text), 'every lesson has its own id, a when, a title and its text');
// The owner: the shape of play, not today's numbers (no figure that would go stale when the rules are tuned).
for (const l of data.lessons) ok(!/\d/.test(l.text + l.title), `lesson ${l.id} has no figures in its words`);

// A stand-in for the chronicle: facts in order, each told to the tutorial as it's made.
const facts: F[] = [];
let tick = 0;
const causes = {
  event(type: string, actor: string, reason: string, more: { causedBy?: number | null; target?: string; detail?: Record<string, unknown>; users?: string[] } = {}): number {
    const id = facts.length;
    const f: F = { id: `t-e${id}`, tick, type, actor, target: more.target ?? null, place: null, users: more.users ?? [], details: { reason, ...(more.detail ?? {}) }, caused_by: more.causedBy == null ? null : `t-e${more.causedBy}` };
    facts.push(f);
    tut.noticed(id, f as never);
    return id;
  },
};
const tut = new Tutorial(data, causes as never, { nameOf: (id) => (id === 'p1' ? 'WANDERER' : null) });
const intent = (user: string, kind: string, accepted = true, reason = accepted ? 'ok' : 'refused: no') => causes.event('intent', user, accepted ? 'ACCEPTED' : 'REFUSED', { detail: { kind, accepted, reason }, users: [user] });

tick = 10;
intent('u1', 'watch');
tick = 20;
intent('u1', 'watch'); // (again: no second lesson)
intent('u2', 'passive'); // (u2 already knows: it set its colour before it watched)
intent('u2', 'watch');
intent('u1', 'dream', false, 'refused: not enough ink: it lacks red');
tick = 30;
intent('u1', 'dream');
causes.event('dream-acted', 'p1', 'TALK', { users: ['u1'], causedBy: facts.length - 1 });
causes.event('gone', 'p2', 'STARVED', {}); // (no user: nobody is taught)

const lessons = facts.filter((f) => f.type === 'lesson');
const of = (u: string) => lessons.filter((f) => f.users.includes(u)).map((f) => f.details.lesson);
ok(of('u1').join() === 'passive,noInk,dream,acted', `u1 was taught passive, noInk, dream, acted in that order: ${of('u1').join()}`);
ok(of('u2').length === 0, `u2, who had set its colour, was taught nothing: ${of('u2').join()}`);
for (const f of lessons) {
  const i = facts.indexOf(f);
  const cause = facts.find((c) => c.id === f.caused_by);
  const def = data.lessons.find((l) => l.id === f.details.lesson);
  ok(!!cause && facts.indexOf(cause) < i && !!def && factMatches(cause as never, def.when), `${f.id} comes after its cause and its cause is what its lesson names`);
  ok(f.users.length === 1 && (cause?.type !== 'intent' || cause.actor === f.users[0]), `${f.id} is for one user, never another user's wish`);
}
ok(String(lessons.find((f) => f.details.lesson === 'acted')?.details.text).startsWith('WANDERER '), 'the acted lesson names the character');

// Clearing: open until the user acts; a camera move doesn't clear it; the one a lesson names does.
ok(tut.current('u1')?.lesson.id === 'acted', `u1's newest open lesson is acted: ${tut.current('u1')?.lesson.id}`);
intent('u1', 'watch');
ok(tut.current('u1') !== null, 'a camera move leaves it open');
intent('u1', 'nudge');
ok(tut.open.u1?.map((o) => o.id).join() === 'passive,nudge', `a nudge clears all but the passive lesson (it waits for a colour), and shows its own: ${tut.open.u1?.map((o) => o.id).join()}`);
intent('u1', 'passive');
ok(tut.current('u1') === null, 'setting a colour clears them');
ok(facts.filter((x) => x.type === 'lesson' && x.details.lesson === 'nudge').length === 1, 'the nudge lesson once');
intent('u1', 'nudge');
ok(lessons.length + 1 === facts.filter((x) => x.type === 'lesson').length && tut.current('u1') === null, 'a second nudge teaches nothing new');

// Glob, regex and object forms of "when", as the contract has them.
const f = facts.find((x) => x.type === 'intent' && x.details.kind === 'dream')!;
ok(factMatches(f as never, 'intent') && factMatches(f as never, 'intent:dream') && factMatches(f as never, 'intent:*') && factMatches(f as never, '/^intent:d/') && factMatches(f as never, { type: 'intent', kind: 'dream' }) && !factMatches(f as never, 'intent:nudge'), 'the forms of when');

if (fails) {
  console.error(`check-tutorial: ${fails} failed`);
  process.exit(1);
}
console.log('check-tutorial: ok');
