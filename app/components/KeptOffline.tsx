'use client';

import { freeAllSpace, keepRoom, letGoKept, letGoList, openPc, pickPc, stopPc, type PcStatus } from '../lib/offline/keep-fetch';
import { browserBytes, keptBytes, keptGroups, persistWords, roomWords, sizeWords, type KeptThing } from '../lib/offline/keep-index';
import { PLATE } from '../lib/ui/controls';
import { NOTE, explain } from '../lib/ui/explain';
import ConfirmKey from './ConfirmKey';
import { useKeep } from './KeepOfflineKey';

/**
 * KEPT OFFLINE, the DOWNLOADS window's second part (SPEC-listen-offline.md push 1, card R1205-23): what this account
 * keeps in this browser, by playlist and then the things kept on their own, each with its size and a [ × ]; the room
 * used ("1.2 GB OF 2 GB"); [ FREE SPACE ], which asks first; the MADE ROOM and NOT KEPT words of the last keep; and the
 * browser's refusal to keep the space, when it refused. [ KEEP ON THIS PC ] (push 3): the same songs as plain files in a
 * folder of the person's own.
 */
export default function KeptOffline({ userId }: { userId: string }) {
  const status = useKeep(userId);
  const kept = status.kept;
  const groups = keptGroups(kept);
  const pcOn = status.pc.state === 'on';
  const warning = kept.length > 0 && !pcOn && status.pc.state !== 'ask' ? persistWords(status.persisted, status.pc.state !== 'unable') : '';
  const held = browserBytes(kept);
  const working = status.working;

  return (
    <section aria-labelledby="kept-offline" className="flex flex-col gap-1 border-t border-dotted border-ink pt-2" data-kept-offline>
      <div className="flex flex-wrap items-center gap-2">
        <h3 id="kept-offline" className="text-label font-bold text-ink">
          KEPT OFFLINE
        </h3>
        <p className="text-label text-ink" data-kept-room>
          {roomWords(held, keepRoom())}
        </p>
        {held > 0 ? (
          <ConfirmKey
            label="[ FREE SPACE ]"
            question="[ YES, LET EVERYTHING GO ]"
            onConfirm={() => void freeAllSpace(userId)}
            what="Asks first, then lets go of everything kept offline in this browser."
            askingWhat="Lets go of every kept song and video in this browser now, to free the space."
            why={pcOn ? 'The files in your own folder stay, and play from there.' : 'They stay online: play or keep them again any time.'}
            note={NOTE.undo}
            className={`${PLATE} ml-auto`}
            data-kept-free
          />
        ) : null}
      </div>
      {status.loaded ? <OnThisPc pc={status.pc} kept={kept} userId={userId} /> : null}
      {warning === '' ? null : (
        <p className="text-label font-bold text-ink" data-kept-persist>
          {warning}
        </p>
      )}
      {working === null ? null : (
        <p className="text-label font-bold text-ink" role="status" data-kept-working>
          {`KEEPING ${working.title.toUpperCase()} · ${working.percent === null ? working.words : `${working.words} ${working.percent}%`}${working.waiting > 0 ? ` · ${working.waiting} MORE WAITING` : ''}`}
        </p>
      )}
      {status.madeRoom === '' ? null : (
        <p className="text-label font-bold text-ink" data-kept-made-room>
          {status.madeRoom}
        </p>
      )}
      {status.notKept.map((one, at) => (
        <p key={`${at}-${one.title}`} className="text-label text-ink" data-kept-not-kept>
          {`NOT KEPT: ${one.title.toUpperCase()} · ${one.words}`}
        </p>
      ))}
      {!status.loaded ? (
        <p className="p-2 text-label font-bold text-ink">READING WHAT IS KEPT...</p>
      ) : kept.length === 0 ? (
        <p className="p-2 text-label text-ink" data-kept-empty>
          NOTHING KEPT OFFLINE IN THIS BROWSER YET: <span className="whitespace-nowrap">[ KEEP OFFLINE ]</span> IS BESIDE <span className="whitespace-nowrap">[ DOWNLOAD ].</span>
        </p>
      ) : (
        groups.map((group) => (
          <div key={group.listId ?? 'single'} className="flex flex-col" data-kept-group={group.listId ?? 'single'}>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-label font-bold text-ink">{group.listId === null ? 'KEPT ON THEIR OWN' : (status.listNames[group.listId] ?? 'A PLAYLIST').toUpperCase()}</h4>
              <span className="text-label text-ink">{`${group.things.length} ${group.things.every((one) => one.form === 'audio') ? 'SONG' : 'THING'}${group.things.length === 1 ? '' : 'S'} · ${sizeWords(keptBytes(group.things))}`}</span>
              {group.listId === null ? null : (
                <ConfirmKey
                  label="[ × ]"
                  question="[ YES, LET IT GO ]"
                  name={`Let go of the playlist ${status.listNames[group.listId] ?? ''} kept offline`}
                  askingName="Press again to let this playlist go"
                  onConfirm={() => void letGoList(userId, group.listId as string)}
                  what="Asks first, then lets go of this playlist's kept songs."
                  askingWhat="Lets go of them now. A song another kept playlist holds stays."
                  className={PLATE}
                  data-kept-list-forget
                />
              )}
            </div>
            <ul>
              {group.things.map((one) => (
                <KeptRow key={`${group.listId ?? 'single'}-${one.key}`} one={one} userId={userId} />
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}

/**
 * KEEP ON THIS PC (SPEC-listen-offline.md push 3): the folder of the person's own that every kept thing also goes into as
 * a plain file, with each kept playlist's .m3u8 beside them. One line: the key, or the folder and what is in it.
 */
function OnThisPc({ pc, kept, userId }: { pc: PcStatus; kept: readonly KeptThing[]; userId: string }) {
  const there = kept.filter((one) => one.pc !== undefined);
  const lost = pc.state === 'lost';
  return (
    <div className="flex flex-wrap items-center gap-2" data-kept-pc={pc.state}>
      {pc.state === 'unable' ? (
        <p className="text-label text-ink">KEEP ON THIS PC NEEDS CHROME, EDGE OR OPERA. IN THIS BROWSER, A PLAYLIST&apos;S <span className="whitespace-nowrap">[ DOWNLOAD ]</span> SAVES ITS SONGS AS A ZIP.</p>
      ) : pc.state === 'none' ? (
        <button
          type="button"
          className={PLATE}
          onClick={() => void pickPc(userId)}
          data-kept-pc-pick
          {...explain('Pick a folder on this computer: everything kept is also put there as plain files, with a playlist file for each playlist.', 'Any player opens them, even without the site. If the browser ever clears its own space, pick the same folder and it is all read back.')}
        >
          [ KEEP ON THIS PC ]
        </button>
      ) : (
        <>
          <p className="min-w-0 text-label text-ink" data-kept-pc-words>
            <span className="font-bold">ON THIS PC: </span>
            {lost
              ? `THE FOLDER "${pc.name}" IS NOT WHERE IT WAS.`
              : pc.state === 'ask'
                ? `THE FOLDER "${pc.name}". THE BROWSER ASKS YOU ONCE MORE BEFORE IT IS USED.`
                : `THE FOLDER "${pc.name}" · ${there.length} ${there.length === 1 ? 'FILE' : 'FILES'} · ${sizeWords(keptBytes(there))}`}
          </p>
          {pc.state === 'on' ? null : (
            <button
              type="button"
              className={PLATE}
              onClick={() => void (lost ? pickPc(userId) : openPc(userId))}
              data-kept-pc-open
              {...explain(lost ? 'Pick the folder again, where it is now.' : 'The browser asks if this site may use the folder: press Allow.', lost ? undefined : 'Press "Allow on every visit" there, and it does not ask again.')}
            >
              {lost ? '[ PICK IT AGAIN ]' : '[ OPEN IT AGAIN ]'}
            </button>
          )}
          <ConfirmKey
            label="[ STOP ]"
            question="[ YES, STOP ]"
            name="Stop keeping things in the folder"
            askingName="Press again to stop keeping things in the folder"
            onConfirm={() => void stopPc(userId)}
            what="Asks first, then stops putting things in this folder."
            askingWhat="Stops now. Every file in the folder stays."
            className={PLATE}
            data-kept-pc-stop
          />
        </>
      )}
      {pc.said === '' ? null : (
        <p className="basis-full text-label font-bold text-ink" role="status" data-kept-pc-said>
          {pc.said}
        </p>
      )}
    </div>
  );
}

function KeptRow({ one, userId }: { one: KeptThing; userId: string }) {
  return (
    <li className="flex items-center gap-2 text-label text-ink" data-kept-thing={one.thingId} title={one.title}>
      <span className="min-w-0 flex-1 truncate">{one.title || 'UNTITLED'}</span>
      {one.pcOnly === true ? (
        <span className="shrink-0 font-bold" data-kept-pc-only {...explain('Only in your own folder now: it takes no room in the browser.')}>
          ON THIS PC ·
        </span>
      ) : null}
      <span className="shrink-0">{one.form === 'video' ? 'VIDEO' : 'SONG'}</span>
      <span className="w-16 shrink-0 text-right tabular-nums" data-kept-size>
        {sizeWords(one.bytes)}
      </span>
      <ConfirmKey
        label="[ × ]"
        question="[ YES ]"
        name={`Let go of ${one.title}`}
        askingName={`Press again to let ${one.title} go`}
        onConfirm={() => void letGoKept(userId, one.key)}
        what="Asks first, then lets this one go from the browser."
        askingWhat={one.pc === undefined ? 'Lets it go now: it stays online.' : 'Lets it go now: it stays online, and its file stays in your folder.'}
        className={PLATE}
        data-kept-forget
      />
    </li>
  );
}
