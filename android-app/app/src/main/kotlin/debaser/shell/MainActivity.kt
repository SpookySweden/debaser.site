package debaser.shell

import android.annotation.SuppressLint
import android.app.Activity
import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.Network
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.SystemClock
import android.provider.MediaStore
import android.util.Log
import android.view.HapticFeedbackConstants
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject

/**
 * The one screen: the real site, shown in Android's own web view, with the bridge beside it.
 *
 * Not built yet, and said so in README.md: camera and microphone, the picture on the lock screen, the number on the
 * icon. Choosing a file to upload, full-screen video and downloads are here (2026-12-02), with Android's own web view
 * and download service only.
 */
class MainActivity : Activity(), Bridge.Host {
    private lateinit var root: FrameLayout
    private lateinit var web: WebView
    private lateinit var asleep: AsleepView
    private lateinit var bridge: Bridge
    private lateinit var themes: Themes

    private var testPages: WebViewAssetLoader? = null
    private var webGone = false
    private var failed = false
    private var lastAsked: String? = null
    private var visible = false
    private var online = true
    private var network: ConnectivityManager.NetworkCallback? = null
    // Kept as a plain object: its real type only exists on Android 13 and newer.
    private var backCallback: Any? = null
    private val keyHandler: (String, Double?) -> Unit = { what, seconds -> sendKey(what, seconds) }

    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        TestLog.start(this)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)

        themes = Themes.read(this)
        val look = themes.look(themes.toWear(this))
        web = WebView(this)
        asleep = AsleepView(this, look) { retry() }
        asleep.hide()
        root = FrameLayout(this)
        root.setBackgroundColor(look.ground)
        root.addView(web, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        root.addView(asleep, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        setContentView(root)
        fitBars(look)

        if (BuildConfig.SELF_TEST) {
            testPages = WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
                .build()
        }
        setUpWeb()
        bridge = Bridge(web, BuildConfig.SITE_ORIGIN, this)
        if (!bridge.install()) {
            Log.w(TAG, "This phone's web view has no message listener: the site runs as in a browser.")
            TestLog.add("no message listener on this web view: no bridge")
        }
        SoundKeeper.onKey = keyHandler
        hookBack()
        watchNetwork()

        if (saved == null || web.restoreState(saved) == null) {
            val path = if (BuildConfig.SELF_TEST) null else linkPath(intent)
            load(BuildConfig.SITE_ORIGIN + (path ?: BuildConfig.START_PATH))
        }
        if (saved == null) {
            takeShare(intent)
            if (BuildConfig.SELF_TEST) takeLink(intent)
        }
    }

    // ---------------------------------------------------------------- the web view

    @SuppressLint("SetJavaScriptEnabled")
    private fun setUpWeb() {
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            // The page never reads the phone's files or other apps' content through the web view.
            allowFileAccess = false
            allowContentAccess = false
            setSupportMultipleWindows(false)
            javaScriptCanOpenWindowsAutomatically = false
            setGeolocationEnabled(false)
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            // A lock-screen PLAY or NEXT reaches the page as a message, not a press, and must still start sound.
            mediaPlaybackRequiresUserGesture = false
        }

        web.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val uri = request.url
                // Frames the site itself embeds (a video player) load as they do in a browser; nothing but web addresses.
                if (!request.isForMainFrame) return !isWeb(uri)
                // The signed-in view only ever shows the site. Any other address opens outside it.
                if (Site.sameOrigin(uri, BuildConfig.SITE_ORIGIN)) return false
                if (isWeb(uri)) outside(uri)
                return true
            }

            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                testPages?.shouldInterceptRequest(request.url)

            override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
                failed = false
                bridge.pageGone()
                TestLog.add("page loading: $url")
            }

            override fun onPageFinished(view: WebView, url: String?) {
                if (!failed) asleep.hide()
                TestLog.add("page loaded" + if (failed) " (failed, ASLEEP shown)" else "")
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (request.isForMainFrame) {
                    TestLog.add("page error ${error.errorCode}: ${error.description}")
                    sleep(request.url.toString())
                }
            }

            override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
                if (request.isForMainFrame && response.statusCode >= 500) {
                    TestLog.add("page answered ${response.statusCode}")
                    sleep(request.url.toString())
                }
            }

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                // The page's own process died (Android took its memory, or it crashed). This web view cannot be used
                // again: drop it and start the screen afresh, rather than let Android close the whole app.
                webGone = true
                TestLog.add("the page's process went (crashed: ${detail.didCrash()}); starting the screen afresh")
                endFullScreen()
                picking?.onReceiveValue(null)
                picking = null
                SoundKeeper.forget()
                root.removeView(web)
                web.destroy()
                recreate()
                return true
            }
        }

        web.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(message: ConsoleMessage): Boolean {
                if (BuildConfig.DEBUG) Log.i(TAG, "page: ${message.message()}")
                TestLog.add("console ${message.messageLevel()}: ${message.message()}")
                return true
            }

            override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: FileChooserParams): Boolean =
                pickFiles(callback, params)

            override fun onShowCustomView(view: View, callback: CustomViewCallback) = startFullScreen(view, callback)

            override fun onHideCustomView() = endFullScreen()
        }

        web.setDownloadListener { url, _, disposition, mime, _ -> save(url, disposition, mime) }
    }

    // ---------------------------------------------------------------- a file for the page (an upload)

    private var picking: ValueCallback<Array<Uri>>? = null

    /**
     * The page's file box was pressed: the phone's own picker opens with the kinds the page asked for. The page gets
     * only what the person picked, and only for this one box; a picker left open is answered "nothing" first.
     */
    private fun pickFiles(callback: ValueCallback<Array<Uri>>, params: WebChromeClient.FileChooserParams): Boolean {
        picking?.onReceiveValue(null)
        picking = null
        val kinds = Rules.pickerTypes(params.acceptTypes?.toList())
        val pick = Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE)
        if (kinds.size == 1) {
            pick.type = kinds[0]
        } else {
            pick.type = "*/*"
            pick.putExtra(Intent.EXTRA_MIME_TYPES, kinds.toTypedArray())
        }
        if (params.mode == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        return try {
            @Suppress("DEPRECATION")
            startActivityForResult(pick, PICK_FILES)
            picking = callback
            TestLog.add("file picker opened for ${kinds.joinToString(",")}")
            true
        } catch (_: ActivityNotFoundException) {
            TestLog.add("no file picker on this phone")
            false
        }
    }

    /** Activity's own result: the only one a plain Activity has (the newer kind needs a library this app does not use). */
    @Suppress("OVERRIDE_DEPRECATION", "DEPRECATION")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != PICK_FILES) return
        val answer = picking ?: return
        picking = null
        val picked = if (resultCode == RESULT_OK && data != null) pickedFiles(data) else null
        TestLog.add("file picker: ${picked?.size ?: 0} picked")
        answer.onReceiveValue(picked)
    }

    private fun pickedFiles(data: Intent): Array<Uri>? {
        val many = data.clipData
        val uris = if (many != null) {
            (0 until minOf(many.itemCount, Rules.MAX_PICKED)).mapNotNull { many.getItemAt(it).uri }
        } else {
            listOfNotNull(data.data)
        }
        return uris.takeIf { it.isNotEmpty() }?.toTypedArray()
    }

    // ---------------------------------------------------------------- a video filling the screen

    private var fullView: View? = null
    private var fullDone: WebChromeClient.CustomViewCallback? = null

    /** The page's video asked for the whole screen: it is laid over everything, the bars hide, back puts it back. */
    private fun startFullScreen(view: View, callback: WebChromeClient.CustomViewCallback) {
        if (fullView != null) {
            callback.onCustomViewHidden()
            return
        }
        fullView = view
        fullDone = callback
        view.setBackgroundColor(Color.BLACK)
        (window.decorView as ViewGroup).addView(view, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        showBars(false)
        TestLog.add("full screen on")
    }

    /** Back from full screen, by the page, by back, or because the screen goes. Safe to call twice. */
    private fun endFullScreen() {
        val view = fullView ?: return
        fullView = null
        (window.decorView as ViewGroup).removeView(view)
        showBars(true)
        val done = fullDone
        fullDone = null
        done?.onCustomViewHidden()
        TestLog.add("full screen off")
    }

    private fun showBars(show: Boolean) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
        val bars = window.insetsController ?: return
        if (show) {
            bars.show(WindowInsets.Type.systemBars())
        } else {
            bars.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            bars.hide(WindowInsets.Type.systemBars())
        }
    }

    // ---------------------------------------------------------------- a download the page starts

    /**
     * An https download goes to the phone's own downloads (its notification says when it is done); on Android 9 and
     * older the browser saves it, so no storage permission is ever asked for. A file the page made itself cannot be
     * fetched again by the phone, so it is refused, and a short message says so.
     */
    private fun save(url: String, disposition: String?, mime: String?) {
        val uri = Uri.parse(url)
        val way = Rules.saveWay(Rules.Address(uri.scheme, uri.host, uri.port), url.length, Build.VERSION.SDK_INT)
        TestLog.add("download asked: $way")
        when (way) {
            Rules.Save.PHONE_DOWNLOADS -> {
                val name = Rules.safeFileName(URLUtil.guessFileName(url, disposition, mime))
                val ask = DownloadManager.Request(uri)
                    .setTitle(name)
                    .setMimeType(mime)
                    .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                    .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name)
                val done = try {
                    getSystemService(DownloadManager::class.java)?.enqueue(ask) != null
                } catch (e: RuntimeException) {
                    TestLog.add("download not started: ${e.javaClass.simpleName}")
                    false
                }
                say(if (done) R.string.download_started else R.string.download_failed)
            }
            Rules.Save.BROWSER -> if (!outside(uri)) say(R.string.download_failed)
            Rules.Save.REFUSE -> say(R.string.download_refused)
        }
    }

    private fun say(text: Int) = Toast.makeText(this, text, Toast.LENGTH_LONG).show()

    private fun isWeb(uri: Uri): Boolean = uri.scheme.equals("https", true) || uri.scheme.equals("http", true)

    private fun load(address: String) {
        lastAsked = address
        web.loadUrl(address)
    }

    private fun sleep(address: String) {
        failed = true
        lastAsked = address
        asleep.show()
    }

    private fun retry() {
        failed = false
        web.loadUrl(lastAsked ?: (BuildConfig.SITE_ORIGIN + BuildConfig.START_PATH))
    }

    /** Android 15 draws an app under the clock and the gesture bar; this keeps the page clear of both and of the keyboard. */
    private fun fitBars(look: Look) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
        root.setOnApplyWindowInsetsListener { v, insets ->
            val bars = insets.getInsets(
                WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime(),
            )
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsets.CONSUMED
        }
        barIcons(look)
    }

    /** Dark clock and icons over a light ground, light ones over a dark ground. */
    private fun barIcons(look: Look) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
        val lightIcons = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
        window.insetsController?.setSystemBarsAppearance(if (look.lightGround) lightIcons else 0, lightIcons)
    }

    // ---------------------------------------------------------------- what other apps hand in

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        takeShare(intent)
        takeLink(intent)
    }

    /** Something shared INTO the app. It is a stranger's text: cut to length here, shown and never acted on by the page. */
    private fun takeShare(intent: Intent?) {
        val i = intent ?: return
        if (i.action != Intent.ACTION_SEND || i.type != "text/plain") return
        val text = i.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()?.take(4000) ?: ""
        val title = i.getCharSequenceExtra(Intent.EXTRA_SUBJECT)?.toString()?.take(200) ?: ""
        if (text.isEmpty() && title.isEmpty()) return
        val href = LINK.find(text)?.value?.takeIf { Site.isOutsideAddress(it) } ?: ""
        bridge.send("shared-in", JSONObject().put("title", title).put("text", text).put("href", href), hold = true)
    }

    private fun linkPath(intent: Intent?): String? =
        if (intent?.action == Intent.ACTION_VIEW) Site.pathOfLiveLink(intent?.data) else null

    /** A debaser.site link opened while the app is running: the page is asked to go there; if it does not answer, the shell loads it. */
    private fun takeLink(intent: Intent?) {
        val path = linkPath(intent) ?: return
        val data = JSONObject().put("path", path)
        if (BuildConfig.SELF_TEST) {
            bridge.send("link", data, hold = true)
            return
        }
        bridge.send("link", data, waitMs = 500) { went -> if (!went) load(BuildConfig.SITE_ORIGIN + path) }
    }

    // ---------------------------------------------------------------- what the page may ask for (already checked by the bridge)

    override fun playing(now: Playing?) = SoundKeeper.set(this, now)

    override fun shareOut(title: String, text: String, href: String): Boolean {
        val send = Intent(Intent.ACTION_SEND).setType("text/plain")
        send.putExtra(Intent.EXTRA_TEXT, listOf(text, href).filter { it.isNotEmpty() }.joinToString("\n"))
        if (title.isNotEmpty()) send.putExtra(Intent.EXTRA_SUBJECT, title)
        // Android's own sheet is always shown: nothing is shared without the person choosing where.
        val sheet = Intent.createChooser(send, getString(R.string.share_out_title))
        sheet.putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, arrayOf(componentName))
        return try {
            startActivity(sheet)
            true
        } catch (_: ActivityNotFoundException) {
            false
        }
    }

    override fun openOutside(href: String): Boolean = outside(Uri.parse(href))

    /** SEND LOG (asked only by the self-test page; the bridge refuses it in every other build). */
    override fun sendLog(pageText: String): Boolean =
        shareOut(getString(R.string.send_log_title), TestLog.report(this, pageText), "")

    private fun outside(uri: Uri): Boolean {
        val view = Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return try {
            startActivity(view)
            true
        } catch (_: ActivityNotFoundException) {
            false
        }
    }

    override fun haptic(kind: String) {
        web.performHapticFeedback(if (kind == "thud") HapticFeedbackConstants.LONG_PRESS else HapticFeedbackConstants.CLOCK_TICK)
    }

    // The Google account sheet (SIGN-IN.md). The bridge lets a page ask only right after a real touch on the screen.
    private var lastPress = 0L

    override fun dispatchTouchEvent(event: MotionEvent): Boolean {
        if (event.actionMasked == MotionEvent.ACTION_UP) lastPress = SystemClock.elapsedRealtime()
        return super.dispatchTouchEvent(event)
    }

    override fun lastPressAt(): Long = lastPress

    override fun googleProof(hashedNonce: String, done: (token: String?, why: String?) -> Unit) {
        if (isFinishing || isDestroyed) return done(null, "failed")
        GoogleProof.ask(this, hashedNonce, done)
    }

    override fun googleForget() = GoogleProof.forget(this)

    // The person's theme (BRIDGE.md section 13): the app's own parts repaint now, and the next start wears it too.
    override fun knownThemes(): Set<String> = themes.ids

    override fun wearTheme(id: String) {
        val look = themes.look(id)
        root.setBackgroundColor(look.ground)
        asleep.wear(look)
        barIcons(look)
        themes.keep(this, id)
        TestLog.add("theme worn: $id")
    }

    /**
     * A file the page made (BRIDGE.md section 14): written to the phone's Downloads through Android's own downloads
     * store (Android 10 and newer, no permission), off the main thread; hidden from other apps until it is whole, and
     * removed if writing it fails. Android adds " (1)" to a name already there rather than overwrite it.
     */
    override fun saveFile(name: String, type: String, bytes: ByteArray, done: (Boolean) -> Unit) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            saveNotDone()
            done(false)
            return
        }
        Thread {
            var why: String? = null
            val resolver = contentResolver
            val values = ContentValues().apply {
                put(MediaStore.MediaColumns.DISPLAY_NAME, name)
                put(MediaStore.MediaColumns.MIME_TYPE, type)
                put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                put(MediaStore.MediaColumns.IS_PENDING, 1)
            }
            val place = try {
                resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            } catch (e: RuntimeException) {
                why = e.javaClass.simpleName
                null
            }
            var saved = false
            if (place != null) {
                try {
                    val out = resolver.openOutputStream(place) ?: throw java.io.IOException("no stream")
                    out.use { it.write(bytes) }
                    resolver.update(place, ContentValues().apply { put(MediaStore.MediaColumns.IS_PENDING, 0) }, null, null)
                    saved = true
                } catch (e: Exception) {
                    why = e.javaClass.simpleName
                    try { resolver.delete(place, null, null) } catch (_: RuntimeException) { }
                }
            } else if (why == null) {
                why = "no place"
            }
            runOnUiThread {
                TestLog.add(if (saved) "file saved: ${bytes.size} bytes" else "file not saved: $why")
                say(if (saved) R.string.file_saved else R.string.file_not_saved)
                done(saved)
            }
        }.start()
    }

    override fun saveNotDone() = say(R.string.file_not_saved)

    private fun sendKey(what: String, seconds: Double?) {
        val data = JSONObject().put("do", what)
        if (seconds != null) data.put("seconds", seconds)
        bridge.send("key", data)
    }

    // ---------------------------------------------------------------- the back key

    private fun hookBack() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return
        val callback = OnBackInvokedCallback { back() }
        onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, callback)
        backCallback = callback
    }

    /**
     * Android 12 and older call this; 13 and newer call the callback above instead (lint's warning about back
     * gestures is about phones where only this exists, which is why the callback is there).
     */
    @SuppressLint("GestureBackNavigation")
    @Suppress("OVERRIDE_DEPRECATION")
    override fun onBackPressed() = back()

    /** The page is asked first (it may have a sheet or window to close). If it says no, or does not answer: back a page, or out. */
    private fun back() {
        // The choices are Rules.backFirst and Rules.backAfter, checked on the build machine.
        when (Rules.backFirst(asleep.shown, fullView != null)) {
            Rules.Back.END_FULL_SCREEN -> return endFullScreen()
            Rules.Back.LEAVE -> return leave()
            else -> Unit
        }
        bridge.send("back", waitMs = 400) { closed ->
            when (Rules.backAfter(closed, web.canGoBack())) {
                Rules.Back.PAGE_BACK -> web.goBack()
                Rules.Back.LEAVE -> leave()
                else -> Unit
            }
        }
    }

    /** Out of the app. While something plays the screen is only put away, so the page (and the sound) lives on. */
    private fun leave() {
        if (Rules.leaveKeepsAlive(SoundKeeper.now != null)) moveTaskToBack(true) else finish()
    }

    // ---------------------------------------------------------------- seen or not, online or not

    override fun onStart() {
        super.onStart()
        visible = true
        web.onResume()
        tellState()
    }

    override fun onStop() {
        visible = false
        tellState()
        // The page is only put to rest when nothing is loaded in the player: a playing or paused thing must still
        // hear the lock-screen keys.
        if (SoundKeeper.now == null && !webGone) web.onPause()
        super.onStop()
    }

    private fun watchNetwork() {
        val manager = getSystemService(ConnectivityManager::class.java) ?: return
        online = manager.activeNetwork != null
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) = runOnUiThread { setOnline(true) }
            override fun onLost(network: Network) = runOnUiThread { setOnline(manager.activeNetwork != null) }
        }
        try {
            manager.registerDefaultNetworkCallback(callback)
            network = callback
        } catch (_: RuntimeException) {
            // Android has a limit on these; without one the page still has the browser's own online signal.
        }
    }

    private fun setOnline(now: Boolean) {
        if (now == online) return
        online = now
        tellState()
        if (now && asleep.shown) retry()
    }

    private fun tellState() {
        if (webGone) return
        bridge.send("state", JSONObject().put("visible", visible).put("online", online), hold = true)
    }

    // ---------------------------------------------------------------- the end

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        if (!webGone) web.saveState(outState)
    }

    override fun onDestroy() {
        endFullScreen()
        picking?.onReceiveValue(null)
        picking = null
        network?.let { getSystemService(ConnectivityManager::class.java)?.unregisterNetworkCallback(it) }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            (backCallback as? OnBackInvokedCallback)?.let { onBackInvokedDispatcher.unregisterOnBackInvokedCallback(it) }
        }
        // The page dies with this screen, so nothing is playing any more; unless a newer screen has already taken over.
        if (SoundKeeper.onKey === keyHandler) {
            SoundKeeper.onKey = null
            SoundKeeper.forget()
        }
        if (!webGone) {
            root.removeView(web)
            web.destroy()
        }
        super.onDestroy()
    }

    private companion object {
        const val TAG = "DebaserShell"
        const val PICK_FILES = 41
        val LINK = Regex("https://[^\\s<>\"]{1,1990}")
    }
}
