/**
 * A sign-in coming back to the phone's ACCOUNT (R1201-18; the coordinator, 2026-12-01: "a sign-in that does not finish on
 * /m/account must never be a dead end"). Google and Supabase send the browser back to `/account` (forwarded on to
 * /m/account) with the answer in the address: `#access_token=...` (this site's client: Supabase's default, the implicit
 * flow), `?code=...` (the PKCE flow), or Google's refusal as `error` / `error_description`, after the `#` or the `?`.
 * Pure: reads an address, nothing else.
 */
export type SignInReturn = {
  /** The address carried a sign-in's answer of any kind. */
  returned: boolean;
  /** Google's or Supabase's own words for a refusal, when it gave some (shown as they are, cut to 200 letters). */
  error: string | null;
};

export const NO_RETURN: SignInReturn = { returned: false, error: null };

const ANSWER_WORDS = ['access_token', 'code', 'error', 'error_code', 'error_description'] as const;

export function readSignInReturn(href: string): SignInReturn {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return NO_RETURN;
  }
  const query = url.searchParams;
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const word = (key: string) => query.get(key) ?? hash.get(key);
  const returned = ANSWER_WORDS.some((key) => word(key) !== null);
  if (!returned) return NO_RETURN;
  const said = word('error_description') ?? word('error');
  const error = said === null ? null : said.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200) || null;
  return { returned, error };
}
