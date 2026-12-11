'use client';

/**
 * CARDBOT's LIVE view, push 2 (SPEC-cardbot.md, "LIVE: the connection line"): the line saying where the log reader stands,
 * the one key it needs (CONNECT LOGS FOLDER or RECONNECT), and before a folder is connected the one-time setup in words
 * for anyone without the setup file (D2). Push 3: the match itself below the line (`CardBotMatch`), [ FLOAT ] to open the
 * same lists in a small on-top window, and a quiet line on keeping the browser from putting LIVE to sleep.
 */

import CardBotMatch from './CardBotMatch';
import { connectionWords } from '../lib/cardbot/live/connection';
import type { KeepWord } from '../lib/cardbot/live/keeper';
import { connectLogsFolder, forgetLogsFolder, reconnectLogsFolder, type LiveView } from '../lib/cardbot/live/live';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

const KEY_EXPLAIN = {
  'CONNECT LOGS FOLDER': explain(
    'Opens the folder picker so CARDBOT can read the logs Hearthstone writes on this computer.',
    'Pick Hearthstone-Logs in your home folder. The browser only lets CARDBOT read it; nothing in it leaves this computer.',
  ),
  RECONNECT: explain(
    'Lets CARDBOT read your logs folder again.',
    'Browsers ask again after a restart or a while away. One press here, and the browser may ask you to allow it.',
  ),
} as const;

const FLOAT_EXPLAIN = explain(
  'Opens these lists in a small window that stays on top of other windows.',
  'Put it beside or over the game. One press each time CARDBOT opens; close it like any window.',
);

export type FloatKey = { can: boolean; open: boolean; press: () => void };

/** The setup by hand, for a computer without RUN-ME-hearthstone-logs (D2): the same changes the setup file makes. */
function SetupSteps() {
  return (
    <details className="flex flex-col gap-1 text-label wrap-anywhere text-ink" data-cardbot-setup-steps>
      <summary className="cursor-pointer">SETUP, ONCE, ON THE COMPUTER YOU PLAY ON</summary>
      <ol className="flex list-decimal flex-col gap-2 pl-6 pt-2">
        <li>Close Hearthstone.</li>
        <li>
          Open <code>%LOCALAPPDATA%\Blizzard\Hearthstone\log.config</code> in Notepad (make it if it isn&apos;t there) and add these lines:
          <pre className="pt-1">{'[Power]\nLogLevel=1\nFilePrinting=true\nConsolePrinting=true\nScreenPrinting=false\nVerbose=true'}</pre>
        </li>
        <li>
          In the game&apos;s folder (usually <code>C:\Program Files (x86)\Hearthstone</code>; if you installed the game elsewhere, use that folder), open{' '}
          <code>client.config</code> (make it if it isn&apos;t there) and add:
          <pre className="pt-1">{'[Log]\nFileSizeLimit.Int=-1'}</pre>
          Without it the game cuts its log at about 10 MB, around the third match.
        </li>
        <li>
          Make a folder called <code>Hearthstone-Logs</code> in your home folder, move everything in the game&apos;s <code>Logs</code> folder into it, delete the
          empty <code>Logs</code> folder, then in a Command Prompt opened as administrator type (with your game folder if it is elsewhere):
          <pre className="whitespace-pre-wrap pt-1">{'mklink /J "C:\\Program Files (x86)\\Hearthstone\\Logs" "%USERPROFILE%\\Hearthstone-Logs"'}</pre>
          Browsers won&apos;t let a page read inside Program Files, so the game&apos;s logs go to a folder in your home folder instead.
        </li>
        <li>Start Hearthstone, press CONNECT LOGS FOLDER and pick Hearthstone-Logs in your home folder.</li>
      </ol>
    </details>
  );
}

