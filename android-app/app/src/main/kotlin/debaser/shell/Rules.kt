package debaser.shell

/**
 * Every decision of the shell that needs no phone, in one file with no Android parts, so the build machine can check
 * it on its own Java (`gradle checkRules`, the check program in src/test/kotlin/debaser/shell/RulesCheck.kt; no test
 * library). Site.kt, Bridge.kt and the back key call these; nothing here is a copy.
 *
 * Addresses arrive already taken apart by Android's own parser ([Address]); that parsing is the phone's and is not
 * checked here.
 */
object Rules {
    const val VERSION = 1
    const val MAX_MESSAGE = 16_000
    const val MAX_HREF = 2000
    const val MAX_SECONDS = 360_000.0

    /** An address as Android's parser gives it: scheme, host, and the port written in it (-1 when none). */
    class Address(val scheme: String?, val host: String?, val port: Int)

    private fun portOf(a: Address): Int = when {
        a.port != -1 -> a.port
        a.scheme.equals("https", ignoreCase = true) -> 443
        a.scheme.equals("http", ignoreCase = true) -> 80
        else -> -1
    }

    /** Exactly the same origin: same scheme, same host, same port. No wildcard, no "www". */
    fun sameOrigin(a: Address?, want: Address): Boolean {
        if (a == null) return false
        val scheme = a.scheme?.lowercase() ?: return false
        val host = a.host?.lowercase() ?: return false
        if (scheme != want.scheme?.lowercase() || host != want.host?.lowercase()) return false
        return portOf(a) == portOf(want)
    }

    /**
     * A path on the site, as a link or a share may name it: starts with one slash, never two (which would be
     * another site), no backslash, no control characters. The page checks it again with its own gate
     * (`isSiteAddress`, app/lib/notifications/links.ts); this is the shell's half.
     */
    fun isSitePath(path: String?): Boolean {
        if (path == null || path.length > MAX_HREF) return false
        if (!path.startsWith("/") || path.startsWith("//")) return false
        return path.none { it == '\\' || it.code < 0x20 || it.code == 0x7f }
    }

    /** An address that may be handed to another app or the phone's browser: https, with a host, not too long. */
    fun isOutsideAddress(a: Address?, length: Int): Boolean =
        a != null && length <= MAX_HREF && a.scheme.equals("https", ignoreCase = true) && !a.host.isNullOrEmpty()

    // ------------------------------------------------------------------ fields of a message

    /**
     * The page-to-shell kinds a build understands, as `hello` reports them. SEND LOG only in the self-test build; the
     * Google account sheet only in a build made with Google's sign-in library (`-PdebaserGoogle=on`, SIGN-IN.md).
     */
    fun canList(selfTest: Boolean, googleSheet: Boolean = false, saveFiles: Boolean = false): List<String> =
        listOf("hello", "playing", "share-out", "open-outside", "haptic", "theme") +
            (if (googleSheet) listOf("google-proof", "google-forget") else emptyList()) +
            (if (saveFiles) listOf("save-file") else emptyList()) +
            (if (selfTest) listOf("send-log") else emptyList())

    // ------------------------------------------------------------------ a file the page made (BRIDGE.md section 14)

    const val MAX_SAVE_BYTES = 32L * 1024 * 1024
    const val SAVE_PRESS_MS = 60_000L
    const val SAVE_WAIT_MS = 15_000L
    const val DEFAULT_SAVE_TYPE = "application/octet-stream"
    private val SAVE_TYPE = Regex("^[a-z0-9][a-z0-9!#$&^_.+-]{0,62}/[a-z0-9][a-z0-9!#$&^_.+-]{0,62}$")

    /** Only Android 10 and newer write to Downloads with no permission, and only a web view with binary messages can carry the bytes. */
    fun canSaveFiles(sdk: Int, binaryMessages: Boolean): Boolean = sdk >= 29 && binaryMessages

    /** The name as the page sent it: text of 1 to 200 characters, else missing. It is cleaned by [safeFileName] before use. */
    fun saveName(v: Any?): String? = (v as? String)?.takeIf { it.isNotEmpty() && it.length <= 200 }

