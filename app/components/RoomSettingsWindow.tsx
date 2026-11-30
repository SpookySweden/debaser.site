'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { LOOKS, lookClass, type LookId } from '../lib/cytube/looks';
import { saveLookChoice, useLookChoice } from '../lib/cytube/use-looks';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { writeClockFirst } from '../lib/watch/keep-clock';
import { getWatchRepository } from '../lib/watch/repository';
import { ROOM_NAME_MAX, ROOM_TOPIC_MAX, cleanRoomWords, roomPrivacyLabel } from '../lib/watch/rules';
import type { RoomAddMode, RoomMemberRow, RoomPrivacy, WatchRoom } from '../lib/watch/types';
import { applyLocalChange } from '../lib/watch/use-watch-room';
import { joinHref, watchHref } from '../lib/watch/watch-window';
import PopoutWindow from './PopoutWindow';
import RoomPrivacyPicker from './RoomPrivacyPicker';
import { explain, NOTE } from '../lib/ui/explain';

const ADD_MODES: readonly { value: RoomAddMode; label: string }[] = [
  { value: 'anyone', label: 'ANYONE' },
  { value: 'crowns', label: 'CROWNS ONLY' },
];

const LOOK_KEYS: readonly { id: LookId | null; label: string }[] = [{ id: null, label: 'NONE' }, ...LOOKS.map((look) => ({ id: look.id, label: look.label }))];

/**
 * The room's settings (SPEC-room-settings.md), behind the cog in a room, for its host and anybody holding a crown. NAME,
 * TOPIC and WHO CAN ADD belong to the room and wait for SAVE; a window with unsaved words asks before it closes. YOUR LOOK
 * is the reader's own and saves as it is pressed, as on the STREAM page. A draft is null until touched, so a change another
 * crown saves shows here unless this person has typed over it.
 *
 * WHO CAN JOIN and CHANGE PASSWORD are the host's alone, and each takes one more press with the consequence said first. PEOPLE lists
 * who joined, with REMOVE for the host and crowns (SPEC-privacy-phase-2.md).
 *
 * Your main room's host gets its WHO CAN JOIN (GO LIVE, GO PRIVATE) and END ROOM here too (Luke, 2026-11-17), handed in as
 * `liveSection` and `endSection` (MainRoomKeys.tsx); `askedLive` changes each time GO LIVE asks for this window, which
 * then shows WHO CAN JOIN and puts the keyboard on it.
 */
