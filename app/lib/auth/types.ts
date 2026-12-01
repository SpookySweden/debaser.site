/**
 * Account types.
 *
 * The auth layer is described the same way the forum's storage layer is: one
 * interface, a mock implementation that works today, and a Supabase
 * implementation that drops in once Auth is switched on (see
 * `app/lib/auth/auth-repository.ts`).
 */

export type AuthBackend = 'mock' | 'supabase';

/** Who is signed in, as the rest of the app sees them. */
export type AccountUser = {
  /** `auth.users.id` with Supabase; a local id while the mock backend is on. */
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
  backend: AuthBackend;
  /**
   * True while the house account has this account banned (see the ban methods
   * below). A banned account still signs in and still reads, but every write it
   * makes is refused, and what it already wrote stops being shown to anybody but
   * the admin - so this flag is how the directory says why a name went quiet.
   */
  banned?: boolean;
  /**
   * True for the site's own test accounts (TEST ACCOUNT A-D). They are left out of every list of people -
   * the directory, who's online, every name picker - through `listedAccounts` (./hidden.ts), for every
   * viewer. Their posts and messages are not hidden, and their names still resolve. Only a migration can
   * set it (`profiles.is_hidden`, supabase/migrations/20261021000032_hidden_test_accounts.sql).
   */
  hidden?: boolean;
};

export type SignUpInput = {
  email: string;
  displayName: string;
  password: string;
  confirmPassword: string;
};

export type SignInInput = {
  email: string;
  password: string;
};

export type UpdateEmailInput = {
  email: string;
  /** The current password, asked for again before an address change. */
  currentPassword: string;
};

export type UpdatePasswordInput = {
  currentPassword: string;
  password: string;
  confirmPassword: string;
};

export type AuthFailure = {
  ok: false;
  /** Uppercase, Win95-flavoured message ready for display. */
  error: string;
};

export type AuthSuccess = {
  ok: true;
  user: AccountUser | null;
  /** True when Supabase needs the address confirmed before the first sign-in. */
  confirmationRequired?: boolean;
};

export type AuthResult = AuthSuccess | AuthFailure;

/** A signed-in account's Google link: whether one is linked, its address, and whether it may be unlinked. */
export type GoogleLink = { linked: boolean; email: string | null; canUnlink: boolean };

export type AuthRepository = {
  readonly backend: AuthBackend;
  /** True when the backend emails a confirmation link before allowing sign-in. */
  readonly requiresEmailConfirmation: boolean;
  /**
   * The asking of the server: names the account, says there is none, or throws when the server
   * couldn't be asked (it is down or slow), which says nothing about who this is.
   */
  getCurrentUser(): Promise<AccountUser | null>;
  /**
   * This browser's own record, with no waiting on any server: an account, `null` for none, or
   * `undefined` for "can't tell from here". For drawing the page at once; `getCurrentUser` still decides.
   * The mock has none, because its read is instant anyway.
   */
  peekCurrentUser?(): AccountUser | null | undefined;
  signUp(input: SignUpInput): Promise<AuthResult>;
  signIn(input: SignInInput): Promise<AuthResult>;
  signOut(): Promise<void>;
  updateDisplayName(displayName: string): Promise<AuthResult>;
  /** Changes the address the account signs in with. */
  updateEmail(input: UpdateEmailInput): Promise<AuthResult>;
  /** Changes the password, proving the current one first. */
  updatePassword(input: UpdatePasswordInput): Promise<AuthResult>;
  /** Mock only: wipe the local account. Supabase accounts are removed in the dashboard. */
  deleteAccount?(): Promise<AuthResult>;
  /**
   * Sign in with a Google account.
   *
   * Supabase only, and it leaves the page: the browser is sent to Google and comes
   * back to the account page, where the session arrives through `subscribe` rather
   * than through the promise. The mock backend has no OAuth to offer, so it says so
   * instead of pretending - which is what makes the button honest today and live
   * the moment `NEXT_PUBLIC_AUTH_BACKEND=supabase` (with Google enabled in the
   * Supabase dashboard) is set.
   */
  signInWithGoogle?(): Promise<AuthResult>;
  /** Asks Google for leave to read this person's YouTube subscriptions and likes (lib/web/youtube-link.ts). */
  linkYouTube?(): Promise<AuthResult>;
  /**
   * The Google account linked to this one (Luke, 2026-11-13): its address, and whether it may be unlinked (only while
   * another way in, an email and password, remains). Null when nobody is signed in.
   */
  googleLink?(): Promise<GoogleLink | null>;
  /** Links a Google account to the signed-in one: leaves the page for Google and comes back to /account. */
  linkGoogle?(): Promise<AuthResult>;
  /** Unlinks it again, while another way in remains. */
  unlinkGoogle?(): Promise<AuthResult>;
  /**
   * The accounts this browser can see, which is what the comms "new message"
   * picker offers. Supabase answers with `select id, display_name from profiles`
   * (a public read: the board already shows these names on every post).
   */
  listAccounts?(): Promise<AccountUser[]>;
  /**
   * Banning an account, for the house account only.
   *
   * A ban is written onto the profile row (`banned_at`, `banned_reason`, `banned_by`)
   * and enforced by Row Level Security, not by this code: the account keeps reading,
   * loses every write - posts, replies, profile edits, tags, comments, messages and
   * picture uploads - and what it already filed stops being shown to anybody but the
   * admin (supabase/schema.sql, section 12). The database refuses the write outright
   * if anybody but the house account tries it.
   */
  banAccount?(userId: string, reason: string): Promise<void>;
  unbanAccount?(userId: string): Promise<void>;
  /** Every banned account id, so the board and the directory can mark them. */
  listBannedAccountIds?(): Promise<string[]>;
  /**
   * Every change of account. `event` is 'signed-out' when the auth source says somebody signed out, in this tab or
   * another one (Supabase tells every tab; the mock hears the other tab's localStorage), so what a browser keeps for
   * that account can be forgotten everywhere (app/lib/kept/kept.ts).
   */
  subscribe(listener: (user: AccountUser | null, event?: 'signed-out') => void): () => void;
};
