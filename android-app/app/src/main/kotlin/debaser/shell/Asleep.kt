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
        val PLAIN = Look(Color.BLACK, Color.WHITE, Color.LTGRAY, Color.WHITE, Color.BLACK)
    }
}

/**
 * The app's own copy of the site's themes (`themes.json`, made when the app is built), read once. The page may name a
 * theme (BRIDGE.md section 13); only a theme held here can be worn, and the one worn is kept for the next start.
 */
class Themes private constructor(private val file: JSONObject?) {
    private val tokensById: Map<String, JSONObject>
    val ids: Set<String>
    val default: String

    init {
        val found = LinkedHashMap<String, JSONObject>()
        val list = file?.optJSONArray("themes")
        if (list != null) for (i in 0 until list.length()) {
            val theme = list.optJSONObject(i) ?: continue
            val tokens = theme.optJSONObject("tokens") ?: continue
            found[theme.optString("id")] = tokens
        }
        tokensById = found
        ids = found.keys
        default = file?.optString("default").orEmpty()
    }

    /** The colours of [id]; Android's own black and white when the file or the theme cannot be read. */
    fun look(id: String): Look {
        try {
            val t = tokensById[id] ?: return Look.PLAIN
            val roles = file!!.getJSONObject("roles")
            fun colour(role: String, part: String): Int = Color.parseColor(t.getString(roles.getJSONObject(role).getString(part)))
            return Look(
                ground = colour("field", "surface"),
                ink = colour("field", "ink"),
                quiet = colour("field", "quiet"),
                plate = colour("plate", "surface"),
                plateInk = colour("plate", "ink"),
            )
        } catch (_: Exception) {
            return Look.PLAIN
        }
    }

    /** The theme to wear now: the kept one if this copy holds it, else the default. */
    fun toWear(context: Context): String = Rules.themeToWear(kept(context), ids, default)

    /** Keeps [id] as the one remembered preference (cleared with the app's data). */
    fun keep(context: Context, id: String) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEPT, id).apply()
    }

    private fun kept(context: Context): String? = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEPT, null)

    companion object {
        private const val PREFS = "shell"
        private const val KEPT = "theme"

        fun read(context: Context): Themes = try {
            Themes(JSONObject(context.assets.open("themes.json").bufferedReader().use { it.readText() }))
        } catch (_: Exception) {
            Themes(null)
        }
    }
}

/**
 * What is shown instead of a browser error when the site cannot be reached: the house is off (Luke's choice,
 * `.claude/rules/core.md`: "Down while SERVER is off"), or the phone is offline. Words and one key; no artwork.
 */
class AsleepView(context: Context, look: Look, onRetry: () -> Unit) : LinearLayout(context) {
    val shown: Boolean get() = visibility == View.VISIBLE

    private val title = TextView(context).apply {
        setText(R.string.asleep_title)
        typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f)
        gravity = Gravity.CENTER
    }
    private val line = TextView(context).apply {
        setText(R.string.asleep_line)
        typeface = Typeface.MONOSPACE
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
        gravity = Gravity.CENTER
    }
    private val key = Button(context).apply {
        setText(R.string.asleep_retry)
        typeface = Typeface.create(Typeface.MONOSPACE, Typeface.BOLD)
        setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
        setOnClickListener { onRetry() }
    }

    init {
        orientation = VERTICAL
        gravity = Gravity.CENTER
        val pad = dp(24)
        setPadding(pad, pad, pad, pad)
        // The screen behind must not take presses meant for this one.
        isClickable = true
        line.setPadding(0, dp(12), 0, dp(24))
        key.minHeight = dp(48)
        key.setPadding(dp(24), 0, dp(24), 0)
        addView(title)
        addView(line)
        addView(key, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT))
        wear(look)
    }

    /** The person's theme, by role (THEMES.md section 4): `field` for the ground and words, `plate` for the key. */
    fun wear(look: Look) {
        setBackgroundColor(look.ground)
        title.setTextColor(look.ink)
        line.setTextColor(look.quiet)
        key.setTextColor(look.plateInk)
        key.setBackgroundColor(look.plate)
    }

    fun show() {
        visibility = View.VISIBLE
    }

    fun hide() {
        visibility = View.GONE
    }

    private fun dp(n: Int): Int = (n * resources.displayMetrics.density + 0.5f).toInt()
}
