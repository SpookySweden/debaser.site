package debaser.shell

import android.annotation.SuppressLint
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/** What the page says is playing, as the shell keeps it. [at] is the phone's clock when it arrived. */
data class Playing(
    val title: String,
    val by: String,
    val seconds: Double,
    val length: Double?,
    val playing: Boolean,
    val canNext: Boolean,
    val canPrevious: Boolean,
    val canSeek: Boolean,
    val at: Long,
)

/**
 * The bridge: the short list of messages the site's page and this shell may say to each other.
 * The contract is docs/android/BRIDGE.md; a kind is added there before it is added here.
 *
 * Everything that arrives is treated as written by a stranger: only the top page, only at the one exact origin,
 * only short JSON text, every field checked for type and length. Nothing here can read a file, carry the sign-in
 * session, or load an address into the signed-in view.
 */
class Bridge(private val web: WebView, private val origin: String, private val host: Host) {

    /** What the shell's own screen does for the bridge. Each call has already been checked. */
    interface Host {
        fun playing(now: Playing?)
        fun shareOut(title: String, text: String, href: String): Boolean
        fun openOutside(href: String): Boolean
        fun haptic(kind: String)
        /** SEND LOG (the self-test build only): the report into Android's share sheet. */
        fun sendLog(pageText: String): Boolean
        /** The phone's clock (elapsedRealtime) at the person's last touch on the page; 0 when none yet. */
        fun lastPressAt(): Long
        /** Android's own Google account sheet; [done] gets Google's ID token, or null and one of Rules.PROOF_WHYS. */
        fun googleProof(hashedNonce: String, done: (token: String?, why: String?) -> Unit)
        /** Signing out: the next sheet asks again instead of picking the last account by itself. */
        fun googleForget()
        /** The theme ids the app's own copy of the themes holds (BRIDGE.md section 13). */
        fun knownThemes(): Set<String>
        /** Wears [id] now and keeps it for the next start. [id] is one of [knownThemes]. */
        fun wearTheme(id: String)
        /**
         * Writes [bytes] to the phone's Downloads as [name] (already cleaned) and says so on screen; [done] runs on the
         * main thread with true once written (BRIDGE.md section 14).
         */
        fun saveFile(name: String, type: String, bytes: ByteArray, done: (Boolean) -> Unit)
        /** A save the page asked for was not done before its bytes were written: says so on screen. */
        fun saveNotDone()
    }

    /** A "save-file" whose bytes have not come yet. */
    private class Waiting(val id: String?, val name: String, val type: String, val size: Long, val at: Long, val proxy: JavaScriptReplyProxy)

    private val main = Handler(Looper.getMainLooper())
    private var reply: JavaScriptReplyProxy? = null
    private var ready = false
    private val held = ArrayDeque<String>()
    private var heldState: String? = null
    private val asked = HashMap<String, (Boolean) -> Unit>()
    private var nextId = 0
    private val playingRate = Rules.Rate(4, 1000) { SystemClock.elapsedRealtime() }
    private val hapticRate = Rules.Rate(5, 1000) { SystemClock.elapsedRealtime() }
    private val logRate = Rules.Rate(1, 1000) { SystemClock.elapsedRealtime() }
    private val proofRate = Rules.Rate(3, 60_000) { SystemClock.elapsedRealtime() }
    private val themeRate = Rules.Rate(2, 1000) { SystemClock.elapsedRealtime() }
    private val saveRate = Rules.Rate(1, 2000) { SystemClock.elapsedRealtime() }
    private var waitingSave: Waiting? = null
    private var proofOpen = false
    private var usedPress = 0L
    private var page = 0

    /** Sets the listener up. False when this phone's web view is too old to have one: the site then works as in a browser. */
    fun install(): Boolean {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return false
        WebViewCompat.addWebMessageListener(web, OBJECT, setOf(origin), listener)
        return true
    }

    private val listener = WebViewCompat.WebMessageListener { _, message, sourceOrigin, isMainFrame, replyProxy ->
        if (Looper.myLooper() == Looper.getMainLooper()) arrived(message, sourceOrigin, isMainFrame, replyProxy)
        else main.post { arrived(message, sourceOrigin, isMainFrame, replyProxy) }
    }

