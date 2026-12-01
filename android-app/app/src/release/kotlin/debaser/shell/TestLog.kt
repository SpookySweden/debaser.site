package debaser.shell

import android.content.Context

/** The real build's empty stand-in for SEND LOG's log (the real one is in src/debug): it keeps and sends nothing. */
object TestLog {
    const val CAN_SEND = false

    @Suppress("UNUSED_PARAMETER")
    fun start(context: Context) = Unit

    @Suppress("UNUSED_PARAMETER")
    fun add(line: String) = Unit

    @Suppress("UNUSED_PARAMETER")
    fun report(context: Context, pageText: String): String = ""
}
