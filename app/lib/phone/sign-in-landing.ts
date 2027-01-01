import { offDisc } from '../disc/address';
import { NO_RETURN, readSignInReturn, type SignInReturn } from './sign-in-return';

/**
 * The sign-in answer this page was opened with, read once when the page's first code loads in the browser: Supabase takes
 * the `#` part out of the address as soon as it has read it, so it cannot be read later. Both frames import this themselves
 * (`PhoneAccount` on `/m/account`; `DiscShell`, because the record fetches its screens only when they are wanted, by which
 * time the answer is gone). Only an address on ACCOUNT counts, and it is let go once the account is signed in.
 */
let landed: SignInReturn = typeof window !== 'undefined' && offDisc(window.location.pathname) === '/m/account' ? readSignInReturn(window.location.href) : NO_RETURN;

export const signInLanding = (): SignInReturn => landed;

export function letSignInGo(): void {
  landed = NO_RETURN;
}