    private fun arrived(message: WebMessageCompat, from: Uri, isMainFrame: Boolean, proxy: JavaScriptReplyProxy) {
        // A frame inside the page (a video player, an embed) never speaks, whatever its address.
        if (!isMainFrame) return dropped("not the top page")
        if (!Site.sameOrigin(from, origin)) return dropped("another address")
        if (message.type == WebMessageCompat.TYPE_ARRAY_BUFFER) return bytesArrived(message)
        if (message.type != WebMessageCompat.TYPE_STRING) return dropped("not text")
        val text = message.data ?: return dropped("empty")
        if (!Rules.messageFits(text)) return dropped("too long")
        val msg = try {
            JSONObject(text)
        } catch (_: JSONException) {
            return dropped("not JSON")
        }
        val kind = exact(msg, "kind", 40) ?: return dropped("no kind")
        val id = exact(msg, "id", 64)

        if (kind == "answer") {
            val done = asked.remove(id ?: return) ?: return
            done(msg.opt("ok") == true)
            return
        }

        reply = proxy
        if (!ready) {
            ready = true
            flush()
        }

        if (msg.opt("v") != VERSION) {
            answer(proxy, id, false, why = "unsupported")
            return
        }
        val data = msg.opt("data")
        when (kind) {
            "hello" -> {
                val can = JSONArray()
                CAN.forEach { can.put(it) }
                answer(proxy, id, true, JSONObject().put("shell", BuildConfig.VERSION_NAME).put("can", can))
            }

            "playing" -> {
                if (!playingRate.allow()) {
                    answer(proxy, id, false, why = "busy")
                    return
                }
                if (data == null || data == JSONObject.NULL) {
                    host.playing(null)
                    answer(proxy, id, true)
                    return
                }
                val now = readPlaying(data)
                if (now == null) answer(proxy, id, false, why = "refused")
                else {
                    host.playing(now)
                    answer(proxy, id, true)
                }
            }

            "share-out" -> {
                val d = data as? JSONObject
                val title = d?.let { cut(it, "title", 200) } ?: ""
                val text = d?.let { cut(it, "text", 4000) } ?: ""
                val href = d?.let { exact(it, "href", Site.MAX_HREF) } ?: ""
                // A site address is shared as the live site's address; anything else must be https.
                val full = Rules.shareHref(href, BuildConfig.LIVE_ORIGIN, Site::isOutsideAddress)
                if (d == null || full == null || Rules.shareRefused(full, text)) {
                    answer(proxy, id, false, why = "refused")
                    return
                }
                if (host.shareOut(title, text, full)) answer(proxy, id, true) else answer(proxy, id, false, why = "failed")
            }

            "open-outside" -> {
                val href = (data as? JSONObject)?.let { exact(it, "href", Site.MAX_HREF) }
                val isLive = { h: String -> Site.sameOrigin(Uri.parse(h), BuildConfig.LIVE_ORIGIN) }
                if (href == null || !Rules.mayOpenOutside(href, Site::isOutsideAddress, isLive)) {
                    answer(proxy, id, false, why = "refused")
                    return
                }
                if (host.openOutside(href)) answer(proxy, id, true) else answer(proxy, id, false, why = "failed")
            }

            "haptic" -> {
                val what = (data as? JSONObject)?.let { exact(it, "kind", 10) } ?: ""
                if (!Rules.isHapticKind(what)) {
                    answer(proxy, id, false, why = "refused")
                    return
                }
                if (!hapticRate.allow()) {
                    answer(proxy, id, false, why = "busy")
                    return
                }
                host.haptic(what)
                answer(proxy, id, true)
            }

            // The person's theme (BRIDGE.md section 13): only an id, looked up in the app's own copy of the themes.
            "theme" -> {
                val themeId = Rules.themeId((data as? JSONObject)?.opt("id"))
                val why = Rules.themeWhy(themeId, host.knownThemes()) { themeRate.allow() }
                if (why != null || themeId == null) {
                    answer(proxy, id, false, why = why ?: "refused")
                    return
                }
                host.wearTheme(themeId)
                answer(proxy, id, true)
            }

            "save-file" -> {
                val d = data as? JSONObject
                val name = Rules.saveName(d?.opt("name"))
                val size = Rules.saveSize(d?.opt("size"))
                val press = host.lastPressAt()
                val now = SystemClock.elapsedRealtime()
                val why = Rules.saveWhy("save-file" in CAN, if (press > 0) now - press else null, name, size, waitingSave != null) { saveRate.allow() }
                if (why != null || name == null || size == null) {
                    answer(proxy, id, false, why = why ?: "refused")
                    host.saveNotDone()
                    return
                }
                val w = Waiting(id, Rules.safeFileName(name), Rules.saveType(d?.opt("type")), size, now, proxy)
                waitingSave = w
                main.postDelayed({
                    if (waitingSave === w) {
                        waitingSave = null
                        answer(proxy, id, false, why = "failed")
                        host.saveNotDone()
                    }
                }, Rules.SAVE_WAIT_MS)
            }

            // The self-test build only (BRIDGE.md section 11); every other build answers as for a kind it does not know.
            "send-log" -> {
                if ("send-log" !in CAN) {
                    answer(proxy, id, false, why = "unsupported")
                    return
                }
                val pageText = (data as? JSONObject)?.let { exact(it, "text", Rules.LOG_PAGE_TEXT) }
                if (pageText == null) {
                    answer(proxy, id, false, why = "refused")
                    return
                }
                if (!logRate.allow()) {
                    answer(proxy, id, false, why = "busy")
                    return
                }
                if (host.sendLog(pageText)) answer(proxy, id, true) else answer(proxy, id, false, why = "failed")
            }

            // The Google account sheet (SIGN-IN.md, BRIDGE.md section 12): only in a build with Google's library, only
            // right after a touch, one sheet at a time, three a minute. The answer goes back only to the page that asked.
            "google-proof" -> {
                if ("google-proof" !in CAN) {
                    answer(proxy, id, false, why = "unsupported")
                    return
                }
                val nonce = Rules.hashedNonce((data as? JSONObject)?.opt("nonce"))
                if (nonce == null || id == null) {
                    answer(proxy, id, false, why = "refused")
                    return
                }
                val press = host.lastPressAt()
                if (!Rules.pressRecent(press, SystemClock.elapsedRealtime(), usedPress)) {
                    answer(proxy, id, false, why = "no-press")
                    return
                }
                if (proofOpen || !proofRate.allow()) {
                    answer(proxy, id, false, why = "busy")
                    return
                }
                proofOpen = true
                usedPress = press
                val askedOn = page
                host.googleProof(nonce) { token, why ->
                    main.post {
                        proofOpen = false
                        if (askedOn != page) return@post dropped("a Google answer for a page that has gone")
                        if (token != null && Rules.looksLikeIdToken(token)) answer(proxy, id, true, JSONObject().put("token", token))
                        else answer(proxy, id, false, why = if (why in Rules.PROOF_WHYS) why else "failed")
                    }
                }
            }

            "google-forget" -> {
                if ("google-forget" !in CAN) {
                    answer(proxy, id, false, why = "unsupported")
                    return
                }
                host.googleForget()
                answer(proxy, id, true)
            }

            // "badge" is in the contract but not built yet, so this build says so like any kind it does not know.
            else -> answer(proxy, id, false, why = "unsupported")
        }
    }

