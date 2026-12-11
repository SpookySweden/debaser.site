'use client';

import { useState, useSyncExternalStore, type ReactNode } from 'react';
import { firstSway, keepingLocks, morphValues, parseValues, partyValues, rolledValue, sameValues, shownValue, withValue, type BackdropDef, type ChoiceKnob, type Knob, type RangeKnob, type Values } from '../../lib/backdrops/knobs';
import { matchesLook, OMEGA_LOOKS, type OmegaLook } from '../../lib/backdrops/cyclical/looks';
import { BAR_HELP, OMEGA_COLUMNS, type Row } from '../../lib/backdrops/cyclical/settings-sheet';
import { GHOST_SECONDS, fireBackdropAction, ghostState, serverGhostState, startGhost, stopGhost, subscribeToGhost } from '../../lib/backdrops/runtime';
import { setBackdropLock, setBackdropSway, setBackdropValues } from '../../lib/backdrops/store';
import { THEME_KEY } from '../../lib/backdrops/theme';
import { resetValues } from '../../lib/backdrops/theme-switch';
import { themeById } from '../../lib/ui/themes';
import { PLATE, PLATE_PRESSED, TITLE_BAR_INACTIVE } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { BandStrip } from './BackdropControls';

/**
 * CYCLICAL OMEGA's settings window (OMEGA SETTINGS, Luke, 2026-12-11: "organised significntly more cleally with a much more
 * intuitive ui ... saved as a clear top bar option, along with the theme application button"). A top bar (PICK A LOOK, MATCH THE
 * SITE'S COLOURS, START AGAIN / SURPRISE ME, TAKE CONTROL), three columns grouped by where a setting works, and a help strip along
 * the foot that says what the pointed-at setting does and carries its SWAY, RANDOM and LOCK keys (they were three cryptic marks
 * at the end of every row). What is in each column and every plain name: `../../lib/backdrops/cyclical/settings-sheet.ts`.
 * Only OMEGA draws this; every other background keeps `BackdropSettingsWindow`'s sheet.
 */

/** What `BackdropKnobs` knows about the background it is drawing: the same shape as its `Panel`. */
export type OmegaPanel = {
  def: BackdropDef;
  values: Values;
  live: Values;
  locks: readonly string[];
  sway: Readonly<Record<string, readonly [number, number]>>;
  still: boolean;
  /** While `[ THEME ]` is on: the knobs the theme sets outright... */
  themed: Values;
  /** ...and the settings as drawn, the theme's nudges included. */
  drawn: Values;
};

/** The row the pointer or the keyboard is on last: what the foot of the window talks about. */
type Watched = { label: string; help: string; knobs: readonly Knob[] };

/** The keys a little closer together than the site's (the sheet must fit a screen whole): two pixels off each key's height, the pressed pill's too. */
const KEY = `${PLATE} py-0.5! leading-4`;
const KEY_ON = `${PLATE_PRESSED} py-0! leading-4`;

const SET_BY_THEME = 'SET BY THE THEME WHILE [ THEME ] IS ON. SWITCH IT OFF TO SET THIS YOURSELF';

const LINE = 'flex min-h-4.5 items-center gap-1.5 text-label leading-4 text-ink';
const NAME = 'w-32 shrink-0 truncate';
const VALUE = 'w-16 shrink-0 text-right text-key font-strong';

const change = (panel: OmegaPanel, key: string, value: number | boolean | string) => setBackdropValues(panel.def.id, withValue(panel.def, panel.values, key, value));

const knobOf = (def: BackdropDef, key: string): Knob | undefined => def.knobs.find((each) => each.key === key);
const slug = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, '-');

type Watch = (watched: Watched) => void;

/** One setting's line: it makes itself the watched row when pointed at or focused. */
function Line({ watched, watch, className = '', children }: { watched: Watched; watch: Watch; className?: string; children: ReactNode }) {
  return (
    <div className={className} onMouseEnter={() => watch(watched)} onFocus={() => watch(watched)} data-omega-row={watched.knobs[0]?.key ?? slug(watched.label)}>
      {children}
    </div>
  );
}

