'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { accountSettingsLoaded, serverAccountSettingsLoaded, subscribeToAccountSettingsLoaded } from '../lib/settings/account-settings';
import { currentMode, MODE_MARK, noteAccount, serverMode, subscribeToMode } from '../lib/ui/visitor-mode-store';
import { useAuth } from './AuthProvider';
import { usePlayerDock } from './MusicPlayer';
import { useMusicPlayer } from './MusicPlayerProvider';

/** Set once something has played or a room opened in this visit: a newcomer's bar stands from then on (globals.css). */
export const VISITOR_BAR_MARK = 'data-visitor-bar';

/**
 * VISITOR / OPERATOR (SPEC-visitor-operator.md): keeps the store told who is signed in, keeps <html>'s mark in step with the
 * mode after the script in <head> set it, and lets a newcomer's player bar appear once there is something to control.
 * Drawn once in `layout.tsx`; it draws nothing.
 */
export default function VisitorModeKeeper() {
  const { user, status } = useAuth();
  const loaded = useSyncExternalStore(subscribeToAccountSettingsLoaded, accountSettingsLoaded, serverAccountSettingsLoaded);
  const mode = useSyncExternalStore(subscribeToMode, currentMode, serverMode);
  const { playing } = useMusicPlayer();
  const { inRoom } = usePlayerDock();
  const createdAt = status === 'signed-in' && user !== null ? user.createdAt : null;

  useEffect(() => {
    if (status !== 'loading') noteAccount(createdAt === null ? null : { createdAt }, loaded);
  }, [createdAt, status, loaded]);

  // `currentMode()` and not `mode`: the first pass after hydration still holds the server's OPERATOR, and taking the mark off
  // for that one pass would flash the full desktop at a newcomer.
  useEffect(() => {
    if (currentMode() === 'visitor') document.documentElement.setAttribute(MODE_MARK, 'visitor');
    else document.documentElement.removeAttribute(MODE_MARK);
  }, [mode]);

  useEffect(() => {
    if (playing || inRoom) document.documentElement.setAttribute(VISITOR_BAR_MARK, '');
  }, [playing, inRoom]);

  return null;
}
