'use client';

import { useState } from 'react';
import { ATry, calm, focusField, Post, Said, useReached, Writer } from './parts';
import { HERE_NOW, isFresh, useTalks, type Talk } from './talks';

/** Replies shown before one asks for the rest. */
const LAST = 3;

/**
 * Direction A, ONE PAGE: the whole forum is one page one reads downward. Nothing opens: every post lies there with its last words
 * and a line to answer on. What is new comes first, then a band that says one has seen it all, then what was there before.
 */
export default function ForumRiver() {
  const { talks, say } = useTalks();
  const [whole, setWhole] = useState<readonly string[]>([]);
  const [to, setTo] = useState<Record<string, string | undefined>>({});
  const goTo = (id: string) => document.getElementById(`ft-${id}`)?.scrollIntoView({ behavior: calm() ? 'instant' : 'smooth' });
  const { reach, sheet } = useReached({
    goTo,
    answer: (talk, name) => {
      setTo((old) => ({ ...old, [talk]: name }));
      focusField(talk);
    },
  });
  // What is new is settled as the page opens: an answer of one's own never moves a post.
  const fresh = talks.filter((each) => isFresh(each) || each.by === 'YOU');
  const before = talks.filter((each) => !fresh.includes(each));

  const one = (talk: Talk) => {
    const open = whole.includes(talk.id) || talk.says.length <= LAST + 1;
    const hidden = open ? 0 : talk.says.length - LAST;
    return (
      <article key={talk.id} id={`ft-${talk.id}`} className="ft-talk" aria-label={talk.title}>
        <Post talk={talk} onPerson={(name) => reach({ kind: 'person', name, talk: talk.id })} />
        {hidden > 0 ? (
          <button type="button" className="ft-line ft-earlier" onClick={() => setWhole((old) => [...old, talk.id])} data-explain="Shows every answer to this post, from the first.">
            {hidden} EARLIER ANSWERS
          </button>
        ) : null}
        <ul className="ft-says">
          {talk.says.slice(hidden).map((each) => (
            <Said key={each.id} one={each} onPerson={(name) => reach({ kind: 'person', name, talk: talk.id })} />
          ))}
        </ul>
        <Writer
          name={talk.id}
          label={talk.says.length === 0 ? `Be the first to answer ${talk.by}` : 'Answer'}
          to={to[talk.id]}
          onDropTo={() => setTo((old) => ({ ...old, [talk.id]: undefined }))}
          send={(words, picture) => {
            say(talk.id, { words, picture, to: to[talk.id] });
            setTo((old) => ({ ...old, [talk.id]: undefined }));
          }}
        />
      </article>
    );
  };

  return (
    <div className="ft-river" data-forum-try="a">
      <ATry />
      <div className="ft-first">
        <p className="ft-small">HERE NOW: {HERE_NOW.join(', ')}</p>
        <button type="button" className="ft-word" onClick={() => reach({ kind: 'find' })} data-explain="Finds a post by a word or a name.">
          FIND
        </button>
      </div>
      <button type="button" className="ft-say" onClick={() => reach({ kind: 'new' })} data-explain="Writes a new post.">
        Say something
      </button>
      {fresh.map(one)}
      <p className="ft-band">
        <span>THAT WAS ALL THE NEW</span>
      </p>
      {before.map(one)}
      <p className="ft-band">
        <span>THE FIRST POST. NOTHING BEFORE IT.</span>
      </p>
      {sheet}
    </div>
  );
}
