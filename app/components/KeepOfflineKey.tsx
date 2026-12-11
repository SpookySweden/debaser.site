'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { Playlist } from '../lib/audio/library';
import { estimateWords, keepKey, keptFor, type KeepForm, type PlayAsk } from '../lib/offline/keep-index';
import {
  emptyKeepStatus,
  everySongFound,
  followKeptList,
  keepStatus,
  keepThings,
  playlistKeepAsks,
  showKeepOf,
  subscribeKeep,
  type KeepAsk,
  type KeepStatus,
} from '../lib/offline/keep-fetch';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { webTrackNow } from '../lib/web/web-track-lookup';
import { useMusicPlayer } from './MusicPlayerProvider';

/**
 * KEEP OFFLINE (SPEC-listen-offline.md push 1, card R1205-23; Luke, 2026-12-06: "1a, but it can also be kept on their pc
 * in their file system if they want to prevent wiping"): keeps a playlist's songs, or one thing, in this browser, in the
 * 2 GB room every kept thing shares (Luke's A1). Signed-in members only: the parents draw it only with an account.
 * What is kept shows in DOWNLOADS (Ctrl+J), KEPT OFFLINE, with its size and a [ × ].
 */

/** This account's keep, shown (null: signed out, nothing shown). */
export function useKeep(account: string | null): KeepStatus {
  useEffect(() => showKeepOf(account), [account]);
  const status = useSyncExternalStore(subscribeKeep, keepStatus, emptyKeepStatus);
  return status.account === account ? status : emptyKeepStatus();
}

/**
 * KEPT (SPEC-listen-offline.md push 2): a quiet mark on a row whose song or video is kept in this browser for the signed-in
 * account (the music bar shows its keep). It plays from here, with or without a connection. `audio`: kept either way.
 */
export function KeptMark({ ask, want = 'audio', className = '' }: { ask: PlayAsk; want?: KeepForm; className?: string }) {
  const status = useSyncExternalStore(subscribeKeep, keepStatus, emptyKeepStatus);
  if (status.account === null || keptFor(status.kept, ask, want, status.pc.state === 'on') === undefined) return null;
  return (
    <span className={`shrink-0 font-bold text-ink ${className}`} data-kept-mark {...explain('KEPT: it is kept in this browser, and plays from here, with or without a connection.', 'DOWNLOADS (Ctrl+J), KEPT OFFLINE, lists what is kept.')}>
      KEPT
    </span>
  );
}

const FOLLOW_ASK = (adding: number) => `${adding} SONGS WERE ADDED TO THIS KEPT PLAYLIST SINCE. KEEP THEM TOO?`;

function workingWords(status: KeepStatus): string | null {
  const working = status.working;
  if (working === null) return null;
  const how = working.percent === null ? working.words : `${working.words} ${working.percent}%`;
  return `KEEPING ${working.title.toUpperCase()} · ${how}${working.waiting > 0 ? ` · ${working.waiting} MORE WAITING` : ''}`;
}

function endWords(kept: number, notKept: { title: string; words: string }[], madeRoom: string, noun: 'SONG' | 'THING' = 'THING'): string {
  const parts = [kept > 0 || notKept.length === 0 ? `KEPT OFFLINE ✓ ${kept} ${noun}${kept === 1 ? '' : 'S'}` : ''];
  if (notKept.length > 0) parts.push(`NOT KEPT: ${notKept.map((one) => `${one.title.toUpperCase()} (${one.words})`).join('; ')}`);
  if (madeRoom !== '') parts.push(madeRoom);
  return parts.filter((part) => part !== '').join(' · ');
}

