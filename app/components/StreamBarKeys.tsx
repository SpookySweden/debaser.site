'use client';

import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import { PLATE_ON_BLACK, PLATE_ON_BLACK_PRESSED } from '../lib/ui/controls';
import { AUTO_QUALITY, type ListedSubtitle, type QualityControl, type ServerBarControl, type SubtitleControl } from '../lib/watch/playable';
import { ROOM_QUALITY_MARK } from '../lib/watch/room-frame';
import type { LanguageTag } from '../lib/web/language';
import AboveAnchor from './AboveAnchor';
import { audioLanguage, choiceOf, defaultSubtitle, orderSubtitles, subtitleName, trackForChoice, type SubtitleChoice } from '../lib/web/subtitles';
import ArtMark from './ArtMark';
import LanguageFlag from './LanguageFlag';
import { explain } from '../lib/ui/explain';

/**
 * Three keys of the stream room's player bar (SPEC-watch-together.md, reworked 2026-11-02): the speaker with its
 * slim volume slider, QUALITY, and SUBS (SPEC-subtitles.md). The bar is black in both themes, so both are on-black keys.
 */

/** The speaker marks (`mark-speaker`, `mark-speaker-muted` in app/lib/ui/art/slots.ts), shown at 16px. */
const SPEAKER_SRC = '/assets/icons/speaker.png';
const SPEAKER_MUTED_SRC = '/assets/icons/speaker-muted.png';
const MARK_SIZE = 16;
/** Until the drawings land: the system font's speaker, asked for as a symbol rather than a coloured emoji. */
const SPEAKER_GLYPH = '\u{1F508}︎';
const SPEAKER_MUTED_GLYPH = '\u{1F507}︎';

/**
 * The sound key (a press mutes and unmutes) and the volume beside it. A phone has its own volume keys. `followsYourDevices`: a room's, where an account's own other devices in the room follow it
 * (Luke, 2026-11-27: "when two of the same account are watching media in a room, make sure the pause play and volume controls are all
 * synced"), so the words say so.
 */
export function SpeakerKey({
  muted,
  volume,
  onMuted,
  onVolume,
  followsYourDevices = false,
  heldBy,
}: {
  muted: boolean;
  volume: number;
  onMuted: (muted: boolean) => void;
  onVolume: (volume: number) => void;
  followsYourDevices?: boolean;
  /** Muted from DEVICES (SPEC-room-devices.md): by which of your devices; undefined when not. */
  heldBy?: string;
}) {
  const off = followsYourDevices ? 'Turns the sound off here and on your own other devices in this room.' : 'Turns the sound off, on this device only.';
  const back =
    heldBy !== undefined
      ? `Turns this device's sound back on. It was muted from ${heldBy} in DEVICES.`
      : followsYourDevices
        ? 'Turns the sound back on, here and on your own other devices in this room.'
        : 'Turns the sound back on.';
  return (
    <span className="flex shrink-0 items-center gap-1">
      <button type="button" className={`${PLATE_ON_BLACK} shrink-0`} aria-pressed={muted} aria-label={muted ? 'Unmute' : 'Mute'} title={muted ? 'Unmute' : 'Mute'} {...explain(muted ? back : off, 'Everyone else still hears it; the video keeps playing in step.')} onClick={() => onMuted(!muted)}>
        {/* The symbol at the drawing's own 16px, so it reads as a speaker rather than a dot. */}
        {muted ? (
          <ArtMark key="muted" src={SPEAKER_MUTED_SRC} size={MARK_SIZE} fallback={<span className="text-title leading-none">{SPEAKER_MUTED_GLYPH}</span>} />
        ) : (
          <ArtMark key="sound" src={SPEAKER_SRC} size={MARK_SIZE} fallback={<span className="text-title leading-none">{SPEAKER_GLYPH}</span>} />
        )}
      </button>
      {heldBy === undefined ? null : (
        <span className="shrink-0 text-label text-sun max-sm:hidden" data-room-device-held-key>
          MUTED FROM {heldBy}
        </span>
      )}
      <input
        type="range"
        aria-label="Volume"
        min={0}
        max={1}
        step={0.05}
        // Muted reads as empty, as a player's slider does; moving it brings the sound back.
        value={muted ? 0 : volume}
        onChange={(event) => {
          onVolume(Number(event.target.value));
          if (muted) onMuted(false);
        }}
        className="h-3 w-16 shrink-0 accent-sun max-sm:hidden"
      />
    </span>
  );
}

