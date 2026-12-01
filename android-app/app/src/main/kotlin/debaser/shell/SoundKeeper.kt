package debaser.shell

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Looper
import android.os.SystemClock
import androidx.annotation.OptIn
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.Player
import androidx.media3.common.SimpleBasePlayer
import androidx.media3.common.util.UnstableApi
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture

/**
 * The sound keeper. Sound itself never leaves the page: the site keeps playing through its own audio element, so its
 * visualisers keep hearing it (docs/android/BRIDGE.md, section 4). This only MIRRORS what the page says is playing
 * onto the lock screen, the notification, headset and Bluetooth keys, keeps the app alive while something plays,
 * and hands every key press back to the page.
 */
object SoundKeeper {
    /** What the page last said. Null: nothing is loaded. */
    var now: Playing? = null
        private set

    /** Where a pressed key goes: the screen that holds the page. Null while there is no page. */
    var onKey: ((what: String, seconds: Double?) -> Unit)? = null

    internal var serviceUp = false
    internal var onChange: (() -> Unit)? = null

    fun set(context: Context, next: Playing?) {
        now = next
        if (next != null && next.playing && !serviceUp) {
            try {
                context.applicationContext.startService(Intent(context.applicationContext, SoundKeeperService::class.java))
            } catch (_: IllegalStateException) {
                // Android refuses to start it from the background. The page plays on; only the lock-screen keys are missing.
            }
        }
        onChange?.invoke()
    }

    /** The page is gone (the app was closed): nothing is playing any more. */
    fun forget() {
        now = null
        onChange?.invoke()
    }
}

/**
 * A "player" that plays nothing. Android's media keys need a player to talk to; this one only reports what the page
 * said and turns each key into a message for the page. The truth stays the page's: a key changes nothing here until
 * the page says what happened.
 */
@OptIn(UnstableApi::class)
class MirrorPlayer(looper: Looper) : SimpleBasePlayer(looper) {

    fun changed() = invalidateState()

    override fun getState(): SimpleBasePlayer.State {
        val p = SoundKeeper.now
            ?: return SimpleBasePlayer.State.Builder()
                .setAvailableCommands(Player.Commands.EMPTY)
                .setPlaybackState(Player.STATE_IDLE)
                .build()

        val commands = Player.Commands.Builder()
            .addAll(
                Player.COMMAND_PLAY_PAUSE,
                Player.COMMAND_GET_CURRENT_MEDIA_ITEM,
                Player.COMMAND_GET_METADATA,
                Player.COMMAND_GET_TIMELINE,
            )
            .addIf(Player.COMMAND_SEEK_TO_NEXT, p.canNext)
            .addIf(Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM, p.canNext)
            .addIf(Player.COMMAND_SEEK_TO_PREVIOUS, p.canPrevious)
            .addIf(Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM, p.canPrevious)
            .addIf(Player.COMMAND_SEEK_IN_CURRENT_MEDIA_ITEM, p.canSeek)
            .build()

        val words = MediaMetadata.Builder().setTitle(p.title).setArtist(p.by).build()
        val current = SimpleBasePlayer.MediaItemData.Builder("now")
            .setMediaItem(MediaItem.Builder().setMediaId("now").setMediaMetadata(words).build())
            .setMediaMetadata(words)
            .setDurationUs(if (p.length != null) (p.length * 1_000_000).toLong() else C.TIME_UNSET)
            .setIsSeekable(p.canSeek)
            .build()
        // Android only shows NEXT and PREVIOUS keys when there is something before and after. The page owns the real
        // queue, so two empty stand-ins sit either side; pressing a key never moves to them, it asks the page.
        val playlist = listOf(standIn("previous"), current, standIn("next"))

        val startMs = (p.seconds * 1000).toLong() + if (p.playing) SystemClock.elapsedRealtime() - p.at else 0L
        val builder = SimpleBasePlayer.State.Builder()
            .setAvailableCommands(commands)
            .setPlayWhenReady(p.playing, Player.PLAY_WHEN_READY_CHANGE_REASON_REMOTE)
            .setPlaybackState(Player.STATE_READY)
            .setPlaylist(playlist)
            .setCurrentMediaItemIndex(1)
        if (p.playing) builder.setContentPositionMs(SimpleBasePlayer.PositionSupplier.getExtrapolating(startMs, 1f))
        else builder.setContentPositionMs(startMs)
        return builder.build()
    }

    private fun standIn(name: String): SimpleBasePlayer.MediaItemData =
        SimpleBasePlayer.MediaItemData.Builder(name).setMediaItem(MediaItem.Builder().setMediaId(name).build()).build()

    override fun handleSetPlayWhenReady(playWhenReady: Boolean): ListenableFuture<*> {
        SoundKeeper.onKey?.invoke(if (playWhenReady) "play" else "pause", null)
        return Futures.immediateVoidFuture()
    }

    override fun handleSeek(mediaItemIndex: Int, positionMs: Long, seekCommand: Int): ListenableFuture<*> {
        when (seekCommand) {
            Player.COMMAND_SEEK_TO_NEXT, Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM -> SoundKeeper.onKey?.invoke("next", null)
            Player.COMMAND_SEEK_TO_PREVIOUS, Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM -> SoundKeeper.onKey?.invoke("previous", null)
            Player.COMMAND_SEEK_IN_CURRENT_MEDIA_ITEM ->
                if (positionMs != C.TIME_UNSET) SoundKeeper.onKey?.invoke("seek", positionMs / 1000.0)
        }
        return Futures.immediateVoidFuture()
    }
}

/** Android's own way of keeping a playing app alive with the screen off, and of showing the lock-screen keys. */
@OptIn(UnstableApi::class)
class SoundKeeperService : MediaSessionService() {
    private var player: MirrorPlayer? = null
    private var session: MediaSession? = null

    override fun onCreate() {
        super.onCreate()
        val p = MirrorPlayer(Looper.getMainLooper())
        val open = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val s = MediaSession.Builder(this, p).setSessionActivity(open).setCallback(Guard(packageName)).build()
        player = p
        session = s
        addSession(s)
        SoundKeeper.serviceUp = true
        SoundKeeper.onChange = {
            p.changed()
            if (SoundKeeper.now == null) stopSelf()
        }
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? = session

    /** The app was swiped away: the page is gone, so nothing is playing and nothing is kept alive. */
    override fun onTaskRemoved(rootIntent: Intent?) {
        SoundKeeper.forget()
        stopSelf()
    }

    override fun onDestroy() {
        SoundKeeper.onChange = null
        SoundKeeper.serviceUp = false
        session?.release()
        player?.release()
        session = null
        player = null
        super.onDestroy()
    }

    /** Who may press the keys: Android itself and what it trusts (the lock screen, Bluetooth, a watch), and this app. */
    private class Guard(private val own: String) : MediaSession.Callback {
        override fun onConnect(session: MediaSession, controller: MediaSession.ControllerInfo): MediaSession.ConnectionResult =
            if (controller.isTrusted || controller.packageName == own || session.isMediaNotificationController(controller)) {
                super.onConnect(session, controller)
            } else {
                MediaSession.ConnectionResult.reject()
            }
    }
}
