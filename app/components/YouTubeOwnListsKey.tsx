'use client';

import { useState } from 'react';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { OWN_LISTS_WHY_WORDS } from '../lib/web/youtube-own-lists';
import { forgetOwnLists, readOwnListsNow } from '../lib/web/youtube-own-lists-read';

/**
 * [ READ WATCH LATER AND HISTORY ] in YOUR YOUTUBE (SPEC-up-next.md step 9): one press asks the DEBASER extension to read those two
 * lists from youtube.com in this browser, where the person is signed in. Never by itself, never in the background. The lists stay
 * in this browser a week; FORGET THEM drops them sooner. When youtube.com's page could not be read it says so and guesses nothing.
 */
export default function YouTubeOwnListsKey({ ownAt, counts, onRead }: { ownAt: number | null; counts: { watchLater: number; watched: number }; onRead: () => void }) {
  const [state, setState] = useState<{ kind: 'idle' } | { kind: 'reading' } | { kind: 'said'; words: string; fault: boolean }>({ kind: 'idle' });

  async function read() {
    setState({ kind: 'reading' });
    const answer = await readOwnListsNow();
    if (answer.ok) {
      const from = answer.account === '' ? 'FROM THE YOUTUBE ACCOUNT SIGNED IN IN THIS BROWSER' : `FROM THE YOUTUBE ACCOUNT ${answer.account.toUpperCase()}`;
      const read = `READ ${from}: ${answer.lists.watchLater.length} IN WATCH LATER, ${answer.lists.watched.length} FROM ITS HISTORY.`;
      setState(answer.kept ? { kind: 'said', fault: false, words: `${read} KEPT IN THIS BROWSER FOR A WEEK.` } : { kind: 'said', fault: true, words: `${read} BUT NOT KEPT: THIS BROWSER'S STORAGE IS FULL OR SWITCHED OFF.` });
      onRead();
    } else setState({ kind: 'said', fault: true, words: OWN_LISTS_WHY_WORDS[answer.why] });
  }

  function forget() {
    forgetOwnLists();
    setState({ kind: 'idle' });
    onRead();
  }

  return (
    <div className="flex flex-col gap-1" data-own-lists={state.kind === 'said' ? (state.fault ? 'fault' : 'read') : state.kind}>
      <p className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={PLATE}
          disabled={state.kind === 'reading'}
          onClick={() => void read()}
          data-own-lists-read
          {...explain('The DEBASER extension reads your Watch Later and watch history from youtube.com, in this browser, where you are signed in.', 'Only when pressed. They stay in this browser for a week and are not sent to the site.')}
        >
          {state.kind === 'reading' ? '[ READING YOUTUBE.COM... ]' : '[ READ WATCH LATER AND HISTORY ]'}
        </button>
        {ownAt !== null ? (
          <>
            <span className="min-w-0 flex-1">{`WATCH LATER ${counts.watchLater} · HISTORY ${counts.watched} · READ ${new Date(ownAt).toISOString().slice(0, 10)}`}</span>
            <button type="button" className={PLATE} onClick={forget} data-own-lists-forget {...explain('Drops the Watch Later and history read from youtube.com from this browser now.', 'Pressing READ again brings them back.')}>
              [ FORGET THEM ]
            </button>
          </>
        ) : null}
      </p>
      {state.kind === 'said' ? (
        <p role={state.fault ? 'alert' : 'status'} className={state.fault ? 'w-fit bg-bubble-pale px-1 text-label text-ink-bar' : 'text-label'}>
          {state.words}
        </p>
      ) : null}
    </div>
  );
}
