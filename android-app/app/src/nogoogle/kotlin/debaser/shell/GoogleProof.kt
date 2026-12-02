package debaser.shell

import android.app.Activity

/**
 * The stand-in for a build made WITHOUT Google's sign-in library (the default; `-PdebaserGoogle=on` builds
 * src/google/kotlin instead). `hello` then does not list "google-proof", so the site keeps its own sign-in buttons as
 * they are, and a page that asks anyway is told "unsupported" by the bridge before this is reached.
 */
object GoogleProof {
    const val AVAILABLE = false

    fun ask(activity: Activity, hashedNonce: String, done: (token: String?, why: String?) -> Unit) = done(null, "unsupported")

    fun forget(activity: Activity) = Unit
}
