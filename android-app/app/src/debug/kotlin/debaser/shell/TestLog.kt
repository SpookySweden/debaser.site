package debaser.shell

import android.content.Context
import android.os.Build
import android.util.Log
import androidx.webkit.WebViewCompat
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * SEND LOG's log: the TEST build only (this file is in the `debug` source folder; the real build gets the empty
 * stand-in in `release`). It keeps lines only in the self-test build (BuildConfig.SELF_TEST), in memory, the last 300;
 * a crash's first 4,000 characters go to one file in the app's own private folder so the next start can show it.
 * The rules for cutting are in Rules.kt and checked on the build machine. BRIDGE.md section 11.
 */
object TestLog {
    const val CAN_SEND = true

    private val ring = Rules.LogRing()
    private var crashFile: File? = null
    private val clock = SimpleDateFormat("HH:mm:ss", Locale.ROOT)

    fun start(context: Context) {
        if (!BuildConfig.SELF_TEST || crashFile != null) return
        val file = File(context.filesDir, "last-crash.txt")
        crashFile = file
        val before = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, error ->
            try {
                val at = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.ROOT).format(Date())
                file.writeText(at + " " + Log.getStackTraceString(error).take(Rules.LOG_CRASH))
            } catch (_: Throwable) {
                // Nothing more can be done while the app is falling over.
            }
            before?.uncaughtException(thread, error)
        }
        add("shell started")
    }

    fun add(line: String) {
        if (!BuildConfig.SELF_TEST) return
        synchronized(ring) { ring.add(clock.format(Date()) + " " + line) } // the clock is shared, so it is read in here
    }

    fun report(context: Context, pageText: String): String {
        val webView = try {
            WebViewCompat.getCurrentWebViewPackage(context)?.let { "${it.packageName} ${it.versionName}" }
        } catch (_: RuntimeException) {
            null
        }
        val about = listOf(
            "app ${BuildConfig.APPLICATION_ID} ${BuildConfig.VERSION_NAME} (${BuildConfig.SITE_ORIGIN})",
            "android ${Build.VERSION.RELEASE} (sdk ${Build.VERSION.SDK_INT}), ${Build.MANUFACTURER} ${Build.MODEL}",
            "web view ${webView ?: "unknown"}",
            "made ${SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.ROOT).format(Date())}",
        )
        val crash = try {
            crashFile?.takeIf { it.exists() }?.readText()
        } catch (_: Exception) {
            null
        }
        val lines = synchronized(ring) { ring.all() }
        return Rules.logReport(about, pageText, lines, crash)
    }
}