    /** The file's type: `type/subtype` in lowercase, at most 100 characters; anything else is a plain stream of bytes. */
    fun saveType(v: Any?): String = (v as? String)?.takeIf { it.length <= 100 && SAVE_TYPE.matches(it) } ?: DEFAULT_SAVE_TYPE

    /** The size the page announced: a whole number (JSON may hand it over as Int, Long or Double), else missing. */
    fun saveSize(v: Any?): Long? = when (v) {
        is Int -> v.toLong()
        is Long -> v
        is Double -> if (v.isFinite() && v % 1.0 == 0.0 && v <= Long.MAX_VALUE.toDouble()) v.toLong() else null
        else -> null
    }

    /**
     * Why a "save-file" is answered no, or null to wait for its bytes: not offered by this build or phone is "refused";
     * no touch on the page in the last [SAVE_PRESS_MS] is "not-allowed"; a missing name or size, or under 1 byte, is
     * "refused"; past [MAX_SAVE_BYTES] is "too-big"; one already waiting, or past the rate, is "busy". [allow] is asked
     * last, so a refused one does not use up the rate.
     */
    fun saveWhy(can: Boolean, pressedAgoMs: Long?, name: String?, size: Long?, waiting: Boolean, allow: () -> Boolean): String? = when {
        !can -> "refused"
        pressedAgoMs == null || pressedAgoMs < 0 || pressedAgoMs > SAVE_PRESS_MS -> "not-allowed"
        name == null || size == null || size < 1 -> "refused"
        size > MAX_SAVE_BYTES -> "too-big"
        waiting -> "busy"
        !allow() -> "busy"
        else -> null
    }

    /** The bytes are written only if exactly the announced number came, within [SAVE_WAIT_MS] of the announcement. */
    fun bytesFit(announced: Long, got: Int, waitedMs: Long): Boolean = got.toLong() == announced && waitedMs in 0..SAVE_WAIT_MS

    // ------------------------------------------------------------------ the person's theme (BRIDGE.md section 13)

    private val THEME_ID = Regex("^[a-z0-9-]{1,40}$")

    /** A theme's id as the page names it: 1 to 40 characters of a-z, 0-9 and "-". Anything else reads as missing. */
    fun themeId(v: Any?): String? = (v as? String)?.takeIf { THEME_ID.matches(it) }

    /**
     * Why a "theme" is answered no, or null to wear it: a malformed id or one the app's own copy of the themes does not
     * hold is "refused" (the app keeps what it wears and never guesses); more than its rate is "busy". [allow] is asked
     * last, so a refused message does not use up the rate.
     */
    fun themeWhy(id: String?, known: Set<String>, allow: () -> Boolean): String? = when {
        id == null || id !in known -> "refused"
        !allow() -> "busy"
        else -> null
    }

    /** The theme the app's own parts wear: the kept one if this copy of the themes holds it, else the default. */
    fun themeToWear(kept: String?, known: Set<String>, default: String): String =
        if (kept != null && kept in known) kept else default

    // ------------------------------------------------------------------ the Google account sheet (SIGN-IN.md)

    /** How long after the person's last touch on the page a "google-proof" may still ask for the sheet. */
    const val PRESS_MS = 5_000L
    const val MAX_TOKEN = 8_000

    /**
     * The scrambled one-time code a "google-proof" carries: the page keeps the plain code and sends its SHA-256, as 64
     * lowercase hex characters. Anything else reads as missing.
     */
    fun hashedNonce(v: Any?): String? {
        val s = v as? String ?: return null
        return if (s.length == 64 && s.all { it in '0'..'9' || it in 'a'..'f' }) s else null
    }

    /**
     * The sheet opens only right after a touch on the page: never from script alone, never from an old touch, and one
     * touch opens one sheet at most ([usedPress] is the touch the last sheet was opened by).
     */
    fun pressRecent(lastPressAt: Long, now: Long, usedPress: Long = 0L): Boolean =
        lastPressAt > 0 && lastPressAt != usedPress && now >= lastPressAt && now - lastPressAt <= PRESS_MS

