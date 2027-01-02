'use client';

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { announceCardBox } from '../../../../lib/phone/media/video-dock';
import { registerBox } from '../../../../lib/ui/floating-player';
import { episodeBefore, nextEpisode } from './kept';
import Pic from './Pic';
import Languages from './Languages';
import { begunAgain, playIdOf, PLAYERS, usePlaying, type Now } from './player';
import Sideways, { noMore, type Aside, type Way } from './Sideways';
import { factsOf, type Watch } from './things';

/** So many episodes stand there at once: enough for most seasons, and a series of hundreds does not fill the page. */
const EPISODES = 24;

/** What is nearest to a thing in the list it stood in: the words they share, else who made it, else the list as it goes on. */
function nearOf(thing: Watch, among: readonly Watch[]): Watch[] {
  const at = among.findIndex((each) => each.id === thing.id);
  const rest = [...among.slice(at + 1), ...among.slice(0, Math.max(0, at))].filter((each) => each.id !== thing.id);
  const near = (other: Watch) => other.words.filter((word) => thing.words.includes(word)).length * 2 + (other.maker !== undefined && other.maker === thing.maker ? 3 : 0);
  return rest.map((each, n) => ({ each, n, near: near(each) })).sort((a, b) => b.near - a.near || a.n - b.n).map((each) => each.each);
}

/**
 * A thing being watched: it runs at the top the moment it is touched, and under it stands what it is, which episode, and what is
 * like it. The list one came from lies untouched behind it.
 */
