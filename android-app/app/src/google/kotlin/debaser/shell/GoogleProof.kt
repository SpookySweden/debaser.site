package debaser.shell

import android.app.Activity
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CredentialManagerCallback
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetCredentialResponse
import androidx.credentials.exceptions.ClearCredentialException
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException
import androidx.credentials.exceptions.GetCredentialUnsupportedException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.google.android.libraries.identity.googleid.GoogleIdTokenParsingException
import java.util.concurrent.Executor

/**
 * Android's own Google account sheet (docs/android/SIGN-IN.md; Luke's answer 4A, 2026-12-01: "The phone's own account
 * sheet"). Built only with `-PdebaserGoogle=on`, which adds Google's sign-in library.
 *
 * The sheet is the "Sign in with Google" one: it lists the phone's accounts EVERY time (no silent pick), and lets the
 * person add one. Google hands back an ID token made out to the site's WEB client id (public; it appears in the address
 * bar of every Google sign-in on the site) and carrying the page's scrambled one-time code. The shell passes the token
 * to the page that asked and keeps nothing: no token, no account, no session is stored here.
 */
object GoogleProof {
    const val AVAILABLE = true

    private val main = Handler(Looper.getMainLooper())
    private val onMain = Executor { main.post(it) }

    fun ask(activity: Activity, hashedNonce: String, done: (token: String?, why: String?) -> Unit) {
        val option = GetSignInWithGoogleOption.Builder(BuildConfig.GOOGLE_WEB_CLIENT).setNonce(hashedNonce).build()
        val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
        CredentialManager.create(activity).getCredentialAsync(
            activity,
            request,
            CancellationSignal(),
            onMain,
            object : CredentialManagerCallback<GetCredentialResponse, GetCredentialException> {
                override fun onResult(result: GetCredentialResponse) {
                    val credential = result.credential
                    if (credential !is CustomCredential || credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                        TestLog.add("google sheet: an answer that is not a Google ID token (${credential.type})")
                        return done(null, "failed")
                    }
                    try {
                        done(GoogleIdTokenCredential.createFrom(credential.data).idToken, null)
                    } catch (e: GoogleIdTokenParsingException) {
                        TestLog.add("google sheet: the token could not be read")
                        done(null, "failed")
                    }
                }

                override fun onError(e: GetCredentialException) {
                    // The type only, never the message: it can name the account.
                    TestLog.add("google sheet: ${e.javaClass.simpleName}")
                    done(null, whyOf(e))
                }
            },
        )
    }

    fun forget(activity: Activity) {
        CredentialManager.create(activity).clearCredentialStateAsync(
            ClearCredentialStateRequest(),
            CancellationSignal(),
            onMain,
            object : CredentialManagerCallback<Void?, ClearCredentialException> {
                override fun onResult(result: Void?) = Unit
                override fun onError(e: ClearCredentialException) = TestLog.add("google forget: ${e.javaClass.simpleName}")
            },
        )
    }

    private fun whyOf(e: GetCredentialException): String = when (e) {
        is GetCredentialCancellationException -> "cancelled"
        is NoCredentialException -> "no-account"
        is GetCredentialProviderConfigurationException, is GetCredentialUnsupportedException -> "unavailable"
        else -> "failed"
    }
}
