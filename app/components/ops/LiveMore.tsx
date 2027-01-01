'use client';

import { longWords, minutesSince, type LiveData } from '../../lib/ops/live-format';
import type { LiveDone, Machine } from '../../lib/ops/live-more';
import { whenWords } from '../../lib/ops/ops-format';
import { explain } from '../../lib/ui/explain';
import { KEY_FOCUS } from '../../lib/ui/controls';
import { Part, Plain } from './parts';

/* ---------------------------------------------------------------- done */

function Entries({ title, entries, nowMs }: { title: string; entries: LiveDone[]; nowMs: number }) {
  if (entries.length === 0) return null;
  return (
    <div>
      <h3 className="px-3 pt-4 text-headline text-ink">{title}</h3>
      <ul>
        {entries.map((entry, at) => {
          const age = minutesSince(entry.at, nowMs);
          return (
            <li key={`${entry.at}-${at}`} className="rule-pixel space-y-1 p-3" data-done>
              <p className="break-words text-display text-ink">{entry.text}</p>
              {age === null ? null : <p className="text-heading text-accent-ink">{longWords(age)} ago</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Done({ live, nowMs }: { live: LiveData; nowMs: number }) {
  const { day, week, lists } = live.done;
  return (
    <Part title="DONE">
      {live.notes === null ? <Plain>Can&apos;t tell right now.</Plain> : day.length + week.length === 0 ? <Plain>Nothing written down as done in the last 7 days.</Plain> : null}
      <Entries title="Last 24 hours" entries={day} nowMs={nowMs} />
      <Entries title="Earlier this week" entries={week} nowMs={nowMs} />
      {lists.length === 0 ? null : (
        <div className="px-3 pt-3">
          <p className="text-heading text-ink">The change list, day by day:</p>
          {lists.map((list) => (
            <details key={list.date} className="py-2">
              <summary {...explain('Shows or hides what changed on the site that day.', 'Written down after each update, by a free model.')} className={`w-fit cursor-pointer text-display text-accent-ink ${KEY_FOCUS}`}>
                [ {whenWords(list.date)}: {list.lines.length} ]
              </summary>
              <ul className="fold-body">
                {list.lines.map((line, at) => (
                  <li key={at} className="rule-pixel break-words p-2 text-heading text-ink">
                    {line}
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      )}
    </Part>
  );
}

/* ---------------------------------------------------------------- machines */

function Box({ machine }: { machine: Machine }) {
  const part = machine.busy === null || machine.of === null || machine.of <= 0 ? null : Math.min(100, (100 * machine.busy) / machine.of);
  return (
    <li className="rule-pixel space-y-2 p-3" data-machine={machine.key}>
      <p className="flex flex-wrap items-baseline justify-between gap-3">
        <span className="text-headline text-ink">{machine.name}</span>
        <span className="text-headline text-accent-ink" data-word>
          {machine.word}
        </span>
      </p>
      {part === null ? null : (
        <div role="img" aria-label={`Tests ran for ${Math.round(part)}% of today`} className="h-4 bg-pointed">
          <div className="h-full bg-accent-ink" style={{ width: `${part}%` }} />
        </div>
      )}
      {machine.lines.map((line) => (
        <p key={line} className="break-words text-heading text-ink">
          {line}
        </p>
      ))}
    </li>
  );
}

function Github({ live }: { live: LiveData }) {
  const { running, of, hours } = live.machines.github;
  const most = Math.max(1, ...(hours ?? []));
  return (
    <li className="rule-pixel space-y-2 p-3" data-machine="github">
      <p className="flex flex-wrap items-baseline justify-between gap-3">
        <span className="text-headline text-ink">GitHub&apos;s computers</span>
        <span className="text-headline text-accent-ink" data-word>
          {running === null ? "Can't tell" : running > 0 ? 'Working' : 'Free'}
        </span>
      </p>
      <p className="text-display text-ink">{running === null ? "Can't tell right now." : `${running} of ${of} running now.`}</p>
      {hours === null ? null : (
        <>
          <div role="img" aria-label={`Test runs started in each of the last 24 hours, ${hours.reduce((sum, n) => sum + n, 0)} in all`} className="flex h-16 items-end gap-px" data-hours={hours.join(',')}>
            {hours.map((n, at) => (
              <span key={at} className={`min-w-0 flex-1 ${n === 0 ? 'h-px bg-pointed' : 'bg-accent-ink'}`} style={n === 0 ? undefined : { height: `${(100 * n) / most}%` }} />
            ))}
          </div>
          <p className="text-heading text-ink">Runs started each hour, over the last 24 hours (the busiest had {Math.max(0, ...hours)}).</p>
        </>
      )}
    </li>
  );
}

export function Machines({ live }: { live: LiveData }) {
  const { machines, freeAnswers } = live.machines;
  return (
    <Part title="MACHINES">
      <ul>
        <Github live={live} />
        {machines.map((machine) => (
          <Box key={machine.key} machine={machine} />
        ))}
        <li className="space-y-1 p-3" data-machine="free-models">
          <p className="text-headline text-ink">Free models today</p>
          <p className="text-display text-ink">{freeAnswers === null ? "Can't tell right now." : `${freeAnswers.answered} answers given, of ${freeAnswers.asked} asked.`}</p>
        </li>
      </ul>
    </Part>
  );
}

/* ---------------------------------------------------------------- held up, and what it came to */

export function HeldUp({ live, nowMs }: { live: LiveData; nowMs: number }) {
  const held = live.notes?.heldUpBy;
  return (
    <Part title="HELD UP BY">
      {held === undefined ? (
        <Plain>Can&apos;t tell right now.</Plain>
      ) : held.length === 0 ? (
        <Plain>Nothing is slowing us.</Plain>
      ) : (
        <ul>
          {held.map((one, at) => {
            const age = minutesSince(one.since, nowMs);
            return (
              <li key={at} className="rule-pixel space-y-1 p-3">
                <p className="break-words text-display text-ink">{one.text}</p>
                {age === null ? null : <p className="text-heading text-accent-ink">for {longWords(age)}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </Part>
  );
}

export function Worth({ live }: { live: LiveData }) {
  return (
    <Part title="WHAT IT CAME TO">
      {live.liveShare === null ? (
        <Plain>Not enough to count yet: no piece listed here has gone live.</Plain>
      ) : (
        <>
          <p className="px-3 pt-3 text-4xl text-accent-ink">{Math.round(live.liveShare * 100)}%</p>
          <Plain>of the last 7 days&apos; Claude went into pieces that are now live. The 7 days before: not enough to count yet.</Plain>
        </>
      )}
    </Part>
  );
}