export default function Showing({ now, among, today, onChange, onWord }: { now: Now; /** The list it was touched in. */ among: readonly Watch[]; today: number; onChange: (next: Now) => void; onWord: ((word: string) => void) | null }) {
  const { thing } = now;
  const box = useRef<HTMLDivElement>(null);
  const id = playIdOf(now);
  const state = usePlaying(now);
  const film = thing.kind !== 'video' && thing.tmdb !== undefined;
  const near = useMemo(() => nearOf(thing, among), [thing, among]);
  const [season, setSeason] = useState(now.season ?? 1);
  // The block of episodes one is in; EARLIER and LATER turn it.
  const [block, setBlock] = useState(() => Math.floor(((now.episode ?? 1) - 1) / EPISODES));
  const under = useRef<HTMLDivElement>(null);
  // (Another one, or another episode: its own season, and from its top.)
  const [was, setWas] = useState(id);
  if (was !== id) {
    setWas(id);
    setSeason(now.season ?? 1);
    setBlock(Math.floor(((now.episode ?? 1) - 1) / EPISODES));
  }
  useLayoutEffect(() => {
    under.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [thing.id]);
  useLayoutEffect(() => {
    const element = box.current;
    if (element === null) return;
    const off = registerBox(id, element);
    const quiet = announceCardBox(id, element);
    return () => {
      quiet();
      off();
    };
  }, [id]);
  const seasons = thing.seasons ?? [];
  const episodes = seasons.find((each) => each.season === season)?.episodes ?? 0;
  const next = thing.kind === 'show' ? nextEpisode(thing, now.season, now.episode) : null;
  /** Sideways: a series by its episodes, all else by the list it was touched in. */
  const aim = (way: Way): Aside => {
    if (thing.kind === 'show') {
      const to = way === 1 ? next : episodeBefore(thing, now.season, now.episode);
      return to === null ? noMore(way) : { name: `Season ${to.season}, episode ${to.episode}`, go: () => onChange({ ...now, ...to, from: 0 }) };
    }
    const at = among.findIndex((each) => each.id === thing.id);
    const to = at < 0 ? among[0] : among[at + way];
    return to === undefined ? noMore(way) : { name: to.title, go: () => onChange(firstOf(to, now.player)) };
  };

  return (
    <section className="way-show" aria-label={`Watching ${thing.title}`}>
      <div ref={box} className="way-show-box" />
      <div ref={under} className="way-show-under">
        {/* (Its room is there from the start: what comes or goes here moves nothing.) */}
        <p className="way-show-says" role="status" data-stands={state === 'stands' || undefined}>
          {state === 'stands' ? 'Press ▶ in the picture.' : state === 'runs' ? '' : 'It is starting…'}
        </p>
        <h2>{thing.title}</h2>
        <p className="way-facts">
          {thing.kind === 'show' ? `Season ${now.season}, episode ${now.episode} · ` : ''}
          {factsOf(thing, today)}
        </p>
        {film ? (
          <p className="way-players" role="group" aria-label="Which player">
            <span>Try player</span>
            {PLAYERS.map((each) => (
              <button key={each.id} type="button" aria-pressed={now.player === each.id} aria-label={`Player ${each.label}`} onClick={() => onChange({ ...now, player: each.id })} data-explain="Plays the same thing in another player.">
                {each.label}
              </button>
            ))}
          </p>
        ) : null}
        {film ? <Languages made={thing.language} player={now.player} onSubtitles={() => onChange(begunAgain(now))} /> : null}
        {next !== null ? (
          <button type="button" className="way-key" onClick={() => onChange({ ...now, ...next, from: 0 })} data-explain="Plays the episode after this one.">
            Next: season {next.season}, episode {next.episode}
          </button>
        ) : null}
        {seasons.length > 0 ? (
          <div className="way-episodes">
            {seasons.length > 1 ? (
              <p className="way-words" role="group" aria-label="Season">
                {seasons.map((each) => (
                  <button key={each.season} type="button" aria-pressed={each.season === season} onClick={() => {
                      setSeason(each.season);
                      setBlock(0);
                    }} data-explain="Shows the episodes of this season.">
                    Season {each.season}
                  </button>
                ))}
              </p>
            ) : null}
            <p className="way-numbers" role="group" aria-label={`Episodes of season ${season}`}>
              {Array.from({ length: Math.max(0, Math.min(EPISODES, episodes - block * EPISODES)) }, (_, n) => block * EPISODES + n + 1).map((each) => (
                <button key={each} type="button" aria-pressed={now.season === season && now.episode === each} aria-label={`Episode ${each}`} onClick={() => onChange({ ...now, season, episode: each, from: 0 })} data-explain="Plays this episode from its start.">
                  {each}
                </button>
              ))}
            </p>
            {episodes > EPISODES ? (
              <p className="way-words">
                <button type="button" disabled={block === 0} onClick={() => setBlock((at) => at - 1)} data-explain="Shows the episodes before these.">
                  Earlier
                </button>
                <span>
                  {block * EPISODES + 1} to {Math.min(episodes, (block + 1) * EPISODES)} of {episodes}
                </span>
                <button type="button" disabled={(block + 1) * EPISODES >= episodes} onClick={() => setBlock((at) => at + 1)} data-explain="Shows the episodes after these.">
                  Later
                </button>
              </p>
            ) : null}
          </div>
        ) : null}
        {thing.about ? <p className="way-about">{thing.about}</p> : null}
        {onWord !== null && thing.words.length > 0 ? (
          <p className="way-words" role="group" aria-label="More that is">
            {thing.words.map((word) => (
              <button key={word} type="button" onClick={() => onWord(word)} data-explain="Shows what else in the list is of this sort.">
                {word}
              </button>
            ))}
          </p>
        ) : null}
        {near.length > 0 ? (
          <>
            <h3>Like this</h3>
            <div className={thing.kind === 'video' ? 'way-tubes' : 'way-posters'}>
              {near.slice(0, 9).map((each) => (
                <button key={each.id} type="button" onClick={() => onChange(firstOf(each, now.player))} aria-label={`Play ${each.title}`} data-explain="Plays this one instead of what is on.">
                  <Pic thing={each} />
                  {thing.kind === 'video' ? <b>{each.title}</b> : null}
                </button>
              ))}
            </div>
          </>
        ) : null}
      </div>
      <Sideways slides={under} within=".way-show" aim={aim} />
    </section>
  );
}

export const firstOf = (thing: Watch, player: Now['player'] = PLAYERS[0].id): Now => (thing.kind === 'show' ? { thing, season: thing.seasons?.[0]?.season ?? 1, episode: 1, from: 0, player } : { thing, from: 0, player });
