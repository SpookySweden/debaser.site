'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { explain } from '../lib/ui/explain';

/**
 * A reply or comment box, for somebody signed in. Signed out, the ask comes before a word is typed (R1201-03, as + NEW
 * POST does since R1130-47): the live database refuses a signed-out reply, so the box would take it all and then lose it.
 * `loading` is let through: the session has not been read yet. Mounted only with its box, so a folded post reads nothing.
 */
export default function ReplyGate({ to = 'REPLY', children }: { to?: 'REPLY' | 'COMMENT'; children: ReactNode }) {
  const { status } = useAuth();
  if (status === 'signed-in' || status === 'loading') return <>{children}</>;
  return (
    <p className="mt-2 text-label font-bold text-ink" data-reply-gate>
      LOG IN FIRST TO {to}.{' '}
      <Link href="/account" className="key px-1 py-1 text-label" {...explain('Goes to the ACCOUNT page to log in or make an account.', 'Replying and commenting need an account.')}>
        [ LOG IN ]
      </Link>
    </p>
  );
}
