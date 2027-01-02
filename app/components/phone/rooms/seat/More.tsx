'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { recallSpeechSound, setSpeechSound, speechSoundOn, subscribeToSpeechSound } from '../../../../lib/speech/blip';
import { orderSubtitles, subtitleName } from '../../../../lib/web/subtitles';
import { chooseScreen } from '../../../../lib/watch/canvas-view';
import { AUTO_QUALITY } from '../../../../lib/watch/playable';
import { setVisualiserOn, useVisualiserOn } from '../../../../lib/watch/visualiser';
import { upcomingUnits } from '../../../../lib/watch/rules';
import type { WatchQueueEntry } from '../../../../lib/watch/types';
import { pickQuality, pickSubtitle } from '../../../StreamBarKeys';
import type { RoomPieces, RoomWords } from './room-pieces';

const KINDS: Record<string, string> = { youtube: 'from YouTube', vimeo: 'from Vimeo', twitch: 'from Twitch', dailymotion: 'from Dailymotion', audio: 'a song', picture: 'a picture', hls: 'a stream', dash: 'a stream' };
const factsOf = (row: WatchQueueEntry) => (row.link === null ? 'from FILES' : (KINDS[row.link.kind] ?? 'a video'));

/** One line to touch: what it is, and how it stands. */
function Line({ word, value, onPress, explain }: { word: string; value?: string; onPress: () => void; explain: string }) {
  const explainProps = { 'data-explain': explain };
  return (
    <button type="button" className={value === undefined ? 'rt-line' : 'rt-line rt-choice'} onClick={onPress} data-rt-line-of={word} {...explainProps}>
      {word} {value === undefined ? null : <strong>{value}</strong>}
    </button>
  );
}

