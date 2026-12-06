'use client';

/**
 * MENU > ON THE SERVER (push 5, SPEC-pixel-mode.md "The server plan"): this project's server versions (newest first, KEPT marked), KEEP
 * THIS VERSION, open an older one as a project of its own, and every other project this person keeps on the server, to open in a
 * browser that hasn't got it. Signed out, it says how to keep work on the server; the browser copy works either way.
 */
import { useEffect, useState } from 'react';
import { formatStamp } from '../../lib/forum/format';
import { serverKeeper, serverWords } from '../../lib/animate/server-keeper';
import type { ServerProject, ServerVersion } from '../../lib/animate/server-repository';
import { useStudio } from '../../lib/animate/store';
import { PLATE_MEDIUM } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { AnimatePanelFrame } from './AnimatePanels';

// A no-break space keeps the number with its unit; the line wraps at the dots instead.
const size = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export default function AnimateServerPanel() {
  const localId = useStudio((state) => state.project.id);
  const serverState = useStudio((state) => state.serverState);
  const keptAt = useStudio((state) => state.serverKeptAt);
  const [mine, setMine] = useState<{ project: ServerProject; versions: ServerVersion[] } | null>(null);
  const [others, setOthers] = useState<ServerProject[] | null>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    void serverKeeper.versionsOf(localId).then((found) => live && setMine(found));
    void serverKeeper.projects().then((rows) => live && setOthers(rows === null ? null : rows.filter((row) => row.localId !== localId)));
    return () => {
      live = false;
    };
  }, [localId, keptAt, round]);

  const on = serverKeeper.door !== null;
  return (
    <AnimatePanelFrame title="ON THE SERVER">
      <div className="flex flex-col gap-2" data-animate-server-panel>
        <p role="status" data-animate-server={serverState}>
          {serverWords(serverState, keptAt) || 'SERVER KEEPING IS NOT ON FOR THIS ACCOUNT YET: YOUR WORK IS SAVED IN THIS BROWSER.'}
        </p>
        {on && (
          <>
            <p>EVERY MINUTE OR SO OF WORK BECOMES A VERSION. THE NEWEST 10 STAY, AND EVERY KEPT ONE.</p>
            <div>
              <button
                type="button"
                className={PLATE_MEDIUM}
                data-animate-server-keep
                onClick={() => void serverKeeper.keep(true).then(() => setRound((n) => n + 1))}
                {...explain('Keeps this project on the server now, as a version that never falls out.', 'Ctrl+S does the same as well as saving a file.')}
              >
                [ KEEP THIS VERSION ]
              </button>
            </div>
            <h3 className="text-title text-accent-ink">THIS PROJECT</h3>
            {mine === null || mine.versions.length === 0 ? (
              <p>NO VERSIONS ON THE SERVER YET.</p>
            ) : (
              <ul className="flex flex-col gap-1" data-animate-server-versions>
                {mine.versions.map((version) => (
                  <li key={version.id} className="flex flex-wrap items-center gap-2" data-animate-server-version={version.kept ? 'kept' : 'plain'}>
                    <span className="min-w-0 flex-1 break-words">
                      {formatStamp(version.createdAt)} · {size(version.bytes)}
                      {version.kept ? ' · KEPT' : ''}
                      {version.id === mine.project.headVersion ? ' · NEWEST' : ''}
                    </span>
                    <button
                      type="button"
                      className={PLATE_MEDIUM}
                      onClick={() => void serverKeeper.door?.keepVersion(version.id, !version.kept).then(() => setRound((n) => n + 1))}
                      {...explain(version.kept ? 'Lets this version fall out again once there are 10 newer ones.' : 'Keeps this version for good: it never falls out.', 'Only the server copy changes.')}
                    >
                      {version.kept ? '[ UNKEEP ]' : '[ KEEP ]'}
                    </button>
                    <button
                      type="button"
                      className={PLATE_MEDIUM}
                      onClick={() => void serverKeeper.open(version, `${mine.project.localId}`)}
                      {...explain('Opens this version as a project of its own.', 'The project you have now stays as it is.')}
                    >
                      [ OPEN A COPY ]
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <h3 className="text-title text-accent-ink">YOUR OTHER PROJECTS ON THE SERVER</h3>
            {others === null || others.length === 0 ? (
              <p>NONE.</p>
            ) : (
              <ul className="flex flex-col gap-1" data-animate-server-projects>
                {others.map((row) => (
                  <li key={row.id} className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 flex-1 break-words">
                      {row.name} · {row.width} x {row.height}
                      {row.pixel ? ' · PIXEL' : ''} · {formatStamp(row.updatedAt)}
                    </span>
                    <button
                      type="button"
                      className={PLATE_MEDIUM}
                      disabled={row.headVersion === null}
                      onClick={() =>
                        void serverKeeper.door?.listVersions(row.id).then((found) => {
                          const newest = found.ok ? found.value.find((v) => v.id === row.headVersion) : undefined;
                          if (newest) void serverKeeper.open(newest, row.localId);
                        })
                      }
                      {...explain('Opens the newest server version of this project.', 'In a browser that has not got it, it carries on as the same project; where it is here already, it opens as a copy.')}
                    >
                      [ OPEN ]
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </AnimatePanelFrame>
  );
}