/**
 * What this viewer last picked, by what the key says (`720P`, `HIGH`), offered to each new video whose
 * player has a choice of the same name. By name, not id: a stream's ids are its own level numbers, so the
 * same id on the next stream can be a different height. Null is AUTO, which every player starts on.
 */
let preferredLabel: string | null = null;

/** A pick on QUALITY, here or in the phone's room: this player's now, and the next video's that has the same. */
export function pickQuality(source: QualityControl, choice: { id: string; label: string }) {
  preferredLabel = choice.id === AUTO_QUALITY ? null : choice.label;
  source.setQuality(choice.id);
}

/**
 * Whether a key is on the single bar along the foot, which lies under the dock: its list is then drawn on the page's top
 * layer (AboveAnchor), or the dock covers it. Inside the two-bar foot's `...` panel it is up there already, and has to stay
 * inside it, or a press on a row would count as a press outside and close the panel.
 */
const underDock = (key: Element) => key.closest('[data-watch-bar="music"]') !== null && key.closest('[data-bar-more-panel]') === null;

/** A bar key's list, over the key, lifted to the top layer where `lifted` says so. */
function KeyList({ anchor, lifted, children }: { anchor: RefObject<HTMLElement | null>; lifted: boolean; children: ReactNode }) {
  if (!lifted) return children;
  return (
    <AboveAnchor anchor={anchor} side="right" className="frame bg-ink-plate p-1 text-label text-sun">
      {children}
    </AboveAnchor>
  );
}

/**
 * QUALITY: what the player on the stage can be asked for (playable.ts), in a little list over the key. Not
 * drawn while there is nothing to choose - a plain file has one quality, and some sites will not let a video
 * be changed.
 */
export function QualityKey({ source }: { source: QualityControl | null }) {
  const [, heard] = useState(0);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLSpanElement>(null);
  const [lifted, setLifted] = useState(false);

  useEffect(() => {
    if (source === null) return;
    return source.onQualities(() => heard((count) => count + 1));
  }, [source]);

  const choices = source?.qualities() ?? [];
  const current = source?.quality ?? AUTO_QUALITY;
  const offered = choices.map((choice) => choice.id).join();

  // A new video whose player has what was picked last time starts on it.
  useEffect(() => {
    if (source === null || preferredLabel === null) return;
    const same = source.qualities().find((choice) => choice.label === preferredLabel);
    if (same !== undefined && source.quality !== same.id) source.setQuality(same.id);
  }, [source, offered]);

  // The list closes on a press anywhere else, or ESC.
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      const target = event.target as Node;
      if (boxRef.current !== null && !boxRef.current.contains(target) && listRef.current?.contains(target) !== true) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (source === null || choices.length === 0) return null;
  const label = choices.find((choice) => choice.id === current)?.label ?? 'AUTO';

  return (
    <span ref={boxRef} className="relative shrink-0">
      {/* The mark most players wear (Luke, 2026-11-17: "pip should also by symbolised as well as the quality button"); the choice
          in force is said in its name and tooltip, and marked in the list. */}
      <button type="button" className={PLATE_ON_BLACK} aria-haspopup="menu" aria-expanded={open} aria-label={`Quality: ${label}`} title={`Quality: ${label}`} {...explain('Opens the picture quality choices for this video.', 'Lower quality loads faster on a slow connection; AUTO picks for you. Only your screen changes.')} onClick={(event) => { setLifted(underDock(event.currentTarget)); setOpen((value) => !value); }} data-watch-quality={current}>
        {`[ ${ROOM_QUALITY_MARK} ▴ ]`}
      </button>
      {open ? (
        // Over the key, so opening it moves nothing on the bar.
        <KeyList anchor={boxRef} lifted={lifted}>
          <span ref={listRef} role="menu" aria-label="Quality" className={lifted ? 'flex min-w-24 flex-col' : 'absolute bottom-full right-0 z-30 mb-1 flex min-w-24 flex-col frame bg-ink-plate p-1'}>
            {choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                role="menuitemradio"
                aria-checked={choice.id === current}
                className={`${PLATE_ON_BLACK} text-left`}
                {...explain(choice.id === AUTO_QUALITY ? 'Lets the player pick the quality for your connection.' : `Plays this video at ${choice.label}.`, 'Only your screen changes.')}
                onClick={() => {
                  pickQuality(source, choice);
                  setOpen(false);
                }}
              >
                {choice.id === current ? `▶ ${choice.label}` : `  ${choice.label}`}
              </button>
            ))}
          </span>
        </KeyList>
      ) : null}
    </span>
  );
}

