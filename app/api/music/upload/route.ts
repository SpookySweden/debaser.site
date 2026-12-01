import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { MUSIC_UPLOAD_DIRECTORY, extensionForTrack, slugFromFileName, validateTrackFile } from '../../../lib/audio/catalogue';

/**
 * Receives a track and files it into the project assets folder, beside the tracks
 * that were dropped in by hand - so the archive's own shelf can grow without a
 * database.
 *
 *   POST multipart/form-data { file }  ->  { ok: true, src }
 *   src: /assets/audio/<slug>-<stamp>.<ext>
 *
 * This is the mock stores' half of the shelf: the music archive's own upload
 * (app/lib/audio/mock-music-repository.ts) and a profile's song (app/lib/profile/song-upload.ts).
 * With both on the database the browser uploads straight to the `mp3` bucket instead, so nothing
 * on the site sends a file here and the route refuses before reading one (2026-12-01): it asks for
 * no sign-in, and the server's disk can be written.
 */

/** A store is on the database only when its switch says so and the database is set up, as the site itself tests it. */
const DATABASE_SET_UP =
  (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').length > 0 && (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '').length > 0;
const MUSIC_ON_DATABASE = DATABASE_SET_UP && process.env.NEXT_PUBLIC_MUSIC_DATA_SOURCE === 'supabase';
const PROFILES_ON_DATABASE = DATABASE_SET_UP && process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE === 'supabase';

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function POST(request: Request) {
  if (MUSIC_ON_DATABASE && PROFILES_ON_DATABASE) {
    return json({ ok: false, error: 'THIS ADDRESS TAKES NO FILES ON THIS SITE - TRACKS ARE STORED IN THE DATABASE.' }, 403);
  }

  let file: FormDataEntryValue | null = null;

  try {
    const form = await request.formData();
    file = form.get('file');
  } catch {
    return json({ ok: false, error: 'EXPECTED A MULTIPART FORM UPLOAD.' }, 400);
  }

  if (!(file instanceof File)) {
    return json({ ok: false, error: 'NO TRACK WAS SENT.' }, 400);
  }

  const problem = validateTrackFile(file);
  if (problem !== undefined) {
    return json({ ok: false, error: problem }, 415);
  }

  const extension = extensionForTrack(file);
  if (extension === undefined) {
    return json({ ok: false, error: 'MP3, M4A, OGG, WAV OR FLAC ONLY.' }, 415);
  }

  const stamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
  const fileName = `${slugFromFileName(file.name)}-${stamp}${extension}`;
  const directory = path.join(/* turbopackIgnore: true */ process.cwd(), MUSIC_UPLOAD_DIRECTORY);

  try {
    await mkdir(directory, { recursive: true });
    // The hint keeps the build's file tracer off this path. Unhinted, it reads `<folder>/<name>-<stamp>`
    // as "every file in the project with a dash in its path", Temp/ included, and one file a headless
    // Chrome holds locked under Temp/browse/ then crashes `next build`.
    await writeFile(path.join(/* turbopackIgnore: true */ directory, fileName), new Uint8Array(await file.arrayBuffer()));
  } catch {
    return json(
      {
        ok: false,
        error: 'TRACKS CANNOT BE STORED ON THIS DEPLOYMENT - TRY AGAIN LATER.',
      },
      501,
    );
  }

  return json({ ok: true, src: `/assets/audio/${fileName}` }, 200);
}
