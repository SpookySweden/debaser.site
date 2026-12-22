'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { accountSettingsLoaded, serverAccountSettingsLoaded, subscribeToAccountSettingsLoaded } from '../lib/settings/account-settings';
import { floatingState, subscribeToFloating } from '../lib/ui/floating-player';
import { currentMode, MODE_MARK, noteAccount, noteVisit, serverMode, subscribeToMode } from '../lib/ui/visitor-mode-store';
import { useAuth } from './AuthProvider';
import { usePlayerDock } from './MusicPlayer';
import { useMusicPlayer } from './MusicPlayerProvider';

/** Set once something has played or a room opened in this visit: a newcomer's bar stands from then on (globals.css). */
export const VISITOR_BAR_MARK = 'data-visitor-bar';
/** Long enough for the bar to have said its own height first. */
const REMEASURE_MS = 200;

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
  // A video put on the personal bar needs the bar too, with nothing "playing" in the music player.
  const barVideo = useSyncExternalStore(subscribeToFloating, () => floatingState().entry?.bar === 'personal', () => false);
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
    if (playing || inRoom || barVideo) document.documentElement.setAttribute(VISITOR_BAR_MARK, '');
  }, [playing, inRoom, barVideo]);

  // For the one-time offer: a day here counts once, by the reader's own calendar.
  useEffect(() => {
    noteVisit(new Date().toLocaleDateString('en-CA'));
  }, [mode]);

  // The dock stands on the player bar, and says how high it reaches only when its size changes. A bar that has just come or
  // gone for a newcomer moves the dock without resizing it, so the foot's strips are asked to measure again, as for a resized
  // window; without this the page window ran on under the dock. A regular is never asked.
  const wasVisitor = useRef(false);
  useEffect(() => {
    const visitor = currentMode() === 'visitor';
    if (!visitor && !wasVisitor.current) return;
    const again = window.setTimeout(() => {
      wasVisitor.current = visitor;
      window.dispatchEvent(new Event('resize'));
    }, REMEASURE_MS);
    return () => window.clearTimeout(again);
  }, [mode, playing, inRoom, barVideo]);

  return null;
}
