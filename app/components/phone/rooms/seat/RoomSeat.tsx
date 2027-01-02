'use client';

import { useRouter } from 'next/navigation';
import { Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { guestReturnDraft, forgetGuestReturn } from '../../../../lib/watch/guest-return';
import { momentWords } from '../../../../lib/watch/remarks';
import { upcoming } from '../../../../lib/watch/rules';
import type { RoomGuest } from '../../../../lib/watch/types';
import DiscFoot from '../../../disc/DiscFoot';
import GuestWindow from '../../../GuestWindow';
import { HideControl, ReportKey } from '../../../ModerationKeys';
import { useModeration } from '../../../ModerationProvider';
import { ChatShelf, type ShelfTab } from '../../../WatchRoom';
import { useRoomSay } from '../../../use-room-say';
import { softly, toNewest, useGivingWay } from './giving-way';
import { More, NextList } from './More';
import type { RoomPieces, RoomWords } from './room-pieces';
import { RoomSheet } from './RoomSheet';
import { newestFirst, spoken, spokenAgain, type Spoken } from './talk';
import { Talk } from './Talk';
import { useAgain } from './use-again';
import { SeatLeave } from './use-seat';
import Writer from './Writer';
import './seat.css';

type Open = 'more' | 'next' | 'say' | 'people' | 'pictures' | { person: Spoken };

/** The newest `act`, behind one name that never changes: the talk is not drawn again each time the clock moves. */
function useSteady<A extends unknown[]>(act: (...given: A) => void): (...given: A) => void {
  const held = useRef(act);
  useEffect(() => {
    held.current = act;
  });
  return useCallback((...given: A) => held.current(...given), []);
}

/** In a room one runs PLAY or PAUSE, for everybody in it; in somebody else's only the sound, on this phone. */
function PlayKey({ room, className }: { room: RoomWords; className: string }) {
  if (room.steers && room.time.has)
    return (
      <button type="button" className={className} onClick={room.onToggle} data-rt-play data-explain="Plays what is on, or holds it, for everybody in the room.">
        {room.time.paused ? 'PLAY' : 'PAUSE'}
      </button>
    );
  if (room.onPlayForAll !== null)
    return (
      <button type="button" className={className} onClick={room.onPlayForAll} data-rt-play="all" data-explain="Starts this from the top for everybody in the room, together.">
        PLAY FOR ALL
      </button>
    );
  const { sound } = room;
  return sound === null ? null : (
    <button type="button" className={className} onClick={() => sound.set(!sound.quiet)} data-rt-mute data-explain="Takes the sound away on this phone only, or brings it back.">
      {sound.quiet ? 'SOUND' : 'MUTE'}
    </button>
  );
}

const FullKey = ({ room, className }: { room: RoomWords; className: string }) => (
  <button type="button" className={className} onClick={room.onFull} data-rt-full data-explain="Fills the whole screen with the picture. Your phone's back brings the room again.">
    FULL
  </button>
);

/** Under the picture, never on it: PLAY or PAUSE, where it is, and the whole screen. */
function TimeRow({ room, others }: { room: RoomWords; others: boolean }) {
  const { time } = room;
  const words = time.held
    ? 'A PICTURE, UNTIL THE NEXT'
    : time.live
      ? 'LIVE'
      : !time.has
        ? 'ITS KEYS ARE IN THE PICTURE'
        : time.paused && time.now > 0 && others
          ? 'HELD FOR EVERYBODY'
          : time.of > 0
            ? `${momentWords(time.now)} of ${momentWords(time.of)}`
            : '';
  return (
    <div className="rt-time">
      <PlayKey room={room} className="rt-word" />
      {time.has && !time.live ? (
        <label className="rt-at">
          <span className="sr-only">Where it is</span>
          <input type="range" disabled={!room.steers || time.of === 0} min={0} max={Math.max(1, Math.floor(time.of))} value={Math.min(Math.floor(time.now), Math.max(1, Math.floor(time.of)))} onChange={(event) => room.onSeek(Number(event.target.value))} />
          <span aria-hidden="true" data-watch-clock={time.now.toFixed(1)}>
            {words}
          </span>
        </label>
      ) : (
        <p className="rt-at rt-at-words">{words}</p>
      )}
      <FullKey room={room} className="rt-word" />
    </div>
  );
}

/** What a guest's presence says of them, without the mark the site puts behind it. */
const bare = (name: string) => name.replace(/ \[GUEST\]$/, '');

/**
 * A room on the phone: a seat in the dark (docs/phone.md, "ROOM, the seat"). Watching, the picture is large, with what is on and who is
 * here over it and the last words under it; a flick down and it gives way, small at the top, and the talk has the phone; a flick up and
 * it is large again. Nothing opens for that, and no key ever lies on the picture. Everything the room does is WatchRoom's own.
 */
export default function RoomSeat({ videoRef, stageRef, ...room }: RoomPieces) {
  const { read, live, blank, mine, visitorRoom, entry, title } = room;
  const roomId = read.room.id;
  const router = useRouter();
  const seat = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [draft, setDraft] = useState(() => guestReturnDraft(roomId));
  const [shelf, setShelf] = useState<ShelfTab>('emote');
  /** The comment's second, kept while somebody without a name is asked for one. */
  const [meant, setMeant] = useState<number | null>(null);
  const say = useRoomSay({ read, item: room.item, videoRef });
  const me = say.identity?.id ?? null;
  const guest = say.identity?.kind !== 'account';
  const canSay = live && !visitorRoom && !(guest && read.room.guestsCanTalk === false);
  const sheet = open !== null && open !== 'say';
  useGivingWay(seat, stageRef, sheet);

  useEffect(() => {
    if (say.identity?.kind === 'account') forgetGuestReturn();
  }, [say.identity?.kind]);

  const leave = useContext(SeatLeave);
  const { shows, markFor } = useModeration();
  const again = useAgain(visitorRoom ? undefined : entry, read.messages, videoRef);
  const play = read.room.currentEntryId;
  const lines = useMemo(() => {
    const now = new Date();
    const said = read.messages.filter((message) => shows('room_line', message.id, message.authorId, message.hidden)).map((message) => spoken(message, me, now));
    const come = again.flatMap(({ line, since }) => spokenAgain(line, me, since, play ?? '', now) ?? []);
    return newestFirst([...said, ...come]);
  }, [read.messages, again, shows, me, play]);
  const queueNames = read.queue.map((row) => `${row.id}\t${room.titleOf(row)}`).join('\n');
  const names = useMemo(() => new Map(queueNames.split('\n').map((each) => each.split('\t') as [string, string])), [queueNames]);
  const last = lines[0];

  // Who is here, each once: accounts, and guests by their name.
  const here = new Map<string, { name: string; id: string | null }>();
  for (const member of room.members) {
    const id = member.userId;
    if (id === me && id !== null) continue;
    const name = bare(member.name);
    if (id === null && (name === '' || (guest && member.guestId === me))) continue;
    here.set(id ?? `guest ${name}`, { name, id });
  }
  const others = [...here.values()];
  const withHost = others.filter((one) => one.id !== read.room.hostId);
  const shown = withHost.length > 2 ? 1 : withHost.length;

  const page = () => seat.current?.closest('.disc-page');
  const large = () => page()?.scrollTo({ top: 0, behavior: softly() });
  /** Who begins to write with the picture large has it large while they write, and after: the newest line is right under it. */
  const wasLarge = useRef(true);
  const startToSay = () => {
    wasLarge.current = (page()?.scrollTop ?? 0) < 20;
    setOpen('say');
  };
  useEffect(() => {
    const held = seat.current?.closest('.disc-page');
    if (open !== 'say' || held === null || held === undefined || !wasLarge.current) return;
    // The keyboard comes and goes: the page is another height each time.
    const sized = new ResizeObserver(() => held.scrollTo({ top: 0, behavior: 'instant' }));
    sized.observe(held);
    return () => {
      sized.disconnect();
      // (Once more when the keyboard has gone.)
      window.setTimeout(() => held.scrollTo({ top: 0, behavior: 'instant' }), 350);
    };
  }, [open]);
  const go = useSteady(room.onSeek);
  const person = useSteady((line: Spoken) => setOpen({ person: line }));
  const visit = (id: string) => router.push(`/m/profile/${encodeURIComponent(id)}`);

  const send = (at: number | null, as?: RoomGuest) => {
    setMeant(at);
    void (as === undefined ? say.send(draft, undefined, at) : say.send(draft, as, at)).then((sent) => {
      if (!sent) return;
      setDraft('');
      setMeant(null);
      setOpen(null);
      if (!wasLarge.current) toNewest();
    });
  };

  const next = upcoming(read.queue)[0];
  const name = title ?? read.room.name ?? (mine ? 'Your room' : 'Nothing is on');
  /** The name above says already whose it is. */
  const said = mine && blank && read.room.name === null;
  const clocked = entry !== undefined && room.time.has && !room.time.live;

  return (
    <div ref={seat} className="rt-room rt-b" data-phone-room={roomId} data-room-seat data-rt-playing={(!blank && !room.time.paused) || undefined} data-rt-open={typeof open === 'string' ? open : open === null ? undefined : 'person'}>
      <div className="rt-top">
        <h2 className="rt-title">{name}</h2>
        <p className="rt-people" data-rt-people>
          {said ? null : mine ? (
            'YOUR ROOM'
          ) : (
            <button type="button" className="rt-name" onClick={() => visit(read.room.hostId)} data-explain="Goes to this person's page.">
              {room.hostName}’S ROOM
            </button>
          )}
          {withHost.length === 0 ? (said ? 'Only you' : mine ? ', only you' : '') : said ? 'With ' : withHost.length > 2 ? ': ' : ', with '}
          {withHost.slice(0, shown).map((one, n) => (
            <Fragment key={one.id ?? one.name}>
              {n === 0 ? '' : ' and '}
              {one.id === null ? (
                <strong>{one.name}</strong>
              ) : (
                <button type="button" className="rt-name" onClick={() => visit(one.id ?? '')} data-explain="Goes to this person's page.">
                  {one.name}
                </button>
              )}
            </Fragment>
          ))}
          {withHost.length > shown ? (
            <>
              {' and '}
              <button type="button" className="rt-name" onClick={() => setOpen('people')} data-rt-everybody data-explain="Shows everybody who is here.">
                {withHost.length - shown} more
              </button>
            </>
          ) : null}
        </p>
      </div>

      <div className="rt-seat">
        <div ref={stageRef} className="rt-picture" data-rt-picture>
          {room.picture}
          {blank && room.screen === 'picture' ? (
            <div className="rt-nothing" data-watch-blank="shown">
              <p>{mine ? 'NOTHING IS ON' : 'NOTHING IS ON YET'}</p>
              {mine ? (
                <button type="button" className="rt-send" onClick={() => router.push('/m/media?type=video')} data-rt-put data-explain="Goes to MEDIA, to find a film, a video or a song for here.">
                  PUT SOMETHING ON
                </button>
              ) : null}
            </div>
          ) : null}
          {room.fullBar}
          {/* Small, a touch on the picture makes it large: another site's player would keep that touch to itself. */}
          {blank || room.needsPress ? null : <button type="button" className="rt-cover" onClick={large} aria-label="Make the picture large again" tabIndex={-1} data-rt-cover data-explain="Makes the picture large again." />}
        </div>
        {blank ? null : (
          <div className="rt-beside">
            <strong>{name}</strong>
            <p>
              <PlayKey room={room} className="rt-word" />
              <button type="button" className="rt-word" onClick={large} data-rt-large data-explain="Makes the picture large again.">
                LARGE
              </button>
            </p>
          </div>
        )}
      </div>
      <div className="rt-gap" />
      {blank ? null : <TimeRow room={room} others={others.length > 0} />}

      <div className="rt-page">
        <div className="rt-notes">
          {room.notes}
          {room.devicesHold === null ? null : <p>{room.devicesHold}</p>}
          {room.endings}
        </div>
        {read.room.topic === null ? null : <p className="rt-facts">{read.room.topic}</p>}
        {room.stepNote === null ? null : <p className="rt-facts rt-step">{room.stepNote}</p>}
        {visitorRoom ? (
          <p className="rt-facts rt-alone">
            This room is kept in this phone&apos;s browser. Nobody else can see it.{' '}
            <button type="button" className="rt-name" onClick={() => router.push('/m/account')} data-explain="Goes to the account page, to come in. Then others can join your room.">
              COME IN
            </button>{' '}
            to have others join you.
          </p>
        ) : null}
        {blank ? (
          <>
            {room.picks === null ? null : <div className="rt-picks">{room.picks}</div>}
            <NextList room={room} empty shut={(then) => then?.()} />
          </>
        ) : null}
        {lines.length === 0 ? (
          visitorRoom || blank ? null : (
            <p className="rt-facts">{live ? 'Nothing said yet.' : 'Nothing was said.'}</p>
          )
        ) : (
          <Talk lines={lines} play={play} names={names} roomId={roomId} guest={guest} onGo={room.steers && clocked ? go : null} onPerson={person} />
        )}
      </div>

      {blank || open === 'say' || (next === undefined && !room.moves) ? null : (
        <div className="rt-then">
          <button type="button" onClick={() => setOpen('next')} data-rt-then data-explain="Shows what comes next, and puts something on.">
            {next === undefined ? (
              'PUT SOMETHING ON NEXT'
            ) : (
              <>
                <span>NEXT</span> {room.titleOf(next)}
              </>
            )}
          </button>
          {next !== undefined && room.onNext !== null && room.moves ? (
            <button type="button" className="rt-word" onClick={room.onNext} data-rt-skip data-explain="Plays the next one now, for everybody in the room.">
              PLAY
            </button>
          ) : null}
        </div>
      )}

      {open === 'say' && canSay ? (
        <Writer words={draft} onWords={setDraft} clock={clocked ? videoRef : null} busy={say.busy} fault={say.error} onSend={send} onDone={() => setOpen(null)} />
      ) : (
        <DiscFoot
          stays
          left={
            <>
              {blank ? null : (
                <>
                  <PlayKey room={room} className="disc-foot-word disc-foot-line rt-on-side" />
                  <FullKey room={room} className="disc-foot-word disc-foot-line rt-on-side" />
                </>
              )}
              {last === undefined ? null : (
                <p className="rt-last rt-on-side">
                  <strong>{last.mine ? 'YOU' : last.who}</strong> {last.words}
                </p>
              )}
              {canSay ? (
                <button type="button" className="disc-foot-word disc-foot-wide" onClick={startToSay} data-rt-say data-explain="Says something to everybody in the room.">
                  {draft.trim() === '' ? 'Say something' : draft}
                </button>
              ) : guest && !visitorRoom && live ? (
                <button type="button" className="disc-foot-word disc-foot-wide" onClick={() => router.push('/m/account')} data-watch-guests-quiet data-explain="Goes to the account page. In this room only people with an account may speak.">
                  Come in to speak
                </button>
              ) : (
                <span className="disc-foot-wide rt-empty" />
              )}
            </>
          }
          right={
            <button type="button" className="disc-foot-word disc-foot-line" onClick={() => setOpen('more')} data-rt-more data-explain="Sound, words under the picture, who may come in, and the rest.">
              MORE
            </button>
          }
        />
      )}

      {open === 'more' ? (
        <RoomSheet key="more" label="MORE" onClose={() => setOpen(null)}>
          {(shut) => <More room={room} shut={shut} full={!blank} onNext={() => setOpen('next')} onPictures={canSay ? () => setOpen('pictures') : null} onLarge={large} onLeave={leave} />}
        </RoomSheet>
      ) : null}
      {open === 'next' ? (
        <RoomSheet key="next" label="WHAT COMES NEXT" onClose={() => setOpen(null)}>
          {(shut) => <NextList room={room} shut={shut} />}
        </RoomSheet>
      ) : null}
      {open === 'people' ? (
        <RoomSheet key="people" label="WHO IS HERE" onClose={() => setOpen(null)}>
          {(shut) => (
            <>
              {others.map((one) =>
                one.id === null ? (
                  <p key={one.name} className="rt-line rt-choice">
                    {one.name} <em>guest</em>
                  </p>
                ) : (
                  <button key={one.id} type="button" className="rt-line" onClick={() => shut(() => visit(one.id ?? ''))} data-explain="Goes to this person's page.">
                    {one.name}
                  </button>
                ),
              )}
            </>
          )}
        </RoomSheet>
      ) : null}
      {open === 'pictures' ? (
        <RoomSheet key="pictures" label="A FACE OR A PICTURE" onClose={() => setOpen(null)}>
          {(shut) => (
            <div className="rt-shelf">
              <ChatShelf
                tab={shelf}
                onTab={setShelf}
                emotesOnly={guest}
                onEmote={(text) => {
                  setDraft((old) => `${old}${old === '' || old.endsWith(' ') ? '' : ' '}${text}`);
                  shut(() => setOpen('say'));
                }}
                onPicture={(url) => void say.send(url).then((sent) => (sent ? shut(toNewest) : undefined))}
                busy={say.busy}
              />
            </div>
          )}
        </RoomSheet>
      ) : null}
      {typeof open === 'object' && open !== null ? (
        <RoomSheet key="person" label={open.person.who} onClose={() => setOpen(null)}>
          {(shut) => {
            const { person: line } = open;
            return (
              <>
                <p className="rt-words">{line.words}</p>
                {line.authorId === null ? null : (
                  <button type="button" className="rt-line" onClick={() => shut(() => visit(line.authorId ?? ''))} data-rt-visit data-explain="Goes to this person's page.">
                    THEIR PAGE
                  </button>
                )}
                {line.message === null ? null : (
                  <>
                    <ReportKey target={{ accountId: line.message.authorId, name: line.who, context: { kind: 'room_line', id: line.message.id, text: line.message.body } }} label="REPORT THIS LINE" className="rt-line" />
                    <div className="rt-given">
                      <HideControl kind="room_line" id={line.message.id} authorId={line.message.authorId} text={line.message.body} mark={markFor('room_line', line.message.id, line.message.hidden)} />
                    </div>
                  </>
                )}
              </>
            );
          }}
        </RoomSheet>
      ) : null}

      {say.asking ? (
        <GuestWindow
          onNamed={(named) => {
            say.setAsking(false);
            forgetGuestReturn();
            send(meant, named);
          }}
          onClose={() => {
            say.setAsking(false);
            forgetGuestReturn();
          }}
        />
      ) : null}
      {room.windows}
    </div>
  );
}
