'use client';

import { freeAllSpace, keepRoom, letGoKept, letGoList } from '../lib/offline/keep-fetch';
import { keptBytes, keptGroups, persistWords, roomWords, sizeWords, type KeptThing } from '../lib/offline/keep-index';
import { PLATE } from '../lib/ui/controls';
import { NOTE } from '../lib/ui/explain';
import ConfirmKey from './ConfirmKey';
import { useKeep } from './KeepOfflineKey';

/**
 * KEPT OFFLINE, the DOWNLOADS window's second part (SPEC-listen-offline.md push 1, card R1205-23): what this account
 * keeps in this browser, by playlist and then the things kept on their own, each with its size and a [ × ]; the room
 * used ("1.2 GB OF 2 GB"); [ FREE SPACE ], which asks first; the MADE ROOM and NOT KEPT words of the last keep; and the
 * browser's refusal to keep the space, when it refused.
 */
export default function KeptOfflinePart({ userId }: { userId: string }) {
  const status = useKeep(userId);
  const kept = status.kept;
  const groups = keptGroups(kept);
  const warning = kept.length > 0 ? persistWords(status.persisted) : '';
  const working = status.working;

  return (
    <section aria-labelledby="kept-offline" className="flex flex-col gap-1 border-t border-dotted border-ink pt-2" data-kept-offline>
      <div className="flex flex-wrap items-center gap-2">
        <h3 id="kept-offline" className="text-label font-bold text-ink">
          KEPT OFFLINE
        </h3>
        <p className="text-label text-ink" data-kept-room>
          {roomWords(keptBytes(kept), keepRoom())}
        </p>
        {kept.length > 0 ? (
          <ConfirmKey
            label="[ FREE SPACE ]"
            question="[ YES, LET EVERYTHING GO ]"
            onConfirm={() => void freeAllSpace(userId)}
            what="Asks first, then lets go of everything kept offline in this browser."
            askingWhat="Lets go of every kept song and video now, to free the space."
            why="They stay online: play or keep them again any time."
            note={NOTE.undo}
            className={`${PLATE} ml-auto`}
            data-kept-free
          />
        ) : null}
      </div>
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
          NOTHING KEPT OFFLINE IN THIS BROWSER YET: [ KEEP OFFLINE ] IS BESIDE [ DOWNLOAD ].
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

function KeptRow({ one, userId }: { one: KeptThing; userId: string }) {
  return (
    <li className="flex items-center gap-2 text-label text-ink" data-kept-thing={one.thingId} title={one.title}>
      <span className="min-w-0 flex-1 truncate">{one.title || 'UNTITLED'}</span>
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
        askingWhat="Lets it go now: it stays online."
        className={PLATE}
        data-kept-forget
      />
    </li>
  );
}