export default function CardBotLive({ live, float, kept = {} }: { live: LiveView; float: FloatKey; kept?: Record<string, KeepWord> }) {
  const connection = connectionWords(live.status, new Date());
  const status = live.status;
  // Push 4: under a finished match, whether it was kept in HISTORY (or why not).
  const keptWord =
    status.kind === 'connected' && live.match?.over && live.match.clock.start !== null ? (kept[`${status.folder}/${live.match.clock.start}`] ?? null) : null;
  const picked = 'picked' in status ? status.picked : null;
  const press = connection.key === 'RECONNECT' ? reconnectLogsFolder : connectLogsFolder;
  // What a screen reader is told: the line in words, without the log's size, which changes all through a match.
  const said = connection.state === 'in-match' ? 'IN A MATCH' : connection.state === 'waiting' ? 'CONNECTED, WAITING FOR A MATCH' : connection.line;
  const result = status.kind === 'connected' && live.match?.over && live.match.result ? `MATCH OVER: ${live.match.result}` : null;

  return (
    <div
      className="flex flex-col gap-2 px-2"
      data-cardbot-live={connection.state}
      data-live-kind={status.kind}
      data-live-finished={status.kind === 'connected' ? status.finished : 0}
      data-live-lines={live.lines}
      data-live-refused={live.refused}
    >
      <p role="status" className="sr-only" data-cardbot-said>
        {[said, result, keptWord?.line].filter(Boolean).join('. ')}
      </p>
      <div className="flex flex-wrap items-center gap-2 py-1 text-label text-ink">
        <p className="min-w-0 flex-1" data-cardbot-connection>
          {connection.line}
        </p>
        {connection.key !== null && (
          <button type="button" className={PLATE} onClick={() => void press()} data-cardbot-key={connection.key} {...KEY_EXPLAIN[connection.key]}>
            [ {connection.key} ]
          </button>
        )}
      </div>

      {status.kind === 'connected' && (
        <div className="flex flex-wrap items-center gap-2 text-label text-ink">
          <p className="min-w-0 flex-1" data-cardbot-live-count>
            {status.finished === 1 ? '1 MATCH' : `${status.finished} MATCHES`} FINISHED IN THIS LOG
            {live.match && !status.inMatch ? '; THE LAST ONE IS BELOW' : ''}
          </p>
          {float.can ? (
            <button type="button" className={PLATE} onClick={float.press} data-cardbot-float={float.open ? 'open' : 'closed'} {...FLOAT_EXPLAIN}>
              [ {float.open ? 'FLOAT IS OPEN' : 'FLOAT'} ]
            </button>
          ) : (
            <span className="text-ink-quiet" data-cardbot-float="unsupported">
              FLOAT NEEDS CHROME OR EDGE 116 OR LATER
            </span>
          )}
        </div>
      )}

      {keptWord ? (
        <p className="text-label text-ink" data-cardbot-kept={keptWord.state}>
          {keptWord.line}
        </p>
      ) : null}

      {status.kind === 'connected' && live.match ? <CardBotMatch match={live.match} /> : null}

      {picked !== null && status.kind !== 'ask' && (
        <div className="flex flex-wrap items-center gap-2 text-label text-ink">
          <span className="text-ink-quiet">FOLDER: {picked}</span>
          <button
            type="button"
            className={PLATE}
            onClick={() => void forgetLogsFolder()}
            data-cardbot-forget
            {...explain('Stops reading and lets go of this folder in this browser.', 'Nothing is deleted from the folder. Connect it again any time.')}
          >
            [ FORGET FOLDER ]
          </button>
        </div>
      )}

      {(status.kind === 'none' || status.kind === 'empty' || status.kind === 'no-log') && <SetupSteps />}

      <p className="text-label text-ink-quiet">
        LIVE reads the log Hearthstone writes on this computer, in this browser only: nothing from it is sent anywhere. Checked in Edge with a test folder; a real
        logs folder is untried until your first connect.
      </p>
      <p className="text-label text-ink-quiet" data-cardbot-never-sleep>
        Edge may put a background tab to sleep, and a sleeping tab stops following the match: open CARDBOT as its own window (the CARDBOT key in the installed app),
        or add debaser.site to Edge&apos;s never-sleep list (Settings, System and performance).
      </p>
    </div>
  );
}