/** A setting's name, with a mark after it when the foot's keys have locked it or set it swaying. */
function Name({ label, locked, swaying }: { label: string; locked: boolean; swaying: boolean }) {
  return (
    <span className={NAME} title={locked ? 'LOCKED: PARTY, RESET AND THE LOOKS LEAVE IT ALONE' : swaying ? 'SWAYING BETWEEN TWO MARKS BY ITSELF' : undefined}>
      {label}
      {swaying ? <span className="font-strong"> ~</span> : null}
      {locked ? <span className="font-strong"> =</span> : null}
    </span>
  );
}

function RangeRow({ row, knob, panel, watch }: { row: Extract<Row, { type: 'range' }>; knob: RangeKnob; panel: OmegaPanel; watch: Watch }) {
  const marks = panel.sway[knob.key];
  const byTheme = knob.key in panel.themed;
  const value = (byTheme ? panel.themed[knob.key] : panel.live[knob.key]) as number;
  const shown = row.ends !== undefined && value <= knob.min ? row.ends[0] : row.ends !== undefined && value >= knob.max ? row.ends[1] : shownValue(knob, value);
  const drawn = panel.drawn[knob.key];
  const nudged = !byTheme && typeof drawn === 'number' && drawn !== value ? shownValue(knob, drawn) : null;
  const watched: Watched = { label: row.label, help: row.help, knobs: [knob] };
  return (
    <Line watched={watched} watch={watch} className="flex flex-col">
      <div className={LINE} title={byTheme ? SET_BY_THEME : nudged === null ? knob.tip : `${knob.tip}. THE THEME NUDGES IT TO ${nudged}`}>
        <Name label={row.label} locked={panel.locks.includes(knob.key)} swaying={marks !== undefined} />
        <input
          type="range"
          min={knob.min}
          max={knob.max}
          step={knob.step}
          value={value}
          disabled={byTheme || (marks !== undefined && !panel.still)}
          aria-label={row.label}
          aria-valuetext={shown}
          onChange={(event) => change(panel, knob.key, Number(event.target.value))}
          className="h-4 min-w-0 flex-1 cursor-pointer accent-bubble"
          data-backdrop-knob={knob.key}
        />
        <span className={VALUE} data-backdrop-value={knob.key}>
          {nudged === null ? shown : `${shown}→${nudged}`}
        </span>
      </div>
      {marks === undefined || byTheme ? null : (
        <div className={LINE}>
          <span className={NAME}>SWAYS</span>
          <span className="min-w-0 flex-1">
            <BandStrip id={`sway-${knob.key}`} low={knob} high={knob} values={marks} gap={0} names={[`${row.label} sways from`, `${row.label} sways to`]} onChange={(low, high) => setBackdropSway(panel.def.id, knob.key, [low, high])} />
          </span>
          <span className={VALUE}>
            {shownValue(knob, marks[0])}–{shownValue(knob, marks[1])}
          </span>
        </div>
      )}
    </Line>
  );
}

function ChoiceRow({ row, knob, panel, watch }: { row: Extract<Row, { type: 'choice' }>; knob: ChoiceKnob; panel: OmegaPanel; watch: Watch }) {
  const byTheme = knob.key in panel.themed;
  const watched: Watched = { label: row.label, help: row.help, knobs: [knob] };
  return (
    <Line watched={watched} watch={watch} className={`${LINE} ${row.stack === true ? 'flex-col items-stretch gap-0' : 'items-start'}`}>
      <span className="flex min-h-4.5 items-center">
        <Name label={row.label} locked={panel.locks.includes(knob.key)} swaying={false} />
      </span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1" role="group" aria-label={row.label} title={byTheme ? SET_BY_THEME : knob.tip}>
        {knob.options.map((option) => {
          const chosen = !byTheme && panel.values[knob.key] === option.value;
          const label = row.names?.[option.value] ?? option.label;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={chosen}
              title={byTheme ? SET_BY_THEME : option.tip}
              disabled={byTheme}
              onClick={() => change(panel, knob.key, option.value)}
              className={chosen ? KEY_ON : KEY}
              data-backdrop-knob={`${knob.key}-${option.value}`}
              {...explain(`Sets ${row.label} to ${label} for CYCLICAL OMEGA.`, byTheme ? SET_BY_THEME : option.tip)}
            >
              [ {label} ]
            </button>
          );
        })}
      </span>
    </Line>
  );
}

