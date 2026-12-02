'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import ForumThreadCard from '../../ForumThreadCard';
import { useForum } from '../../ForumProvider';
import PrivateRecordRow from '../../PrivateRecordRow';
import { commentDomId, readBoardAddress } from '../../../lib/forum/anchors';
import PhoneLinks from '../PhoneLinks';
import { useRowTap } from './row-tap';

/**
 * One post on the phone (SPEC-android-app.md, step 8a): the desktop's own `ForumThreadCard`, open (the post, its replies,
 * REPLY and the reply box), full width. Its links go to phone screens (`PhoneLinks`); its title row does not fold it shut
 * (the back gesture leaves instead). A reply's own address (`#comment-<id>`) is scrolled to once the post is drawn.
 * Opening it marks it read, as opening it on the board does.
 */
export default function PhoneThread({ threadId }: { threadId: string }) {
  const forum = useForum();
  const thread = forum.threads.find((one) => one.id === threadId) ?? null;
  const keepOpen = useRowTap(null);
  const markThreadRead = forum.markThreadRead;
  const found = thread !== null;

  useEffect(() => {
    if (found) markThreadRead(threadId);
  }, [found, threadId, markThreadRead]);

  // The reply a `#comment-` address names: scrolled to once, when the post is first drawn with it.
  const scrolled = useRef(false);
  useEffect(() => {
    if (!found || scrolled.current) return;
    const address = readBoardAddress(window.location.hash);
    if (address?.kind !== 'comment') return;
    const target = document.getElementById(commentDomId(address.id));
    if (target === null) return;
    scrolled.current = true;
    window.requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
  }, [found, threadId, thread?.comments.length]);

  if (thread === null) {
    return (
      <p className="phone-stream-note" data-phone-thread-missing>
        {forum.ready ? 'THIS POST IS NOT ON THE BOARD (GONE, OR NOT YOURS TO SEE). ' : 'READING THE BOARD...'}
        {forum.ready ? (
          <Link href="/m/forum" className="phone-key" data-explain="Goes back to the FORUM board.">
            THE BOARD
          </Link>
        ) : null}
      </p>
    );
  }

  return (
    <PhoneLinks className="phone-thread">
      <div onClickCapture={keepOpen} className="text-ink" data-phone-thread={thread.id}>
        {thread.privateRecord === undefined ? (
          <ForumThreadCard thread={thread} isOpen onToggle={() => {}} />
        ) : (
          <PrivateRecordRow thread={thread} isOpen onToggle={() => {}} />
        )}
      </div>
    </PhoneLinks>
  );
}