/**
 * What this viewer last picked on SUBS inside a series, carried on to its next episode (SPEC-subtitles.md); a
 * video outside that series starts from the rule. Only this tab's: never synced, never stored.
 */
let carried: { seriesId: string; choice: SubtitleChoice; note?: string } | null = null;

function carry(seriesId: string, choice: SubtitleChoice, note?: string) {
  carried = { seriesId, choice, note };
}

/**
 * The play this viewer picked on SUBS during: from then on their pick stands, OFF included, through seeks. Kept
 * outside the key because the key moves between the room's own bar and the music bar (fullscreen, the TV key)
 * and is drawn afresh each time.
 */
let pickedPlay: string | null = null;

function markPicked(play: string | null) {
  pickedPlay = play;
}

/** A pick on SUBS, here or in the phone's room: it stands for this play, and goes along inside a series. */
export function pickSubtitle(source: SubtitleControl | null, play: string | null, seriesId: string | null, track: ListedSubtitle | null) {
  markPicked(play);
  source?.setSubtitle(track === null ? null : track.id);
  if (seriesId !== null) carry(seriesId, choiceOf(track), track?.note);
}

/**
 * The track a video starts on: null for none, undefined to leave what the player has put on itself. The series' carried
 * pick, else the rule (English for foreign audio). Pictures of words are never started on (a media server may have to
 * redraw the whole video for them), and one the server has on already, like the film's forced lines, is not taken away.
 */
function startingSubtitle(tracks: readonly ListedSubtitle[], showing: string | null, seriesId: string | null, textAudio: LanguageTag | null): string | null | undefined {
  if (carried !== null && seriesId !== null && carried.seriesId === seriesId) {
    const same = trackForChoice(tracks, carried.choice);
    if (same === null) return null;
    if (same !== undefined) {
      // Of two in that language, the same kind (SDH, forced) as was picked.
      const language = tracks.find((track) => track.id === same)?.language;
      const note = carried.note;
      return tracks.find((track) => track.language === language && track.note === note)?.id ?? same;
    }
  }
  const audio = audioLanguage(tracks, textAudio);
  const target = defaultSubtitle(tracks.filter((track) => track.picture !== true && track.forced !== true), audio);
  if (target !== null) return target;
  const on = tracks.find((track) => track.id === showing);
  // A media server's own choice stands, too, where nothing says what the audio is (`picture` is told only by a server).
  if (on !== undefined && (on.forced === true || (on.picture !== undefined && audio === null) || (on.picture === true && defaultSubtitle(tracks, audio) !== null))) return undefined;
  return null;
}

/**
 * Puts a video's starting subtitles on, as its player says what it carries (a stream may list its tracks one by one).
 * Asked again only when the list or the play changes, and never once this viewer has picked. Called by the room itself,
 * not by the key: the key is not drawn while the two-bar foot's `...` list is shut.
 */