/** A run of switches on one line: MOONS, MAN-MADE; REVERSE, STEER. */
function SwitchRun({ rows, panel, watch }: { rows: readonly Extract<Row, { type: 'switch' }>[]; panel: OmegaPanel; watch: Watch }) {
  return (
    <div className="flex flex-wrap items-center gap-x-1" role="group">
      {rows.map((row) => {
        const knob = knobOf(panel.def, row.key);
        if (knob === undefined || knob.kind !== 'switch') return null;
        const on = panel.values[knob.key] === true;
        return (
          <Line key={row.key} watched={{ label: row.label, help: row.help, knobs: [knob] }} watch={watch} className="flex items-center">
            <button type="button" aria-pressed={on} title={knob.tip} onClick={() => change(panel, knob.key, !on)} className={on ? KEY_ON : KEY} data-backdrop-knob={knob.key} {...explain(`Switches ${row.label} ${on ? 'off' : 'on'} for CYCLICAL OMEGA (pressed in means on).`, row.help)}>
              [ {row.label} ]{panel.locks.includes(knob.key) ? <span className="font-strong"> =</span> : null}
            </button>
          </Line>
        );
      })}
    </div>
  );
}

/** A run of keys that do something once: FLY TO's eight, the press's four. */
function ActionRun({ row, panel, watch, active }: { row: Extract<Row, { type: 'actions' }>; panel: OmegaPanel; watch: Watch; active: readonly string[] }) {
  const id = panel.def.id;
  return (
    <div className="flex flex-wrap items-center gap-x-1" role="group">
      {row.items.map((item) => {
        const action = panel.def.actions.find((each) => each.id === item.id);
        if (action === undefined) return null;
        const on = active.includes(`${id}:${item.id}`);
        return (
          <Line key={item.id} watched={{ label: item.label, help: item.help, knobs: [] }} watch={watch} className="flex items-center">
            <button type="button" aria-pressed={on} title={action.tip} onClick={() => fireBackdropAction(id, item.id)} className={on ? KEY_ON : KEY} data-backdrop-knob={item.id} {...explain(`Sets off ${item.label} in CYCLICAL OMEGA, there and then.`, item.help)}>
              [ {item.label} ]
            </button>
          </Line>
        );
      })}
    </div>
  );
}

/** Switches that follow one another share a line, as they did before. */
function Rows({ rows, panel, watch, active }: { rows: readonly Row[]; panel: OmegaPanel; watch: Watch; active: readonly string[] }) {
  const out: ReactNode[] = [];
  let run: Extract<Row, { type: 'switch' }>[] = [];
  const flush = () => {
    if (run.length > 0) out.push(<SwitchRun key={`run-${run[0].key}`} rows={run} panel={panel} watch={watch} />);
    run = [];
  };
  for (const [index, row] of rows.entries()) {
    if (row.type === 'actions') {
      flush();
      out.push(<ActionRun key={`actions-${index}`} row={row} panel={panel} watch={watch} active={active} />);
      continue;
    }
    if (row.when !== undefined && !row.when(panel.values)) continue;
    if (row.type === 'switch') {
      run.push(row);
      continue;
    }
    flush();
    const knob = knobOf(panel.def, row.key);
    if (knob === undefined) continue;
    if (row.type === 'range' && knob.kind === 'range') out.push(<RangeRow key={`${row.key}-${row.label}`} row={row} knob={knob} panel={panel} watch={watch} />);
    else if (row.type === 'choice' && knob.kind === 'choice') out.push(<ChoiceRow key={row.key} row={row} knob={knob} panel={panel} watch={watch} />);
  }
  flush();
  return <>{out}</>;
}