    /** What Google hands back must look like an ID token (three dot-joined base64url parts) before the page gets it. */
    fun looksLikeIdToken(t: String?): Boolean {
        if (t == null || t.length > MAX_TOKEN) return false
        val parts = t.split('.')
        return parts.size == 3 && parts.all { p -> p.isNotEmpty() && p.all { it.isLetterOrDigit() && it.code < 0x80 || it == '-' || it == '_' } }
    }

    /** The only reasons a "google-proof" answers no, as the page reads them. */
    val PROOF_WHYS = setOf("cancelled", "no-account", "unavailable", "failed", "refused", "busy", "no-press", "unsupported")

    /** A message the bridge will read at all: text, and no longer than [MAX_MESSAGE]. */
    fun messageFits(text: String?): Boolean = text != null && text.length <= MAX_MESSAGE

    /** A text field that must be text and no longer than [max]; anything else reads as missing. */
    fun exact(v: Any?, max: Int): String? {
        val s = v as? String ?: return null
        return if (s.length <= max) s else null
    }

    /** A text field for showing: text or nothing, cut to [max]. */
    fun cut(v: Any?, max: Int): String = (v as? String)?.take(max) ?: ""

    /** A number field: a whole or decimal number, never NaN or infinite; anything else reads as missing. */
    fun number(v: Any?): Double? {
        val d = when (v) {
            is Int -> v.toDouble()
            is Long -> v.toDouble()
            is Double -> v
            else -> return null
        }
        return if (d.isNaN() || d.isInfinite()) null else d
    }

    /** What "playing" may say about time: not before the start, not past 100 hours, a length above zero if given. */
    fun playingTimesOk(seconds: Double, length: Double?): Boolean {
        if (seconds < 0 || seconds > MAX_SECONDS) return false
        if (length != null && (length <= 0 || length > MAX_SECONDS)) return false
        return true
    }

    fun isHapticKind(what: String?): Boolean = what == "tick" || what == "thud"

    /**
     * What a "share-out" may carry as its link: nothing, a site path (shared as the live site's address), or an
     * outside https address. Null means refused.
     */
    fun shareHref(href: String, liveOrigin: String, isOutside: (String) -> Boolean): String? = when {
        href.isEmpty() -> ""
        isSitePath(href) -> liveOrigin + href
        isOutside(href) -> href
        else -> null
    }

    /** A "share-out" is refused when its link was refused, or when there is nothing at all to share. */
    fun shareRefused(full: String?, text: String): Boolean = full == null || (full.isEmpty() && text.isEmpty())

    /** Whether "open-outside" may open [href]: an outside https address that is not the site itself. */
    fun mayOpenOutside(href: String?, isOutside: (String) -> Boolean, isLiveSite: (String) -> Boolean): Boolean =
        href != null && isOutside(href) && !isLiveSite(href)

    // ------------------------------------------------------------------ files: picking one for the page, saving one

    const val MAX_PICKED = 20
    const val MAX_FILE_NAME = 120
    private val MIME = Regex("^[a-z0-9][a-z0-9.+-]*/(\\*|[a-z0-9][a-z0-9.+-]*)$")

    /**
     * What the phone's file picker is asked to show, from the page's `accept` list: only well-formed kinds such as
     * `image/png` or `image/` + `*` (a bare `.jpg` cannot be asked for and is left out), at most 20; nothing left
     * means any file.
     */
    fun pickerTypes(accept: List<String>?): List<String> {
        val kinds = accept.orEmpty()
            .flatMap { it.split(',') }
            .map { it.trim().lowercase() }
            .filter { MIME.matches(it) }
            .distinct()
            .take(MAX_PICKED)
        return kinds.ifEmpty { listOf("*/*") }
    }

    enum class Save { PHONE_DOWNLOADS, BROWSER, REFUSE }

