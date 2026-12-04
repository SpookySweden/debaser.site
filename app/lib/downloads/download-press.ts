import { AUTH_BACKEND } from '../auth/auth-repository';
import { getSupabaseBrowserClient } from '../supabase/client';
import { lineFor, type DownloadAgain } from './download-log';
import { logDownload } from './download-log-store';

/**
 * One press of DOWNLOAD, from the MEDIA key or the DOWNLOADS window's FETCH AGAIN (SPEC-downloads-playlists.md parts 2
 * and 4): asks the server for the file with the reader's session, hands the browser the answer so its own download
 * starts, and puts a line in the DOWNLOADS list either way (a refusal from the server too, so FETCH AGAIN can try it
 * again; a press the plan refuses before asking, `IT'S LIVE`, never reaches here). The page can't see the browser's own progress, so a line
 * only ever says it was sent.
 */

export type PressOutcome = { state: 'sent'; name: string } | { state: 'refused'; words: string };

const COULD_NOT = "IT COULDN'T BE DOWNLOADED JUST NOW.";

async function signIn(userId: string): Promise<Record<string, string>> {
  if (AUTH_BACKEND !== 'supabase') return { 'x-debaser-mock-user': userId };
  const client = getSupabaseBrowserClient();
  const { data } = client ? await client.auth.getSession() : { data: { session: null } };
  const token = data.session?.access_token ?? null;
  return token === null ? {} : { Authorization: `Bearer ${token}` };
}

async function ask(again: DownloadAgain, userId: string): Promise<PressOutcome> {
  try {
    const response = await fetch('/api/web/download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await signIn(userId)) },
      body: JSON.stringify({
        platform: again.platform,
        externalId: again.externalId,
        kind: again.kind,
        title: again.title,
        choice: again.choice,
        ...(again.live ? { live: true } : {}),
      }),
    });
    const answer = (await response.json().catch(() => null)) as { ticket?: unknown; name?: unknown; error?: unknown } | null;
    if (!response.ok || typeof answer?.ticket !== 'string') {
      return { state: 'refused', words: typeof answer?.error === 'string' ? answer.error : COULD_NOT };
    }
    const name = typeof answer.name === 'string' ? answer.name : '';
    // Same site, sent as an attachment: the browser saves it and the page stays where it is.
    const link = document.createElement('a');
    link.href = `/api/web/download?ticket=${encodeURIComponent(answer.ticket)}`;
    link.download = name;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    return { state: 'sent', name };
  } catch {
    return { state: 'refused', words: COULD_NOT };
  }
}

/** Asks for the file and logs the press; `replaces` is the DOWNLOADS line a FETCH AGAIN came from. */
export async function pressDownload(again: DownloadAgain, userId: string, replaces?: string): Promise<PressOutcome> {
  const outcome = await ask(again, userId);
  // The list never stands between the reader and the file: a list that can't be written leaves the download as it is.
  await logDownload(lineFor(again, outcome), replaces).catch(() => undefined);
  return outcome;
}