export function useSubtitleStart(source: SubtitleControl | null, play: string | null, seriesId: string | null, textAudio: LanguageTag | null) {
  const [, heard] = useState(0);

  useEffect(() => {
    if (source === null) return;
    return source.onSubtitles(() => heard((count) => count + 1));
  }, [source]);

  const tracks = source === null ? [] : orderSubtitles(source.subtitles());
  const offered = tracks.map((track) => track.id).join();

  useEffect(() => {
    if (source === null || (play !== null && pickedPlay === play) || tracks.length === 0) return;
    const target = startingSubtitle(tracks, source.subtitle, seriesId, textAudio);
    if (target !== undefined && target !== source.subtitle) source.setSubtitle(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, play, offered]);
}

/**
 * SUBS (SPEC-subtitles.md, Luke 2026-11-03): `[ SUBS: [flag] ▾ ]` when the video on the stage has subtitles to
 * switch, its pop-up listing OFF, the human-made languages, then the AUTO ones. Each viewer's own: a pick changes
 * only this player. A video starts on English when its audio isn't English (or on the series' carried pick,
 * `useSubtitleStart`); subtitles burned into the picture say `SUBS: [flag] IN PICTURE`, with nothing to open. A player whose subtitles the
 * room can't switch says `SUBS: IN THE PLAYER` (Luke, 2026-12-25), so nobody hunts for them on this bar. The room keys
 * it by the play, so a skip while the pop-up is open closes it and the next video starts from its own rule.
 */
export function SubsKey({
  source,
  play,
  seriesId,
  burnedIn,
  inPlayer = false,
}: {
  source: SubtitleControl | null;
  /** The play on the stage (the room's entry id), which a pick holds for. */
  play: string | null;
  /** The playing episode's series (one add), for the carried pick; null outside a series. */
  seriesId: string | null;
  burnedIn: LanguageTag | null;
  /** The video's own player is the only place its subtitles can be switched (it may have none). */
  inPlayer?: boolean;
}) {
  const [, heard] = useState(0);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLSpanElement>(null);
  const [lifted, setLifted] = useState(false);

  useEffect(() => {
    if (source === null) return;
    return source.onSubtitles(() => heard((count) => count + 1));
  }, [source]);

  const tracks = source === null ? [] : orderSubtitles(source.subtitles());
  const current = source?.subtitle ?? null;

  // The list closes on a press anywhere else, or ESC.
  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      const target = event.target as Node;
      if (boxRef.current !== null && !boxRef.current.contains(target) && listRef.current?.contains(target) !== true) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (tracks.length === 0) {
    if (burnedIn === null) {
      // The server's player listed this film's subtitles and there are none: said, so nobody goes looking.
      if (source?.subtitlesKnown === true)
        return (
          <span className="shrink-0" data-watch-subs="none" title="This film has no subtitles" {...explain('This film on the server has no subtitles.')}>
            SUBS: NONE
          </span>
        );
      return inPlayer ? (
        <span className="shrink-0" data-watch-subs="in-player" title="Subtitles are in the video's own player" {...explain('This video\'s own player switches its subtitles, if this video has them.', 'The site can\'t switch them there, so use the player\'s own controls.')}>
          SUBS: IN THE PLAYER
        </span>
      ) : null;
    }
    return (
      <span className="flex shrink-0 items-center gap-1" data-watch-subs="in-picture">
        SUBS: <LanguageFlag tag={burnedIn} subtitles onBar /> IN PICTURE
      </span>
    );
  }

  const showing = tracks.find((track) => track.id === current) ?? null;
  const name = showing === null ? 'OFF' : `${subtitleName(showing)}${showing.auto ? ' (AUTO)' : ''}${showing.note ? ` ${showing.note}` : ''}`;
  const pick = (track: ListedSubtitle | null) => {
    pickSubtitle(source, play, seriesId, track);
    setOpen(false);
  };

  return (
    // On a phone the list spans the bar (the bar is its anchor), so it opens as a sheet the width of the screen.
    <span ref={boxRef} className="shrink-0 sm:relative">
      <button
        type="button"
        className={`${PLATE_ON_BLACK} inline-flex items-center gap-1`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Subtitles: ${name}`}
        title="Subtitles"
        {...explain('Opens the subtitle choices for this video.', 'Each viewer picks their own; nothing is shared with the room.')}
        onClick={(event) => {
          setLifted(underDock(event.currentTarget));
          setOpen((value) => !value);
        }}
        data-watch-subs={current ?? 'off'}
      >
        [ SUBS:{' '}
        {showing !== null && showing.language !== null ? <LanguageFlag tag={showing.language} subtitles onBar /> : <span>{showing === null ? 'OFF' : name}</span>} ▾ ]
      </button>
      {open ? (
        <KeyList anchor={boxRef} lifted={lifted}>
          <span
            ref={listRef}
            role="menu"
            aria-label="Subtitles"
            className={lifted ? 'flex max-h-72 min-w-48 flex-col overflow-y-auto' : 'absolute bottom-full right-0 z-30 mb-1 flex max-h-72 min-w-48 flex-col overflow-y-auto frame bg-ink-plate p-1 max-sm:left-0 max-sm:max-h-[60vh]'}
            data-watch-subs-menu
          >
            {[null, ...tracks].map((track) => {
              const on = (track?.id ?? null) === current;
              return (
                <button
                  key={track?.id ?? 'off'}
                  type="button"
                  role="menuitemradio"
                  aria-checked={on}
                  className={`${on ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK} flex items-center gap-1.5 text-left max-sm:min-h-tap`}
                  onClick={() => pick(track)}
                  data-subs-choice={track?.id ?? 'off'}
                  {...explain(track === null ? 'Turns the subtitles off.' : `Shows the ${subtitleName(track)} subtitles.`, track?.picture === true ? 'These are pictures of words: the server may have to redraw the video for them, and it can stutter.' : 'Only on your screen.')}
                >
                  {track === null ? (
                    'OFF'
                  ) : (
                    <>
                      {track.language !== null ? <LanguageFlag tag={track.language} subtitles onBar={!on} /> : null}
                      <span>{subtitleName(track)}</span>
                      {/* A server's two in one language are told apart: SDH, FORCED, PICTURE, else the file's own title. */}
                      {track.note ? <span>{track.note}</span> : track.picture !== undefined && track.language !== null && track.label !== '' && tracks.filter((each) => subtitleName(each) === subtitleName(track)).length > 1 ? <span>{track.label.toUpperCase()}</span> : null}
                      {track.auto ? <span>AUTO</span> : null}
                    </>
                  )}
                </button>
              );
            })}
          </span>
        </KeyList>
      ) : null}
    </span>
  );
}

/**
 * LUKE'S SERVER's own bottom bar, while the room drives it and our bar has its subtitles: hidden unless this viewer asks
 * for it here (Luke, 2026-12-25). Its audio language and picture quality are only on it.
 */
export function ServerBarKey({ source }: { source: ServerBarControl | null }) {
  const [, heard] = useState(0);

  useEffect(() => {
    if (source === null) return;
    return source.onSubtitles(() => heard((count) => count + 1));
  }, [source]);

  if (source === null || !source.barCanHide) return null;
  const shown = source.barShown;
  return (
    <button
      type="button"
      className={`${shown ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK} shrink-0`}
      aria-pressed={shown}
      title="The server's own bar"
      {...explain(shown ? "Hides the server's own bar again." : "Brings the server's own bar back: its audio language and picture quality are there.", 'Only on your screen.')}
      onClick={() => source.showBar(!shown)}
      data-room-server-bar={shown ? 'shown' : 'hidden'}
    >
      [ SERVER BAR ]
    </button>
  );
}
