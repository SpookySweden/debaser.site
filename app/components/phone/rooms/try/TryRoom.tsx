'use client';

import { useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';
import DiscFoot from '../../../disc/DiscFoot';
import { eveningOf, type Evening } from './evenings';
import { LeaveWord, RoomSheet } from '../seat/RoomSheet';
import { Begin, More, Next, NoPicture, People, playOrHold, Said, TimeRow, useEvening, useLeave, useLeft, usePlayer, Writer } from './parts';
import '../seat/seat.css';
import './try.css';

/**
 * Sketch A of a room on the phone (`/m/disc/room?try=a`, `&with=two|alone|six|nothing|song|guest|friend`), to be opened until about
 * 9 January 2027; then this folder goes. Nobody is led here.
 */
export default function TryRoom() {
  const words = useSearchParams();
  const name = words?.get('with') ?? 'two';
  return <TheEvening key={name} evening={eveningOf(name)} />;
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
        <RoomSheet label="MORE" onClose={() => setOpen(null)}>
          {(shut) => <More evening={evening} player={player} onLeave={() => shut(leave)} />}
        </RoomSheet>
      ) : null}
    </main>
  );
}