    private fun readPlaying(data: Any?): Playing? {
        val d = data as? JSONObject ?: return null
        val playing = d.opt("playing") as? Boolean ?: return null
        val seconds = number(d, "seconds") ?: 0.0
        val length = number(d, "length")
        if (!Rules.playingTimesOk(seconds, length)) return null
        val can = d.opt("can") as? JSONArray
        val keys = HashSet<String>()
        if (can != null) for (i in 0 until minOf(can.length(), 8)) (can.opt(i) as? String)?.let { keys.add(it) }
        // "art" is read by nothing yet: the picture fetch (no session, a size limit) is not built in this stage.
        return Playing(
            title = cut(d, "title", 200),
            by = cut(d, "by", 200),
            seconds = seconds,
            length = length,
            playing = playing,
            canNext = "next" in keys,
            canPrevious = "previous" in keys,
            canSeek = "seek" in keys && length != null,
            at = SystemClock.elapsedRealtime(),
        )
    }

    /**
     * Says something to the page. With [onAnswer], the page is asked and has [waitMs] to answer; no answer, or no
     * page listening, counts as "no". Without it, [hold] keeps the message for a page that has not spoken yet.
     */
    fun send(kind: String, data: JSONObject? = null, hold: Boolean = false, waitMs: Long = 0, onAnswer: ((Boolean) -> Unit)? = null) {
        val out = JSONObject().put("v", VERSION).put("kind", kind)
        if (data != null) out.put("data", data)
        val proxy = if (ready) reply else null

        if (onAnswer != null) {
            if (proxy == null) {
                main.post { onAnswer(false) }
                return
            }
            val id = "s" + (++nextId)
            out.put("id", id)
            asked[id] = onAnswer
            main.postDelayed({ asked.remove(id)?.invoke(false) }, waitMs)
        }

        val text = out.toString()
        when {
            proxy != null -> post(proxy, text)
            !hold -> Unit
            kind == "state" -> heldState = text
            else -> {
                if (held.size >= MAX_HELD) held.removeFirst()
                held.addLast(text)
            }
        }
    }