/** A group's small heading, ruled underneath: PICTURE, SOUND, ITS LIFE. */
function GroupHead({ label }: { label: string }) {
  return <div className="border-b border-ink text-label leading-4 text-ink">{label}</div>;
}

/** The sheet's own marks of a setting being at its look's values. */

/** The three small keys the foot carries for the row that was pointed at last. */
function FootKeys({ panel, watched }: { panel: OmegaPanel; watched: Watched | null }) {
  const id = panel.def.id;
  const knobs = watched?.knobs ?? [];
  const range = knobs.length === 1 && knobs[0].kind === 'range' ? knobs[0] : null;
  const swaying = range !== null && panel.sway[range.key] !== undefined;
  const locked = knobs.length > 0 && knobs.every((knob) => panel.locks.includes(knob.key));
  const name = watched?.label ?? 'this setting';
  return (
    <span className="flex shrink-0 items-center gap-1 text-label" data-omega-foot-keys="">
      <button
        type="button"
        aria-pressed={swaying}
        disabled={range === null}
        title={range === null ? 'SWAY: A SLIDER CAN DRIFT BETWEEN TWO MARKS BY ITSELF' : swaying ? 'STOP SWAYING' : 'SWAY: THE VALUE DRIFTS BETWEEN TWO MARKS BY ITSELF'}
        onClick={() => range !== null && setBackdropSway(id, range.key, swaying ? null : firstSway(range, panel.values[range.key] as number))}
        className={swaying ? KEY_ON : KEY}
        data-backdrop-sway={range?.key ?? ''}
        {...explain(range === null ? 'Sways a slider: its value drifts back and forth between two marks by itself. Point at a slider first.' : swaying ? `Stops ${name} swaying: it stays where it is now.` : `Sways ${name}: its value drifts back and forth between two marks by itself.`, BAR_HELP.hint)}
      >
        [ SWAY ]
      </button>
      <button
        type="button"
        disabled={knobs.length === 0}
        title="RANDOM: THIS ONE SOMEWHERE AT RANDOM"
        onClick={() => {
          let next = panel.values;
          for (const knob of knobs) next = withValue(panel.def, next, knob.key, rolledValue(knob, Math.random));
          setBackdropValues(id, next);
        }}
        className={KEY}
        data-backdrop-roll={knobs[0]?.key ?? ''}
        {...explain(`Rolls ${name} to somewhere at random.`, 'For finding a look you would not have picked yourself. The other settings stay put.')}
      >
        [ RANDOM ]
      </button>
      <button
        type="button"
        aria-pressed={locked}
        disabled={knobs.length === 0}
        title={locked ? 'UNLOCK' : 'LOCK: PARTY, RESET AND THE LOOKS LEAVE THIS ONE ALONE'}
        onClick={() => knobs.forEach((knob) => setBackdropLock(id, knob.key, !locked))}
        className={locked ? KEY_ON : KEY}
        data-backdrop-lock={knobs[0]?.key ?? ''}
        {...explain(locked ? `Unlocks ${name}: PARTY, RESET and the looks may change it again.` : `Locks ${name}: PARTY, RESET, MORPH and the looks leave it alone.`, 'Keeps one setting you like while you try others.')}
      >
        [ LOCK ]
      </button>
    </span>
  );
}

