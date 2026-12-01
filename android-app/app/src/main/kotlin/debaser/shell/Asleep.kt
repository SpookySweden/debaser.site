package debaser.shell

import android.content.Context
import android.graphics.Color
import android.graphics.Typeface
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import org.json.JSONObject

/**
 * The few colours the shell's own screen wears. The shell holds none of its own: they are read from the theme file
 * made from the site's themes when the app is built (docs/android/THEMES.md), by ROLE, never by picking a colour.
 * If the file is missing or unreadable the screen is Android's own black and white, nothing invented.
 */
class Look(val ground: Int, val ink: Int, val quiet: Int, val plate: Int, val plateInk: Int) {
    /** True when the ground (the field role's surface) is a light colour, so the phone's own clock and icons above it must be dark. */
    val lightGround: Boolean get() = Color.luminance(ground) > 0.5f

    companion object {
        private val PLAIN = Look(Color.BLACK, Color.WHITE, Color.LTGRAY, Color.WHITE, Color.BLACK)

        fun read(context: Context): Look {
            try {
                val file = JSONObject(context.assets.open("themes.json").bufferedReader().use { it.readText() })
                val wanted = file.getString("default")
                val themes = file.getJSONArray("themes")
                var tokens: JSONObject? = null
                for (i in 0 until themes.length()) {
                    val theme = themes.getJSONObject(i)
                    if (theme.getString("id") == wanted) tokens = theme.getJSONObject("tokens")
                }
                val t = tokens ?: return PLAIN
                val roles = file.getJSONObject("roles")
                fun colour(role: String, part: String): Int = Color.parseColor(t.getString(roles.getJSONObject(role).getString(part)))
                return Look(
                    ground = colour("field", "surface"),
                    ink = colour("field", "ink"),
                    quiet = colour("field", "quiet"),
                    plate = colour("plate", "surface"),
                    plateInk = colour("plate", "ink"),
                )
            } catch (_: Exception) {
                return PLAIN
            }
        }
    }
}

/**
 * What is shown instead of a browser error when the site cannot be reached: the house is off (Luke's choice,
 * `.claude/rules/core.md`: "Down while SERVER is off"), or the phone is offline. Words and one key; no artwork.
 */
class AsleepView(context: Context, look: Look, onRetry: () -> Unit) : LinearLayout(context) {
    val shown: Boolean get() = visibility == View.VISIBLE

    init {
        orientation = VERTICAL
        gravity = Gravity.CENTER
        setBackgroundColor(look.ground)
        val pad = dp(24)
        setPadding(pad, pad, pad, pad)
        // The screen behind must not take presses meant for this one.
        isClickable = true

        addView(TextView(context).apply {
            setText(R.string.asleep_title)
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f)
            setTextColor(look.ink)
            gravity = Gravity.CENTER
        })
        addView(TextView(context).apply {
            setText(R.string.asleep_line)
            typeface = Typeface.MONOSPACE
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
            setTextColor(look.quiet)
            gravity = Gravity.CENTER
            setPadding(0, dp(12), 0, dp(24))
        })
        addView(Button(context).apply {
            setText(R.string.asleep_retry)
            typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
            setTextColor(look.plateInk)
            setBackgroundColor(look.plate)
            minHeight = dp(48)
            setPadding(dp(24), 0, dp(24), 0)
            setOnClickListener { onRetry() }
        }, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT))
    }

    fun show() {
        visibility = View.VISIBLE
    }

    fun hide() {
        visibility = View.GONE
    }

    private fun dp(n: Int): Int = (n * resources.displayMetrics.density + 0.5f).toInt()
}