    /** The bytes of an announced "save-file": written only if exactly the announced number came in time. */
    private fun bytesArrived(message: WebMessageCompat) {
        val w = waitingSave ?: return dropped("bytes nobody announced")
        waitingSave = null
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_ARRAY_BUFFER)) return dropped("no binary messages")
        val bytes = message.arrayBuffer
        if (!Rules.bytesFit(w.size, bytes.size, SystemClock.elapsedRealtime() - w.at)) {
            answer(w.proxy, w.id, false, why = "failed")
            host.saveNotDone()
            return
        }
        val forPage = page
        host.saveFile(w.name, w.type, bytes) { saved ->
            if (forPage == page) answer(w.proxy, w.id, saved, why = if (saved) null else "failed")
        }
    }

    /** A new page is loading: the old one's answers will never come, and it can no longer be spoken to. */
    fun pageGone() {
        waitingSave = null
        page += 1
        ready = false
        reply = null
        val waiting = asked.values.toList()
        asked.clear()
        waiting.forEach { it(false) }
    }

    private fun flush() {
        val proxy = reply ?: return
        heldState?.let { post(proxy, it) }
        heldState = null
        while (held.isNotEmpty()) post(proxy, held.removeFirst())
    }

    /** A message dropped without an answer; the test build's log notes why. */
    private fun dropped(why: String) = TestLog.add("bridge dropped a message: $why")

    private fun answer(proxy: JavaScriptReplyProxy, id: String?, ok: Boolean, data: JSONObject? = null, why: String? = null) {
        if (!ok) TestLog.add("bridge answered ${id ?: "(no id)"}: no, $why")
        if (id == null) return
        val out = JSONObject().put("v", VERSION).put("kind", "answer").put("id", id).put("ok", ok)
        if (data != null) out.put("data", data)
        if (why != null) out.put("why", why)
        post(proxy, out.toString())
    }

    // A reply proxy only ever comes from the listener, which install() sets up only when the phone has the feature.
    @SuppressLint("RequiresFeature")
    private fun post(proxy: JavaScriptReplyProxy, text: String) {
        try {
            proxy.postMessage(text)
        } catch (_: RuntimeException) {
            // The page went away between the question and the answer.
        }
    }

    // The field rules themselves are in Rules.kt, checked on the build machine.
    private fun exact(o: JSONObject, key: String, max: Int): String? = Rules.exact(o.opt(key), max)
    private fun cut(o: JSONObject, key: String, max: Int): String = Rules.cut(o.opt(key), max)
    private fun number(o: JSONObject, key: String): Double? = Rules.number(o.opt(key))

    companion object {
        const val OBJECT = "debaserShell"
        const val VERSION = Rules.VERSION
        const val MAX_MESSAGE = Rules.MAX_MESSAGE
        private const val MAX_HELD = 20

        /** The page-to-shell kinds this build understands, as `hello` reports them. */
        val CAN = Rules.canList(
            BuildConfig.SELF_TEST && TestLog.CAN_SEND,
            GoogleProof.AVAILABLE,
            Rules.canSaveFiles(android.os.Build.VERSION.SDK_INT, WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_ARRAY_BUFFER)),
        )
    }
}
