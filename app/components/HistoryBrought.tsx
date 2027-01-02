'use client';

import { useCallback, useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { ARRANGE_BY, ARRANGE_WORDS, KIND_WORDS, showChips, showIsAll, toggled, type ArrangeBy, type LineKind, type LineSource, type Show } from '../lib/history/visits/arrange';
import { clearRule, eraseVisits, readLearn, readRules, ruleSite, setLearn, visitsChanged, visitsFor } from '../lib/history/visits/client';
import { runImport, summaryWords, type ImportProgress, type ImportSummary } from '../lib/history/visits/import-run';
import { forgetWords } from '../lib/history/visits/account-guards';
import { SOURCE_WORDS, type BroughtSource, type SiteRule } from '../lib/history/visits/types';
import { PLATE, PLATE_PRESSED, FIELD_TIGHT } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';
import OwnHistoryRow from './OwnHistoryRow';
import { FILTER_KEY, FILTER_KEY_ON } from './WebFilterFold';

/**
 * The parts of HISTORY that deal with lines brought in from elsewhere (SPEC-bring-your-history.md, step 1): BRING IN YOUR HISTORY (the
 * Takeout file, dropped or chosen), ARRANGE BY, and SHOW (chips that add up and come off one at a time, plus a search). The key
 * look is the shared one (`WebFilterFold`), the chips the same chips MEDIA's search draws. Drawn by `HistoryLog`.
 */

const SOURCES_IN: readonly BroughtSource[] = ['youtube', 'youtube-music', 'browser'];

/* --- BRING IN YOUR HISTORY ------------------------------------------------------------------------ */

export function BringIn({ canKeep, held, signedOut }: { canKeep: boolean; held: Partial<Record<BroughtSource, number>>; signedOut: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [said, setSaid] = useState<{ fault: boolean; words: string[] } | null>(null);
  const [over, setOver] = useState(false);
  const [rules, setRules] = useState<SiteRule[]>([]);
  const [learn, setLearnNow] = useState(true);
  const [confirming, setConfirming] = useState<string | null>(null);
  const stop = useRef(false);
  const chooser = useRef<HTMLInputElement | null>(null);
  const panelId = useId();

  const reload = useCallback(() => {
    void readRules().then(setRules).catch(() => undefined);
    void readLearn().then(setLearnNow).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (open) reload();
  }, [open, reload]);

  const take = async (list: FileList | null | undefined) => {
    if (list === undefined || list === null || list.length === 0 || busy) return;
    if (!canKeep) {
      setSaid({ fault: true, words: ['HISTORY IS PAUSED, SO NOTHING IS TAKEN. PRESS RESUME, THEN DROP THE FILES AGAIN.'] });
      return;
    }
    const repo = await visitsFor();
    if (repo === null) {
      setSaid({ fault: true, words: ['LOG IN TO BRING YOUR HISTORY IN: IT IS KEPT ON YOUR ACCOUNT, FOR YOU ALONE.'] });
      return;
    }
    stop.current = false;
    setBusy(true);
    setSaid(null);
    const files = [...list].map((file) => ({ name: file.name, size: file.size, text: () => file.text() }));
    let summary: ImportSummary;
    try {
      summary = await runImport(repo, files, setProgress, () => stop.current);
    } catch {
      summary = { added: 0, had: 0, unreadable: 0, stopped: false, paused: false, problems: ['SOMETHING WENT WRONG PART WAY. WHAT CAME IN STAYS, AND NOTHING COMES IN TWICE: TRY AGAIN.'] };
    }
    setBusy(false);
    setProgress(null);
    visitsChanged();
    const read = summary.added + summary.had + summary.unreadable > 0;
    setSaid({ fault: summary.problems.length > 0 && !read, words: [...(read || summary.paused || summary.stopped ? [summaryWords(summary)] : []), ...summary.problems] });
    if (chooser.current) chooser.current.value = '';
  };
  const dropped = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setOver(false);
    void take(event.dataTransfer.files);
  };

  const erase = async (source: BroughtSource | null) => {
    const key = source ?? 'all';
    if (confirming !== key) {
      setConfirming(key);
      return;
    }
    setConfirming(null);
    const done = await eraseVisits(source);
    setSaid({ fault: !done, words: [done ? 'ERASED.' : 'COULD NOT ERASE IT. TRY AGAIN.'] });
  };

  return (
    <>
      <button type="button" onClick={() => setOpen((now) => !now)} aria-expanded={open} aria-controls={panelId} className={open ? PLATE_PRESSED : PLATE} data-history-bring {...explain(open ? 'Folds the bring-in steps away.' : 'Folds open the steps to bring your YouTube history in from a Google Takeout file.', 'Everything is read in your browser and kept on your account, for you alone.')}>
        [ BRING IN YOUR HISTORY ]
      </button>
      <div id={panelId} hidden={!open} className="fold-body order-last flex w-full basis-full flex-col gap-2 py-1" data-history-bring-panel>
        {open ? (
          <>
            <p className="text-label text-ink">
              YOUTUBE DOES NOT LET A SITE SEE WHAT YOU WATCHED. GOOGLE GIVES YOU A FILE OF IT, AND THE LINES GO INTO THIS LOG, ARRANGED BY SOURCE, SITE AND CHANNEL.
            </p>
            <ol className="flex list-decimal flex-col gap-1 pl-6 text-label text-ink">
              <li>
                OPEN{' '}
                <a href="https://takeout.google.com/" target="_blank" rel="noopener noreferrer" className={PLATE} {...explain('Opens Google Takeout, where you can download your YouTube data.', 'Choose YouTube and YouTube Music, then History (as JSON) and Playlists; download it.', NOTE.leaves)}>
                  [ TAKEOUT.GOOGLE.COM ↗ ]
                </a>{' '}
                (GOOGLE&apos;S OWN PAGE, NEW TAB).
              </li>
              <li>TICK ONLY &quot;YOUTUBE AND YOUTUBE MUSIC&quot;. KEEP &quot;HISTORY&quot; (SET TO JSON) AND, FOR WATCH LATER, &quot;PLAYLISTS&quot;.</li>
              <li>DOWNLOAD IT AND OPEN THE ZIP. THE FILES ARE NAMED WATCH-HISTORY (JSON) AND, FOR WATCH LATER, WATCH LATER-VIDEOS (CSV).</li>
              <li>CHOOSE THE FILES BELOW, ALL TOGETHER OR ONE AT A TIME, OR DROP THEM ON THE BOX. A FILE TWICE, OR TWO FILES THAT OVERLAP, NEVER MAKE A LINE TWICE.</li>
            </ol>
            {signedOut ? (
              <p className="w-fit bg-bubble-pale px-1 text-label text-ink-bar" data-history-bring-signedout>
                THIS NEEDS AN ACCOUNT: LOG IN FIRST. NOTHING IS READ UNTIL YOU DO.
              </p>
            ) : (
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={dropped}
                className={`frame flex flex-wrap items-center gap-2 p-2 ${over ? 'bg-sun-pale' : 'bg-paper'}`}
                data-history-bring-drop
              >
                <input ref={chooser} type="file" multiple accept=".json,.html,.htm,.csv,application/json,text/html,text/csv" onChange={(event) => void take(event.target.files)} className="sr-only" aria-label="Choose your Takeout files" tabIndex={-1} />
                <button type="button" onClick={() => chooser.current?.click()} disabled={busy || !canKeep} className={PLATE} data-history-bring-choose {...explain('Opens a file box to pick the Takeout files you downloaded.', 'They are read in your browser; the file itself is never uploaded.')}>
                  {busy ? '[ READING... ]' : '[ CHOOSE FILES ]'}
                </button>
                <span className="text-label text-ink">OR DROP THEM HERE</span>
              </div>
            )}
            {signedOut ? null : <OwnHistoryRow />}
            {progress !== null ? (
              <div className="flex flex-wrap items-center gap-2" data-history-bring-progress>
                <progress className="h-3 w-48" max={Math.max(1, progress.total)} value={progress.done} aria-label="Reading your file" />
                <span className="text-label text-ink">{`${progress.file.toUpperCase()}: ${progress.done} OF ${progress.total}`}</span>
                <button type="button" onClick={() => (stop.current = true)} className={PLATE} data-history-bring-stop {...explain('Stops reading after the part now being kept.', 'What already came in stays; the same file can be dropped again to carry on, and nothing comes in twice.')}>
                  [ STOP ]
                </button>
              </div>
            ) : null}
            {said !== null ? (
              <div role={said.fault ? 'alert' : 'status'} className="flex flex-col gap-1" data-history-bring-said>
                {said.words.map((words) => (
                  <p key={words} className={said.fault ? 'w-fit bg-bubble-pale px-1 text-label text-ink-bar' : 'text-label font-bold text-ink'}>
                    {words}
                  </p>
                ))}
              </div>
            ) : null}
            <p className="text-label text-ink">
              WHAT IS KEPT ON YOUR ACCOUNT: THE ADDRESS, TITLE, CHANNEL AND TIME OF EACH WATCH. NEVER A PRIVATE WINDOW, A SIGN-IN, BANK OR PAYMENT SITE, A HOME-NETWORK ADDRESS, OR THE KEY OR SIGN-IN PART OF AN ADDRESS. ONLY YOU CAN SEE IT.
            </p>
            <div className="flex flex-wrap items-center gap-1" data-history-bring-learn>
              <button type="button" aria-pressed={learn} onClick={() => void setLearn(!learn).then((done) => done && setLearnNow(!learn))} className={learn ? PLATE_PRESSED : PLATE} {...explain(learn ? 'Stops what you brought in from steering suggestions.' : 'Lets what you brought in steer suggestions again.', 'While on, MEDIA’s suggestions, FOR YOU and UP NEXT learn from your newest lines. PAUSE stops it too.')}>
                {learn ? '[ LEARN FROM BROUGHT-IN HISTORY: ON ]' : '[ LEARN FROM BROUGHT-IN HISTORY: OFF ]'}
              </button>
            </div>
            {SOURCES_IN.some((source) => (held[source] ?? 0) > 0) ? (
              <div className="flex flex-wrap items-center gap-1" data-history-bring-erase>
                {SOURCES_IN.filter((source) => (held[source] ?? 0) > 0).map((source) => (
                  <button key={source} type="button" onClick={() => void erase(source)} onBlur={() => setConfirming(null)} className={PLATE} data-history-erase-source={source} {...explain(`Erases the ${SOURCE_WORDS[source].toLowerCase()} lines you brought in${source === 'youtube' ? ', and every YouTube video on your Watch Later' : ''}.`, 'Press again to confirm; clicking anywhere else cancels.', NOTE.undo)}>
                    {confirming === source ? `[ YES, ERASE ${SOURCE_WORDS[source]} ]` : `[ ERASE ${SOURCE_WORDS[source]} ]`}
                  </button>
                ))}
                <button type="button" onClick={() => void erase(null)} onBlur={() => setConfirming(null)} className={PLATE} data-history-erase-brought {...explain('Erases every line you brought in, and your Watch Later lines.', 'Press again to confirm; clicking anywhere else cancels. What you played on the site stays.', NOTE.undo)}>
                  {confirming === 'all' ? '[ YES, ERASE ALL BROUGHT IN ]' : '[ ERASE ALL BROUGHT IN ]'}
                </button>
              </div>
            ) : null}
            {rules.length > 0 ? (
              <ul className="flex flex-col gap-1" aria-label="Sites you set aside" data-history-rules>
                {rules.map((rule) => (
                  <li key={rule.site} className="flex flex-wrap items-center gap-2 text-label text-ink">
                    <span className="font-bold">{rule.site.toUpperCase()}</span>
                    <span>{rule.rule === 'forget' ? 'FORGOTTEN: NEVER TAKEN AGAIN' : "DON'T LEARN FROM IT"}</span>
                    <button type="button" onClick={() => void clearRule(rule.site).then(reload)} className={PLATE} {...explain(rule.rule === 'forget' ? 'Lets this site be brought in again. What was erased does not come back until you bring the file in again.' : 'Lets suggestions learn from this site again.', 'Takes the rule off this site.')}>
                      [ TAKE BACK ]
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : null}
      </div>
    </>
  );
}

/* --- ARRANGE BY and SHOW -------------------------------------------------------------------------- */

const LINE_SOURCES: readonly LineSource[] = ['site', 'youtube', 'youtube-music', 'browser'];
const LINE_KINDS: readonly LineKind[] = ['music', 'video', 'book', 'page'];

export function ArrangeShow({ by, onBy, show, onShow, present }: { by: ArrangeBy; onBy: (next: ArrangeBy) => void; show: Show; onShow: (next: Show) => void; present: { sources: readonly LineSource[]; kinds: readonly LineKind[] } }) {
  const chips = showChips(show);
  return (
    <div className="flex flex-col gap-1" data-history-arrange-show>
      <div role="group" aria-label="Arrange by" className="flex flex-wrap items-center gap-1" data-history-arrange>
        <span className="text-label text-ink-quiet">ARRANGE BY</span>
        {ARRANGE_BY.map((one) => (
          <button key={one} type="button" onClick={() => onBy(one)} aria-pressed={by === one} className={by === one ? FILTER_KEY_ON : FILTER_KEY} data-history-by={one} {...explain(`Groups your log by ${ARRANGE_WORDS[one].toLowerCase()}, one way at a time.`, 'The groups fold open and shut and show how many of your own lines each holds. Nothing is removed.')}>
            {by === one ? ARRANGE_WORDS[one] : `[ ${ARRANGE_WORDS[one]} ]`}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Show" className="flex flex-wrap items-center gap-1" data-history-show>
        <span className="text-label text-ink-quiet">SHOW</span>
        {LINE_SOURCES.filter((source) => present.sources.includes(source)).map((source) => (
          <button key={source} type="button" onClick={() => onShow({ ...show, sources: toggled(show.sources, source) })} aria-pressed={show.sources.includes(source)} className={show.sources.includes(source) ? FILTER_KEY_ON : FILTER_KEY} data-history-source={source} {...explain(`Shows only lines from ${SOURCE_WORDS[source].toLowerCase()}.`, 'Chips add up; take one off to widen the log again.')}>
            {show.sources.includes(source) ? SOURCE_WORDS[source] : `[ ${SOURCE_WORDS[source]} ]`}
          </button>
        ))}
        {LINE_KINDS.filter((kind) => present.kinds.includes(kind)).map((kind) => (
          <button key={kind} type="button" onClick={() => onShow({ ...show, kinds: toggled(show.kinds, kind) })} aria-pressed={show.kinds.includes(kind)} className={show.kinds.includes(kind) ? FILTER_KEY_ON : FILTER_KEY} data-history-kind={kind} {...explain(`Shows only ${KIND_WORDS[kind].toLowerCase()} lines.`, 'Chips add up; take one off to widen the log again.')}>
            {show.kinds.includes(kind) ? KIND_WORDS[kind] : `[ ${KIND_WORDS[kind]} ]`}
          </button>
        ))}
        {(['yes', 'no'] as const).map((one) => (
          <button key={one} type="button" onClick={() => onShow({ ...show, finished: show.finished === one ? 'any' : one })} aria-pressed={show.finished === one} className={show.finished === one ? FILTER_KEY_ON : FILTER_KEY} data-history-finished={one} {...explain(one === 'yes' ? 'Shows only what you played to the end.' : 'Shows only what you left before the end.', 'Only plays on the site know this: YouTube and page lines never say.')}>
            {show.finished === one ? (one === 'yes' ? 'FINISHED' : 'NOT FINISHED') : one === 'yes' ? '[ FINISHED ]' : '[ NOT FINISHED ]'}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1 text-label text-ink-quiet">
          FROM
          <input type="date" value={show.from} max={show.to || undefined} onChange={(event) => onShow({ ...show, from: event.target.value })} className={FIELD_TIGHT} data-history-from />
        </label>
        <label className="flex items-center gap-1 text-label text-ink-quiet">
          TO
          <input type="date" value={show.to} min={show.from || undefined} onChange={(event) => onShow({ ...show, to: event.target.value })} className={FIELD_TIGHT} data-history-to />
        </label>
        <label className="flex min-w-0 flex-1 items-center gap-1 text-label text-ink-quiet">
          SEARCH
          <input type="search" value={show.text} onChange={(event) => onShow({ ...show, text: event.target.value })} placeholder="title, channel or site" maxLength={80} className={`${FIELD_TIGHT} min-w-0 flex-1`} data-history-search />
        </label>
      </div>
      {chips.length > 0 ? (
        <ul aria-label="Active filters" data-history-chips className="flex flex-wrap items-center gap-1">
          {chips.map((chip) => (
            <li key={chip.id}>
              <button type="button" onClick={() => onShow(chip.without)} aria-label={`Remove filter: ${chip.label}`} className={FILTER_KEY_ON} data-chip={chip.id} {...explain(`Takes ${chip.label} off the log view.`, 'Each chip is one thing narrowing the log. The others stay.')}>
                {`${chip.label} ×`}
              </button>
            </li>
          ))}
          {!showIsAll(show) && chips.length > 1 ? (
            <li>
              <button type="button" onClick={() => onShow({ sources: [], kinds: [], finished: 'any', from: '', to: '', text: '' })} className={FILTER_KEY} data-chips-clear {...explain('Takes every chip off and shows the whole log.', 'Nothing is removed.')}>
                [ CLEAR ALL ]
              </button>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

/** `site` for the visit's own keys: FORGET THIS SITE and DON'T LEARN FROM THIS SITE. */
export function SiteKeys({ site, onDone }: { site: string; onDone: (words: string) => void }) {
  const [confirming, setConfirming] = useState(false);
  const forget = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setConfirming(false);
    const gone = await ruleSite(site, 'forget');
    onDone(gone === null ? 'COULD NOT DO THAT. TRY AGAIN.' : forgetWords(site, gone.gone, gone.later));
  };
  const dontLearn = async () => {
    const done = await ruleSite(site, 'dont-learn');
    onDone(done === null ? 'COULD NOT DO THAT. TRY AGAIN.' : `NOTHING FROM ${site.toUpperCase()} WILL STEER SUGGESTIONS. ITS LINES STAY IN THE LOG.`);
  };
  return (
    <div className="flex flex-wrap items-center gap-1">
      <button type="button" onClick={() => void forget()} onBlur={() => setConfirming(false)} className={PLATE} data-history-forget-site {...explain(confirming ? `Erases every ${site} line, and the lines of any site under it (youtube.com takes music.youtube.com too, and a YouTube Music watch is a youtube.com line, so forgetting one forgets all), with your Watch Later lines, and never takes another.` : `Asks first, then erases every ${site} line, and the lines of any site under it (youtube.com takes music.youtube.com too, and a YouTube Music watch is a youtube.com line, so forgetting one forgets all), with your Watch Later lines, and never takes another.`, 'Press again to confirm; clicking anywhere else cancels. TAKE BACK is in BRING IN YOUR HISTORY.', NOTE.undo)}>
        {confirming ? '[ YES, FORGET THIS SITE ]' : '[ FORGET THIS SITE ]'}
      </button>
      <button type="button" onClick={() => void dontLearn()} className={PLATE} data-history-dont-learn {...explain(`Keeps ${site} in your log but stops it steering suggestions.`, 'Its lines stay; the rule can be taken back.')}>
        [ DON&apos;T LEARN FROM THIS SITE ]
      </button>
    </div>
  );
}