/** MORPH: a slider from the settings as they were when it was first moved to the look named beside it. */
function Morph({ panel, watch }: { panel: OmegaPanel; watch: Watch }) {
  const { def } = panel;
  const [target, setTarget] = useState<string>(OMEGA_LOOKS[0].id);
  const [held, setHeld] = useState<{ from: Values; last: Values; t: number } | null>(null);
  const run = held !== null && held.last === panel.values ? held : null;
  const look = OMEGA_LOOKS.find((each) => each.id === target) ?? OMEGA_LOOKS[0];
  const t = run?.t ?? 0;
  const watched: Watched = { label: 'MORPH TO', help: BAR_HELP.morph, knobs: [] };
  return (
    <Line watched={watched} watch={watch} className="flex items-center gap-1">
      <button
        type="button"
        title="WHICH LOOK TO MORPH TO: PRESS FOR THE OTHER"
        onClick={() => {
          setHeld(null);
          setTarget(OMEGA_LOOKS[(OMEGA_LOOKS.findIndex((each) => each.id === look.id) + 1) % OMEGA_LOOKS.length].id);
        }}
        className={KEY}
        data-backdrop-morph-target={look.id}
        {...explain('Picks which look the MORPH slider slides towards; each press moves to the other look.', 'Then drag the slider beside it: every unlocked setting slides from where it is to that look.')}
      >
        [ {look.label} ]
      </button>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(t * 100)}
        aria-label={`Morph to ${look.label}`}
        aria-valuetext={`${Math.round(t * 100)}%`}
        onChange={(event) => {
          const from = run?.from ?? panel.values;
          const part = Number(event.target.value) / 100;
          // `[ THEME ]` stays as the reader has it through a morph: a switch would flip half way and flash the colours.
          const next = keepingLocks(def, morphValues(def, from, look.values, part), panel.values, [...panel.locks, THEME_KEY]);
          if (sameValues(def, next, panel.values)) setHeld({ from, last: panel.values, t: part });
          else {
            setHeld({ from, last: next, t: part });
            setBackdropValues(def.id, next);
          }
        }}
        className="h-4 w-28 cursor-pointer accent-bubble"
        data-backdrop-morph=""
      />
    </Line>
  );
}

/** The GHOST POINTER: ten seconds of the pointer, recorded and looped, so the sky is still played with when the hand is elsewhere. */
function Ghost({ watch }: { watch: Watch }) {
  const ghost = useSyncExternalStore(subscribeToGhost, ghostState, serverGhostState);
  const watched: Watched = { label: 'GHOST', help: BAR_HELP.ghost, knobs: [] };
  return (
    <Line watched={watched} watch={watch} className="flex items-center">
      <button
        type="button"
        aria-pressed={ghost !== 'off'}
        title={ghost === 'off' ? `GHOST POINTER: RECORDS YOUR POINTER FOR ${GHOST_SECONDS} SECONDS, THEN LOOPS IT WHILE YOUR OWN IS STILL` : 'STOP THE GHOST POINTER'}
        onClick={ghost === 'off' ? startGhost : stopGhost}
        className={ghost === 'off' ? KEY : KEY_ON}
        data-backdrop-ghost={ghost}
        {...explain(ghost === 'off' ? `Records your pointer for ${GHOST_SECONDS} seconds, then plays that movement back in a loop while your own pointer is still.` : 'Stops the ghost pointer.', 'So the sky keeps being played with while your hand is elsewhere.')}
      >
        [ {ghost === 'off' ? 'GHOST' : ghost === 'recording' ? 'RECORDING' : 'STOP GHOST'} ]
      </button>
    </Line>
  );
}

/** One group of the top bar: a small label over its keys. */
function BarGroup({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`flex flex-col gap-0.5 ${className}`} role="group" aria-label={label}>
      <span className="text-label text-ink">{label}</span>
      <span className="flex flex-wrap items-center gap-x-1">{children}</span>
    </div>
  );
}

/**
 * The top bar. PICK A LOOK: UNSEEN and CLASSIC, each filled while the settings still match it (a locked setting is not asked).
 * MATCH THE SITE'S COLOURS: the `[ THEME ]` toggle, unchanged in what it does. START AGAIN / SURPRISE ME: RESET and PARTY.
 * TAKE CONTROL: SANDBOX and PHOTO.
 */
