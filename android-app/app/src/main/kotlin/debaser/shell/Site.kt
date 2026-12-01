package debaser.shell

import android.net.Uri

/**
 * What counts as "the site", in one place. The signed-in view never shows anything else at the top.
 * The decisions are in Rules.kt (checked on the build machine); this file only takes addresses apart with Android's
 * own parser and hands the parts over.
 */
object Site {
    private fun parts(uri: Uri): Rules.Address = Rules.Address(uri.scheme, uri.host, uri.port)

    /** True when [uri] comes from exactly [origin]: same scheme, same host, same port. No wildcard, no "www". */
    fun sameOrigin(uri: Uri?, origin: String): Boolean =
        Rules.sameOrigin(uri?.let { parts(it) }, parts(Uri.parse(origin)))

    /** A path on the site, as a link or a share may name it (Rules.isSitePath). */
    fun isSitePath(path: String?): Boolean = Rules.isSitePath(path)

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
    fun isOutsideAddress(href: String?): Boolean =
        href != null && href.length <= MAX_HREF && Rules.isOutsideAddress(parts(Uri.parse(href)), href.length)

    const val MAX_HREF = Rules.MAX_HREF
}
