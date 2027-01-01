'use client';

import { useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';
import DiscFoot from '../../../disc/DiscFoot';
import { eveningOf, type Evening } from './evenings';
import { Begin, FullKey, LeaveWord, More, Next, NoPicture, People, PlayKey, playOrHold, Said, Sheet, TimeRow, useEvening, useGivingWay, useLeave, useLeft, usePlayer, Writer } from './parts';
import './try.css';

export type Which = 'a' | 'b';

/** The two sketches of a room on the phone (`/m/disc/room?try=a|b`, `&with=two|alone|six|nothing|song|guest|friend`). Nobody is led here. */
export default function TryRoom({ which }: { which: Which }) {
  const words = useSearchParams();
  const name = words?.get('with') ?? 'two';
  return which === 'a' ? <TheEvening key={name} evening={eveningOf(name)} /> : <TheSeat key={name} evening={eveningOf(name)} />;
}

const SayKey = ({ onSay }: { onSay: () => void }) => (
  <button type="button" className="disc-foot-word disc-foot-wide" onClick={onSay} data-rt-say data-explain="Says something to everybody in the room.">
    Say something
  </button>
);
const MoreKey = ({ onMore }: { onMore: () => void }) => (
  <button type="button" className="disc-foot-word disc-foot-line" onClick={onMore} data-rt-more data-explain="Sound, words under the picture, who may come in, and the rest.">
    MORE
  </button>
);

/** A: the picture stands at the top, as large as it was, and the whole evening goes by under it as one page: now, what comes, what was. */
function TheEvening({ evening }: { evening: Evening }) {
  const room = useEvening(evening);
  const box = useRef<HTMLDivElement>(null);
  const { player, playing } = usePlayer(box, room.on?.film.tube);
  const leave = useLeave();
  const [open, setOpen] = useState<'more' | 'say' | null>(null);
  const [begun, setBegun] = useState(false);
  useLeft(player, evening.left, room.hear);
  const film = room.on?.film ?? null;
  const touch = () => {
    setBegun(true);
    // In somebody else's room one touch joins in; holding it is theirs.
    if (room.mine || !playing) playOrHold(player, playing);
  };
  return (
    <main className="rt-room rt-a" data-room-try="a" data-rt-playing={playing || undefined} data-rt-open={open ?? undefined}>
      {room.mine ? null : <LeaveWord onLeave={leave} />}
      <div className="rt-seat">
        <div ref={box} className="rt-picture" onClick={touch} data-rt-picture data-explain="What is on. A touch plays it, or holds it for everybody in your own room.">
          {film?.tube === undefined ? <NoPicture film={film} /> : <Begin begun={begun || playing} />}
        </div>
        {film === null ? null : <TimeRow player={player} playing={playing} evening={evening} onPlay={touch} box={box} />}
      </div>
      <div className="rt-page">
        {film === null ? null : (
          <section aria-label="What is on">
            <h2 className="rt-title">{film.name}</h2>
            <p className="rt-facts">
              {film.facts}. {room.on?.by === 'YOU' ? 'You' : room.on?.by} put it on.
            </p>
          </section>
        )}
        <People evening={evening} />
        {room.said.length > 0 ? <Said said={room.said} player={player} /> : null}
        <p className="rt-band">
          <span>{film === null ? 'PICK ONE OF THESE' : 'WHAT COMES NEXT'}</span>
        </p>
        <Next next={room.next} mine={room.mine} empty={film === null} onPlay={room.play} />
        {room.before.map((each) => (
          <section key={`${each.film.id}-${each.at}`} className="rt-past" aria-label={`Before: ${each.film.name}`}>
            <p className="rt-facts">BEFORE, {each.at}</p>
            <h3 className="rt-title">{each.film.name}</h3>
            {each.said.length > 0 ? <Said said={each.said} player={null} /> : null}
          </section>
        ))}
        <p className="rt-band">
          <span>THE ROOM OPENED AT {evening.began}</span>
        </p>
      </div>
      {open === 'say' ? <Writer evening={evening} player={player} onSay={room.say} onDone={() => setOpen(null)} /> : <DiscFoot stays left={<SayKey onSay={() => setOpen('say')} />} right={<MoreKey onMore={() => setOpen('more')} />} />}
      {open === 'more' ? (
        <Sheet label="MORE" onClose={() => setOpen(null)}>
          {(shut) => <More evening={evening} player={player} onLeave={() => shut(leave)} />}
        </Sheet>
      ) : null}
    </main>
  );
}

/**
 * B: a seat in a dark room. Watching, the picture is large and the last words lie under it as large as a film's own; a flick down and
 * it gives way, small at the top, and the talk has the room; a flick up and it is large again. Nothing opens for that.
 */
function TheSeat({ evening }: { evening: Evening }) {
  const room = useEvening(evening);
  const seat = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const { player, playing } = usePlayer(box, room.on?.film.tube);
  const leave = useLeave();
  const [open, setOpen] = useState<'more' | 'say' | 'next' | null>(null);
  const [begun, setBegun] = useState(false);
  useLeft(player, evening.left, room.hear);
  useGivingWay(seat, box, open === 'more' || open === 'next');
  const film = room.on?.film ?? null;
  const last = room.said.at(-1);
  const large = () => seat.current?.closest('.disc-page')?.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  const touch = () => {
    setBegun(true);
    // In somebody else's room one touch joins in; holding it is theirs.
    if (room.mine || !playing) playOrHold(player, playing);
  };
  return (
    <main ref={seat} className="rt-room rt-b" data-room-try="b" data-rt-playing={playing || undefined} data-rt-open={open ?? undefined}>
      {room.mine ? null : <LeaveWord onLeave={leave} />}
      <div className="rt-top">
        <h2 className="rt-title">{film === null ? 'Your room' : film.name}</h2>
        <People evening={evening} />
      </div>
      <div className="rt-seat">
        <div ref={box} className="rt-picture" onClick={() => ((seat.current?.closest('.disc-page')?.scrollTop ?? 0) > 20 ? large() : touch())} data-rt-picture data-explain="What is on. A touch plays it, or holds it for everybody in your own room; small, a touch makes it large again.">
          {film?.tube === undefined ? <NoPicture film={film} /> : <Begin begun={begun || playing} />}
        </div>
        {film === null ? null : (
          <div className="rt-beside">
            <strong>{film.name}</strong>
            <p>
              <PlayKey player={player} playing={playing} mine={room.mine} onPlay={touch} className="rt-word" />
              <button type="button" className="rt-word" onClick={large} data-rt-large data-explain="Makes the picture large again.">
                LARGE
              </button>
            </p>
          </div>
        )}
      </div>
      <div className="rt-gap" />
      {film === null ? null : <TimeRow player={player} playing={playing} evening={evening} onPlay={touch} box={box} />}
      <div className="rt-page">
        {film === null ? (
          <>
            <p className="rt-facts">OR PICK ONE OF THESE</p>
            <Next next={room.next} mine={room.mine} empty={film === null} onPlay={room.play} />
          </>
        ) : (
          <Said said={room.said} player={player} />
        )}
        {room.said.length > 3 ? (
          <p className="rt-band">
            <span>THE ROOM OPENED AT {evening.began}</span>
          </p>
        ) : null}
      </div>
      {film !== null && room.next.length > 0 && open !== 'say' ? (
        <button type="button" className="rt-then" onClick={() => setOpen('next')} data-rt-then data-explain="Shows what comes next, and puts something on.">
          <span>NEXT</span> {room.next[0].name}
        </button>
      ) : null}
      {open === 'say' ? (
        <Writer evening={evening} player={player} onSay={room.say} onDone={() => setOpen(null)} />
      ) : (
        <DiscFoot
          stays
          left={
            <>
              {film === null ? null : (
                <>
                  <PlayKey player={player} playing={playing} mine={room.mine} onPlay={touch} className="disc-foot-word disc-foot-line rt-on-side" />
                  <FullKey box={box} className="disc-foot-word disc-foot-line rt-on-side" />
                </>
              )}
              {last === undefined ? null : (
                <p className="rt-last rt-on-side">
                  <strong>{last.who}</strong> {last.words}
                </p>
              )}
              <SayKey onSay={() => setOpen('say')} />
            </>
          }
          right={<MoreKey onMore={() => setOpen('more')} />}
        />
      )}
      {open === 'more' || open === 'next' ? (
        <Sheet key={open} label={open === 'more' ? 'MORE' : 'WHAT COMES NEXT'} onClose={() => setOpen(null)}>
          {(shut) => (open === 'more' ? <More evening={evening} player={player} onNext={film === null ? undefined : () => shut(() => setOpen('next'))} onLeave={() => shut(leave)} /> : <Next next={room.next} mine={room.mine} onPlay={(each) => shut(() => room.play(each))} />)}
        </Sheet>
      ) : null}
    </main>
  );
}