function Bar({ panel, theme, watch, active }: { panel: OmegaPanel; theme: string; watch: Watch; active: readonly string[] }) {
  const { def } = panel;
  const id = def.id;
  const themeOn = panel.values[THEME_KEY] === true;
  const shown = themeById(theme);
  const themeName = shown.family === undefined ? shown.label : `${shown.family.label} ${shown.label}`;
  const bar = (label: string, help: string): Watched => ({ label, help, knobs: [] });
  const sandbox = def.actions.find((action) => action.id === 'sandbox');
  const photo = def.actions.find((action) => action.id === 'photo');
  return (
    <div className="flex flex-wrap items-start gap-x-6 gap-y-1 border-b border-ink pb-2" data-omega-bar="">
      <BarGroup label="PICK A LOOK">
        {OMEGA_LOOKS.map((look) => {
          const pressed = matchesLook(panel.def, look, panel.values, panel.locks);
          return (
            <span key={look.id} onMouseEnter={() => watch(bar(look.label, BAR_HELP[look.id]))} onFocus={() => watch(bar(look.label, BAR_HELP[look.id]))}>
              <button
                type="button"
                aria-pressed={pressed}
                title={look.tip}
                // Every setting to the look's frozen values; the settings that are locked stay as they are.
                onClick={() => setBackdropValues(id, keepingLocks(def, parseValues(def, look.values), panel.values, panel.locks))}
                className={pressed ? KEY_ON : KEY}
                data-backdrop-look={look.id}
                {...explain(`Sets every unlocked setting to the ready-made ${look.label} look.`, look.tip)}
              >
                [ {look.label} ]
              </button>
            </span>
          );
        })}
      </BarGroup>
      <BarGroup label="MATCH THE SITE’S COLOURS">
        <span className="flex items-center gap-1.5" data-backdrop-theme={themeOn ? 'on' : 'off'} onMouseEnter={() => watch(bar('THEME', BAR_HELP.theme))} onFocus={() => watch(bar('THEME', BAR_HELP.theme))}>
          <button
            type="button"
            aria-pressed={themeOn}
            title="THE BACKGROUND MATCHED TO THE SITE'S THEME: ITS COLOURS, LIGHT AND MOOD, FOLLOWING THE THEME WHEN IT CHANGES. OFF: YOUR OWN SETTINGS"
            onClick={() => setBackdropValues(id, withValue(def, panel.values, THEME_KEY, !themeOn))}
            className={themeOn ? KEY_ON : KEY}
            data-backdrop-knob={THEME_KEY}
            {...explain(themeOn ? 'Turns THEME off: the background goes back to your own settings for it.' : "Turns THEME on: the background takes the site theme's colours, light and mood, and follows the theme when it changes.", 'While THEME is on, the settings it sets are greyed; RESET and PARTY leave it as it is.')}
          >
            [ THEME: {themeOn ? 'ON' : 'OFF'} ]
          </button>
          {themeOn ? <span className="max-w-40 truncate text-key font-strong" title={themeName}>{themeName}</span> : null}
        </span>
      </BarGroup>
      <BarGroup label="START AGAIN / SURPRISE ME">
        <span onMouseEnter={() => watch(bar('RESET', BAR_HELP.reset))} onFocus={() => watch(bar('RESET', BAR_HELP.reset))}>
          <button
            type="button"
            title={themeOn ? "BACK TO CYCLICAL OMEGA AS IT COMES, IN THE THEME'S LOOK" : "BACK TO CYCLICAL OMEGA'S OWN SETTINGS, AS IT COMES WITHOUT A THEME"}
            onClick={() => setBackdropValues(id, resetValues(def, panel.values, panel.locks))}
            className={KEY}
            data-backdrop-look="reset"
            {...explain(themeOn ? "Puts every unlocked setting back to CYCLICAL OMEGA as it comes, in the theme's look." : "Puts every unlocked setting back to CYCLICAL OMEGA's own settings, as it comes.", 'For starting again after trying things. THEME and locked settings stay as they are.')}
          >
            [ RESET ]
          </button>
        </span>
        <span onMouseEnter={() => watch(bar('PARTY', BAR_HELP.party))} onFocus={() => watch(bar('PARTY', BAR_HELP.party))}>
          <button type="button" title="EVERY SETTING SOMEWHERE AT RANDOM" onClick={() => setBackdropValues(id, partyValues(def, Math.random, panel.values, [...panel.locks, THEME_KEY]))} className={KEY} data-backdrop-look="party" {...explain('Throws every unlocked setting somewhere at random at once.', 'A quick way to a new look; lock the settings you want kept first.')}>
            [ PARTY ]
          </button>
        </span>
      </BarGroup>
      {panel.still ? null : (
        <BarGroup label="MORPH TO">
          <Morph key={id} panel={panel} watch={watch} />
        </BarGroup>
      )}
      <BarGroup label="TAKE CONTROL" className="ml-auto">
        {[
          { action: sandbox, label: 'SANDBOX', help: BAR_HELP.sandbox },
          { action: photo, label: 'PHOTO', help: BAR_HELP.photo },
        ].map(({ action, label, help }) =>
          action === undefined ? null : (
            <span key={action.id} onMouseEnter={() => watch(bar(label, help))} onFocus={() => watch(bar(label, help))}>
              <button type="button" aria-pressed={active.includes(`${id}:${action.id}`)} title={action.tip} onClick={() => fireBackdropAction(id, action.id)} className={active.includes(`${id}:${action.id}`) ? KEY_ON : KEY} data-backdrop-knob={action.id} {...explain(`Sets off ${label} in CYCLICAL OMEGA, there and then.`, action.tip)}>
                [ {label} ]
              </button>
            </span>
          ),
        )}
        {panel.still ? null : <Ghost watch={watch} />}
      </BarGroup>
    </div>
  );
}