/** On a playlist row (owner and visitor), beside DOWNLOAD: every song in it, kept as that playlist. */
export function KeepPlaylistKey({ list, userId }: { list: Playlist; userId: string }) {
  const player = useMusicPlayer();
  const status = useKeep(userId);
  const [said, setSaid] = useState<string | null>(null);
  const [keeping, setKeeping] = useState(false);
  // The follow's question for a playlist over 50 songs: how many were added, and the answer's resolver.
  const [asking, setAsking] = useState<{ adding: number; answer: (yes: boolean) => void } | null>(null);
  const byId = useMemo(() => new Map(player.queue.map((track) => [track.id, track])), [player.queue]);
  const { asks, allFound } = useMemo(() => {
    const find = (id: string) => byId.get(id) ?? webTrackNow(id) ?? undefined;
    return { asks: playlistKeepAsks(list, find), allFound: everySongFound(list, find) };
  }, [list, byId]);
  // The songs that can be kept, once each (a song twice in the list, a link to another site's page: not counted).
  const wanted = useMemo(() => new Set(asks.filter((ask) => ask.source.kind !== 'none').map((ask) => keepKey(userId, ask.thingId, ask.form))), [asks, userId]);
  const total = wanted.size;
  const keptHere = status.kept.filter((one) => one.lists.includes(list.id) && wanted.has(one.key)).length;

  // A kept playlist follows its playlist on each visit (asked first over 50 songs).
  const loaded = status.loaded;
  useEffect(() => {
    if (!loaded || asks.length === 0) return;
    void followKeptList(userId, { id: list.id, name: list.name }, asks, (adding) => new Promise<boolean>((answer) => setAsking({ adding, answer })), allFound);
  }, [loaded, userId, list.id, list.name, asks, allFound]);

  function answer(yes: boolean) {
    asking?.answer(yes);
    setAsking(null);
  }

  async function keep() {
    setKeeping(true);
    setSaid('STARTING…');
    try {
      const outcome = await keepThings(userId, asks, { id: list.id, name: list.name });
      setSaid(endWords(outcome.kept, outcome.notKept, outcome.madeRoom, 'SONG'));
    } finally {
      setKeeping(false);
    }
  }

  const working = status.working;
  const mine = working !== null && asks.some((ask) => ask.title === working.title);
  const now = mine ? workingWords(status) : said;
  const all = keptHere > 0 && keptHere >= total;
  return (
    <>
      <button
        type="button"
        className={keptHere > 0 ? PLATE_PRESSED : PLATE}
        aria-pressed={keptHere > 0}
        aria-label={keptHere > 0 ? `${list.name}: ${keptHere} of ${total} songs kept offline${all ? '' : '. Keep the rest'}` : `Keep ${list.name} offline in this browser`}
        disabled={total === 0 || keeping || all}
        onClick={() => void keep()}
        data-playlist-keep={keptHere > 0 ? (all ? 'all' : 'some') : 'none'}
        {...explain(
          keptHere > 0 ? 'Kept in this browser: these songs play with no connection. A song added to the playlist is kept on your next visit.' : 'Keeps every song of this playlist in this browser, one at a time, to play with no connection.',
          'Up to 2 GB for everything you keep; past it, what you played longest ago makes room. See them in DOWNLOADS (Ctrl+J).',
        )}
      >
        {keptHere > 0 ? (all ? '[ KEPT OFFLINE ✓ ]' : `[ KEEP OFFLINE · ${keptHere} OF ${total} ]`) : '[ KEEP OFFLINE ]'}
      </button>
      {asking === null ? null : (
        <span className="flex w-full flex-wrap items-center gap-2 text-label font-bold text-ink" role="group" aria-label="Keep the songs added since" data-playlist-keep-ask>
          {FOLLOW_ASK(asking.adding)}
          <button type="button" className={PLATE} onClick={() => answer(true)} data-playlist-keep-ask-yes {...explain('Keeps the songs added to this playlist since you kept it.')}>
            [ YES, KEEP THEM ]
          </button>
          <button type="button" className={PLATE} onClick={() => answer(false)} data-playlist-keep-ask-no {...explain('Leaves them online only, for this visit.')}>
            [ NOT NOW ]
          </button>
        </span>
      )}
      {now === null ? null : (
        <p className="w-full text-label font-bold text-ink" role="status" data-playlist-keep-said>
          {now}
        </p>
      )}
    </>
  );
}

/**
 * On one thing (a MEDIA row's opened area, a song's keys). `askFor` makes the thing to keep in a form; `forms` is what
 * it can be kept as: a video that can be both offers SONG ONLY (first) or VIDEO, each with the size it will take.
 */
export function KeepThingKey({ userId, title, forms, seconds, askFor }: { userId: string; title: string; forms: readonly KeepForm[]; seconds: number | null; askFor: (form: KeepForm) => KeepAsk }) {
  const status = useKeep(userId);
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  const thingId = askFor(forms[0] ?? 'audio').thingId;
  const video = forms.length > 1;
  // Kept on its own: one kept only by a playlist can be pressed here too (no second fetch), so letting the playlist go
  // leaves it kept.
  const keptAs = (form: KeepForm) => status.kept.some((one) => one.key === keepKey(userId, thingId, form) && one.own);
  const kept = forms.some(keptAs);
  const [keeping, setKeeping] = useState(false);

  async function keep(form: KeepForm) {
    setOpen(false);
    setKeeping(true);
    setSaid('STARTING…');
    try {
      const outcome = await keepThings(userId, [askFor(form)]);
      setSaid(endWords(outcome.kept, outcome.notKept, outcome.madeRoom));
    } finally {
      setKeeping(false);
    }
  }

  const now = keeping && status.working?.title === title ? workingWords(status) : said;
  return (
    <>
      <button
        type="button"
        className={kept || open ? PLATE_PRESSED : PLATE}
        aria-pressed={kept}
        aria-expanded={video ? open : undefined}
        aria-label={kept ? `${title} is kept offline` : `Keep ${title} offline in this browser`}
        disabled={keeping || (kept && !video)}
        onClick={() => (video ? setOpen(!open) : void keep(forms[0] ?? 'audio'))}
        data-keep-thing={kept ? 'kept' : 'none'}
        {...explain(
          video ? 'Keeps this in this browser to play with no connection: its sound only, or the whole video.' : 'Keeps this in this browser to play with no connection.',
          'Up to 2 GB for everything you keep. See them in DOWNLOADS (Ctrl+J).',
        )}
      >
        {kept ? '[ KEPT ✓ ]' : '[ KEEP OFFLINE ]'}
      </button>
      {video && open ? (
        <span className="flex flex-wrap items-center gap-2" data-keep-thing-choices>
          <button type="button" className={PLATE} disabled={keptAs('audio')} onClick={() => void keep('audio')} data-keep-form="audio" {...explain('Keeps its sound only: a fraction of the size. It plays in the music bar.')}>
            {`[ SONG ONLY · ${estimateWords(seconds, 'audio')} ]`}
          </button>
          <button type="button" className={PLATE} disabled={keptAs('video')} onClick={() => void keep('video')} data-keep-form="video" {...explain('Keeps the whole video, up to 1080p.')}>
            {`[ VIDEO · ${estimateWords(seconds, 'video')} ]`}
          </button>
        </span>
      ) : null}
      {now === null ? null : (
        <span className="w-full text-label font-bold text-ink" role="status" data-keep-thing-said>
          {now}
        </span>
      )}
    </>
  );
}
