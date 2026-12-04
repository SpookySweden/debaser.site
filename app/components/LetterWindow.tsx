'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { closeLetter, letterHref, letterIdFromSearch, letterWindowState, openLetter, subscribeToLetterWindow } from '../lib/letters/letter-window';
import { shuffleLetter, updateLetter, useLetter } from '../lib/letters/store';
import type { LetterItem } from '../lib/letters/types';
import { PLATE } from '../lib/ui/controls';
import { useAuth } from './AuthProvider';
import DockWindow from './DockWindow';
import LetterCanvas from './LetterCanvas';
import LetterItemPopout from './LetterItemPopout';
import LetterLinkForm from './LetterLinkForm';
import LetterSendBox from './LetterSendBox';
import LetterSettings from './LetterSettings';
import { EMPTY_LETTER } from '../lib/recommendations/send-letter';
import { nameInkStyle } from './NameColourWindow';
import { noteHistory } from '../lib/recommender/history';
import { armPlayContext } from '../lib/history/plays';
import { accountName } from '../lib/history/names';
import { fileMade } from '../lib/forum/made-filing';
import { explain, NOTE } from '../lib/ui/explain';
import { isPhonePath } from '../lib/phone/paths';

/**
 * One letter, in a window over whatever page it was opened from (SPEC-letters.md). Its name at the top in its own colour,
 * with the cog (settings) and the lock (public or private) beside it for the owner, then the canvas. Drawn once in
 * `layout.tsx`; `?letter=<id>` on any page opens it.
 */
export default function LetterWindow() {
  const state = useSyncExternalStore(subscribeToLetterWindow, letterWindowState, letterWindowState);
  const search = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const asked = search.toString();

  useEffect(() => {
    const named = letterIdFromSearch(asked);
    if (named !== null) openLetter(named);
  }, [asked]);

  const close = useCallback(() => {
    closeLetter();
    if (letterIdFromSearch(asked) !== null) router.replace(pathname);
  }, [asked, pathname, router]);

  if (!state.open || state.letterId === null) return null;
  return <LetterWindowBody key={state.letterId} letterId={state.letterId} onClose={close} />;
}

function LetterWindowBody({ letterId, onClose }: { letterId: string; onClose: () => void }) {
  return (
    <DockWindow id="letter" title="LETTER" onClose={onClose} defaultSize={{ w: 560, h: 520 }} minSize={{ w: 300, h: 300 }}>
      <LetterBody letterId={letterId} />
    </DockWindow>
  );
}

/**
 * The letter itself, without the window around it: its name, the owner's keys, SEND TO, the canvas and what opens from it.
 * The window above draws it (DockWindow keeps its contents mounted while folded, so nothing here starts again); the phone
 * draws it on its own screen (`/m/letters/<id>`, SPEC-android-app.md step 8c).
 */