/** What the window holds for CYCLICAL OMEGA. `BackdropKnobs` hands over everything it has read. */
export default function OmegaSettings({ panel, theme, active }: { panel: OmegaPanel; theme: string; active: readonly string[] }) {
  const [watched, setWatched] = useState<Watched | null>(null);
  const watch: Watch = (next) => setWatched((held) => (held !== null && held.label === next.label && held.help === next.help ? held : next));
  return (
    <div className="flex flex-col gap-2" data-omega-settings="">
      <Bar panel={panel} theme={theme} watch={watch} active={active} />
      <div className="flex min-h-0 flex-1 items-start gap-4 max-sm:flex-col max-sm:items-stretch" data-backdrop-sheet={OMEGA_COLUMNS.length}>
        {OMEGA_COLUMNS.map((column) => (
          <div key={column.sections[0].title} className="flex min-w-0 flex-1 flex-col gap-2" data-backdrop-column="">
            {column.sections.map((section) => (
              <section key={section.title} className="flex flex-col" aria-label={section.title} data-backdrop-section={slug(section.title)}>
                <div className={TITLE_BAR_INACTIVE}>
                  <span>{section.title}</span>
                </div>
                <div className="flex flex-col gap-1 pt-1">
                  {section.groups.map((group) => (
                    <div key={group.label} className="flex flex-col" role="group" aria-label={group.label}>
                      <GroupHead label={group.label} />
                      <div className="flex flex-col gap-px pt-1">
                        <Rows rows={group.rows} panel={panel} watch={watch} active={active} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-4 border-t border-ink pt-1.5 text-label text-ink" data-omega-help="">
        <span className="min-w-0 flex-1 truncate" title={watched?.help ?? BAR_HELP.hint}>
          {watched === null ? BAR_HELP.hint : (
            <>
              <span className="font-strong">{watched.label}:</span> {watched.help}
            </>
          )}
        </span>
        <FootKeys panel={panel} watched={watched} />
      </div>
    </div>
  );
}