/** A line that unfolds into its choices, right where it stands. */
function Choices({ word, value, choices, explain }: { word: string; value: string; choices: { id: string; name: string; on: boolean; pick: () => void }[]; explain: string }) {
  const [open, setOpen] = useState(false);
  const explainProps = { 'data-explain': explain };
  return (
    <div data-rt-choices={word}>
      <button type="button" className="rt-line rt-choice" aria-expanded={open} onClick={() => setOpen(!open)} {...explainProps}>
        {word} <strong>{value}</strong>
      </button>
      {open ? (
        <ul className="rt-choices">
          {choices.map((each) => (
            <li key={each.id}>
              <button
                type="button"
                aria-pressed={each.on}
                onClick={() => {
                  each.pick();
                  setOpen(false);
                }}
                data-explain="Takes this one, on this phone only."
              >
                {each.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Subtitles({ source, play, seriesId, burnedIn, inPlayer }: RoomPieces['subtitles']) {
  const [, heard] = useState(0);
  useEffect(() => (source === null ? undefined : source.onSubtitles(() => heard((count) => count + 1))), [source]);
  const tracks = source === null ? [] : orderSubtitles(source.subtitles());
  if (tracks.length === 0) {
    const says = burnedIn !== null ? 'In the picture' : source?.subtitlesKnown === true ? 'None' : inPlayer ? "In the picture's own keys" : null;
    return says === null ? null : (
      <p className="rt-line rt-choice" data-rt-subtitles="none">
        SUBTITLES <em>{says}</em>
      </p>
    );
  }
  const on = tracks.find((track) => track.id === source?.subtitle) ?? null;
  const nameOf = (track: (typeof tracks)[number]) => `${subtitleName(track)}${track.note ? ` ${track.note}` : ''}${track.auto ? ', by a machine' : ''}`;
  return (
    <Choices
      word="SUBTITLES"
      value={on === null ? 'OFF' : nameOf(on)}
      explain="Words under the picture, on this phone only."
      choices={[
        { id: 'off', name: 'OFF', on: on === null, pick: () => pickSubtitle(source, play, seriesId, null) },
        ...tracks.map((track) => ({ id: track.id, name: nameOf(track), on: track.id === on?.id, pick: () => pickSubtitle(source, play, seriesId, track) })),
      ]}
    />
  );
}

function Quality({ source }: { source: NonNullable<RoomPieces['quality']> }) {
  const [, heard] = useState(0);
  useEffect(() => source.onQualities(() => heard((count) => count + 1)), [source]);
  const choices = source.qualities();
  if (choices.length === 0) return null;
  const name = (choice: { id: string; label: string }) => (choice.id === AUTO_QUALITY ? 'BY ITSELF' : choice.label);
  return (
    <Choices
      word="SHARPNESS"
      value={name(choices.find((choice) => choice.id === source.quality) ?? { id: AUTO_QUALITY, label: '' })}
      explain="How sharp the picture is, on this phone only. Less sharp uses less of your data."
      choices={choices.map((choice) => ({ id: choice.id, name: name(choice), on: choice.id === source.quality, pick: () => pickQuality(source, choice) }))}
    />
  );
}

/** Each person's character says what they write, in little sounds (SpeechAudioKey.tsx is the same switch on a computer). */
function Voices() {
  const on = useSyncExternalStore(subscribeToSpeechSound, speechSoundOn, () => false);
  useEffect(() => recallSpeechSound(), []);
  return <Line word="CHARACTERS SPEAK" value={on ? 'ON' : 'OFF'} onPress={() => setSpeechSound(!on)} explain="The little sounds the characters make when somebody writes. On this phone only." />;
}

/** What comes next, and what was on: in a room one runs, one touch plays it. */
export function NextList({ room, shut, empty = false }: { room: RoomWords; /** Runs what was chosen, the sheet gone first. */ shut: (then?: () => void) => void; /** Nothing is on: PUT SOMETHING ON stands where the picture would be. */ empty?: boolean }) {
  const router = useRouter();
  const units = upcomingUnits(room.read.queue);
  const seen = new Set<string>([room.title ?? '']);
  const before = room.read.queue
    .filter((row) => row.playedAt !== null && row.id !== room.read.room.currentEntryId)
    .sort((a, b) => (b.playIndex ?? 0) - (a.playIndex ?? 0))
    .filter((row) => {
      const name = room.titleOf(row);
      if (seen.has(name)) return false;
      seen.add(name);
      return true;
    })
    .slice(0, 8);
  const row = (entry: WatchQueueEntry, name: string, facts: string, mark: 'next' | 'before') => (
    <button key={entry.id} type="button" className="rt-row" disabled={!room.moves} onClick={() => shut(() => room.onStart(entry))} data-rt-next={mark} data-explain="Plays this now, for everybody in the room.">
      <span>
        <strong>{name}</strong>
        <small>{facts}</small>
      </span>
      {room.moves ? <em>PLAY</em> : null}
    </button>
  );
  return (
    <>
      {units.map((unit) => {
        const [first] = unit.entries;
        return unit.series && first.series !== null ? row(first, first.series.title, `${unit.entries.length === 1 ? 'one more episode' : `${unit.entries.length} episodes`}, first ${first.link?.title ?? 'the next one'}`, 'next') : row(first, room.titleOf(first), factsOf(first), 'next');
      })}
      {units.length === 0 && !empty ? <p className="rt-facts">Nothing waits yet.</p> : null}
      {empty ? null : <Line word="PUT SOMETHING ON" onPress={() => shut(() => router.push('/m/media?type=video'))} explain="Goes to MEDIA, to find a film, a video or a song for here. This plays on." />}
      <Line word="THE WHOLE LIST" onPress={() => shut(room.openQueue)} explain="Opens the list with everything in it: change its order, take things out, see what others add." />
      {before.length === 0 ? null : (
        <>
          <p className="rt-facts rt-was">WHAT WAS ON BEFORE</p>
          {before.map((entry) => row(entry, room.titleOf(entry), factsOf(entry), 'before'))}
        </>
      )}
    </>
  );
}

/** Everything else a room can do, in plain words; what belongs to whoever runs it is only there for them. */
export function More({ room, shut, onNext, onPictures, onLarge, onLeave, full }: { room: RoomWords; shut: (then?: () => void) => void; onNext: () => void; onPictures: (() => void) | null; /** What one turns on stands where the picture is: one wants to see it. */ onLarge: () => void; /** Null in one's own room. */ onLeave: (() => void) | null; full: boolean }) {
  const router = useRouter();
  const roomId = room.read.room.id;
  const pattern = useVisualiserOn(roomId);
  const given = (word: string, key: ReactNode) => (
    <div className="rt-given" data-rt-given={word}>
      {key}
    </div>
  );
  const { privacy, isPublic } = room.read.room;
  const who = !isPublic ? 'ONLY WHO YOU ASK' : privacy === 'password' ? 'WHO HAS THE PASSWORD' : 'EVERYBODY';
  return (
    <>
      {full ? <Line word="WHAT COMES NEXT" onPress={() => shut(onNext)} explain="Shows what comes next, and puts something on." /> : null}
      {room.sound === null ? null : <Line word="SOUND" value={room.sound.quiet ? 'OFF' : 'ON'} onPress={() => room.sound?.set(!room.sound.quiet)} explain="Takes the sound away on this phone, or brings it back. The others still hear it." />}
      <Subtitles key={room.subtitles.play ?? 'none'} {...room.subtitles} />
      {room.quality === null ? null : <Quality source={room.quality} />}
      {given('server', room.keys.server)}
      {room.playOn === null ? null : <Line word="NEXT EPISODE BY ITSELF" value={room.playOn.on ? 'YES' : 'NO'} onPress={() => room.playOn?.set(!room.playOn.on)} explain="Whether the next episode starts when this one ends." />}
      {room.loop === null ? null : <Line word="AGAIN AND AGAIN" value={room.loop.on ? 'YES' : 'NO'} onPress={() => room.loop?.set(!room.loop.on)} explain="Whether what is on starts again when it ends." />}
      {onPictures === null ? null : <Line word="SEND A FACE OR A PICTURE" onPress={() => shut(onPictures)} explain="Faces made of letters, moving pictures and photos for the talk." />}
      {room.visitorRoom ? null : (
        <Line
          word="DRAW TOGETHER"
          value={room.screen === 'canvas' ? 'ON' : 'OFF'}
          onPress={() =>
            shut(() => {
              // The pattern lies over the board: choosing the board puts it away (CanvasToggle.tsx).
              if (room.screen !== 'canvas') setVisualiserOn(roomId, false);
              chooseScreen(roomId, room.screen === 'canvas' ? 'picture' : 'canvas', false);
              onLarge();
            })
          }
          explain="The board everybody in the room can draw on, where the picture is. Only your own screen changes."
        />
      )}
      <Line word="MOVING PATTERN" value={pattern ? 'ON' : 'OFF'} onPress={() =>
          shut(() => {
            setVisualiserOn(roomId, !pattern);
            onLarge();
          })
        } explain="A pattern that moves with the music, where the picture is. Only your own screen changes." />
      <Voices />
      {room.askLive === null ? null : <Line word="WHO MAY COME IN" value={who} onPress={() => shut(() => room.askLive?.())} explain="Opens your room, closes it again, or gives it a password. Its link is there too." />}
      {room.openSettings === null ? null : <Line word="NAME, LINK AND RULES" onPress={() => shut(() => room.openSettings?.())} explain="The room's name, its link, who may put things on, and the way to end it." />}
      {room.openDevices === null ? null : <Line word="YOUR OTHER DEVICES" onPress={() => shut(() => room.openDevices?.())} explain="Your own other devices in this room: which one leads, and which is silent." />}
      {given('screen', room.keys.screen)}
      {given('seen', room.keys.seen)}
      <Line word="OTHER ROOMS" onPress={() => shut(() => router.push('/m/stream'))} explain="Goes to the rooms that are open now." />
      {given('end', room.keys.end)}
      {onLeave === null ? null : <Line word="LEAVE THE ROOM" onPress={() => shut(onLeave)} explain="Leaves this room; the others stay in it." />}
    </>
  );
}
