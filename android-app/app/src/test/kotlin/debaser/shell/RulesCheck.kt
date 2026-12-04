package debaser.shell

import java.net.URI
import kotlin.system.exitProcess

/**
 * The PC-side guard: every decision in Rules.kt, checked on the build machine's own Java with no phone and no test
 * library (the coordinator's ruling, 2026-12-01: "NO JUnit. The plain check program with no test library").
 * Run by `gradle checkRules` (app/build.gradle.kts). Prints one PASS or FAIL line per check; any FAIL, or no checks
 * at all, ends it with a non-zero exit, which fails the build step.
 *
 * Addresses here are taken apart by Java's own parser (java.net.URI); on the phone it is Android's (Uri). The rules
 * get the same three parts either way; the parsers themselves are not what this checks.
 */
private var passed = 0
private var failed = 0

private fun check(name: String, ok: Boolean) {
    if (ok) passed++ else failed++
    println((if (ok) "PASS  " else "FAIL  ") + name)
}

private fun parse(s: String): Rules.Address? = try {
    val u = URI(s)
    Rules.Address(u.scheme, u.host, u.port)
} catch (_: Exception) {
    null
}

private fun isOutside(s: String) = Rules.isOutsideAddress(parse(s), s.length)
private val live = parse("https://debaser.site")!!
private fun isLive(s: String) = Rules.sameOrigin(parse(s), live)

