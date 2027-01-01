'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { formatClock } from '../../../../lib/audio/format';
import type { AudioTrack } from '../../../../lib/audio/tracks';
import { MUSIC_ROOT } from '../../../../lib/phone/music/tabs';
import { loadWebItem } from '../../../../lib/web/web-track-lookup';
import { useMusicPlayer } from '../../../MusicPlayerProvider';
import type { Hearing } from './hear';
import Pic from './Pic';
import type { Sound } from './sounds';

/** What is on, in one line above the foot: pause and the next are always under the thumb, a touch on its name opens it. */
export function NowLine({ onOpen }: { onOpen: () => void }) {
  const player = useMusicPlayer();
  if (player.track === undefined) return null;
  return (
    <div className="way-now" role="group" aria-label="What is on">
      <button type="button" className="way-now-name" onClick={onOpen} data-explain="Shows what is on: how far it is, and its parts.">
        <b>{player.track.title}</b>
      </button>
      <button type="button" onClick={player.toggle} aria-label={player.playing ? 'Pause' : 'Play'} data-explain={player.playing ? 'Pauses what is on. Another touch, and it goes on from there.' : 'Plays on.'}>
        {player.playing ? '❚❚' : '▶'}
      </button>
      <button type="button" onClick={player.next} aria-label="Next" data-explain="Goes on to the next.">
        ▶▶
      </button>
    </div>
  );
}

/** What is on, whole: its picture, how far it is, back and forward by half a minute, and every part of a book or a programme. */
export default function HearingNow({ sound, hearing }: { /** What was touched; null for something put on elsewhere. */ sound: Sound | null; hearing: Hearing }) {
  const player = useMusicPlayer();
  const [parts, setParts] = useState<AudioTrack[]>([]);
  const mine = sound !== null && hearing.onId === sound.id;
  useEffect(() => {
    if (sound === null) return;
    let live = true;
    void loadWebItem(sound.platform, sound.externalId).then((tracks) => live && setParts(tracks ?? []));
    return () => {
      live = false;
    };
  }, [sound]);
  const title = sound?.title ?? player.track?.title ?? '';
  const part = mine && parts.length > 1 ? parts[hearing.index] : undefined;
  const length = Number.isFinite(player.duration) ? player.duration : 0;
  const coming = sound !== null && !mine;
  const state = coming ? (hearing.none === sound.id ? 'This one can’t be played.' : 'It is coming…') : player.error !== null ? 'This part can’t be played. Try the next.' : hearing.loads ? 'It is coming…' : player.playing ? 'Playing' : 'Paused';
  const list = useMemo(() => (parts.length > 1 ? parts : []), [parts]);
  return (
    <section className="way-show way-hear" aria-label={`Hearing ${title}`}>
      <div className="way-show-under">
        <div className="way-hear-top">
          {sound === null ? null : <Pic thing={sound} first />}
          <div>
            <h2>{title}</h2>
            <p className="way-facts">{sound === null ? player.track?.credit : sound.by}</p>
            <p role="status">{state}</p>
          </div>
        </div>
        {part === undefined ? null : (
          <p className="way-hear-part">
            {hearing.index + 1} of {parts.length}: {part.title}
          </p>
        )}
        <input type="range" min={0} max={Math.max(1, Math.round(length))} step={1} value={coming ? 0 : Math.round(player.elapsed)} disabled={coming || length === 0} onChange={(event) => player.seek(Number(event.target.value))} aria-label="How far it is" aria-valuetext={formatClock(player.elapsed)} data-explain="Drag to go to another place in it." />
        <p className="way-hear-clock">
          <span>{coming ? '' : formatClock(player.elapsed)}</span>
          <span>{coming || length === 0 ? '' : formatClock(length)}</span>
        </p>
        <div className="way-hear-keys" role="group" aria-label="Play">
          <button type="button" disabled={coming} onClick={() => player.seek(Math.max(0, player.elapsed - 30))} data-explain="Goes back half a minute.">
            −30 s
          </button>
          <button type="button" disabled={coming} onClick={player.toggle} aria-label={player.playing ? 'Pause' : 'Play'} data-explain={player.playing ? 'Pauses what is on. Another touch, and it goes on from there.' : 'Plays on.'} data-main>
            {player.playing && !coming ? '❚❚' : '▶'}
          </button>
          <button type="button" disabled={coming} onClick={() => player.seek(Math.min(Math.max(0, length - 1), player.elapsed + 30))} data-explain="Goes on half a minute.">
            +30 s
          </button>
        </div>
        <Link href={MUSIC_ROOT} prefetch={false} className="way-key way-hear-record" data-explain="Opens it as a record: turn it to go back and forward, or scratch it.">
          Turn it on the record
        </Link>
        {list.length > 0 && sound !== null ? (
          <>
            <h3>{sound.kind === 'aloud' ? 'Chapters' : sound.kind === 'radio' ? 'Episodes' : 'Songs'}</h3>
            <ol className="way-hear-parts">
              {list.map((each, n) => (
                <li key={each.id}>
                  <button type="button" aria-pressed={mine && hearing.index === n} onClick={() => void hearing.press(sound, [], { index: n, at: 0 })} data-explain="Plays this part, and then the ones after it.">
                    <span>{each.title}</span>
                    <i>{each.length === '--:--' ? '' : each.length}</i>
                  </button>
                </li>
              ))}
            </ol>
          </>
        ) : null}
      </div>
    </section>
  );
}
