'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { getCommsRepository } from '../../lib/comms/repository';
import { lastMessage, threadLabel } from '../../lib/comms/threads';
import { offDisc } from '../../lib/disc/address';
import { commsNews } from '../../lib/phone/comms-line';
import { guardedGo } from '../../lib/phone/leave-guard';
import { useComms } from '../CommsProvider';

/** How long the line stays before it goes by itself. */
const SHOWN_MS = 8000;
const WORDS = 80;

/** The line itself, drawn from what it is given (a server render can test it). */
export function CommsBannerBody({ who, words, onOpen, onClose }: { who: string; words: string; onOpen: () => void; onClose: () => void }) {
  return (
    <div className="phone-comms-banner" role="status" data-phone-comms-banner>
      <button type="button" className="phone-comms-banner-open" onClick={onOpen} data-explain="Opens COMMS on this conversation, to read it and answer.">
        <strong>{who}</strong> <span>{words}</span>
      </button>
      <button type="button" className="phone-key" onClick={onClose} aria-label="Close" data-explain="Hides this line. The message stays in COMMS, unread until you open it.">
        ×
      </button>
    </div>
  );
}

/**
 * The comms pop-up on the phone (SPEC-android-app.md step 8c; android-step8-plan.md): a message that arrives while the
 * reader is elsewhere on /m shows one line under the top line (who, the first words) for a few seconds; a press opens
 * COMMS on that conversation, × hides it. The rule for what counts as news is the desktop's (`commsNews`, which asks
 * `threadsWithNewMessages`; the same seed as `CommsNotifier`: what is stored when the page opens is history), so nothing fires on load or on COMMS
 * itself. The desktop's pop-up window is never drawn on /m (`DesktopOnly`); this is the phone's answer to the same event.
 * Unlike the desktop window it marks nothing read: the line is a pointer, the conversation is where it is read.
 */
export default function PhoneCommsBanner() {
  const { ready, userId, threads, nameById, setActiveThreadId } = useComms();
  const pathname = offDisc(usePathname() ?? '');
  const router = useRouter();
  const onComms = pathname === '/m/comms' || pathname.startsWith('/m/comms/');
  const onCommsNow = useRef(onComms);
  useEffect(() => {
    onCommsNow.current = onComms;
  }, [onComms]);
  /** The messages already seen, and whose they are: another account signed in on this page starts from nothing known. */
  const seen = useRef<{ userId: string; ids: Set<string> } | null>(null);
  /** The conversation the line is for; a new object for every message that shows it, so the clock starts again. */
  const [incoming, setIncoming] = useState<{ threadId: string } | null>(null);
  const incomingId = incoming?.threadId ?? null;

  // Seed, once: whatever is in the store when the shell first has an account is history, not news. (The provider keeps
  // `ready` false until that account's conversations are read; it does not go false again for another account, so an
  // account changed on this page is seeded by the first snapshot instead: `commsNews` with nothing known.)
  useEffect(() => {
    if (!ready || userId === null || seen.current !== null) return;
    seen.current = { userId, ids: new Set(threads.flatMap((thread) => thread.messages.map((message) => message.id))) };
  }, [ready, userId, threads]);

  useEffect(() => {
    if (!ready || userId === null) return;
    return getCommsRepository().subscribe((snapshot) => {
      const known = seen.current?.userId === userId ? seen.current.ids : null;
      const news = commsNews(snapshot, userId, known, onCommsNow.current);
      seen.current = { userId, ids: news.known };
      if (news.show !== null) setIncoming({ threadId: news.show });
    });
  }, [ready, userId]);

  // The line goes by itself after a few seconds; a newer message starts the clock again (any other change does not).
  useEffect(() => {
    if (incoming === null) return;
    const timer = window.setTimeout(() => setIncoming(null), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [incoming]);

  if (incomingId === null || userId === null || onComms) return null;
  const thread = threads.find((item) => item.id === incomingId);
  if (thread === undefined) return null;
  const message = lastMessage(thread);
  const who = thread.kind === 'group' ? threadLabel(thread, userId, (id) => nameById.get(id) ?? id) : (nameById.get(message?.authorId ?? '') ?? threadLabel(thread, userId, (id) => nameById.get(id) ?? id));
  const words = (message?.body ?? '').replace(/\s+/g, ' ').trim();

  return (
    <CommsBannerBody
      who={who}
      words={words.length > WORDS ? `${words.slice(0, WORDS - 1)}…` : words}
      onOpen={() => {
        setActiveThreadId(thread.id);
        setIncoming(null);
        guardedGo(router, '/m/comms');
      }}
      onClose={() => setIncoming(null)}
    />
  );
}
