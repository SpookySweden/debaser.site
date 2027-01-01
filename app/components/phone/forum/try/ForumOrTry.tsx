'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

const PhoneForum = dynamic(() => import('../PhoneForum'));
const ForumRiver = dynamic(() => import('./ForumRiver'));
const ForumSleeves = dynamic(() => import('./ForumSleeves'));

/** FORUM on the record, or one of the two sketches of what it may become, for who knows the address (`?try=a`, `?try=b`). */
export default function ForumOrTry() {
  const asked = useSearchParams().get('try');
  return asked === 'a' ? <ForumRiver /> : asked === 'b' ? <ForumSleeves /> : <PhoneForum />;
}
