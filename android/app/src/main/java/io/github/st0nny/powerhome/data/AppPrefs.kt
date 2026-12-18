package io.github.st0nny.powerhome.data

import android.content.Context
import android.content.SharedPreferences
import io.github.st0nny.powerhome.model.AlarmSpec
import io.github.st0nny.powerhome.model.SnapshotData
import io.github.st0nny.powerhome.model.WeatherSnapshot
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate

class AppPrefs(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun saveSnapshotsRaw(json: String) {
        prefs.edit().putString(KEY_SNAPSHOTS, json).apply()
    }

    fun getSnapshotsRaw(): String = prefs.getString(KEY_SNAPSHOTS, "") ?: ""

    fun getSnapshots(): SnapshotData = SnapshotData.fromJson(getSnapshotsRaw())

    fun saveWeatherOverride(w: WeatherSnapshot) {
        val raw = getSnapshotsRaw()
        val root = try {
            if (raw.isNotBlank()) JSONObject(raw) else JSONObject()
        } catch (_: Exception) {
            JSONObject()
        }
        val wObj = JSONObject().apply {
            put("available", w.available)
            put("loc", JSONObject().apply {
                put("name", w.locName)
                put("lat", w.lat)
                put("lon", w.lon)
            })
            put("ts", w.ts)
            put("curTemp", w.curTemp)
            put("curCode", w.curCode)
            put("curIcon", w.curIcon)
            put("minTemp", w.minTemp)
            put("maxTemp", w.maxTemp)
            put("tempHead", w.tempHead)
            put("tempRange", w.tempRange)
            put("evIcon", w.evIcon)
            put("evHead", w.evHead)
            put("evText", w.evText)
            put("hasPrecip", w.hasPrecip)
        }
        root.put("weather", wObj)
        saveSnapshotsRaw(root.toString())
    }

    fun toggleTodoInSnapshot(todoId: String): Boolean? {
        val raw = getSnapshotsRaw()
        if (raw.isBlank()) return null
        return try {
            val root = JSONObject(raw)
            val tObj = root.optJSONObject("todo") ?: return null
            var newDone: Boolean? = null

            val groups = tObj.optJSONArray("groups") ?: JSONArray()
            for (i in 0 until groups.length()) {
                val g = groups.optJSONObject(i) ?: continue
                val arr = g.optJSONArray("items") ?: continue
                for (j in 0 until arr.length()) {
                    val item = arr.optJSONObject(j) ?: continue
                    if (item.optString("id") == todoId) {
                        val next = newDone ?: !item.optBoolean("done", false)
                        newDone = next
                        item.put("done", next)
                        item.put("status", if (next) "done" else "todo")
                    }
                }
            }

            val calArr = tObj.optJSONArray("calendarItems") ?: JSONArray()
            for (i in 0 until calArr.length()) {
                val c = calArr.optJSONObject(i) ?: continue
                if (c.optString("id") == todoId) {
                    val next = newDone ?: !c.optBoolean("done", false)
                    newDone = next
                    c.put("done", next)
                    c.put("status", if (next) "done" else "todo")
                }
            }

            if (newDone != null) {
                root.put("todo", tObj)
                saveSnapshotsRaw(root.toString())
                enqueuePendingTodoToggle(todoId, newDone!!)
            }
            newDone
        } catch (_: Exception) {
            null
        }
    }

    fun saveAlarmsRaw(json: String) {
        prefs.edit().putString(KEY_ALARMS, json).apply()
    }

    fun getAlarms(): List<AlarmSpec> = AlarmSpec.listFromJson(prefs.getString(KEY_ALARMS, ""))

    fun saveScheduledAlarmKeys(keys: Set<String>) {
        prefs.edit().putStringSet(KEY_ALARM_KEYS, keys).apply()
    }

    fun getScheduledAlarmKeys(): Set<String> =
        prefs.getStringSet(KEY_ALARM_KEYS, emptySet())?.toSet() ?: emptySet()

    fun setThemeDark(isDark: Boolean, mode: String) {
        prefs.edit()
            .putBoolean(KEY_THEME_DARK, isDark)
            .putString(KEY_THEME_MODE, mode)
            .apply()
    }

    fun getThemeMode(): String = prefs.getString(KEY_THEME_MODE, "auto") ?: "auto"

    fun setWidgetDdayId(appWidgetId: Int, ddayId: String) {
        prefs.edit().putString("$KEY_DDAY_WIDGET_PREFIX$appWidgetId", ddayId).apply()
    }

    fun getWidgetDdayId(appWidgetId: Int): String? =
        prefs.getString("$KEY_DDAY_WIDGET_PREFIX$appWidgetId", null)

    fun removeWidgetDdayId(appWidgetId: Int) {
        prefs.edit().remove("$KEY_DDAY_WIDGET_PREFIX$appWidgetId").apply()
    }

    fun setCalendarYearMonth(year: Int, month: Int) {
        prefs.edit()
            .putInt(KEY_CAL_YEAR, year)
            .putInt(KEY_CAL_MONTH, month)
            .apply()
    }

    fun getCalendarYearMonth(): Pair<Int, Int> {
        val now = LocalDate.now()
        val y = prefs.getInt(KEY_CAL_YEAR, now.year)
        val m = prefs.getInt(KEY_CAL_MONTH, now.monthValue)
        return y to m
    }

    fun setWidgetBgTheme(appWidgetId: Int, theme: String) {
        prefs.edit().putString("widget_theme_$appWidgetId", theme).apply()
    }

    fun getWidgetBgTheme(appWidgetId: Int): String {
        return prefs.getString("widget_theme_$appWidgetId", "auto") ?: "auto"
    }

    fun setWidgetBgOpacity(appWidgetId: Int, opacity: Int) {
        prefs.edit().putInt("widget_opacity_$appWidgetId", opacity).apply()
    }

    fun getWidgetBgOpacity(appWidgetId: Int): Int {
        return prefs.getInt("widget_opacity_$appWidgetId", 100)
    }

    fun removeWidgetConfig(appWidgetId: Int) {
        prefs.edit()
            .remove("widget_dday_id_$appWidgetId")
            .remove("widget_theme_$appWidgetId")
            .remove("widget_opacity_$appWidgetId")
            .apply()
    }

    @Synchronized
    fun enqueuePendingTodoToggle(id: String, done: Boolean) {
        val arr = try {
            JSONArray(prefs.getString(KEY_PENDING_TOGGLES, "[]") ?: "[]")
        } catch (_: Exception) {
            JSONArray()
        }
        val filtered = JSONArray()
        for (i in 0 until arr.length()) {
            val o = arr.optJSONObject(i) ?: continue
            if (o.optString("id") != id) filtered.put(o)
        }
        filtered.put(JSONObject().apply {
            put("id", id)
            put("done", done)
        })
        prefs.edit().putString(KEY_PENDING_TOGGLES, filtered.toString()).apply()
    }

    @Synchronized
    fun setPendingDeepLink(action: String, payload: String) {
        val o = JSONObject().apply {
            put("action", action)
            put("payload", payload)
        }
        prefs.edit().putString(KEY_PENDING_DEEPLINK, o.toString()).apply()
    }

    @Synchronized
    fun setPendingSharedLink(url: String, title: String, text: String) {
        val o = JSONObject().apply {
            put("url", url)
            put("title", title)
            put("text", text)
        }
        prefs.edit().putString(KEY_PENDING_LINK, o.toString()).apply()
    }

    @Synchronized
    fun setPendingSharedFilesJson(filesJson: String) {
        prefs.edit().putString(KEY_PENDING_FILES, filesJson).apply()
    }

    @Synchronized
    fun consumePendingActionsJson(): String {
        val root = JSONObject()
        val togglesRaw = prefs.getString(KEY_PENDING_TOGGLES, null)
        if (!togglesRaw.isNullOrBlank()) {
            try {
                root.put("toggles", JSONArray(togglesRaw))
            } catch (_: Exception) {
            }
        }
        val dlRaw = prefs.getString(KEY_PENDING_DEEPLINK, null)
        if (!dlRaw.isNullOrBlank()) {
            try {
                root.put("deepLink", JSONObject(dlRaw))
            } catch (_: Exception) {
            }
        }
        val linkRaw = prefs.getString(KEY_PENDING_LINK, null)
        if (!linkRaw.isNullOrBlank()) {
            try {
                root.put("sharedLink", JSONObject(linkRaw))
            } catch (_: Exception) {
            }
        }
        val filesRaw = prefs.getString(KEY_PENDING_FILES, null)
        if (!filesRaw.isNullOrBlank()) {
            try {
                root.put("sharedFiles", JSONArray(filesRaw))
            } catch (_: Exception) {
            }
        }
        prefs.edit()
            .remove(KEY_PENDING_TOGGLES)
            .remove(KEY_PENDING_DEEPLINK)
            .remove(KEY_PENDING_LINK)
            .remove(KEY_PENDING_FILES)
            .apply()
        return root.toString()
    }

    companion object {
        private const val PREFS_NAME = "powerhome_native_prefs"
        private const val KEY_SNAPSHOTS = "snapshots_json"
        private const val KEY_ALARMS = "alarms_json"
        private const val KEY_ALARM_KEYS = "scheduled_alarm_keys"
        private const val KEY_THEME_DARK = "theme_is_dark"
        private const val KEY_THEME_MODE = "theme_mode"
        private const val KEY_DDAY_WIDGET_PREFIX = "widget_dday_id_"
        private const val KEY_CAL_YEAR = "cal_widget_year"
        private const val KEY_CAL_MONTH = "cal_widget_month"
        private const val KEY_PENDING_TOGGLES = "pending_toggles"
        private const val KEY_PENDING_DEEPLINK = "pending_deeplink"
        private const val KEY_PENDING_LINK = "pending_shared_link"
        private const val KEY_PENDING_FILES = "pending_shared_files"
    }
}
