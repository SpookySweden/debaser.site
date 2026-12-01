'use client';

/**
 * LEAGUEBOT 20, MATCHUP NOTEBOOK (SPEC-leaguebot-20.md, push 4, feature 13): the visitor's own note against ONE enemy
 * champion, with its keys. This is the small panel LIVE and REVIEW will show beside an enemy (it takes the champion as a
 * prop; where it is mounted is wiring), and the notebook's own list is made of it. The note comes back by itself because
 * it is read from this browser when the panel is drawn. Writing takes a press on WRITE or CHANGE; deleting takes two.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { browserKeep } from '../lib/leaguebot/improve/goals';
import { createNotebook, NOTE_LENGTH, notesKey, roomLeft, type Notebook } from '../lib/leaguebot/notebook/notes';
import { FIELD_TIGHT, PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueIcon from './LeagueIcon';

/** This browser's notebook (null while there is no browser: the server's first draw). */
export function browserNotebook(source: 'mock' | 'supabase'): Notebook | null {
  // `browserKeep` is null where the browser refuses storage (reading it can throw): no notebook then, not a crash.
  const storage = browserKeep();
  return storage ? createNotebook(storage, notesKey(source)) : null;
}

export default function LeagueNotebookNote({
  championId,
  championName,
  icon,
  source,
  notebook,
  onChange,
}: {
  championId: number;
  championName: string;
  /** Riot's own icon address for the champion, when the caller has it. */
  icon?: string | null;
  source: 'mock' | 'supabase';
  /** Handed in by the notebook's list (and by the checks); otherwise this browser's. */
  notebook?: Notebook | null;
  /** Told after a note is saved or deleted, so a list can redraw. */
  onChange?: () => void;
}) {
  const book = useMemo(() => notebook ?? browserNotebook(source), [notebook, source]);
  const [text, setText] = useState<string>(() => book?.get(championId)?.text ?? '');
  const [draft, setDraft] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const [said, setSaid] = useState('');
  const name = championName.toUpperCase();
  const boxId = `lb-note-${championId}`;
  // Where the keyboard goes after a press that removes the pressed key: into the box when it opens, back to the note's
  // own key when it closes. Set by the press, done once the page has redrawn; never by itself.
  const box = useRef<HTMLTextAreaElement>(null);
  const writeKey = useRef<HTMLButtonElement>(null);
  const goTo = useRef<'box' | 'key' | null>(null);
  useEffect(() => {
    if (goTo.current === 'box') box.current?.focus();
    if (goTo.current === 'key') writeKey.current?.focus();
    goTo.current = null;
  });

  const save = () => {
    if (draft === null || !book) return;
    if (draft.trim() === '') {
      setSaid('AN EMPTY NOTE IS NOT SAVED. PRESS DELETE TO REMOVE THE NOTE.');
      return;
    }
    if (!book.save(championId, draft)) {
      setSaid("THIS BROWSER WOULDN'T SAVE IT.");
      return;
    }
    setText(book.get(championId)?.text ?? '');
    setDraft(null);
    goTo.current = 'key';
    setSaid('SAVED IN THIS BROWSER.');
    onChange?.();
  };
  const forget = () => {
    if (!sure) {
      setSure(true);
      return;
    }
    book?.remove(championId);
    setText('');
    setDraft(null);
    setSure(false);
    goTo.current = 'key';
    setSaid('NOTE DELETED FROM THIS BROWSER.');
    onChange?.();
  };

  return (
    <div className="frame min-w-0 space-y-1 p-2" role="group" aria-label={`Your note against ${championName}`} data-note={championId}>
      <div className="flex min-w-0 items-center gap-2">
        <LeagueIcon src={icon} name={championName} size="sm" decorative />
        <p className="min-w-0 text-label text-ink">
          <span className="font-strong">YOUR NOTE AGAINST {name}: </span>
          <span data-note-text>{text !== '' ? text : 'NONE YET.'}</span>
        </p>
      </div>
      {draft === null ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" ref={writeKey} className={PLATE} onClick={() => { setDraft(text); setSure(false); setSaid(''); goTo.current = 'box'; }} data-note-write {...explain(text !== '' ? `Change your note against ${championName}.` : `Write a short note to yourself against ${championName}.`, 'Kept in this browser only. It comes back whenever you meet this champion.')}>
            {text !== '' ? '[ CHANGE ]' : '[ WRITE A NOTE ]'}
          </button>
          {text !== '' ? (
            <button type="button" className={PLATE} onClick={forget} data-note-delete {...explain(sure ? `Press again to delete your note against ${championName}. It can't be brought back.` : `Deletes your note against ${championName}, after a second press.`)}>
              {sure ? '[ PRESS AGAIN TO DELETE ]' : '[ DELETE ]'}
            </button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-1">
          <label htmlFor={boxId} className="flex flex-col text-label text-ink">
            ONE THING TO REMEMBER AGAINST {name}
            <textarea id={boxId} ref={box} value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} maxLength={NOTE_LENGTH * 2} className={`${FIELD_TIGHT} mt-1 w-full`} data-note-box />
          </label>
          <p className="text-label text-ink" data-note-room>
            {roomLeft(draft)}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={PLATE} onClick={save} data-note-save {...explain('Saves the note in this browser.')}>
              [ SAVE ]
            </button>
            <button type="button" className={PLATE} onClick={() => { setDraft(null); setSaid(''); goTo.current = 'key'; }} data-note-cancel {...explain('Closes the box and keeps the note as it was.')}>
              [ CANCEL ]
            </button>
          </div>
        </div>
      )}
      <p className="text-label text-ink" role="status" aria-live="polite" data-note-said>
        {said || ' '}
      </p>
    </div>
  );
}