fun main() {
    // ---- the one exact address
    check("origin: the site itself", Rules.sameOrigin(parse("https://debaser.site/m"), live))
    check("origin: port 443 written out is the same", Rules.sameOrigin(parse("https://debaser.site:443/"), live))
    check("origin: capitals are the same", Rules.sameOrigin(Rules.Address("HTTPS", "DeBaser.SITE", -1), live))
    check("origin: www is another address", !Rules.sameOrigin(parse("https://www.debaser.site/"), live))
    check("origin: http is another address", !Rules.sameOrigin(parse("http://debaser.site/"), live))
    check("origin: another port is another address", !Rules.sameOrigin(parse("https://debaser.site:8443/"), live))
    check("origin: a look-alike host is refused", !Rules.sameOrigin(parse("https://debaser.site.evil.example/"), live))
    check("origin: no host is refused", !Rules.sameOrigin(Rules.Address("https", null, -1), live))
    check("origin: nothing is refused", !Rules.sameOrigin(null, live))
    val local = parse("http://localhost:3000")!!
    check("origin: the local test copy", Rules.sameOrigin(parse("http://localhost:3000/m"), local))
    check("origin: the local copy on another port is refused", !Rules.sameOrigin(parse("http://localhost:3001/m"), local))

    // ---- site paths
    check("path: /m", Rules.isSitePath("/m"))
    check("path: / alone", Rules.isSitePath("/"))
    check("path: with a query and a fragment", Rules.isSitePath("/m?x=1#y"))
    check("path: two slashes (another site) refused", !Rules.isSitePath("//evil.example/x"))
    check("path: no leading slash refused", !Rules.isSitePath("m"))
    check("path: empty refused", !Rules.isSitePath(""))
    check("path: nothing refused", !Rules.isSitePath(null))
    check("path: a backslash refused", !Rules.isSitePath("/a\\b"))
    check("path: a new line refused", !Rules.isSitePath("/a\nb"))
    check("path: a DEL character refused", !Rules.isSitePath("/a\u007f"))
    check("path: exactly 2000 characters allowed", Rules.isSitePath("/" + "x".repeat(1999)))
    check("path: 2001 characters refused", !Rules.isSitePath("/" + "x".repeat(2000)))

    // ---- outside addresses
    check("outside: https with a host", isOutside("https://example.com/x"))
    check("outside: http refused", !isOutside("http://example.com/x"))
    check("outside: javascript refused", !isOutside("javascript:alert(1)"))
    check("outside: file refused", !isOutside("file:///sdcard/x"))
    check("outside: https with no host refused", !Rules.isOutsideAddress(Rules.Address("https", "", -1), 10))
    check("outside: over 2000 characters refused", !isOutside("https://example.com/" + "x".repeat(1990)))

    // ---- message and field lengths
    check("message: nothing refused", !Rules.messageFits(null))
    check("message: 16,000 characters read", Rules.messageFits("x".repeat(16_000)))
    check("message: 16,001 characters dropped", !Rules.messageFits("x".repeat(16_001)))
    check("field: exactly the limit kept", Rules.exact("x".repeat(40), 40) != null)
    check("field: one over the limit is missing", Rules.exact("x".repeat(41), 40) == null)
    check("field: a number where text belongs is missing", Rules.exact(12, 40) == null)
    check("field: nothing is missing", Rules.exact(null, 40) == null)
    check("shown text: cut to 200", Rules.cut("x".repeat(250), 200).length == 200)
    check("shown text: not text becomes empty", Rules.cut(true, 200) == "")
    check("number: a whole number", Rules.number(3) == 3.0)
    check("number: a long number", Rules.number(5L) == 5.0)
    check("number: a decimal", Rules.number(1.5) == 1.5)
    check("number: NaN is missing", Rules.number(Double.NaN) == null)
    check("number: infinity is missing", Rules.number(Double.POSITIVE_INFINITY) == null)
    check("number: text is missing", Rules.number("3") == null)
    check("number: true is missing", Rules.number(true) == null)

    // ---- "playing"
    check("playing: from the start, no length", Rules.playingTimesOk(0.0, null))
    check("playing: 100 hours exactly", Rules.playingTimesOk(360_000.0, 360_000.0))
    check("playing: before the start refused", !Rules.playingTimesOk(-1.0, null))
    check("playing: past 100 hours refused", !Rules.playingTimesOk(360_001.0, null))
    check("playing: a length of zero refused", !Rules.playingTimesOk(10.0, 0.0))
    check("playing: a length below zero refused", !Rules.playingTimesOk(10.0, -5.0))
    check("playing: a length past 100 hours refused", !Rules.playingTimesOk(10.0, 360_001.0))

    // ---- "haptic"
    check("haptic: tick", Rules.isHapticKind("tick"))
    check("haptic: thud", Rules.isHapticKind("thud"))
    check("haptic: anything else refused", !Rules.isHapticKind("earthquake"))
    check("haptic: capitals refused", !Rules.isHapticKind("Tick"))
    check("haptic: nothing refused", !Rules.isHapticKind(null))

    // ---- "share-out"
    val origin = "https://debaser.site"
    check("share: no link", Rules.shareHref("", origin, ::isOutside) == "")
    check("share: a site path goes out as the live address", Rules.shareHref("/m", origin, ::isOutside) == "https://debaser.site/m")
    check("share: an https address as it is", Rules.shareHref("https://example.com/x", origin, ::isOutside) == "https://example.com/x")
    check("share: http refused", Rules.shareHref("http://example.com/x", origin, ::isOutside) == null)
    check("share: two slashes refused", Rules.shareHref("//evil.example/x", origin, ::isOutside) == null)
    check("share: javascript refused", Rules.shareHref("javascript:alert(1)", origin, ::isOutside) == null)
    check("share: nothing at all to share refused", Rules.shareRefused("", ""))
    check("share: a refused link refused", Rules.shareRefused(null, "some text"))
    check("share: text with no link allowed", !Rules.shareRefused("", "some text"))
    check("share: a link with no text allowed", !Rules.shareRefused("https://example.com/", ""))

    // ---- "open-outside"
    check("open: an https address", Rules.mayOpenOutside("https://example.com/", ::isOutside, ::isLive))
    check("open: http refused", !Rules.mayOpenOutside("http://example.com/", ::isOutside, ::isLive))
    check("open: the site itself refused", !Rules.mayOpenOutside("https://debaser.site/m", ::isOutside, ::isLive))
    check("open: javascript refused", !Rules.mayOpenOutside("javascript:alert(1)", ::isOutside, ::isLive))
    check("open: nothing refused", !Rules.mayOpenOutside(null, ::isOutside, ::isLive))

    // ---- the back key
    check("back: ASLEEP showing leaves at once", Rules.backFirst(true) == Rules.Back.LEAVE)
    check("back: otherwise the page is asked", Rules.backFirst(false) == Rules.Back.ASK_PAGE)
    check("back: the page closed something, nothing more", Rules.backAfter(true, true) == Rules.Back.NOTHING)
    check("back: the page closed something, even with no page behind", Rules.backAfter(true, false) == Rules.Back.NOTHING)
    check("back: page said no, a page behind: back a page", Rules.backAfter(false, true) == Rules.Back.PAGE_BACK)
    check("back: page said no, nothing behind: leave", Rules.backAfter(false, false) == Rules.Back.LEAVE)
    check("back: a video filling the screen is put back first", Rules.backFirst(false, true) == Rules.Back.END_FULL_SCREEN)
    check("back: full screen wins over ASLEEP", Rules.backFirst(true, true) == Rules.Back.END_FULL_SCREEN)
    check("back: not full screen asks the page as before", Rules.backFirst(false, false) == Rules.Back.ASK_PAGE)

    // ---- picking a file for the page
    check("pick: nothing asked means any file", Rules.pickerTypes(null) == listOf("*/*") && Rules.pickerTypes(emptyList()) == listOf("*/*"))
    check("pick: a kind is passed on", Rules.pickerTypes(listOf("image/png")) == listOf("image/png"))
    check("pick: a family with a star is passed on", Rules.pickerTypes(listOf("image/*")) == listOf("image/*"))
    check("pick: comma lists are split, trimmed, lowered", Rules.pickerTypes(listOf(" Image/PNG , audio/mpeg")) == listOf("image/png", "audio/mpeg"))
    check("pick: a bare file ending is left out", Rules.pickerTypes(listOf(".jpg", "image/jpeg")) == listOf("image/jpeg"))
    check("pick: only endings left means any file", Rules.pickerTypes(listOf(".jpg", ".png")) == listOf("*/*"))
    check("pick: junk and stars alone are left out", Rules.pickerTypes(listOf("*/*x", "*/*", "image", "a/b/c", "")) == listOf("*/*"))
    check("pick: repeats once", Rules.pickerTypes(listOf("image/png", "image/png")) == listOf("image/png"))
    check("pick: at most 20 kinds", Rules.pickerTypes(List(30) { "a/t$it" }).size == 20)

    // ---- saving a download
    check("save: https on a new phone goes to the phone's downloads", Rules.saveWay(parse("https://debaser.site/f.zip"), 26, 34) == Rules.Save.PHONE_DOWNLOADS)
    check("save: https on Android 9 goes to the browser", Rules.saveWay(parse("https://debaser.site/f.zip"), 26, 28) == Rules.Save.BROWSER)
    check("save: a file the page made is refused", Rules.saveWay(parse("blob:https://debaser.site/1234"), 30, 34) == Rules.Save.REFUSE)
    check("save: data: is refused", Rules.saveWay(parse("data:text/plain,hi"), 18, 34) == Rules.Save.REFUSE)
    check("save: http is refused", Rules.saveWay(parse("http://example.com/f.zip"), 24, 34) == Rules.Save.REFUSE)
    check("save: an over-long address is refused", Rules.saveWay(parse("https://debaser.site/a"), 2001, 34) == Rules.Save.REFUSE)
    check("name: a plain name stays", Rules.safeFileName("song.mp3") == "song.mp3")
    check("name: folders are dropped", Rules.safeFileName("../../etc/passwd") == "passwd" && Rules.safeFileName("a\\b\\c.txt") == "c.txt")
    check("name: forbidden characters go", Rules.safeFileName("a<b>:c\"d|e?f*.txt") == "abcdef.txt")
    check("name: control characters go", Rules.safeFileName("a\nb\u0000c.txt") == "abc.txt")
    check("name: no hidden file", Rules.safeFileName("..hidden") == "hidden")
    check("name: nothing left means download", Rules.safeFileName("...") == "download" && Rules.safeFileName(null) == "download" && Rules.safeFileName("dir/") == "download")
    check("name: at most 120 characters", Rules.safeFileName("x".repeat(500)).length == 120)

    check("back: leaving while something is loaded only puts the screen away", Rules.leaveKeepsAlive(true))
    check("back: leaving with nothing loaded closes", !Rules.leaveKeepsAlive(false))

    // ---- rate limits
    var now = 0L
    val playing = Rules.Rate(4, 1000) { now }
    check("rate: 4 'playing' in a second allowed", (1..4).all { playing.allow() })
    check("rate: the 5th in that second is busy", !playing.allow())
    now = 999
    check("rate: still busy 999 ms later", !playing.allow())
    now = 1000
    check("rate: allowed again a full second later", playing.allow())
    now = 0
    val haptic = Rules.Rate(5, 1000) { now }
    val buzzes = (1..9).map { haptic.allow() }
    check("rate: 9 buzzes at once, 5 allowed and 4 busy", buzzes.count { it } == 5 && buzzes.count { !it } == 4)
    val log = Rules.Rate(1, 1000) { now }
    check("rate: one SEND LOG a second", log.allow() && !log.allow())

    // ---- what the page is told this build can do
    val base = listOf("hello", "playing", "share-out", "open-outside", "haptic", "theme")
    check("can: the real build lists the six kinds", Rules.canList(false) == base)
    check("can: SEND LOG only in the self-test build", "send-log" !in Rules.canList(false) && "send-log" in Rules.canList(true))
    check("can: badge is not listed (not built)", "badge" !in Rules.canList(true))
    check("can: no Google sheet without its library", "google-proof" !in Rules.canList(true) && "google-forget" !in Rules.canList(false))
    check("can: the Google sheet's two kinds with its library", Rules.canList(false, true).containsAll(listOf("google-proof", "google-forget")))
    check("can: the real build with the sheet still has no SEND LOG", "send-log" !in Rules.canList(false, true))

    // ---- the Google account sheet (SIGN-IN.md)
    val hex64 = "0123456789abcdef".repeat(4)
    check("nonce: 64 lowercase hex accepted", Rules.hashedNonce(hex64) == hex64)
    check("nonce: upper case refused", Rules.hashedNonce(hex64.uppercase()) == null)
    check("nonce: 63 or 65 characters refused", Rules.hashedNonce(hex64.drop(1)) == null && Rules.hashedNonce(hex64 + "0") == null)
    check("nonce: a plain word refused", Rules.hashedNonce("g".repeat(64)) == null)
    check("nonce: not text refused", Rules.hashedNonce(12345) == null && Rules.hashedNonce(null) == null)
    check("press: a touch 1 s ago allows the sheet", Rules.pressRecent(10_000, 11_000))
    check("press: a touch 5 s ago still allows it", Rules.pressRecent(10_000, 15_000))
    check("press: a touch 6 s ago does not", !Rules.pressRecent(10_000, 16_000))
    check("press: no touch yet does not", !Rules.pressRecent(0, 1_000))
    check("press: a touch 'in the future' does not", !Rules.pressRecent(20_000, 10_000))
    check("press: the touch that opened the last sheet cannot open another", !Rules.pressRecent(10_000, 11_000, usedPress = 10_000))
    check("press: a new touch after it can", Rules.pressRecent(12_000, 13_000, usedPress = 10_000))
    check("token: three base64url parts pass", Rules.looksLikeIdToken("eyJhbGc.eyJzdWIi-_.c2ln"))
    check("token: two parts refused", !Rules.looksLikeIdToken("eyJhbGc.eyJzdWIi"))
    check("token: an empty part refused", !Rules.looksLikeIdToken("a..c"))
    check("token: a quote or space refused", !Rules.looksLikeIdToken("a.b\".c") && !Rules.looksLikeIdToken("a.b c.d"))
    check("token: a non-ASCII letter refused", !Rules.looksLikeIdToken("a.é.c"))
    check("token: over 8,000 characters refused", !Rules.looksLikeIdToken("a." + "b".repeat(8000) + ".c"))
    check("token: nothing refused", !Rules.looksLikeIdToken(null))
    val proofRate = Rules.Rate(3, 60_000) { now }
    check("rate: three sheets a minute, the fourth busy", (1..4).map { proofRate.allow() } == listOf(true, true, true, false))

    // ---- the person's theme (BRIDGE.md section 13)
    check("theme: an id passes", Rules.themeId("sherbet-night") == "sherbet-night")
    check("theme: capitals refused", Rules.themeId("Sherbet") == null)
    check("theme: over 40 characters refused", Rules.themeId("a".repeat(41)) == null && Rules.themeId("a".repeat(40)) != null)
    check("theme: a colour or style refused", Rules.themeId("#ff0000") == null && Rules.themeId("x;color:red") == null)
    check("theme: empty or not text refused", Rules.themeId("") == null && Rules.themeId(5) == null && Rules.themeId(null) == null)
    val known = setOf("default", "dark", "sherbet-night")
    var asked = 0
    val yes = { asked += 1; true }
    check("theme: a known id is worn", Rules.themeWhy("dark", known, yes) == null)
    check("theme: an id this copy does not hold is refused", Rules.themeWhy("newer-theme", known, yes) == "refused")
    check("theme: a malformed id is refused", Rules.themeWhy(null, known, yes) == "refused")
    asked = 0
    Rules.themeWhy("newer-theme", known, yes)
    check("theme: a refused one does not use up the rate", asked == 0)
    val themeRate = Rules.Rate(2, 1000) { now }
    val picks = (1..3).map { Rules.themeWhy("dark", known) { themeRate.allow() } }
    check("theme: two a second, the third busy", picks == listOf(null, null, "busy"))
    check("theme: the kept one is worn", Rules.themeToWear("sherbet-night", known, "dark") == "sherbet-night")
    check("theme: none kept wears the default", Rules.themeToWear(null, known, "dark") == "dark")
    check("theme: a kept one this copy lost wears the default", Rules.themeToWear("gone", known, "dark") == "dark")

    // ---- save-file (BRIDGE.md section 14)
    check("save: not listed unless the phone and web view can", "save-file" !in Rules.canList(false, true) && "save-file" in Rules.canList(false, true, true))
    check("save: Android 10 with binary messages can", Rules.canSaveFiles(29, true))
    check("save: Android 9 cannot (it would need a storage permission)", !Rules.canSaveFiles(28, true))
    check("save: a web view without binary messages cannot", !Rules.canSaveFiles(34, false))
    check("save: a name of 1 to 200 characters", Rules.saveName("song.mid") == "song.mid" && Rules.saveName("") == null && Rules.saveName("a".repeat(201)) == null && Rules.saveName(7) == null)
    check("save: a good type is kept", Rules.saveType("application/zip") == "application/zip" && Rules.saveType("audio/x-wav") == "audio/x-wav")
    check("save: a strange type is a plain stream", Rules.saveType("text/html; charset=x") == Rules.DEFAULT_SAVE_TYPE && Rules.saveType("IMAGE/PNG") == Rules.DEFAULT_SAVE_TYPE && Rules.saveType(null) == Rules.DEFAULT_SAVE_TYPE)
    check("save: a size is a whole number", Rules.saveSize(5) == 5L && Rules.saveSize(5L) == 5L && Rules.saveSize(5.0) == 5L && Rules.saveSize(5.5) == null && Rules.saveSize("5") == null && Rules.saveSize(Double.NaN) == null)
    var saveAsked = 0
    val saveYes = { saveAsked += 1; true }
    check("save: a pressed, announced file waits for its bytes", Rules.saveWhy(true, 1_000, "a.png", 10, false, saveYes) == null)
    check("save: not offered here is refused", Rules.saveWhy(false, 1_000, "a.png", 10, false, saveYes) == "refused")
    check("save: no press is not allowed", Rules.saveWhy(true, null, "a.png", 10, false, saveYes) == "not-allowed")
    check("save: an old press is not allowed", Rules.saveWhy(true, Rules.SAVE_PRESS_MS + 1, "a.png", 10, false, saveYes) == "not-allowed")
    check("save: a press from the future is not allowed", Rules.saveWhy(true, -1, "a.png", 10, false, saveYes) == "not-allowed")
    check("save: no name or no size is refused", Rules.saveWhy(true, 1_000, null, 10, false, saveYes) == "refused" && Rules.saveWhy(true, 1_000, "a", null, false, saveYes) == "refused")
    check("save: an empty file is refused", Rules.saveWhy(true, 1_000, "a.png", 0, false, saveYes) == "refused")
    check("save: past 32 MiB is too big", Rules.saveWhy(true, 1_000, "a.png", Rules.MAX_SAVE_BYTES + 1, false, saveYes) == "too-big")
    check("save: exactly 32 MiB is fine", Rules.saveWhy(true, 1_000, "a.png", Rules.MAX_SAVE_BYTES, false, saveYes) == null)
    check("save: one already waiting makes the next busy", Rules.saveWhy(true, 1_000, "a.png", 10, true, saveYes) == "busy")
    saveAsked = 0
    Rules.saveWhy(true, 1_000, "a.png", Rules.MAX_SAVE_BYTES + 1, false, saveYes)
    Rules.saveWhy(true, null, "a.png", 10, false, saveYes)
    check("save: a refused one does not use up the rate", saveAsked == 0)
    val saveRate = Rules.Rate(1, 2000) { now }
    check("save: one every 2 seconds", Rules.saveWhy(true, 1_000, "a", 1, false) { saveRate.allow() } == null && Rules.saveWhy(true, 1_000, "a", 1, false) { saveRate.allow() } == "busy")
    check("save: the bytes must be exactly the size announced", Rules.bytesFit(10, 10, 100) && !Rules.bytesFit(10, 9, 100) && !Rules.bytesFit(10, 11, 100))
    check("save: the bytes must come within 15 seconds", Rules.bytesFit(10, 10, Rules.SAVE_WAIT_MS) && !Rules.bytesFit(10, 10, Rules.SAVE_WAIT_MS + 1))
    check("save: a cleaned name cannot leave Downloads", Rules.safeFileName("../../evil.apk") == "evil.apk" && Rules.safeFileName("..\\x.zip") == "x.zip")

    // ---- SEND LOG's log
    check("log: a new line becomes a space", Rules.logLine("a\nb\tc") == "a b c")
    check("log: a line is cut to 300", Rules.logLine("x".repeat(400)).length == 300)
    val ring = Rules.LogRing()
    (1..305).forEach { ring.add("line $it") }
    check("log: only the last 300 lines kept", ring.all().size == 300 && ring.all().first() == "line 6" && ring.all().last() == "line 305")
    val report = Rules.logReport(listOf("about"), "p".repeat(9000), ring.all(), null)
    check("log: the page's text cut to 8,000", report.count { it == 'p' } == 8000)
    check("log: no crash says so", report.contains("none caught"))
    val crashed = Rules.logReport(emptyList(), "", emptyList(), "c".repeat(5000))
    check("log: a crash cut to 4,000", crashed.count { it == 'c' } == 4000)
    val biggest = Rules.logReport(List(10) { "a".repeat(1000) }, "p".repeat(9000), List(400) { "l".repeat(400) }, "c".repeat(9000))
    check("log: the whole report stays under 110,000 characters", biggest.length < 110_000)

    println()
    println("checkRules: $passed passed, $failed failed")
    if (failed > 0 || passed == 0) exitProcess(1)
}
