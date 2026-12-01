# Google sign-in in the app, the recommended way: the steps, written out (R1201-21)

Written 2026-12-01. **Nothing here has been done or tried.** It is the detail behind question 4 of
`SPEC-android-master.md` ("The phone's own account sheet"), so that Luke can see exactly what he would press before he
answers. Every step marked **LUKE** is a setting or a secret that is his; no session does those. The four ways
compared: `docs/android/ARCHITECTURE.md` section 3.

Words explained once: a **client id** is the public name Google knows a program by. A **fingerprint** is a short
code worked out from the app's signing key; it is public. An **ID token** is a short-lived note signed by Google
saying "this is that Google account", made for one program only.

## 1. How it works, in five lines

1. In the app, the person presses SIGN IN WITH GOOGLE on the site's own account screen.
2. The page asks the shell for Google's proof; Android's own sheet slides up listing the phone's Google accounts.
3. The person taps one. Google hands the shell an ID token made out to DEBASER.
4. The shell passes it to the page; the page gives it to the sign-in server (`signInWithIdToken`), which checks
   Google's signature and that the token was made out to DEBASER, and answers with an ordinary DEBASER session.
5. From there everything is as in a browser: the same account, the same session kind, kept in the page's own storage.

No password is typed, no browser opens, and the shell never sees the DEBASER session.

## 2. A correction to the first report (2026-12-01)

`SPEC-android-master.md` first said this way needs "one id [added] to the sign-in server's Google settings". Supabase's
own guide, read afterwards, says otherwise: "You have to create OAuth client IDs for both a Web and Android
application. The Web client ID is the one used in your Android app." (supabase.com docs, "Login with Google", Android
section, read through Context7 on 2026-12-01.) The token is made out to the **web** client id, which the sign-in
server already knows because the site's Google sign-in uses it. So **the server setting most likely needs no change**;
the Android entry in Google Cloud is still needed (Google will not issue the token to an app it does not know).
UNVERIFIED on his server until the first try; if the server refuses the token, step 4 below is the fix.

## 3. What Luke would do (once; about ten minutes)

| # | Who | Step |
|---|---|---|
| 1 | session | Builds the app with a signing key and reads out its **fingerprint** (a public code) and the app's **package name** (its permanent id, agreed beforehand). For test builds this is a throwaway key; the real key is question 5 |
| 2 | **LUKE** | In the Google Cloud console, in the same project that already holds the site's Google sign-in: Credentials, CREATE CREDENTIALS, OAuth client ID, type **Android**; pastes the package name and the fingerprint. Nothing to copy back: an Android entry has no secret |
| 3 | **LUKE** | Reads out (or confirms from `.env.local`'s public values) the existing **Web** client id. It is public: it already appears in the address bar during every Google sign-in on the site. It is compiled into the app |
| 4 | **LUKE**, only if the first try is refused | In `G:\DEBASER-HOST`, the sign-in server's Google line (`GOTRUE_EXTERNAL_GOOGLE_CLIENT_ID`) takes a comma-separated list: "the first ID is used for the OAuth flow, all are accepted as ID token audiences" (Supabase's `docker/CONFIG.md`, read 2026-12-01). He would add the missing id after the first and restart that one container. The first id must stay first, or the site's own sign-in changes |
| 5 | session | Tries it on the emulator or the phone with a kept test account that has a Google sign-in, if one exists; otherwise **LUKE** taps his own account once on his own phone. A session never signs in as a real person |

When the real signing key is made (question 5), steps 1 and 2 are repeated for its fingerprint: a second Android
entry beside the first. Each key that should be able to sign in needs its own entry.

## 4. What changes on the site (a small piece of site code, the frontend lane's file)

`app/lib/auth/supabase-auth.ts` gains one path beside the two Google ones it has (:219, :243): when the shell is
there and says it can, SIGN IN WITH GOOGLE asks the shell instead of leaving for Google's page. In a browser nothing
changes. The mock sign-in source needs the same door (a pretend answer), by the house rule that both sources move
together.

## 5. The one message it adds to the bridge

`docs/android/BRIDGE.md` says the session never crosses the bridge, and that stays true. This way adds one kind:

| `kind` | Direction | `data` | Guard |
|---|---|---|---|
| `google-proof` | page to shell, **only after a press** | `{ nonce }`: a scrambled one-time code the page just made up | The shell shows Android's own account sheet every time (no silent answer). The answer is `{ token }`, Google's ID token |

Why this is safe to pass through a page that might one day run hostile script: the token is made out to DEBASER only
(useless anywhere else); it carries the one-time code, and the sign-in server accepts it only from whoever holds the
unscrambled code, which never left the page that asked; it is short-lived; and getting one always takes the person's
own tap on a system sheet the page cannot draw or press. Hostile script in a signed-in page already has that
person's session, so the token gives it nothing more.

## 6. What this way does not cover

- **YOUR YOUTUBE.** That is a separate grant of permission to read the person's YouTube, asked for on Google's own
  page (`supabase-auth.ts` :191). An ID token carries no such grant. In the app it opens in a Chrome tab over the app
  and comes back; that hop is the same mechanism as way S2 and is UNVERIFIED until tried.
- **A phone without Google's services.** The sheet does not exist there. The site's password form still works.
- **Accounts with only a password.** They sign in with the site's own form, as now.
- **Signing out.** The page signs out as now; the shell is also told to forget the chosen Google account, so the next
  sign-in shows the sheet again instead of picking silently.

## 7. Not verified

Whether the live sign-in server already lists the web client id in the form the token check wants (expected: it is
what the site's sign-in uses). Whether the server's nonce check is on (it should be; `SKIP_NONCE_CHECK` should stay
off). Whether the Honor has Google's services. Whether `signInWithIdToken` on this self-hosted server version behaves
as the hosted one does. All four are settled by the first try, which waits on questions 1 to 4.
