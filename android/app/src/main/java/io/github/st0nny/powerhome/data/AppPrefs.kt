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

    private fun nextStatusOf(obj: JSONObject): String {
        val cur = obj.optString("status", "").ifBlank {
            if (obj.optBoolean("done", false)) "done" else "todo"
        }
        return when (cur) {
            "todo" -> "doing"
            "doing" -> "done"
            else -> "todo"
        }
    }

    fun toggleTodoInSnapshot(todoId: String): String? {
        val raw = getSnapshotsRaw()
        if (raw.isBlank()) return null
        return try {
            val root = JSONObject(raw)
            val tObj = root.optJSONObject("todo") ?: return null
            var newStatus: String? = null

            val groups = tObj.optJSONArray("groups") ?: JSONArray()
            for (i in 0 until groups.length()) {
                val g = groups.optJSONObject(i) ?: continue
                val arr = g.optJSONArray("items") ?: continue
                for (j in 0 until arr.length()) {
                    val item = arr.optJSONObject(j) ?: continue
                    if (item.optString("id") == todoId) {
                        val next = newStatus ?: nextStatusOf(item)
                        newStatus = next
                        item.put("status", next)
                        item.put("done", next == "done")
                    }
                }
            }

            val calArr = tObj.optJSONArray("calendarItems") ?: JSONArray()
            for (i in 0 until calArr.length()) {
                val c = calArr.optJSONObject(i) ?: continue
                if (c.optString("id") == todoId) {
                    val next = newStatus ?: nextStatusOf(c)
                    newStatus = next
                    c.put("status", next)
                    c.put("done", next == "done")
                }
            }

            val finalStatus = newStatus
            if (finalStatus != null) {
                val uCal = root.optJSONObject("calendar")
                val uCalArr = uCal?.optJSONArray("calendarItems")
                if (uCalArr != null) {
                    for (i in 0 until uCalArr.length()) {
                        val c = uCalArr.optJSONObject(i) ?: continue
                        if (c.optString("layer", "todo") == "todo" && c.optString("id") == todoId) {
                            c.put("status", finalStatus)
                            c.put("done", finalStatus == "done")
                        }
                    }
                    root.put("calendar", uCal)
                }
                root.put("todo", tObj)
                saveSnapshotsRaw(root.toString())
                enqueuePendingTodoToggle(todoId, finalStatus)
            }
            finalStatus
        } catch (_: Exception) {
            null
        }
    }

    data class RolloverCheckResult(
        val hasSnapshot: Boolean,
        val titles: List<String>
    )

    private fun isDoneItem(o: JSONObject): Boolean {
        val st = o.optString("status", "")
        return st == "done" || (st.isBlank() && o.optBoolean("done", false))
    }

    private fun isRangeCalendarItem(o: JSONObject, due: String): Boolean {
        val end = o.optString("end", "")
        return o.optBoolean("isRange", false) || (end.isNotBlank() && end > due)
    }

    fun getRolloverCandidates(dateKey: String): RolloverCheckResult {
        val raw = getSnapshotsRaw()
        if (raw.isBlank()) return RolloverCheckResult(false, emptyList())
        return try {
            val root = JSONObject(raw)
            val tObj = root.optJSONObject("todo") ?: return RolloverCheckResult(false, emptyList())
            val seenIds = mutableSetOf<String>()
            val titles = mutableListOf<String>()

            val groups = tObj.optJSONArray("groups") ?: JSONArray()
            for (i in 0 until groups.length()) {
                val g = groups.optJSONObject(i) ?: continue
                if (g.optString("date", "") != dateKey) continue
                val arr = g.optJSONArray("items") ?: continue
                for (j in 0 until arr.length()) {
                    val it = arr.optJSONObject(j) ?: continue
                    val id = it.optString("id", "")
                    val due = it.optString("due", "").ifBlank { dateKey }
                    if (due != dateKey || isRangeCalendarItem(it, due) || isDoneItem(it)) continue
                    if (id.isNotBlank() && !seenIds.add(id)) continue
                    val txt = it.optString("text", "").trim()
                    if (txt.isNotBlank()) titles.add(txt)
                }
            }

            val calArr = tObj.optJSONArray("calendarItems") ?: JSONArray()
            for (i in 0 until calArr.length()) {
                val c = calArr.optJSONObject(i) ?: continue
                val id = c.optString("id", "")
                val due = c.optString("due", "")
                if (due != dateKey || isRangeCalendarItem(c, due) || isDoneItem(c)) continue
                if (id.isNotBlank() && !seenIds.add(id)) continue
                val txt = c.optString("text", "").trim()
                if (txt.isNotBlank()) titles.add(txt)
            }

            RolloverCheckResult(true, titles)
        } catch (_: Exception) {
            RolloverCheckResult(false, emptyList())
        }
    }

    @Synchronized
    fun rolloverTodosInSnapshot(fromDate: String, toDate: String): Int {
        if (fromDate.isBlank() || toDate.isBlank() || fromDate == toDate) return 0
        val raw = getSnapshotsRaw()
        if (raw.isBlank()) return 0
        return try {
            val root = JSONObject(raw)
            val tObj = root.optJSONObject("todo") ?: return 0
            val movedIds = mutableListOf<String>()
            val movedIdSet = mutableSetOf<String>()
            val movedGroupObjects = mutableListOf<JSONObject>()

            val calArr = tObj.optJSONArray("calendarItems") ?: JSONArray()
            for (i in 0 until calArr.length()) {
                val c = calArr.optJSONObject(i) ?: continue
                val due = c.optString("due", "")
                if (due == fromDate && !isRangeCalendarItem(c, due) && !isDoneItem(c)) {
                    c.put("due", toDate)
                    val id = c.optString("id", "")
                    if (id.isNotBlank() && movedIdSet.add(id)) movedIds.add(id)
                }
            }

            val groups = tObj.optJSONArray("groups") ?: JSONArray()
            var toGroupItems: JSONArray? = null
            for (i in 0 until groups.length()) {
                val g = groups.optJSONObject(i) ?: continue
                if (g.optString("date", "") == toDate) {
                    toGroupItems = g.optJSONArray("items")
                    if (toGroupItems == null) {
                        toGroupItems = JSONArray()
                        g.put("items", toGroupItems)
                    }
                }
            }

            for (i in 0 until groups.length()) {
                val g = groups.optJSONObject(i) ?: continue
                if (g.optString("date", "") != fromDate) continue
                val arr = g.optJSONArray("items") ?: continue
                val keep = JSONArray()
                for (j in 0 until arr.length()) {
                    val item = arr.optJSONObject(j) ?: continue
                    val due = item.optString("due", "").ifBlank { fromDate }
                    if (due == fromDate && !isRangeCalendarItem(item, due) && !isDoneItem(item)) {
                        item.put("due", toDate)
                        val id = item.optString("id", "")
                        if (id.isNotBlank() && movedIdSet.add(id)) movedIds.add(id)
                        movedGroupObjects.add(item)
                    } else {
                        keep.put(item)
                    }
                }
                g.put("items", keep)
            }

            if (toGroupItems != null && movedGroupObjects.isNotEmpty()) {
                val merged = JSONArray()
                val seenTo = mutableSetOf<String>()
                for (item in movedGroupObjects) {
                    val id = item.optString("id", "")
                    if (id.isBlank() || seenTo.add(id)) merged.put(item)
                }
                for (k in 0 until toGroupItems.length()) {
                    val ex = toGroupItems.optJSONObject(k) ?: continue
                    val id = ex.optString("id", "")
                    if (id.isBlank() || seenTo.add(id)) merged.put(ex)
                }
                for (i in 0 until groups.length()) {
                    val g = groups.optJSONObject(i) ?: continue
                    if (g.optString("date", "") == toDate) {
                        g.put("items", merged)
                        break
                    }
                }
            }

            if (movedIds.isNotEmpty()) {
                val uCal = root.optJSONObject("calendar")
                val uCalArr = uCal?.optJSONArray("calendarItems")
                if (uCalArr != null) {
                    for (i in 0 until uCalArr.length()) {
                        val c = uCalArr.optJSONObject(i) ?: continue
                        if (c.optString("layer", "todo") == "todo" && c.optString("id", "") in movedIdSet) {
                            c.put("due", toDate)
                        }
                    }
                    root.put("calendar", uCal)
                }
                root.put("todo", tObj)
                saveSnapshotsRaw(root.toString())
                enqueuePendingRollover(fromDate, toDate, movedIds)
            }
            movedIds.size
        } catch (_: Exception) {
            0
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

    fun getMealSingleOffset(appWidgetId: Int): Int =
        prefs.getInt("$KEY_MEAL_SINGLE_OFF_PREFIX$appWidgetId", 0)

    fun setMealSingleOffset(appWidgetId: Int, offset: Int) {
        prefs.edit().putInt("$KEY_MEAL_SINGLE_OFF_PREFIX$appWidgetId", offset).apply()
    }

    fun removeMealSingleOffset(appWidgetId: Int) {
        prefs.edit().remove("$KEY_MEAL_SINGLE_OFF_PREFIX$appWidgetId").apply()
    }

    fun getMealDayOffset(appWidgetId: Int): Int =
        prefs.getInt("$KEY_MEAL_DAY_OFF_PREFIX$appWidgetId", 0)

    fun setMealDayOffset(appWidgetId: Int, offset: Int) {
        prefs.edit().putInt("$KEY_MEAL_DAY_OFF_PREFIX$appWidgetId", offset).apply()
    }

    fun removeMealDayOffset(appWidgetId: Int) {
        prefs.edit().remove("$KEY_MEAL_DAY_OFF_PREFIX$appWidgetId").apply()
    }

    @Synchronized
    fun enqueuePendingTodoToggle(id: String, status: String) {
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
            put("status", status)
            put("done", status == "done")
        })
        prefs.edit().putString(KEY_PENDING_TOGGLES, filtered.toString()).apply()
    }

    @Synchronized
    fun enqueuePendingRollover(fromDate: String, toDate: String, ids: List<String>) {
        val arr = try {
            JSONArray(prefs.getString(KEY_PENDING_ROLLOVERS, "[]") ?: "[]")
        } catch (_: Exception) {
            JSONArray()
        }
        val idArr = JSONArray()
        ids.forEach { if (it.isNotBlank()) idArr.put(it) }
        arr.put(JSONObject().apply {
            put("fromDate", fromDate)
            put("toDate", toDate)
            put("ids", idArr)
        })
        prefs.edit().putString(KEY_PENDING_ROLLOVERS, arr.toString()).apply()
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
        val rolloversRaw = prefs.getString(KEY_PENDING_ROLLOVERS, null)
        if (!rolloversRaw.isNullOrBlank()) {
            try {
                root.put("rollovers", JSONArray(rolloversRaw))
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
            .remove(KEY_PENDING_ROLLOVERS)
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
        private const val KEY_MEAL_SINGLE_OFF_PREFIX = "meal_single_off_"
        private const val KEY_MEAL_DAY_OFF_PREFIX = "meal_day_off_"
        private const val KEY_PENDING_TOGGLES = "pending_toggles"
        private const val KEY_PENDING_ROLLOVERS = "pending_rollovers"
        private const val KEY_PENDING_DEEPLINK = "pending_deeplink"
        private const val KEY_PENDING_LINK = "pending_shared_link"
        private const val KEY_PENDING_FILES = "pending_shared_files"
    }
}