    /**
     * How a download the page starts is saved: an https address goes to the phone's own downloads (Android 10 and
     * newer need no storage permission for that); on older phones the browser saves it instead, so no permission is
     * asked for; anything else (a file the page made itself, a data: or http address) is refused, and said so.
     */
    fun saveWay(a: Address?, length: Int, sdk: Int): Save = when {
        !isOutsideAddress(a, length) -> Save.REFUSE
        sdk >= 29 -> Save.PHONE_DOWNLOADS
        else -> Save.BROWSER
    }

    /**
     * The name a saved file gets: no folder part, no control characters, none of the characters a file name cannot
     * hold, no leading dots, at most [MAX_FILE_NAME]; nothing left means "download".
     */
    fun safeFileName(name: String?): String {
        val last = name.orEmpty().substringAfterLast('/').substringAfterLast('\\')
        val clean = last.filter { it.code >= 0x20 && it.code != 0x7f && it !in "<>:\"|?*" }.trim().trimStart('.').trim()
        return clean.take(MAX_FILE_NAME).ifEmpty { "download" }
    }

    // ------------------------------------------------------------------ the back key

    enum class Back { ASK_PAGE, NOTHING, PAGE_BACK, LEAVE, END_FULL_SCREEN }

    /**
     * First step: a video filling the screen is put back first; with ASLEEP showing there is no page to ask, so back
     * leaves; otherwise the page is asked.
     */
    fun backFirst(asleepShown: Boolean, fullScreen: Boolean = false): Back = when {
        fullScreen -> Back.END_FULL_SCREEN
        asleepShown -> Back.LEAVE
        else -> Back.ASK_PAGE
    }

    /** After the page answered (no answer counts as no): it closed something, or back a page, or out. */
    fun backAfter(pageClosedSomething: Boolean, canGoBack: Boolean): Back = when {
        pageClosedSomething -> Back.NOTHING
        canGoBack -> Back.PAGE_BACK
        else -> Back.LEAVE
    }

    /** Leaving while something is loaded in the player only puts the screen away, so the sound lives on. */
    fun leaveKeepsAlive(somethingLoaded: Boolean): Boolean = somethingLoaded

    // ------------------------------------------------------------------ the test build's log (SEND LOG)

    const val LOG_LINES = 300
    const val LOG_LINE = 300
    const val LOG_PAGE_TEXT = 8000
    const val LOG_CRASH = 4000

    /** One log line: control characters (new lines too) become spaces, then cut to [LOG_LINE]. */
    fun logLine(s: String): String =
        s.map { if (it.code < 0x20 || it.code == 0x7f) ' ' else it }.joinToString("").take(LOG_LINE)

    /** The last [most] lines, oldest first. */
    class LogRing(private val most: Int = LOG_LINES) {
        private val lines = ArrayDeque<String>()
        fun add(s: String) {
            if (lines.size >= most) lines.removeFirst()
            lines.addLast(logLine(s))
        }
        fun all(): List<String> = lines.toList()
    }

    /** The report SEND LOG hands to the share sheet. Every part is cut, so the whole stays small. */
    fun logReport(about: List<String>, pageText: String, lines: List<String>, crash: String?): String = buildString {
        append("DEBASER TEST BUILD LOG\n")
        about.forEach { append(logLine(it)).append('\n') }
        append("\n-- THE PAGE SAYS --\n").append(pageText.take(LOG_PAGE_TEXT)).append('\n')
        append("\n-- THE SHELL (last ").append(lines.size).append(" lines) --\n")
        lines.takeLast(LOG_LINES).forEach { append(logLine(it)).append('\n') }
        append("\n-- LAST CRASH --\n").append(crash?.take(LOG_CRASH) ?: "none caught").append('\n')
    }

    // ------------------------------------------------------------------ limits

    /** No more than [most] in any [perMs], by [clock] (milliseconds). */
    class Rate(private val most: Int, private val perMs: Long, private val clock: () -> Long) {
        private val times = ArrayDeque<Long>()
        fun allow(): Boolean {
            val now = clock()
            while (times.isNotEmpty() && now - times.first() >= perMs) times.removeFirst()
            if (times.size >= most) return false
            times.addLast(now)
            return true
        }
    }
}
