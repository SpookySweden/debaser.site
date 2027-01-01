'use client';

import { useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';
import DiscFoot from '../../../disc/DiscFoot';
import { eveningOf, type Evening } from './evenings';
import { LeaveWord, More, Next, NoPicture, People, playOrHold, Said, Sheet, TimeRow, useEvening, useLeave, usePlayer, Writer } from './parts';
import './try.css';

export type Which = 'a' | 'b';

/** The two sketches of a room on the phone (`/m/disc/room?try=a|b`, `&with=two|alone|six|nothing|song|guest|friend`). Nobody is led here. */
export default function TryRoom({ which }: { which: Which }) {
  const words = useSearchParams();
  const name = words?.get('with') ?? 'two';
  return which === 'a' ? <TheEvening key={name} evening={eveningOf(name)} /> : <TheSeat key={name} evening={eveningOf(name)} />;
}

/** A: the picture stands at the top, and under it the whole evening is one page: now, what comes, what was. */
function TheEvening({ evening }: { evening: Evening }) {
  const room = useEvening(evening);
  const box = useRef<HTMLDivElement>(null);
  const { player, playing } = usePlayer(box, room.on?.film.tube);
  const leave = useLeave();
  const [open, setOpen] = useState<'more' | 'say' | null>(null);
  const film = room.on?.film ?? null;
  return (
    <main className="rt-room rt-a" data-room-try="a" data-rt-open={open ?? undefined}>
      {room.mine ? null : <LeaveWord onLeave={leave} />}
      <div className="rt-seat">
        <div ref={box} className="rt-picture" onClick={() => playOrHold(player, playing)} data-rt-picture>
          {film?.tube === undefined ? <NoPicture film={film} /> : null}
        </div>
        {film === null ? null : <TimeRow player={player} playing={playing} box={box} />}
      </div>
      <div className="rt-page">
        {film === null ? null : (
          <section aria-label="What is on">
            <h2 className="rt-title">{film.name}</h2>
            <p className="rt-facts">{film.facts}. {room.on?.by === 'YOU' ? 'You' : room.on?.by} put it on.</p>
          </section>
        )}
        <People evening={evening} />
        {room.said.length > 0 ? <Said lines={[...room.said].reverse()} /> : null}
        <p className="rt-band">
          <span>{film === null ? 'GO ON WITH' : 'WHAT COMES NEXT'}</span>
        </p>
        <Next next={room.next} mine={room.mine} onPlay={room.play} />
        {room.before.map((each) => (
          <section key={`${each.film.id}-${each.at}`} className="rt-past" aria-label={`Before: ${each.film.name}`}>
            <p className="rt-facts">BEFORE, {each.at}</p>
            <h3 className="rt-title">{each.film.name}</h3>
            {each.said.length > 0 ? <Said lines={[...each.said].reverse()} /> : null}
          </section>
        ))}
        <p className="rt-band">
          <span>HERE SINCE {evening.began}</span>
        </p>
      </div>
      {open === 'say' ? (
        <Writer evening={evening} onSay={room.say} onDone={() => setOpen(null)} />
      ) : (
        <DiscFoot
          stays
          left={
            <button type="button" className="disc-foot-word disc-foot-wide" onClick={() => setOpen('say')} data-rt-say data-explain="Says something to everybody in the room.">
              Say something
            </button>
          }
          right={
            <button type="button" className="disc-foot-word disc-foot-line" onClick={() => setOpen('more')} data-rt-more data-explain="Sound, words under the picture, who may come in, and the rest.">
              MORE
            </button>
          }
        />
      )}
      {open === 'more' ? (
        <Sheet label="MORE" onClose={() => setOpen(null)}>
          {(shut) => <More evening={evening} player={player} onLeave={() => shut(leave)} />}
        </Sheet>
      ) : null}
    </main>
  );
}

/** B: one still screen. The picture lies in the middle of a dark room, and what is said comes under it as large as a film's own words. */
function TheSeat({ evening }: { evening: Evening }) {
  const room = useEvening(evening);
  const box = useRef<HTMLDivElement>(null);
  const { player, playing } = usePlayer(box, room.on?.film.tube);
  const leave = useLeave();
  const [open, setOpen] = useState<'more' | 'say' | 'talk' | 'next' | null>(null);
  const film = room.on?.film ?? null;
  const last = room.said.slice(-4).reverse();
  return (
    <main className="rt-room rt-b" data-room-try="b" data-rt-open={open ?? undefined}>
      {room.mine ? null : <LeaveWord onLeave={leave} />}
      <div className="rt-top">
        <h2 className="rt-title">{film === null ? 'Your room' : film.name}</h2>
        <People evening={evening} />
      </div>
      <div className="rt-seat">
        <div ref={box} className="rt-picture" onClick={() => playOrHold(player, playing)} data-rt-picture>
          {film?.tube === undefined ? <NoPicture film={film} /> : null}
        </div>
        {film === null ? null : <TimeRow player={player} playing={playing} box={box} />}
      </div>
      {film === null ? (
        <div className="rt-go-on">
          <p className="rt-facts">GO ON WITH</p>
          <Next next={room.next} mine={room.mine} onPlay={room.play} />
        </div>
      ) : (
      <button type="button" className="rt-under" onClick={() => setOpen('talk')} disabled={last.length === 0} aria-label={last.length === 0 ? undefined : `${last[0].who}: ${last[0].words}. All that was said`} data-rt-talk data-explain="Shows all that was said.">
        {last.map((each) => (
          <span key={each.id}>
            <strong>{each.who}</strong> {each.words}
          </span>
        ))}
      </button>
      )}
      {film !== null && room.next.length > 0 ? (
        <button type="button" className="rt-then" onClick={() => setOpen('next')} data-rt-then data-explain="Shows what comes next, and puts something on.">
          <span>NEXT</span> {room.next[0].name}
        </button>
      ) : null}
      {open === 'say' ? (
        <Writer evening={evening} onSay={room.say} onDone={() => setOpen(null)} />
      ) : (
        <DiscFoot
          stays
          left={
            <button type="button" className="disc-foot-word disc-foot-wide" onClick={() => setOpen('say')} data-rt-say data-explain="Says something to everybody in the room.">
              Say something
            </button>
          }
          right={
            <button type="button" className="disc-foot-word disc-foot-line" onClick={() => setOpen('more')} data-rt-more data-explain="Sound, words under the picture, who may come in, and the rest.">
              MORE
            </button>
          }
        />
      )}
      {open === 'more' || open === 'talk' || open === 'next' ? (
        <Sheet key={open} label={open === 'more' ? 'MORE' : open === 'talk' ? 'ALL THAT WAS SAID' : 'WHAT COMES NEXT'} onClose={() => setOpen(null)}>
          {(shut) =>
            open === 'more' ? (
              <More evening={evening} player={player} onLeave={() => shut(leave)} />
            ) : open === 'talk' ? (
              <Said lines={[...room.said].reverse()} />
            ) : (
              <Next next={room.next} mine={room.mine} onPlay={(each) => shut(() => room.play(each))} />
            )
          }
        </Sheet>
      ) : null}
    </main>
  );
}
