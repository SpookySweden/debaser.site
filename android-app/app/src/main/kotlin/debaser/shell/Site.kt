package debaser.shell

import android.net.Uri

/** What counts as "the site", in one place. The signed-in view never shows anything else at the top. */
object Site {
    /** True when [uri] comes from exactly [origin]: same scheme, same host, same port. No wildcard, no "www". */
    fun sameOrigin(uri: Uri?, origin: String): Boolean {
        if (uri == null) return false
        val want = Uri.parse(origin)
        val scheme = uri.scheme?.lowercase() ?: return false
        val host = uri.host?.lowercase() ?: return false
        if (scheme != want.scheme?.lowercase() || host != want.host?.lowercase()) return false
        return port(uri) == port(want)
    }

    private fun port(uri: Uri): Int = when {
        uri.port != -1 -> uri.port
        uri.scheme.equals("https", ignoreCase = true) -> 443
        uri.scheme.equals("http", ignoreCase = true) -> 80
        else -> -1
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

    /** The path, query and fragment of a link to the live site, or null if it is not one. */
    fun pathOfLiveLink(uri: Uri?): String? {
        if (!sameOrigin(uri, BuildConfig.LIVE_ORIGIN)) return null
        val u = uri ?: return null
        val path = buildString {
            append(u.encodedPath?.takeIf { it.isNotEmpty() } ?: "/")
            u.encodedQuery?.let { append('?').append(it) }
            u.encodedFragment?.let { append('#').append(it) }
        }
        return path.takeIf { isSitePath(it) }
    }

    /** An address that may be handed to another app or the phone's browser: https only. */
    fun isOutsideAddress(href: String?): Boolean {
        if (href == null || href.length > MAX_HREF) return false
        val u = Uri.parse(href)
        return u.scheme.equals("https", ignoreCase = true) && !u.host.isNullOrEmpty()
    }

    const val MAX_HREF = 2000
}
