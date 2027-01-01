'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ATry, calm, focusField, Post, Said, useReached, Writer } from './parts';
import { HERE_NOW, isFresh, lastOf, useTalks } from './talks';

/**
 * Direction B, ONE AT A TIME: a cover that says in large lines what is going on, and behind it every post as a page of its own.
 * Sideways goes to the next, glued to the finger (the browser's own scrolling); up and down only ever reads. The line to answer
 * on is at the foot, goes while one reads down, and comes again at the end or as one turns back up.
 */
export default function ForumSleeves() {
  const { talks, say } = useTalks();
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [away, setAway] = useState(false);
  const [to, setTo] = useState<string>();
  const stepped = useRef(false);

  const slide = useCallback((index: number, smooth = true) => {
    const box = track.current;
    box?.scrollTo({ left: index * box.clientWidth, behavior: smooth && !calm() ? 'smooth' : 'instant' });
  }, []);

  // One step in the browser's history between the cover and the posts, so that the phone's back leads to the cover.
  useEffect(() => {
    const was = window.history.state as { forumPost?: boolean } | null;
    if (was?.forumPost === true) window.history.replaceState({ ...was, forumPost: false }, '');
    const popped = () => {
      if ((window.history.state as { forumPost?: boolean } | null)?.forumPost === true) return;
      if (!stepped.current) return;
      stepped.current = false;
      slide(0);
    };
    window.addEventListener('popstate', popped);
    return () => window.removeEventListener('popstate', popped);
  }, [slide]);

  const turned = () => {
    const box = track.current;
    if (box === null) return;
    const now = Math.round(box.scrollLeft / box.clientWidth);
    if (now === at) return;
    setAt(now);
    setAway(false);
    setTo(undefined);
  };
  /** At rest on a page: the step in the history follows, never while the finger is still choosing. */
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (at > 0 && !stepped.current) {
        stepped.current = true;
        window.history.pushState({ forumPost: true }, '');
      } else if (at === 0 && stepped.current) window.history.back();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [at]);

  const goTo = (id: string) => window.requestAnimationFrame(() => slide([...(track.current?.children ?? [])].findIndex((each) => each.id === `ft-${id}`)));
  const { reach, sheet } = useReached({
    goTo,
    answer: (talk, name) => {
      setTo(name);
      setAway(false);
      focusField(talk);
    },
  });

  const last = useRef(0);
  const read = (event: React.UIEvent<HTMLElement>) => {
    const box = event.currentTarget;
    const moved = box.scrollTop - last.current;
    if (Math.abs(moved) < 12) return;
    last.current = box.scrollTop;
    const ended = box.scrollTop + box.clientHeight > box.scrollHeight - 40;
    setAway(moved > 0 && box.scrollTop > 40 && !ended);
  };
  const talk = talks[at - 1];

  return (
    <div className="ft-sleeves" data-forum-try="b">
      <div ref={track} className="ft-track" onScroll={(event) => event.target === event.currentTarget && turned()} tabIndex={0} aria-label="The posts, side by side">
        <section className="ft-sleeve ft-cover" aria-label="What is going on" inert={at > 1}>
          <ATry />
          <div className="ft-first">
            <p className="ft-small">HERE NOW: {HERE_NOW.join(', ')}</p>
            <button type="button" className="ft-word" onClick={() => reach({ kind: 'find' })} data-explain="Finds a post by a word or a name.">
              FIND
            </button>
          </div>
          {talks.map((each, index) => (
            <button key={each.id} type="button" className="ft-row" data-fresh={isFresh(each) || undefined} onClick={() => slide(index + 1)} data-explain="Opens this post on its own page.">
              <strong>{each.title}</strong>
              <span className="ft-small">{lastOf(each)}</span>
            </button>
          ))}
        </section>
        {talks.map((each, index) => (
          <section key={each.id} id={`ft-${each.id}`} className="ft-sleeve" aria-label={each.title} onScroll={read} inert={Math.abs(at - index - 1) > 1}>
            <p className="ft-small ft-count">
              {index + 1} OF {talks.length}
            </p>
            <Post talk={each} onPerson={(name) => reach({ kind: 'person', name, talk: each.id })} />
            <ul className="ft-says">
              {each.says.map((one) => (
                <Said key={one.id} one={one} onPerson={(name) => reach({ kind: 'person', name, talk: each.id })} />
              ))}
            </ul>
            <button type="button" className="ft-next" onClick={() => slide(index + 1 < talks.length ? index + 2 : 0)} data-explain="Goes on to the next post.">
              <span className="ft-small">{index + 1 < talks.length ? 'NEXT' : 'THAT WAS THE LAST. BACK TO'}</span>
              <strong>{talks[index + 1]?.title ?? 'What is going on'}</strong>
            </button>
          </section>
        ))}
      </div>
      <div className="ft-foot" data-away={away || undefined} inert={away}>
        {talk === undefined ? (
          <button type="button" className="ft-say" onClick={() => reach({ kind: 'new' })} data-explain="Writes a new post.">
            Say something
          </button>
        ) : (
          <Writer
            key={talk.id}
            name={talk.id}
            label={`Answer ${talk.by === 'YOU' ? '' : talk.by}`.trim()}
            to={to}
            onDropTo={() => setTo(undefined)}
            send={(words, picture) => {
              say(talk.id, { words, picture, to });
              setTo(undefined);
              window.setTimeout(() => {
                const page = document.getElementById(`ft-${talk.id}`);
                page?.scrollTo({ top: page.scrollHeight, behavior: calm() ? 'instant' : 'smooth' });
              }, 60);
            }}
          />
        )}
      </div>
      {sheet}
    </div>
  );
}
