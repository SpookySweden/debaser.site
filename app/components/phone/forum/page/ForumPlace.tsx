'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { readBoardPlace } from '../../../../lib/forum/board-address';
import { isPost } from '../../../../lib/forum/one-page';
import { useForum } from '../../../ForumProvider';

const ForumOnePage = dynamic(() => import('./ForumOnePage'));
const PhoneForum = dynamic(() => import('../PhoneForum'));
const PhoneThread = dynamic(() => import('../PhoneThread'));

/** The way back is this one line: `false` lays the older list (`PhoneForum`, which `/m/forum` has still) on the record again. */
const ONE_PAGE: boolean = true;

/**
 * FORUM on the record (docs/phone.md, "FORUM, one page"): POSTS, and the address of one post, are the one page. GALLERY, STREAMS and
 * ACTIVITY, and what is no post (a stream's record, the comments on a thing), are the screens they were.
 */
export default function ForumPlace({ threadId }: { threadId?: string }) {
  const words = useSearchParams();
  const forum = useForum();
  if (threadId === undefined) {
    const view = readBoardPlace(new URLSearchParams(words.toString()))?.view ?? 'feed';
    return ONE_PAGE && view === 'feed' ? <ForumOnePage /> : <PhoneForum />;
  }
  const thread = forum.threads.find((each) => each.id === threadId);
  return ONE_PAGE && thread !== undefined && isPost(thread) ? <ForumOnePage postId={threadId} /> : <PhoneThread threadId={threadId} />;
}
