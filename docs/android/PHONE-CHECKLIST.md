# Luke's phone checklist for installs A and B (STAGE-1.md 6.2; forwarded by the coordinator as it stands)

```
DEBASER TEST on your phone, about 15 minutes. Each install is your own tap; signing in is not part of this.
1. Files > Downloads > tap debaser-test-A.apk > Install. If asked, let Files install apps; if Play Protect warns, "Install anyway".
2. Open DEBASER TEST: SHELL SELF-TEST, then after a few seconds "25 passed, 0 failed". Tell me both numbers and any FAIL line.
3. Tap "open a pretend sheet", press back: a line says it closed a sheet. Press back again: you leave the app.
4. Open it again. Tap "a site link", then back: the test page returns. Tap "an outside link": your browser opens example.com.
5. In Chrome, share any page and pick DEBASER TEST: the test page shows a line starting "got shared-in" with that link.
6. Tap "play a quiet tone" (a soft hum, a notification). Lock the phone 5 minutes; on the lock screen tap pause, then play. Unlock: the newest line says how many seconds played (about 300 is good). Tell me the number.
7. Tap SEND LOG, pick Termux. It offers "DEBASER TEST LOG.txt": tap EDIT. A Termux window says "DEBASER: log kept as ..."; close it.
8. Install B (SERVER must be on): Files > Downloads > tap debaser-test-B.apk > Install (it updates A). Open it: debaser.site's phone layout.
9. Swipe it away from recent apps, open it again: the same screen.
10. Airplane mode on, open it: "DEBASER_OS IS ASLEEP". Airplane mode off, tap TRY AGAIN: the site is back.
11. Tell me: the numbers from 2 and 6, and yes or no for 3, 4, 5, 7, 8, 9 and 10.
12. Remove it any time: hold the DEBASER TEST icon > Uninstall. Nothing else on the phone is changed.
```

Notes for the coordinator (not for forwarding):
- Line 1 assumes route 1 (STAGE-1.md 6.3): a session copies the file into his Downloads folder only after his yes.
  The read at 17:40Z found `~/storage` already there, so no "Allow Termux" tap is expected; if a read of
  `~/storage/downloads` fails, `termux-setup-storage` is run once and he sees Android's "Allow" box first.
- Files, sizes and sha256: STAGE-1.md section 12. A is the self-test build; B is the same test app pointed at the live
  site (`-PdebaserTarget=live`), so B installs over A and the self-test page is gone after step 8.
- Step 7, changed 2026-12-01 after his "Yes, add it" for the Termux script (STAGE-1 section 13). If he already did
  step 7 the old way (back), he can redo just this line any time A is installed. Then a session reads
  `~/debaser-logs/` over ssh `phone`. If he taps OPEN DIRECTORY instead of EDIT, the text is still saved, as
  `~/downloads/DEBASER TEST LOG.txt` (Termux's own folder), and a Termux window opens there: also fine, nothing lost.
  If Termux is missing from the share menu, the log is lost for that try only; his words remain the record.
