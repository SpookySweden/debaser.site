/**
 * Why a room's write was turned down, in words that are so. "Only the host" used to stand for everything that went wrong, a slow server
 * and a lost connection too (2 January 2027), and sent people looking in the wrong place.
 */
export type Refused = { code?: string; message?: string } | null;

export const SIGN_IN_RAN_OUT = 'YOU ARE NOT SIGNED IN HERE ANY MORE. RELOAD THE PAGE, OR LOG IN AGAIN.';
export const NOT_REACHED = 'THE SITE COULD NOT BE REACHED. TRY AGAIN.';
export const TOO_SLOW = 'THE SITE TOOK TOO LONG TO ANSWER. TRY AGAIN.';
export const DID_NOT_WORK = 'THAT DID NOT WORK. TRY AGAIN.';

/** The database's own rule said no: an explicit refusal, or a row's security. */
export const byTheRule = (error: Refused): boolean => error?.code === '42501' || /row-level security/i.test(error?.message ?? '');
/** The sign-in was not taken: run out, or not readable (the data server's PGRST3xx). */
export const signInRanOut = (error: Refused): boolean => /^PGRST30\d$/.test(error?.code ?? '') || /\bJWT\b/.test(error?.message ?? '');

/** `rule`: what to say when the rule said no. `signedIn`: whether this page still has a sign-in; without one the rule's no means that. */
export function whyRefused(error: Refused, rule: string, signedIn: boolean): string {
  if (signInRanOut(error)) return SIGN_IN_RAN_OUT;
  if (byTheRule(error)) return signedIn ? rule : SIGN_IN_RAN_OUT;
  const code = error?.code ?? '';
  // Nothing came back at all: it never got there, or the answer was lost.
  if (code === '') return NOT_REACHED;
  // A statement stopped for taking too long, or the data server with no connection to spare.
  if (code === '57014' || code === 'PGRST003' || /^(53|08)/.test(code)) return TOO_SLOW;
  return DID_NOT_WORK;
}