export function LetterBody({ letterId }: { letterId: string }) {
  const { user } = useAuth();
  // On the phone (`/m/letters/<id>`) HISTORY files the board's address, which opens the letter on either layout.
  const pathname = usePathname();
  const { letter, items } = useLetter(letterId);
  const [opened, setOpened] = useState<LetterItem | null>(null);
  const [settings, setSettings] = useState(false);
  const [fault, setFault] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const value = letter.value;
  const owner = value !== null && user !== null && user.id === value.owner;
  const held = items.value ?? [];
  // FOR YOU's private history (SPEC-recommender.md): someone else's letter, opened by a signed-in person.
  const letterName = value?.name ?? '';
  // Public letters only: a private one opened by its link is never written down (code review, 2026-11-13).
  const othersLetter = value !== null && user !== null && !owner && value.isPublic;
  useEffect(() => {
    if (othersLetter && letterName !== '') noteHistory({ kind: 'letter', ref: letterId, title: letterName, maker: '', words: [], action: 'opened' });
  }, [othersLetter, letterId, letterName]);

  const flipLock = async () => {
    if (!value) return;
    setFault(null);
    try {
      await updateLetter(value.id, { isPublic: !value.isPublic });
      // Made public just now: the owner's MADE row for the day (SPEC-forum-v3.md, M2B). Locking it again files nothing.
      if (!value.isPublic) void fileMade('letters');
    } catch (error) {
      setFault(error instanceof Error ? error.message : 'The letter could not be saved.');
    }
  };

  const shuffle = async () => {
    setFault(null);
    try {
      await shuffleLetter(letterId);
    } catch (error) {
      setFault(error instanceof Error ? error.message : 'The cards could not all be moved.');
    }
  };

  return (
    <div className="flex h-full flex-col gap-2 overflow-auto bg-sun-pale p-2">
      {value === null ? (
        <p className="p-2 text-label text-ink">{letter.loading ? 'READING THE LETTER...' : (letter.error ?? 'THIS LETTER IS PRIVATE, OR IT HAS BEEN DELETED.')}</p>
      ) : (
        <>
          <header className="flex flex-wrap items-center gap-2">
            <h2 className="min-w-0 flex-1 break-words text-title">
              <span className={value.textColour ? 'name-ink' : 'text-ink'} style={value.textColour ? nameInkStyle(value.textColour) : undefined}>
                {value.name}
              </span>
            </h2>
            {owner ? (
              <button type="button" onClick={() => setSettings(true)} {...explain('Opens this letter\'s settings.', 'Its stamp picture, name, description and text colour, and deleting it. Only its owner sees this key.')} aria-label="Letter settings" title="SETTINGS" className={PLATE}>
                [ ⚙ ]
              </button>
            ) : null}
            {/* SEND TO (SPEC-letter-drag.md): recommending the whole letter without dragging it, for anyone signed in who
                can see it: its owner, or a reader passing a public letter on. */}
            {user !== null ? (
              <button type="button" onClick={() => setSending(true)} {...explain('Opens a box to send this whole letter to people, as a recommendation.', 'Pick who gets it and add a note if you like. Greyed out while the letter is empty.', NOTE.others)} aria-haspopup="dialog" className={PLATE} disabled={held.length === 0} title={held.length === 0 ? EMPTY_LETTER : undefined}>
                [ SEND TO ]
              </button>
            ) : null}
            {owner ? (
              <>
                <button
                  type="button"
                  onClick={() => void flipLock()}
                  aria-pressed={!value.isPublic}
                  {...explain(value.isPublic ? 'Makes this letter private, so only you can see it.' : 'Makes this letter public, so anyone can see it.', value.isPublic ? 'It is public now. Pressing locks it at once.' : 'It is private now. Pressing opens it up at once.', value.isPublic ? undefined : NOTE.others)}
                  aria-label={value.isPublic ? 'Public: anyone can see this letter. Press to make it private.' : 'Private: only you can see this letter. Press to make it public.'}
                  title={value.isPublic ? 'PUBLIC' : 'PRIVATE'}
                  className={PLATE}
                >
                  {value.isPublic ? '[ 🔓 PUBLIC ]' : '[ 🔒 PRIVATE ]'}
                </button>
                <button type="button" onClick={() => void shuffle()} {...explain('Throws every card on this letter to a new random spot and tilt.', 'For a fresh layout. Greyed out with fewer than two things.', 'THE NEW PLACES ARE SAVED AT ONCE.')} className={PLATE} disabled={held.length < 2}>
                  [ SHUFFLE ]
                </button>
              </>
            ) : null}
          </header>
          {value.description ? (
            <p className="break-words text-label">
              <span className={value.textColour ? 'name-ink' : 'text-ink'} style={value.textColour ? nameInkStyle(value.textColour) : undefined}>
                {value.description}
              </span>
            </p>
          ) : null}
          {items.loading && items.value === null ? <p className="text-label text-ink">READING...</p> : <LetterCanvas letter={value} items={held} onOpen={setOpened} />}
          {owner ? <LetterLinkForm letterId={value.id} /> : null}
          {fault ? (
            <p role="status" className="bg-bubble-pale px-2 py-1 text-label text-ink-bar">
              {fault}
            </p>
          ) : null}
          {sent ? (
            <p role="status" className="text-label text-ink">
              {sent}
            </p>
          ) : null}
          {sending && user !== null ? (
            <LetterSendBox
              letter={value}
              items={held}
              me={user.id}
              onClose={() => setSending(false)}
              onSent={(said) => {
                setSending(false);
                setSent(said);
              }}
            />
          ) : null}
          {/* HISTORY (SPEC-history.md): a PLAY pressed inside the popout is filed FROM A LETTER BY its owner. Only a press on a
              PLAY, LISTEN or WATCH key counts, so closing it or picking text never files a later play here. 'contents' adds no box. */}
          {opened && value !== null ? (
            <div
              className="contents"
              onClickCapture={(event) => {
                const key = (event.target as HTMLElement).closest('button, a');
                if (key === null || !/PLAY|LISTEN|WATCH/.test(key.textContent ?? '')) return;
                armPlayContext({ how: 'letter', letterId: value.id, addedBy: value.owner, addedByName: owner ? (user?.displayName ?? '') : accountName(value.owner), whereLabel: value.name, whereHref: letterHref(isPhonePath(pathname) ? '/forum' : pathname, value.id) });
              }}
            >
              <LetterItemPopout item={opened} owner={owner} onClose={() => setOpened(null)} />
            </div>
          ) : null}
          {settings ? <LetterSettings letter={value} items={held} onClose={() => setSettings(false)} /> : null}
        </>
      )}
    </div>
  );
}