export default function RoomSettingsWindow({
  room,
  userId,
  look,
  onClose,
  liveSection,
  endSection,
  askedLive,
}: {
  room: WatchRoom;
  userId: string;
  look: LookId | null;
  onClose: () => void;
  liveSection?: ReactNode;
  endSection?: ReactNode;
  askedLive?: number;
}) {
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [topicDraft, setTopicDraft] = useState<string | null>(null);
  const [addDraft, setAddDraft] = useState<RoomAddMode | null>(null);
  const [state, setState] = useState<{ kind: 'idle' | 'saving' | 'saved' | 'asking' } | { kind: 'refused'; reason: string }>({ kind: 'idle' });
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle');
  const choice = useLookChoice(userId);
  const isHost = room.hostId === userId;
  // The window draws its insides a frame after it opens (PopoutWindow), so the section is looked for once it is there.
  const [liveBox, setLiveBox] = useState<HTMLDivElement | null>(null);
  const answered = useRef(0);
  useEffect(() => {
    if (askedLive === undefined || askedLive === 0 || answered.current === askedLive || liveBox === null) return;
    answered.current = askedLive;
    liveBox.scrollIntoView({ block: 'nearest' });
    liveBox.querySelector<HTMLElement>('[aria-checked="true"], button, a')?.focus();
  }, [askedLive, liveBox]);

  /* --- who can join: the host's, saved on its own --------------------------------------------------- */

  const [privacyDraft, setPrivacyDraft] = useState<RoomPrivacy | null>(null);
  const [passwordDraft, setPasswordDraft] = useState('');
  const [privacyState, setPrivacyState] = useState<{ kind: 'idle' | 'saving' | 'saved' } | { kind: 'refused'; reason: string }>({ kind: 'idle' });
  const privacy = privacyDraft ?? room.privacy;
  const privacyChanged = privacy !== room.privacy;
  const passwordMissing = privacy === 'password' && room.privacy !== 'password' && passwordDraft.length === 0;

  async function savePrivacy() {
    setPrivacyState({ kind: 'saving' });
    try {
      await writeClockFirst(getWatchRepository(), room);
      await getWatchRepository().setRoomPrivacy(room.id, privacy, passwordDraft.length > 0 ? passwordDraft : null);
      applyLocalChange(room.id, { kind: 'refresh' });
      setPrivacyDraft(null);
      setPasswordDraft('');
      setPrivacyState({ kind: 'saved' });
    } catch (failure) {
      setPrivacyState({ kind: 'refused', reason: failure instanceof Error ? failure.message : 'THAT DID NOT SAVE.' });
    }
  }

  /** What the change means, said before it is made: going open never opens the past, and going private cannot take back the past. */
  const consequence =
    privacy === 'open'
      ? 'EVERYTHING SO FAR STAYS PRIVATE, THE DRAWING TOO. ONLY NEW MESSAGES AND QUEUE ITEMS ARE OPEN.'
      : room.privacy === 'open'
        ? 'FROM NOW ON ONLY. WHAT WAS SAID WHILE OPEN WAS ALREADY PUBLIC. EVERYONE SIGNED IN WHO HAS BEEN HERE STAYS IN: USE REMOVE FOR ANYONE WHO SHOULD NOT.'
        : null;

  /* --- people ---------------------------------------------------------------------------------------- */

  const [people, setPeople] = useState<RoomMemberRow[]>([]);
  const [peopleFault, setPeopleFault] = useState<string | null>(null);
  const readPeople = useCallback(() => {
    void getWatchRepository()
      .listRoomMembers(room.id)
      .then(setPeople)
      .catch(() => setPeopleFault('THE LIST COULD NOT BE READ.'));
  }, [room.id]);

  useEffect(() => {
    readPeople();
    return getWatchRepository().subscribeRoomMembers(room.id, readPeople);
  }, [room.id, readPeople]);

  const [guestsFault, setGuestsFault] = useState<string | null>(null);
  async function setGuestsCanTalk(allowed: boolean) {
    setGuestsFault(null);
    try {
      await getWatchRepository().setGuestsCanTalk(room.id, allowed);
      applyLocalChange(room.id, { kind: 'refresh' });
    } catch (failure) {
      setGuestsFault(failure instanceof Error ? failure.message : 'THAT DID NOT WORK.');
    }
  }

  const [discussFault, setDiscussFault] = useState<string | null>(null);
  async function setChatOnDiscuss(on: boolean) {
    setDiscussFault(null);
    try {
      // An ended room's switch has no clock to keep (`writeClockFirst` leaves it alone).
      if (room.hostId === userId) await writeClockFirst(getWatchRepository(), room);
      await getWatchRepository().setChatOnDiscuss(room.id, on);
      applyLocalChange(room.id, { kind: 'refresh' });
    } catch (failure) {
      setDiscussFault(failure instanceof Error ? failure.message : 'THAT DID NOT WORK.');
    }
  }

  async function removePerson(person: RoomMemberRow) {
    setPeopleFault(null);
    try {
      await getWatchRepository().removeFromRoom(room.id, person.userId);
      applyLocalChange(room.id, { kind: 'refresh' });
      readPeople();
    } catch (failure) {
      setPeopleFault(failure instanceof Error ? failure.message : 'THAT DID NOT WORK.');
    }
  }

  const name = nameDraft ?? room.name ?? '';
  const topic = topicDraft ?? room.topic ?? '';
  const addMode = addDraft ?? room.addMode;
  const unsaved = cleanRoomWords(name, ROOM_NAME_MAX) !== room.name || cleanRoomWords(topic, ROOM_TOPIC_MAX) !== room.topic || addMode !== room.addMode;

  async function save() {
    setState({ kind: 'saving' });
    try {
      await getWatchRepository().saveRoomSettings({ roomId: room.id, by: userId, name, topic, addMode });
      applyLocalChange(room.id, { kind: 'refresh' });
      setNameDraft(null);
      setTopicDraft(null);
      setAddDraft(null);
      setState({ kind: 'saved' });
    } catch (failure) {
      setState({ kind: 'refused', reason: failure instanceof Error ? failure.message : 'THE SETTINGS DID NOT SAVE.' });
    }
  }

  /**
   * Somebody's own room (SPEC-rooms-queues.md): its link holds a secret, not the room's address, and only its owner
   * can ask for it. There is none until the first COPY LINK, and until then nobody can join.
   */
  const own = room.origin === 'music';
  const [refresh, setRefresh] = useState<{ kind: 'idle' | 'asking' | 'working' | 'done' } | { kind: 'refused'; reason: string }>({ kind: 'idle' });

  async function copyLink() {
    try {
      let address = new URL(watchHref({ kind: 'room', roomId: room.id }), window.location.origin).href;
      if (own) {
        const secret = await getWatchRepository().ownRoomLink(false);
        if (secret === null) throw new Error('no room');
        address = new URL(joinHref(secret), window.location.origin).href;
      }
      await navigator.clipboard.writeText(address);
      setCopied('copied');
    } catch {
      setCopied('failed');
    }
  }

  /** REFRESH LINK: a new secret. The old link lets nobody new in; whoever already joined stays until REMOVE. */
  async function refreshLink() {
    setRefresh({ kind: 'working' });
    try {
      const secret = await getWatchRepository().ownRoomLink(true);
      if (secret === null) throw new Error("YOUR ROOM'S LINK COULD NOT BE MADE.");
      // The new one is copied at once where the browser allows it; COPY LINK copies it again otherwise.
      await navigator.clipboard.writeText(new URL(joinHref(secret), window.location.origin).href).then(
        () => setCopied('copied'),
        () => setCopied('idle'),
      );
      setRefresh({ kind: 'done' });
    } catch (failure) {
      setRefresh({ kind: 'refused', reason: failure instanceof Error ? failure.message : 'THAT DID NOT WORK.' });
    }
  }

  return (
    <PopoutWindow
      title="ROOM SETTINGS"
      onClose={() => (unsaved ? setState({ kind: 'asking' }) : onClose())}
      dismissOnBackdrop={false}
      windowClassName={`room-black ${lookClass(look)} [--frame-line:var(--room-lines)]`}
      titleInk="text-room-title"
    >
      <div className="flex flex-col gap-3 p-2 text-label text-ink" data-room-settings>
        <form
          noValidate
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label className="flex flex-col gap-1 font-bold">
            ROOM NAME
            <input
              value={name}
              maxLength={ROOM_NAME_MAX}
              autoComplete="off"
              placeholder="GOES BY THE HOST'S NAME"
              onChange={(event) => {
                setNameDraft(event.target.value);
                setState({ kind: 'idle' });
              }}
              className={`${FIELD_TIGHT} min-w-0 font-normal`}
              data-room-name
            />
          </label>
          <label className="flex flex-col gap-1 font-bold">
            TOPIC
            <input
              value={topic}
              maxLength={ROOM_TOPIC_MAX}
              autoComplete="off"
              placeholder="ONE LINE ON WHAT'S ON"
              onChange={(event) => {
                setTopicDraft(event.target.value);
                setState({ kind: 'idle' });
              }}
              className={`${FIELD_TIGHT} min-w-0 font-normal`}
              data-room-topic
            />
          </label>
          <div role="radiogroup" aria-label="Who can add" className="flex flex-wrap items-center gap-1">
            <span className="font-bold">WHO CAN ADD:</span>
            {ADD_MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                role="radio"
                aria-checked={addMode === mode.value}
                className={addMode === mode.value ? PLATE_PRESSED : PLATE}
                {...explain(mode.value === 'anyone' ? 'Lets anyone in the room add to its queue.' : 'Lets only the host and people they crowned add to the queue.', 'WHO CAN ADD. It takes effect when you press SAVE.')}
                onClick={() => {
                  setAddDraft(mode.value);
                  setState({ kind: 'idle' });
                }}
                data-room-add-mode={mode.value}
              >
                {`[ ${mode.label} ]`}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" className={PLATE} disabled={!unsaved || state.kind === 'saving'} data-room-save {...explain('Saves the room\'s name, topic and who can add.', 'Everyone in the room sees the new name and topic.', NOTE.others)}>
              {state.kind === 'saving' ? '[ SAVING... ]' : '[ SAVE ]'}
            </button>
            {state.kind === 'asking' ? (
              <button type="button" className={PLATE} onClick={onClose} data-room-discard {...explain('Closes the settings and throws away what you changed.', 'Nothing you typed here is saved.', "CAN'T BE UNDONE.")}>
                [ CLOSE WITHOUT SAVING ]
              </button>
            ) : null}
            <span className="font-bold" role="status" data-room-state={state.kind}>
              {state.kind === 'saved' ? 'SAVED.' : state.kind === 'asking' ? 'NOT SAVED YET.' : null}
              {state.kind === 'refused' ? <span className="bg-bubble-pale px-1 text-ink-bar">{state.reason}</span> : null}
            </span>
          </div>
        </form>

        {liveSection !== undefined && isHost ? (
          <div ref={setLiveBox}>{liveSection}</div>
        ) : isHost && room.origin === 'stream' ? (
          <form
            noValidate
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!passwordMissing) void savePrivacy();
            }}
            data-room-privacy-form
          >
            <RoomPrivacyPicker
              value={privacy}
              onChange={(next) => {
                setPrivacyDraft(next);
                setPrivacyState({ kind: 'idle' });
              }}
              password={passwordDraft}
              onPassword={(next) => {
                setPasswordDraft(next);
                setPrivacyState({ kind: 'idle' });
              }}
              passwordLabel={room.privacy === 'password' && privacy === 'password' ? 'CHANGE PASSWORD' : 'PASSWORD'}
            />
            {privacyChanged && consequence !== null ? <p className="font-bold">{consequence}</p> : null}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className={PLATE}
                disabled={passwordMissing || privacyState.kind === 'saving' || (!privacyChanged && passwordDraft.length === 0)}
                data-room-privacy-save
                {...explain(privacyChanged ? `Makes the room ${roomPrivacyLabel(privacy)}.` : 'Changes the room\'s password to the one you typed.', 'Who can come in. People already in the room stay.')}
              >
                {privacyChanged ? `[ MAKE IT ${roomPrivacyLabel(privacy)} ]` : '[ CHANGE PASSWORD ]'}
              </button>
              <span className="font-bold" role="status" data-room-privacy-state={privacyState.kind}>
                {privacyState.kind === 'saved' ? 'SAVED.' : null}
                {privacyState.kind === 'refused' ? <span className="bg-bubble-pale px-1 text-ink-bar">{privacyState.reason}</span> : null}
              </span>
            </div>
          </form>
        ) : own ? (
          <p className="font-bold" data-room-own-join>
            WHO CAN JOIN: ONLY SOMEBODY SIGNED IN WHO HAS YOUR ROOM&apos;S LINK. UNTIL YOU COPY IT, NOBODY. THEY HEAR AND SEE WHAT YOU PLAY, SEE YOUR QUEUE, AND CAN ADD TO IT AND DRAW.
          </p>
        ) : (
          <p className="font-bold">WHO CAN JOIN: {roomPrivacyLabel(room.privacy)}</p>
        )}

        {/* No chat in an own room, so nothing for a guest to be let talk in. */}
        <div className={own ? 'hidden' : 'flex flex-wrap items-center gap-2'} data-room-guests-talk={room.guestsCanTalk === false ? 'off' : 'on'}>
          <span className="font-bold">GUESTS CAN TALK:</span>
          <button type="button" className={room.guestsCanTalk === false ? PLATE : PLATE_PRESSED} aria-pressed={room.guestsCanTalk !== false} {...explain('Lets guests (people not signed in) talk in the chat.', 'Saved at once.')} onClick={() => void setGuestsCanTalk(true)}>
            [ YES ]
          </button>
          <button type="button" className={room.guestsCanTalk === false ? PLATE_PRESSED : PLATE} aria-pressed={room.guestsCanTalk === false} {...explain('Lets guests (people not signed in) only watch, not talk.', 'Saved at once.')} onClick={() => void setGuestsCanTalk(false)}>
            [ NO, THEY WATCH ]
          </button>
          {guestsFault === null ? null : <span className="w-fit bg-bubble-pale px-1 font-bold text-ink-bar" role="alert">{guestsFault}</span>}
        </div>

        {/* CHAT ON DISCUSSION (SPEC-room-chat-discuss.md, Luke 2026-11-16): the host's, on by default. Off, this room's lines
            leave the DISCUSS pages of what played, past ones too. Not in an own room, which has no chat. */}
        <div className={own || !isHost ? 'hidden' : 'flex flex-wrap items-center gap-2'} data-room-chat-on-discuss={room.chatOnDiscuss === false ? 'off' : 'on'}>
          <span className="font-bold">CHAT ON DISCUSSION:</span>
          <button type="button" className={room.chatOnDiscuss === false ? PLATE : PLATE_PRESSED} aria-pressed={room.chatOnDiscuss !== false} {...explain('Shows this room\'s chat on the DISCUSS pages of what played.', 'So talk about a video stays with it. Saved at once.', NOTE.others)} onClick={() => void setChatOnDiscuss(true)}>
            [ ON ]
          </button>
          <button type="button" className={room.chatOnDiscuss === false ? PLATE_PRESSED : PLATE} aria-pressed={room.chatOnDiscuss === false} {...explain('Takes this room\'s chat off the DISCUSS pages of what played, past ones too.', 'Saved at once.')} onClick={() => void setChatOnDiscuss(false)}>
            [ OFF ]
          </button>
          {discussFault === null ? null : <span className="w-fit bg-bubble-pale px-1 font-bold text-ink-bar" role="alert">{discussFault}</span>}
        </div>

        {people.length === 0 ? null : (
          <div className="flex flex-col gap-1" data-room-people>
            <span className="font-bold">PEOPLE:</span>
            <ul className="flex flex-col gap-1">
              {people.map((person) => (
                <li key={person.userId} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 truncate">{person.label}</span>
                  {person.userId === room.hostId ? (
                    <span className="text-ink-quiet">HOST</span>
                  ) : person.removedAt !== null ? (
                    <span className="text-ink-quiet">REMOVED</span>
                  ) : (
                    <button type="button" className={`${PLATE} max-sm:min-h-tap`} onClick={() => void removePerson(person)} aria-label={`Remove ${person.label}`} {...explain(`Removes ${person.label} from the room.`, 'They are sent out of the room.', NOTE.others)} data-room-remove={person.userId}>
                      [ REMOVE ]
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {peopleFault === null ? null : <span className="w-fit bg-bubble-pale px-1 font-bold text-ink-bar" role="alert">{peopleFault}</span>}
          </div>
        )}

        {/* Somebody else's own room: its link is its owner's to hand out, so a joiner has no key for it here. */}
        <div className={own && !isHost ? 'hidden' : 'flex flex-wrap items-center gap-2'}>
          <span className="font-bold">ROOM LINK:</span>
          <button type="button" className={PLATE} onClick={() => void copyLink()} data-room-copy-link {...explain('Copies the room\'s link, to send to people you want to let in.', 'Anyone with the link can come in, as the room\'s privacy allows.')}>
            {copied === 'copied' ? '[ COPIED ]' : copied === 'failed' ? '[ COULD NOT COPY ]' : '[ COPY LINK ]'}
          </button>
          {/* Beside COPY LINK (Luke, 2026-11-14): its owner's alone, and one more press with the consequence said first. */}
          {own && isHost ? (
            refresh.kind === 'asking' || refresh.kind === 'working' ? (
              <>
                <button type="button" className={PLATE} disabled={refresh.kind === 'working'} onClick={() => void refreshLink()} data-room-refresh-link="confirm" {...explain('Makes a new room link now: the old one stops working.', 'Send the new link to the people you still want.', "CAN'T BE UNDONE: THE OLD LINK STOPS WORKING.")}>
                  {refresh.kind === 'working' ? '[ REFRESHING... ]' : '[ YES, REFRESH ]'}
                </button>
                <button type="button" className={PLATE} disabled={refresh.kind === 'working'} {...explain('Keeps the old link: nothing changes.', 'Closes this question.')} onClick={() => setRefresh({ kind: 'idle' })}>
                  [ NO ]
                </button>
              </>
            ) : (
              <button type="button" className={PLATE} onClick={() => setRefresh({ kind: 'asking' })} aria-expanded={false} data-room-refresh-link="ask" {...explain('Makes a new room link, so the old one stops working. It asks first.', 'For when a link went to someone it shouldn\'t have.')}>
                [ REFRESH LINK ]
              </button>
            )
          ) : null}
        </div>
        {own && isHost ? (
          <p className="font-bold" role="status" data-room-refresh-state={refresh.kind}>
            {refresh.kind === 'asking' || refresh.kind === 'working' ? 'THE OLD LINK WILL LET NOBODY NEW IN. PEOPLE ALREADY IN STAY: USE REMOVE FOR ANYONE WHO SHOULD NOT.' : null}
            {refresh.kind === 'done' ? 'NEW LINK MADE. THE OLD ONE LETS NOBODY NEW IN.' : null}
            {refresh.kind === 'refused' ? <span className="bg-bubble-pale px-1 text-ink-bar">{refresh.reason}</span> : null}
          </p>
        ) : null}

        <div role="radiogroup" aria-label="Your look" className="flex flex-wrap items-center gap-1">
          <span className="font-bold">YOUR LOOK:</span>
          {LOOK_KEYS.map((key) => (
            <button
              key={key.label}
              type="button"
              role="radio"
              aria-checked={choice.look === key.id}
              className={choice.look === key.id ? PLATE_PRESSED : PLATE}
              onClick={() => void saveLookChoice(userId, { look: key.id }).catch(() => undefined)}
              {...explain(key.id === null ? 'Takes your look off your rooms.' : `Gives your rooms the ${key.label} look.`, 'YOUR LOOK: how rooms you host look to everyone in them. Saved at once.')}
              data-room-look={key.label}
            >
              {`[ ${key.label} ]`}
            </button>
          ))}
        </div>
        <p className="text-ink-quiet">YOUR LOOK IS YOURS: IT COLOURS THE ROOMS YOU HOST.</p>

        {/* Last, away from the rest: ending the room is for everybody in it. */}
        {endSection !== undefined && isHost ? endSection : null}
      </div>
    </PopoutWindow>
  );
}
