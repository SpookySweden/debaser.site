'use client';

import { useEffect } from 'react';
import { listenForPageErrors, noteSignedIn } from '../lib/ops/page-errors';
import { useAuth } from './AuthProvider';

/**
 * Hears the faults no boundary can catch (a timer, a key press, a promise nobody waited for) and has them written down, and says
 * for every line whether somebody is signed in, never who. Draws nothing.
 */
export default function PageErrorEars() {
  const { status } = useAuth();
  useEffect(() => noteSignedIn(status === 'loading' ? null : status === 'signed-in'), [status]);
  useEffect(() => listenForPageErrors(), []);
  return null;
}
