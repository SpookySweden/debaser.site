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
    }

    private val main = Handler(Looper.getMainLooper())
    private var reply: JavaScriptReplyProxy? = null
    private var ready = false
    private val held = ArrayDeque<String>()
    private var heldState: String? = null
    private val asked = HashMap<String, (Boolean) -> Unit>()
    private var nextId = 0
    private val playingRate = Rate(4, 1000)
    private val hapticRate = Rate(5, 1000)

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
        if (!isMainFrame) return
        if (!Site.sameOrigin(from, origin)) return
        if (message.type != WebMessageCompat.TYPE_STRING) return
        val text = message.data ?: return
        if (text.length > MAX_MESSAGE) return
        val msg = try {
            JSONObject(text)
        } catch (_: JSONException) {
            return
        }
        val kind = exact(msg, "kind", 40) ?: return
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
                val full = when {
                    href.isEmpty() -> ""
                    Site.isSitePath(href) -> BuildConfig.LIVE_ORIGIN + href
                    Site.isOutsideAddress(href) -> href
                    else -> null
                }
                if (d == null || full == null || (full.isEmpty() && text.isEmpty())) {
                    answer(proxy, id, false, why = "refused")
                    return
                }
                if (host.shareOut(title, text, full)) answer(proxy, id, true) else answer(proxy, id, false, why = "failed")
            }

            "open-outside" -> {
                val href = (data as? JSONObject)?.let { exact(it, "href", Site.MAX_HREF) }
                if (href == null || !Site.isOutsideAddress(href) || Site.sameOrigin(Uri.parse(href), BuildConfig.LIVE_ORIGIN)) {
                    answer(proxy, id, false, why = "refused")
                    return
                }
                if (host.openOutside(href)) answer(proxy, id, true) else answer(proxy, id, false, why = "failed")
            }

            "haptic" -> {
                val what = (data as? JSONObject)?.let { exact(it, "kind", 10) } ?: ""
                if (what != "tick" && what != "thud") {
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

            // "badge" is in the contract but not built yet, so this build says so like any kind it does not know.
            else -> answer(proxy, id, false, why = "unsupported")
        }
    }

    private fun readPlaying(data: Any?): Playing? {
        val d = data as? JSONObject ?: return null
        val playing = d.opt("playing") as? Boolean ?: return null
        val seconds = number(d, "seconds") ?: 0.0
        val length = number(d, "length")
        if (seconds < 0 || seconds > MAX_SECONDS) return null
        if (length != null && (length <= 0 || length > MAX_SECONDS)) return null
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

    /** A new page is loading: the old one's answers will never come, and it can no longer be spoken to. */
    fun pageGone() {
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

    private fun answer(proxy: JavaScriptReplyProxy, id: String?, ok: Boolean, data: JSONObject? = null, why: String? = null) {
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

    /** A text field that must be text and no longer than [max]; anything else reads as missing. */
    private fun exact(o: JSONObject, key: String, max: Int): String? {
        val v = o.opt(key) as? String ?: return null
        return if (v.length <= max) v else null
    }

    /** A text field for showing: text or nothing, cut to [max]. */
    private fun cut(o: JSONObject, key: String, max: Int): String = (o.opt(key) as? String)?.take(max) ?: ""

    private fun number(o: JSONObject, key: String): Double? {
        val d = when (val v = o.opt(key)) {
            is Int -> v.toDouble()
            is Long -> v.toDouble()
            is Double -> v
            else -> return null
        }
        return if (d.isNaN() || d.isInfinite()) null else d
    }

    /** No more than [most] in any [perMs]. */
    private class Rate(private val most: Int, private val perMs: Long) {
        private val times = ArrayDeque<Long>()
        fun allow(): Boolean {
            val now = SystemClock.elapsedRealtime()
            while (times.isNotEmpty() && now - times.first() >= perMs) times.removeFirst()
            if (times.size >= most) return false
            times.addLast(now)
            return true
        }
    }

    companion object {
        const val OBJECT = "debaserShell"
        const val VERSION = 1
        const val MAX_MESSAGE = 16_000
        private const val MAX_HELD = 20
        private const val MAX_SECONDS = 360_000.0

        /** The page-to-shell kinds this build understands, as `hello` reports them. */
        val CAN = listOf("hello", "playing", "share-out", "open-outside", "haptic")
    }
}
