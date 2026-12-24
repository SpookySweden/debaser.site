'use client';

/**
 * MENU > ON THE SERVER (push 5, SPEC-pixel-mode.md "The server plan"): this project's server versions (newest first, KEPT marked), KEEP
 * THIS VERSION, open an older one as a project of its own, and every other project this person keeps on the server, to open in a
 * browser that hasn't got it. Signed out, it says how to keep work on the server; the browser copy works either way.
 */
import { useEffect, useState } from 'react';
import { formatStamp } from '../../lib/forum/format';
import { serverKeeper, serverWords } from '../../lib/animate/server-keeper';
import { SERVER_WORDS, type ServerProject, type ServerShare, type ServerVersion } from '../../lib/animate/server-repository';
import { makeShareLink, shareUrl, tokenFor, updateShareLink } from '../../lib/animate/share-link';
import { useStudio } from '../../lib/animate/store';
import { PLATE_MEDIUM, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { NewerKeys } from './AnimateBars';
import { AnimatePanelFrame } from './AnimatePanels';

// A no-break space keeps the number with its unit; the line wraps at the dots instead.
/**
 * SHARE LINK: one link per drawing. It shows what is on screen when it's made (kept on the server first, as a KEPT version); UPDATE LINK
 * shows newer work on the same link; TURN OFF LINK closes it at once; NEW LINK turns the old one off and makes another. The link's secret
 * stays in the browser that made it, so another browser can only make a NEW LINK to copy.
 */
function ShareSection({ localId, round, onChange }: { localId: string; round: number; onChange: () => void }) {
  const [share, setShare] = useState<ServerShare | null>(null);
  const [made, setMade] = useState<{ shareId: string; token: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const [versions, setVersions] = useState<ServerVersion[]>([]);

  useEffect(() => {
    let live = true;
    void serverKeeper.versionsOf(localId).then(async (found) => {
      if (!live || found === null) return;
      setVersions(found.versions);
      const got = await serverKeeper.door?.getShare(found.project.id);
      if (live && got?.ok) setShare(got.value);
    });
    return () => {
      live = false;
    };
  }, [localId, round]);

  /** What is on screen goes up as a KEPT version first, so the link shows exactly that. */
  const run = async (work: (project: ServerProject, version: ServerVersion) => Promise<string>) => {
    const door = serverKeeper.door;
    if (door === null || busy) return;
    setBusy(true);
    setSaid('');
    try {
      // Not kept: the link would show an older drawing than the one on screen.
      if (!(await serverKeeper.keep(true))) {
        setSaid(useStudio.getState().serverState === 'newer' ? SERVER_WORDS.newer : SERVER_WORDS.failed);
        return;
      }
      const found = await serverKeeper.versionsOf(localId);
      const head = found?.versions.find((v) => v.id === found.project.headVersion);
      setSaid(found && head ? await work(found.project, head) : 'KEEP A VERSION ON THE SERVER FIRST.');
    } finally {
      setBusy(false);
      onChange();
    }
  };

  const make = () =>
    run(async (project, version) => {
      const door = serverKeeper.door;
      if (door === null) return '';
      const link = await makeShareLink(door, project, version);
      if (!link.ok) return link.why;
      setMade({ shareId: link.value.share.id, token: link.value.token });
      return 'LINK MADE. ANYONE WITH IT CAN WATCH THIS DRAWING.';
    });
  const update = () =>
    run(async (_project, version) => {
      const door = serverKeeper.door;
      if (door === null || share === null) return '';
      const updated = await updateShareLink(door, share, version);
      return updated.ok ? 'THE LINK NOW SHOWS THIS VERSION.' : updated.why;
    });
  const change = async (what: { isOn?: boolean; allowDownload?: boolean }, words: string) => {
    const door = serverKeeper.door;
    if (door === null || share === null) return;
    const changed = await door.changeShare(share.id, what);
    setSaid(changed.ok ? words : changed.why);
    onChange();
  };

  const token = share === null ? null : made?.shareId === share.id ? made.token : tokenFor(share.id);
  const url = token === null || typeof window === 'undefined' ? null : shareUrl(token, window.location.origin);
  return (
    <section className="flex flex-col gap-1" data-animate-share-section={share === null ? 'none' : share.isOn ? 'on' : 'off'}>
      <h3 className="text-title text-accent-ink">SHARE LINK</h3>
      {share === null || !share.isOn ? (
        <>
          <p>{share === null ? 'NOBODY CAN SEE THIS DRAWING. A LINK LETS ANYONE WHO HAS IT WATCH IT PLAY.' : 'THE LINK IS OFF: NOBODY CAN OPEN IT.'}</p>
          <div>
            <button
              type="button"
              className={PLATE_MEDIUM}
              disabled={busy}
              data-animate-share-make
              onClick={() => void make()}
              {...explain('Makes a link that plays this drawing, as it is now, to anyone who has it.', 'It is never listed anywhere; you can turn it off at once.')}
            >
              {share === null ? '[ SHARE LINK ]' : '[ NEW LINK ]'}
            </button>
          </div>
        </>
      ) : (
        <>
          {url !== null ? (
            <div className="flex flex-wrap items-center gap-2">
              <input readOnly value={url} aria-label="The share link" className="min-w-0 flex-1 border-line border-ink bg-paper px-1 text-key" data-animate-share-url onFocus={(event) => event.currentTarget.select()} />
              <button type="button" className={PLATE_MEDIUM} onClick={() => void navigator.clipboard?.writeText(url).then(() => setSaid('COPIED.'))} {...explain('Copies the link to the clipboard.', 'Send it to whoever should see this drawing.')}>
                [ COPY ]
              </button>
            </div>
          ) : (
            <p>THE LINK WAS MADE IN ANOTHER BROWSER. NEW LINK MAKES ONE TO COPY HERE (THE OLD ONE GOES OFF).</p>
          )}
          <p>
            SHOWS THE VERSION OF {formatStamp(versions.find((v) => v.id === share.version)?.createdAt ?? share.updatedAt)} · OPENED {share.opens}{' '}
            {share.opens === 1 ? 'TIME' : 'TIMES'}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={PLATE_MEDIUM} disabled={busy} data-animate-share-update onClick={() => void update()} {...explain('The same link now shows the drawing as it is now.', 'Whoever has it sees the newer work.')}>
              [ UPDATE LINK ]
            </button>
            <button type="button" className={PLATE_MEDIUM} disabled={busy} data-animate-share-off onClick={() => void change({ isOn: false }, 'THE LINK IS OFF.')} {...explain('Turns the link off at once.', 'Nobody can open it any more.')}>
              [ TURN OFF LINK ]
            </button>
            <button type="button" className={PLATE_MEDIUM} disabled={busy} data-animate-share-new onClick={() => void make()} {...explain('Turns this link off and makes a new one.', 'For when the old one went somewhere it should not.')}>
              [ NEW LINK ]
            </button>
            <button
              type="button"
              aria-pressed={share.allowDownload}
              className={share.allowDownload ? PLATE_PRESSED : PLATE_MEDIUM}
              data-animate-share-download
              onClick={() => void change({ allowDownload: !share.allowDownload }, share.allowDownload ? 'NO DOWNLOAD KEYS ON THE LINK.' : 'THE LINK HAS DOWNLOAD GIF AND PNG KEYS.')}
              {...explain(share.allowDownload ? 'Takes the download keys off the link.' : 'Adds DOWNLOAD GIF and PNG keys to the link.', 'Whatever is on screen can still be screenshotted.')}
            >
              [ ALLOW DOWNLOAD ]
            </button>
          </div>
        </>
      )}
      {said !== '' && (
        <p role="status" data-animate-share-said>
          {said}
        </p>
      )}
    </section>
  );
}

const size = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export default function AnimateServerPanel() {
  const localId = useStudio((state) => state.project.id);
  const serverState = useStudio((state) => state.serverState);
  const keptAt = useStudio((state) => state.serverKeptAt);
  const [mine, setMine] = useState<{ project: ServerProject; versions: ServerVersion[] } | null>(null);
  const [others, setOthers] = useState<ServerProject[] | null>(null);
  const [round, setRound] = useState(0);
  const [refused, setRefused] = useState<string | null>(null);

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
        <NewerKeys />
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
                      onClick={() =>
                        void serverKeeper.setKept(version, !version.kept).then((why) => {
                          setRefused(why);
                          setRound((n) => n + 1);
                        })
                      }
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
            {refused !== null && (
              <p role="status" data-animate-server-refused>
                {refused}
              </p>
            )}
            <ShareSection localId={localId} round={round} onChange={() => setRound((n) => n + 1)} />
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
