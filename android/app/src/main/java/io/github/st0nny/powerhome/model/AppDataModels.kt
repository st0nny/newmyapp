package io.github.st0nny.powerhome.model

import org.json.JSONArray
import org.json.JSONObject

data class MilitarySlot(
    val id: String = "",
    val title: String = "",
    val start: String = "",
    val end: String = "",
    val color: String = "",
    val kind: String = "wk"
)

data class MilitarySnapshot(
    val configured: Boolean = false,
    val branch: String = "",
    val enlist: String = "",
    val discharge: String = "",
    val rankPfc: String = "",
    val rankCpl: String = "",
    val rankSgt: String = "",
    val pct: Double = 0.0,
    val rank: String = "",
    val schedName: String = "",
    val weekdaySlots: List<MilitarySlot> = emptyList(),
    val holidaySlots: List<MilitarySlot> = emptyList()
)

data class TodoGroupItem(
    val id: String,
    val text: String,
    val status: String,
    val done: Boolean,
    val tag: String,
    val color: String,
    val time: String,
    val endTime: String,
    val due: String,
    val end: String,
    val isRange: Boolean
)

data class TodoDayGroup(
    val date: String,
    val label: String,
    val items: List<TodoGroupItem>
)

data class CalFolderInfo(
    val name: String,
    val color: String = "#3182F6"
)

data class TodoCalItem(
    val id: String,
    val text: String,
    val due: String,
    val end: String,
    val status: String,
    val done: Boolean,
    val tag: String,
    val color: String,
    val order: Int,
    val time: String,
    val layer: String = "todo",
    val folder: String = ""
)

data class TodoSnapshot(
    val yesterdayDate: String = "",
    val todayDate: String = "",
    val tomorrowDate: String = "",
    val calYear: Int = 2026,
    val calMonth: Int = 1,
    val groups: List<TodoDayGroup> = emptyList(),
    val calendarItems: List<TodoCalItem> = emptyList(),
    val calFolders: List<CalFolderInfo> = emptyList(),
    val holidays: Map<String, String> = emptyMap()
)

data class WeatherSnapshot(
    val available: Boolean = false,
    val locName: String = "서울",
    val lat: Double = 37.5665,
    val lon: Double = 126.978,
    val ts: Long = 0L,
    val curTemp: Int = 0,
    val curCode: Int = 0,
    val curIcon: String = "☀️",
    val minTemp: Int = 0,
    val maxTemp: Int = 0,
    val tempHead: String = "24시간 기온",
    val tempRange: String = "--° ~ --°",
    val evIcon: String = "☂️",
    val evHead: String = "24시간 눈·비",
    val evText: String = "눈·비 예보 없음",
    val hasPrecip: Boolean = false
)

data class DdayItem(
    val id: String,
    val title: String,
    val emoji: String,
    val date: String,
    val cal: String,
    val lunarLeap: Boolean,
    val mode: String,
    val folder: String,
    val bgType: String,
    val bgColor: String,
    val bgGrad: String,
    val bgImage: String,
    val align: String,
    val textColor: String,
    val accentColor: String,
    val accentFallback: String,
    val textSize: Float,
    val accentSize: Float,
    val label: String,
    val dateText: String,
    val targetSolar: String
)

data class MealHighlightRules(
    val r1: List<String> = emptyList(),
    val r2: List<String> = emptyList(),
    val r3: List<String> = emptyList()
)

data class MealVacPeriod(
    val start: String = "",
    val end: String = "",
    val title: String = ""
)

data class MealDay(
    val date: String = "",
    val brst: List<String> = emptyList(),
    val lunc: List<String> = emptyList(),
    val dinr: List<String> = emptyList()
)

data class MealSnapshot(
    val hideVac: Boolean = true,
    val highlights: MealHighlightRules = MealHighlightRules(),
    val vacPeriods: List<MealVacPeriod> = emptyList(),
    val days: Map<String, MealDay> = emptyMap()
)

