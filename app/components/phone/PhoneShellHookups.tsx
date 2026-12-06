'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { guardedGo, guardLinks } from '../../lib/phone/leave-guard';
import { askMedia } from '../../lib/phone/media/media-ask';
import { phoneHref } from '../../lib/phone/phone-href';
import { isHttpsAddress, onSharedIn, onShellLink, openOutside, type ShellShared } from '../../lib/shell/bridge';
import PhoneSheet, { usePhoneSheet } from './PhoneSheet';

/** Where a site address opens on the phone: its phone screen when it has one, else the address itself. */
export function phoneAddressFor(path: string, base: string): string {
  return phoneHref(path, base) ?? path;
}

/** What MEDIA is asked to find for a share: its link first (MEDIA reads a pasted address), else its title, else its text. */
export function sharedWords(shared: ShellShared): string {
  return (shared.href || shared.title || shared.text).trim().slice(0, 600);
}

export function sharedSearch(shared: ShellShared): string {
  return `/m/media?q=${encodeURIComponent(sharedWords(shared))}`;
}

/** FIND IN MEDIA: the MEDIA screen already open takes the words; otherwise MEDIA opens at the search's address. */
export function findSharedInMedia(shared: ShellShared, push: (to: string) => void): void {
  if (!askMedia(sharedWords(shared))) push(sharedSearch(shared));
}

/** A debaser.site link opened in the app goes to its phone screen (HOOKUP.md section 4, line 2). Returns the unsubscribe. */
export function listenForShellLinks(push: (to: string) => void): () => void {
  return onShellLink((path) => push(phoneAddressFor(path, window.location.href)));
}

/**
 * OPEN on the SHARED sheet: a debaser.site address on its phone screen; any other https address in the phone's browser,
 * or a new tab if the app says no; anything else nowhere.
 */
export function openSharedLink(href: string, push: (to: string) => void): void {
  let url: URL | null = null;
  try {
    url = new URL(href, window.location.href);
  } catch {
    url = null;
  }
  if (url !== null && url.origin === window.location.origin) {
    push(phoneAddressFor(`${url.pathname}${url.search}${url.hash}`, window.location.href));
    return;
  }
  if (!isHttpsAddress(href)) return;
  void openOutside(href).then((opened) => {
    if (!opened) window.open(href, '_blank', 'noopener,noreferrer');
  });
}

/**
 * The SHARED sheet (docs/android/BRIDGE.md, `shared-in`): something shared INTO DEBASER from another app. Every field is a
 * stranger's text, so all three are shown as plain text and nothing happens until a key is pressed. OPEN goes to the link
 * (a debaser.site address on its phone screen, any other in the phone's browser); FIND IN MEDIA searches MEDIA for it.
 */
export function SharedSheetBody({ shared, onOpen, onFind }: { shared: ShellShared; onOpen: () => void; onFind: () => void }) {
  return (
    <>
      <h2 className="phone-card-title phone-sheet-title">SHARED WITH DEBASER</h2>
      {shared.title ? (
        <p className="phone-choice-note" data-shared-title>
          {shared.title}
        </p>
      ) : null}
      {shared.text && shared.text !== shared.href ? (
        <p className="phone-choice-note phone-shared-text" data-shared-text>
          {shared.text}
        </p>
      ) : null}
      {shared.href ? (
        <p className="phone-choice-note phone-shared-text" data-shared-href>
          {shared.href}
        </p>
      ) : null}
      <div className="phone-sheet-group" role="group" aria-label="What to do with it">
        {shared.href ? (
          <button type="button" className="phone-key phone-key-main" onClick={onOpen} data-explain="Opens the shared link: a DEBASER page on its phone screen, any other site in your phone's browser.">
            OPEN
          </button>
        ) : null}
        <button type="button" className="phone-key" onClick={onFind} data-explain="Searches MEDIA for what was shared.">
          FIND IN MEDIA
        </button>
      </div>
    </>
  );
}

/**
 * The phone half of the app hook-ups (docs/android/HOOKUP.md section 4), drawn once in the phone shell. On a browser
 * neither listener ever hears anything, so this draws nothing and changes nothing.
 * - A debaser.site link opened in the app goes to its phone screen, without a page load.
 * - A share from another app opens the SHARED sheet (a share that came before the page was ready is handed over at once).
 */
export default function PhoneShellHookups() {
  const router = useRouter();
  const [shared, setShared] = useState<ShellShared | null>(null);
  const close = usePhoneSheet(shared !== null, () => setShared(null));
  const sheetOpen = useRef(false);
  useEffect(() => {
    sheetOpen.current = shared !== null;
  });

  // A link the app opens while the SHARED sheet is up: the sheet and its history step go first, then the screen moves.
  useEffect(
    () =>
      listenForShellLinks((to) => {
        if (sheetOpen.current) close(() => guardedGo(router, to));
        else guardedGo(router, to);
      }),
    [router, close],
  );
  useEffect(() => onSharedIn((next) => setShared(next)), []);
  // A live stream's host is asked who hosts next before any link moves the screen (app/lib/phone/leave-guard.ts, R1202-03).
  useEffect(() => guardLinks(), []);

  const onOpen = useCallback(() => {
    const href = shared?.href ?? '';
    close(() => openSharedLink(href, (to) => guardedGo(router, to)));
  }, [shared, close, router]);

  const onFind = useCallback(() => {
    if (shared === null) return;
    close(() => findSharedInMedia(shared, (to) => guardedGo(router, to)));
  }, [shared, close, router]);

  if (shared === null) return null;
  return (
    <PhoneSheet label="Shared with DEBASER" onClose={() => close()}>
      <SharedSheetBody shared={shared} onOpen={onOpen} onFind={onFind} />
    </PhoneSheet>
  );
}