data class SnapshotData(
    val generatedAt: Long = 0L,
    val today: String = "",
    val theme: String = "auto",
    val loggedIn: Boolean = false,
    val uid: String = "",
    val military: MilitarySnapshot = MilitarySnapshot(),
    val todo: TodoSnapshot = TodoSnapshot(),
    val calendar: TodoSnapshot = TodoSnapshot(),
    val weather: WeatherSnapshot = WeatherSnapshot(),
    val ddays: List<DdayItem> = emptyList(),
    val meals: MealSnapshot = MealSnapshot()
) {
    companion object {
        private fun parseTodoSnapshot(tObj: JSONObject?): TodoSnapshot {
            if (tObj == null) return TodoSnapshot()
            val groups = mutableListOf<TodoDayGroup>()
            val gArr = tObj.optJSONArray("groups") ?: JSONArray()
            for (i in 0 until gArr.length()) {
                val g = gArr.optJSONObject(i) ?: continue
                val itemsArr = g.optJSONArray("items") ?: JSONArray()
                val rowList = mutableListOf<TodoGroupItem>()
                for (j in 0 until itemsArr.length()) {
                    val r = itemsArr.optJSONObject(j) ?: continue
                    rowList.add(
                        TodoGroupItem(
                            id = r.optString("id", ""),
                            text = r.optString("text", ""),
                            status = r.optString("status", "todo"),
                            done = r.optBoolean("done", false),
                            tag = r.optString("tag", "기본"),
                            color = r.optString("color", "#3182F6"),
                            time = r.optString("time", ""),
                            endTime = r.optString("endTime", ""),
                            due = r.optString("due", ""),
                            end = r.optString("end", ""),
                            isRange = r.optBoolean("isRange", false)
                        )
                    )
                }
                groups.add(
                    TodoDayGroup(
                        date = g.optString("date", ""),
                        label = g.optString("label", ""),
                        items = rowList
                    )
                )
            }
            val calItems = mutableListOf<TodoCalItem>()
            val cArr = tObj.optJSONArray("calendarItems") ?: JSONArray()
            for (i in 0 until cArr.length()) {
                val c = cArr.optJSONObject(i) ?: continue
                val layer = c.optString("layer", "todo")
                val tag = c.optString("tag", "기본")
                val rawFolder = if (c.has("folder")) {
                    c.optString("folder", "")
                } else if (layer == "cal" && tag != "기본" && tag != "미분류") {
                    tag
                } else {
                    ""
                }
                calItems.add(
                    TodoCalItem(
                        id = c.optString("id", ""),
                        text = c.optString("text", ""),
                        due = c.optString("due", ""),
                        end = c.optString("end", ""),
                        status = c.optString("status", "todo"),
                        done = c.optBoolean("done", false),
                        tag = tag,
                        color = c.optString("color", "#3182F6"),
                        order = c.optInt("order", 999999),
                        time = c.optString("time", ""),
                        layer = layer,
                        folder = rawFolder.trim()
                    )
                )
            }
            val calFolders = mutableListOf<CalFolderInfo>()
            val fArr = tObj.optJSONArray("calFolders") ?: JSONArray()
            val seenFolders = mutableSetOf<String>()
            for (i in 0 until fArr.length()) {
                val f = fArr.optJSONObject(i) ?: continue
                val name = f.optString("name", "").trim()
                if (name.isBlank() || name == "기본" || name == "미분류" || !seenFolders.add(name)) continue
                calFolders.add(
                    CalFolderInfo(
                        name = name,
                        color = f.optString("color", "#3182F6").ifBlank { "#3182F6" }
                    )
                )
            }
            val holMap = mutableMapOf<String, String>()
            val hObj = tObj.optJSONObject("holidays")
            if (hObj != null) {
                val keys = hObj.keys()
                while (keys.hasNext()) {
                    val k = keys.next()
                    val v = hObj.optString(k, "").trim()
                    if (k.isNotBlank() && v.isNotBlank()) holMap[k] = v
                }
            }
            return TodoSnapshot(
                yesterdayDate = tObj.optString("yesterdayDate", ""),
                todayDate = tObj.optString("todayDate", ""),
                tomorrowDate = tObj.optString("tomorrowDate", ""),
                calYear = tObj.optInt("calYear", 2026),
                calMonth = tObj.optInt("calMonth", 1),
                groups = groups,
                calendarItems = calItems,
                calFolders = calFolders,
                holidays = holMap
            )
        }

        fun fromJson(raw: String?): SnapshotData {
            if (raw.isNullOrBlank()) return SnapshotData()
            return try {
                val root = JSONObject(raw)
                val mObj = root.optJSONObject("military")
                val ranksObj = mObj?.optJSONObject("ranks")
                val mil = if (mObj != null) {
                    val parseSlots = { key: String ->
                        val out = mutableListOf<MilitarySlot>()
                        val arr = mObj.optJSONArray(key) ?: JSONArray()
                        for (i in 0 until arr.length()) {
                            val o = arr.optJSONObject(i) ?: continue
                            val st = o.optString("start", "")
                            if (st.isBlank()) continue
                            out.add(
                                MilitarySlot(
                                    id = o.optString("id", ""),
                                    title = o.optString("title", ""),
                                    start = st,
                                    end = o.optString("end", ""),
                                    color = o.optString("color", ""),
                                    kind = o.optString("kind", "wk")
                                )
                            )
                        }
                        out
                    }
                    MilitarySnapshot(
                        configured = mObj.optBoolean("configured", false),
                        branch = mObj.optString("branch", ""),
                        enlist = mObj.optString("enlist", ""),
                        discharge = mObj.optString("discharge", ""),
                        rankPfc = ranksObj?.optString("pfc", "") ?: "",
                        rankCpl = ranksObj?.optString("cpl", "") ?: "",
                        rankSgt = ranksObj?.optString("sgt", "") ?: "",
                        pct = mObj.optDouble("pct", 0.0),
                        rank = mObj.optString("rank", ""),
                        schedName = mObj.optString("schedName", ""),
                        weekdaySlots = parseSlots("weekdaySlots"),
                        holidaySlots = parseSlots("holidaySlots")
                    )
                } else MilitarySnapshot()

                val todo = parseTodoSnapshot(root.optJSONObject("todo"))
                val calendar = parseTodoSnapshot(root.optJSONObject("calendar"))

                val wObj = root.optJSONObject("weather")
                val locObj = wObj?.optJSONObject("loc")
                val weather = if (wObj != null) {
                    WeatherSnapshot(
                        available = wObj.optBoolean("available", false),
                        locName = locObj?.optString("name", "서울") ?: "서울",
                        lat = locObj?.optDouble("lat", 37.5665) ?: 37.5665,
                        lon = locObj?.optDouble("lon", 126.978) ?: 126.978,
                        ts = wObj.optLong("ts", 0L),
                        curTemp = wObj.optInt("curTemp", 0),
                        curCode = wObj.optInt("curCode", 0),
                        curIcon = wObj.optString("curIcon", "☀️"),
                        minTemp = wObj.optInt("minTemp", 0),
                        maxTemp = wObj.optInt("maxTemp", 0),
                        tempHead = wObj.optString("tempHead", "24시간 기온"),
                        tempRange = wObj.optString("tempRange", "--° ~ --°"),
                        evIcon = wObj.optString("evIcon", "☂️"),
                        evHead = wObj.optString("evHead", "24시간 눈·비"),
                        evText = wObj.optString("evText", "눈·비 예보 없음"),
                        hasPrecip = wObj.optBoolean("hasPrecip", false)
                    )
                } else WeatherSnapshot()

                val dList = mutableListOf<DdayItem>()
                val dArr = root.optJSONArray("ddays") ?: JSONArray()
                for (i in 0 until dArr.length()) {
                    val d = dArr.optJSONObject(i) ?: continue
                    dList.add(
                        DdayItem(
                            id = d.optString("id", ""),
                            title = d.optString("title", "제목 없음"),
                            emoji = d.optString("emoji", ""),
                            date = d.optString("date", ""),
                            cal = d.optString("cal", "solar"),
                            lunarLeap = d.optBoolean("lunarLeap", false),
                            mode = d.optString("mode", "dday"),
                            folder = d.optString("folder", ""),
                            bgType = d.optString("bgType", "card"),
                            bgColor = d.optString("bgColor", "#1c1e24"),
                            bgGrad = d.optString("bgGrad", ""),
                            bgImage = d.optString("bgImage", ""),
                            align = d.optString("align", "split"),
                            textColor = d.optString("textColor", ""),
                            accentColor = d.optString("accentColor", ""),
                            accentFallback = d.optString("accentFallback", "#ec4899"),
                            textSize = d.optDouble("textSize", 0.0).toFloat(),
                            accentSize = d.optDouble("accentSize", 0.0).toFloat(),
                            label = d.optString("label", "—"),
                            dateText = d.optString("dateText", ""),
                            targetSolar = d.optString("targetSolar", "")
                        )
                    )
                }

                val mlObj = root.optJSONObject("meals")
                val meals = if (mlObj != null) {
                    val hlObj = mlObj.optJSONObject("highlights")
                    val parseStrList = { arr: JSONArray? ->
                        val out = mutableListOf<String>()
                        if (arr != null) {
                            for (i in 0 until arr.length()) {
                                val s = arr.optString(i, "").trim()
                                if (s.isNotEmpty()) out.add(s)
                            }
                        }
                        out
                    }
                    val hlRules = MealHighlightRules(
                        r1 = parseStrList(hlObj?.optJSONArray("r1")),
                        r2 = parseStrList(hlObj?.optJSONArray("r2")),
                        r3 = parseStrList(hlObj?.optJSONArray("r3"))
                    )
                    val vacList = mutableListOf<MealVacPeriod>()
                    val vArr = mlObj.optJSONArray("vacPeriods") ?: JSONArray()
                    for (i in 0 until vArr.length()) {
                        val v = vArr.optJSONObject(i) ?: continue
                        val st = v.optString("start", "").trim()
                        val en = v.optString("end", "").trim().ifBlank { st }
                        if (st.isNotEmpty()) {
                            vacList.add(
                                MealVacPeriod(
                                    start = st,
                                    end = en,
                                    title = v.optString("title", "휴가").trim().ifBlank { "휴가" }
                                )
                            )
                        }
                    }
                    val dayMap = mutableMapOf<String, MealDay>()
                    val dayArr = mlObj.optJSONArray("days") ?: JSONArray()
                    for (i in 0 until dayArr.length()) {
                        val dy = dayArr.optJSONObject(i) ?: continue
                        val ds = dy.optString("date", "").trim()
                        if (ds.isEmpty()) continue
                        dayMap[ds] = MealDay(
                            date = ds,
                            brst = parseStrList(dy.optJSONArray("brst")),
                            lunc = parseStrList(dy.optJSONArray("lunc")),
                            dinr = parseStrList(dy.optJSONArray("dinr"))
                        )
                    }
                    MealSnapshot(
                        hideVac = mlObj.optBoolean("hideVac", true),
                        highlights = hlRules,
                        vacPeriods = vacList,
                        days = dayMap
                    )
                } else MealSnapshot()

                SnapshotData(
                    generatedAt = root.optLong("generatedAt", 0L),
                    today = root.optString("today", ""),
                    theme = root.optString("theme", "auto"),
                    loggedIn = root.optBoolean("loggedIn", false),
                    uid = root.optString("uid", ""),
                    military = mil,
                    todo = todo,
                    calendar = calendar,
                    weather = weather,
                    ddays = dList,
                    meals = meals
                )
            } catch (_: Exception) {
                SnapshotData()
            }
        }
    }
}

data class AlarmSpec(
    val key: String,
    val triggerAt: Long,
    val title: String,
    val body: String,
    val channel: String,
    val action: String,
    val payload: String
) {
    fun requestCode(): Int = (key.hashCode() and 0x7FFFFFFF).coerceAtLeast(100)

    companion object {
        fun listFromJson(raw: String?): List<AlarmSpec> {
            if (raw.isNullOrBlank()) return emptyList()
            return try {
                val arr = JSONArray(raw)
                val out = mutableListOf<AlarmSpec>()
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    val key = o.optString("key", "")
                    val triggerAt = o.optLong("triggerAt", 0L)
                    if (key.isBlank() || triggerAt <= 0L) continue
                    out.add(
                        AlarmSpec(
                            key = key,
                            triggerAt = triggerAt,
                            title = o.optString("title", "powerHOME"),
                            body = o.optString("body", ""),
                            channel = o.optString("channel", "todo"),
                            action = o.optString("action", "home"),
                            payload = o.optString("payload", "")
                        )
                    )
                }
                out
            } catch (_: Exception) {
                emptyList()
            }
        }
    }
}
