package io.github.st0nny.powerhome.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Paint
import android.os.Bundle
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.TodoCalItem
import java.time.LocalDate
import java.time.YearMonth
import java.time.temporal.ChronoUnit
import java.util.Locale
import kotlin.math.ceil

class TodoCalendarWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        updateIds(context, appWidgetManager, appWidgetIds)
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        updateIds(context, appWidgetManager, intArrayOf(appWidgetId))
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        for (id in appWidgetIds) WidgetStylePrefs.delete(context, id)
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val action = intent.action ?: return
        val prefs = AppPrefs(context)
        when (action) {
            ACTION_CAL_PREV -> {
                val (y, m) = prefs.getCalendarYearMonth()
                val prev = YearMonth.of(y, m).minusMonths(1)
                prefs.setCalendarYearMonth(prev.year, prev.monthValue)
                updateAll(context)
            }
            ACTION_CAL_NEXT -> {
                val (y, m) = prefs.getCalendarYearMonth()
                val next = YearMonth.of(y, m).plusMonths(1)
                prefs.setCalendarYearMonth(next.year, next.monthValue)
                updateAll(context)
            }
            ACTION_CAL_TODAY -> {
                val now = LocalDate.now()
                prefs.setCalendarYearMonth(now.year, now.monthValue)
                updateAll(context)
            }
        }
    }

    companion object {
        const val ACTION_CAL_PREV = "io.github.st0nny.powerhome.ACTION_CAL_PREV"
        const val ACTION_CAL_NEXT = "io.github.st0nny.powerhome.ACTION_CAL_NEXT"
        const val ACTION_CAL_TODAY = "io.github.st0nny.powerhome.ACTION_CAL_TODAY"

        private val WEEK_ROW_IDS = intArrayOf(
            R.id.cal_wk_0, R.id.cal_wk_1, R.id.cal_wk_2,
            R.id.cal_wk_3, R.id.cal_wk_4, R.id.cal_wk_5
        )

        private val LANE_CONTAINER_IDS = intArrayOf(
            R.id.cal_lanes_0, R.id.cal_lanes_1, R.id.cal_lanes_2,
            R.id.cal_lanes_3, R.id.cal_lanes_4, R.id.cal_lanes_5
        )

        private val DW_IDS = intArrayOf(
            R.id.cal_dw_0, R.id.cal_dw_1, R.id.cal_dw_2, R.id.cal_dw_3,
            R.id.cal_dw_4, R.id.cal_dw_5, R.id.cal_dw_6
        )

        private val CELL_IDS = intArrayOf(
            R.id.cal_cell_0, R.id.cal_cell_1, R.id.cal_cell_2, R.id.cal_cell_3, R.id.cal_cell_4, R.id.cal_cell_5, R.id.cal_cell_6,
            R.id.cal_cell_7, R.id.cal_cell_8, R.id.cal_cell_9, R.id.cal_cell_10, R.id.cal_cell_11, R.id.cal_cell_12, R.id.cal_cell_13,
            R.id.cal_cell_14, R.id.cal_cell_15, R.id.cal_cell_16, R.id.cal_cell_17, R.id.cal_cell_18, R.id.cal_cell_19, R.id.cal_cell_20,
            R.id.cal_cell_21, R.id.cal_cell_22, R.id.cal_cell_23, R.id.cal_cell_24, R.id.cal_cell_25, R.id.cal_cell_26, R.id.cal_cell_27,
            R.id.cal_cell_28, R.id.cal_cell_29, R.id.cal_cell_30, R.id.cal_cell_31, R.id.cal_cell_32, R.id.cal_cell_33, R.id.cal_cell_34,
            R.id.cal_cell_35, R.id.cal_cell_36, R.id.cal_cell_37, R.id.cal_cell_38, R.id.cal_cell_39, R.id.cal_cell_40, R.id.cal_cell_41
        )

        private val NUM_IDS = intArrayOf(
            R.id.cal_num_0, R.id.cal_num_1, R.id.cal_num_2, R.id.cal_num_3, R.id.cal_num_4, R.id.cal_num_5, R.id.cal_num_6,
            R.id.cal_num_7, R.id.cal_num_8, R.id.cal_num_9, R.id.cal_num_10, R.id.cal_num_11, R.id.cal_num_12, R.id.cal_num_13,
            R.id.cal_num_14, R.id.cal_num_15, R.id.cal_num_16, R.id.cal_num_17, R.id.cal_num_18, R.id.cal_num_19, R.id.cal_num_20,
            R.id.cal_num_21, R.id.cal_num_22, R.id.cal_num_23, R.id.cal_num_24, R.id.cal_num_25, R.id.cal_num_26, R.id.cal_num_27,
            R.id.cal_num_28, R.id.cal_num_29, R.id.cal_num_30, R.id.cal_num_31, R.id.cal_num_32, R.id.cal_num_33, R.id.cal_num_34,
            R.id.cal_num_35, R.id.cal_num_36, R.id.cal_num_37, R.id.cal_num_38, R.id.cal_num_39, R.id.cal_num_40, R.id.cal_num_41
        )

        private val CHK_IDS = intArrayOf(
            R.id.cal_chk_0, R.id.cal_chk_1, R.id.cal_chk_2, R.id.cal_chk_3, R.id.cal_chk_4, R.id.cal_chk_5, R.id.cal_chk_6,
            R.id.cal_chk_7, R.id.cal_chk_8, R.id.cal_chk_9, R.id.cal_chk_10, R.id.cal_chk_11, R.id.cal_chk_12, R.id.cal_chk_13,
            R.id.cal_chk_14, R.id.cal_chk_15, R.id.cal_chk_16, R.id.cal_chk_17, R.id.cal_chk_18, R.id.cal_chk_19, R.id.cal_chk_20,
            R.id.cal_chk_21, R.id.cal_chk_22, R.id.cal_chk_23, R.id.cal_chk_24, R.id.cal_chk_25, R.id.cal_chk_26, R.id.cal_chk_27,
            R.id.cal_chk_28, R.id.cal_chk_29, R.id.cal_chk_30, R.id.cal_chk_31, R.id.cal_chk_32, R.id.cal_chk_33, R.id.cal_chk_34,
            R.id.cal_chk_35, R.id.cal_chk_36, R.id.cal_chk_37, R.id.cal_chk_38, R.id.cal_chk_39, R.id.cal_chk_40, R.id.cal_chk_41
        )

        private val SPACE_LAYOUTS = intArrayOf(
            0,
            R.layout.widget_cal_space_1,
            R.layout.widget_cal_space_2,
            R.layout.widget_cal_space_3,
            R.layout.widget_cal_space_4,
            R.layout.widget_cal_space_5,
            R.layout.widget_cal_space_6
        )

        private val PILL_LAYOUTS = intArrayOf(
            0,
            R.layout.widget_cal_pill_1,
            R.layout.widget_cal_pill_2,
            R.layout.widget_cal_pill_3,
            R.layout.widget_cal_pill_4,
            R.layout.widget_cal_pill_5,
            R.layout.widget_cal_pill_6,
            R.layout.widget_cal_pill_7
        )

        private val MORE_COL_IDS = intArrayOf(
            R.id.cal_more_0, R.id.cal_more_1, R.id.cal_more_2, R.id.cal_more_3,
            R.id.cal_more_4, R.id.cal_more_5, R.id.cal_more_6
        )

        fun updateAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, TodoCalendarWidgetProvider::class.java))
            if (ids.isNotEmpty()) updateIds(context, mgr, ids)
        }

        private data class SpanPlacement(
            val item: TodoCalItem, val sCol: Int, val eCol: Int,
            val isStart: Boolean, val isEnd: Boolean, var lane: Int = 0,
            val isHoliday: Boolean = false
        )

        internal fun holidayNameOf(holidays: Map<String, String>, dateStr: String): String {
            val fromSnap = holidays[dateStr]
            if (!fromSnap.isNullOrBlank()) return fromSnap
            if (dateStr.length < 10) return ""
            return when (dateStr.substring(5, 10)) {
                "01-01" -> "신정"
                "03-01" -> "삼일절"
                "05-05" -> "어린이날"
                "06-06" -> "현충일"
                "08-15" -> "광복절"
                "10-03" -> "개천절"
                "10-09" -> "한글날"
                "12-25" -> "크리스마스"
                else -> ""
            }
        }

        private fun updateIds(context: Context, mgr: AppWidgetManager, ids: IntArray) {
            val prefs = AppPrefs(context)
            val snap = prefs.getSnapshots()
            val calSnap = snap.calendar.takeIf { it.calendarItems.isNotEmpty() || it.holidays.isNotEmpty() } ?: snap.todo
            val (y, m) = prefs.getCalendarYearMonth()
            val ym = try { YearMonth.of(y, m) } catch (_: Exception) { YearMonth.now() }
            val firstSun0 = ym.atDay(1).dayOfWeek.value % 7
            val dim = ym.lengthOfMonth()
            val numWeeks = ceil((firstSun0 + dim) / 7.0).toInt().coerceIn(4, 6)
            val ymPayload = String.format(Locale.US, "%04d-%02d", ym.year, ym.monthValue)
            val todayStr = LocalDate.now().toString()

            val layerRank = { x: TodoCalItem ->
                when (x.layer) {
                    "cal" -> 0
                    "mil" -> 1
                    "dday" -> 2
                    "todo" -> 3
                    "diary" -> 4
                    else -> 3
                }
            }
            val statusRank = { x: TodoCalItem ->
                if (x.layer == "todo") {
                    if (x.done) 2 else if (x.status == "doing") 1 else 0
                } else 0
            }
            val itemCmp = Comparator<TodoCalItem> { a, b ->
                val lr = layerRank(a) - layerRank(b)
                if (lr != 0) return@Comparator lr
                val sr = statusRank(a) - statusRank(b)
                if (sr != 0) return@Comparator sr
                if (a.order != b.order) return@Comparator a.order - b.order
                val tc = a.time.compareTo(b.time)
                if (tc != 0) return@Comparator tc
                a.text.compareTo(b.text)
            }

            for (id in ids) {
                try {
                    val style = WidgetStylePrefs.load(context, id)
                    val evSingle = mutableMapOf<String, MutableList<TodoCalItem>>()
                    val rngList = mutableListOf<TodoCalItem>()
                    val diaryDates = HashSet<String>()
                    for (x in calSnap.calendarItems) {
                        if (x.due.isBlank()) continue
                        if (!style.isCalItemVisible(x)) continue
                        if (x.layer == "diary") {
                            diaryDates.add(x.due)
                            continue
                        }
                        if (x.end.isNotBlank() && x.end > x.due) rngList.add(x)
                        else evSingle.getOrPut(x.due) { mutableListOf() }.add(x)
                    }
                    evSingle.values.forEach { it.sortWith(itemCmp) }
                    rngList.sortWith { a, b ->
                        val c0 = itemCmp.compare(a, b)
                        if (c0 != 0) c0 else {
                            val dc = a.due.compareTo(b.due)
                            if (dc != 0) dc else safeDays(b.due, b.end).compareTo(safeDays(a.due, a.end))
                        }
                    }
                    val dark = style.isDark
                    val tx = style.primaryTextColor
                    val sub = style.secondaryTextColor
                    val ac = Color.parseColor(if (dark) "#5C9EFF" else "#3182F6")
                    val red = Color.parseColor(if (dark) "#FF5C6C" else "#F04452")
                    val btnBg = if (dark) R.drawable.widget_btn_bg_dark else R.drawable.widget_btn_bg
                    val todayCircle = if (dark) R.drawable.cal_today_circle_dark else R.drawable.cal_today_circle
                    val todayCellBg = if (dark) R.drawable.cal_today_cell_bg_dark else R.drawable.cal_today_cell_bg

                    val fs = style.fontMultiplier
                    val numFs = fs.coerceAtMost(1.22f)
                    val lanePitchDp = maxOf(13.5f, 13.5f * fs.coerceIn(0.85f, 1.3f))
                    val opts = mgr.getAppWidgetOptions(id)
                    val hDp = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 300).coerceAtLeast(200)
                    val availPerWk = ((hDp - 60f) / numWeeks) - 18f
                    val fullLanes = (availPerWk / lanePitchDp).toInt().coerceIn(1, 6)

                    val views = RemoteViews(context.packageName, R.layout.widget_todo_cal)
                    WidgetStylePrefs.applyBackground(views, R.id.widget_bg, style)

                    views.setTextViewText(R.id.cal_month_title, "${ym.year}년 ${ym.monthValue}월")
                    views.setTextColor(R.id.cal_month_title, tx)
                    views.setTextColor(R.id.cal_btn_prev, tx)
                    views.setTextColor(R.id.cal_btn_next, tx)
                    views.setTextColor(R.id.cal_btn_today, ac)
                    views.setTextColor(R.id.cal_btn_add, ac)
                    views.setTextViewTextSize(R.id.cal_month_title, TypedValue.COMPLEX_UNIT_SP, 14.5f * fs)
                    views.setTextViewTextSize(R.id.cal_btn_today, TypedValue.COMPLEX_UNIT_SP, 11.5f * fs)
                    views.setInt(R.id.cal_btn_today, "setBackgroundResource", btnBg)
                    views.setInt(R.id.cal_btn_add, "setBackgroundResource", btnBg)

                    for (dw in 0 until 7) {
                        views.setTextColor(DW_IDS[dw], when (dw) { 0 -> red; 6 -> ac; else -> sub })
                        views.setTextViewTextSize(DW_IDS[dw], TypedValue.COMPLEX_UNIT_SP, 10.5f * numFs)
                    }

                    views.setOnClickPendingIntent(R.id.cal_month_title, WidgetUpdater.mainIntentPending(context, 3001, "cal_calendar", ymPayload))
                    views.setOnClickPendingIntent(R.id.cal_btn_prev, actionPending(context, 3002, ACTION_CAL_PREV))
                    views.setOnClickPendingIntent(R.id.cal_btn_next, actionPending(context, 3003, ACTION_CAL_NEXT))
                    views.setOnClickPendingIntent(R.id.cal_btn_today, actionPending(context, 3004, ACTION_CAL_TODAY))
                    views.setOnClickPendingIntent(
                        R.id.cal_btn_add,
                        WidgetUpdater.mainIntentPending(context, 3005, "cal_new", LocalDate.now().toString())
                    )

                    for (wk in 0 until 6) {
                        views.setViewVisibility(WEEK_ROW_IDS[wk], if (wk < numWeeks) View.VISIBLE else View.GONE)
                        views.removeAllViews(LANE_CONTAINER_IDS[wk])
                        if (wk >= numWeeks) continue

                        val wkDates = Array<String?>(7) { col ->
                            val dn = wk * 7 + col - firstSun0 + 1
                            if (dn in 1..dim) ym.atDay(dn).toString() else null
                        }
                        val valid = wkDates.filterNotNull()
                        val wStart = valid.firstOrNull()
                        val wEnd = valid.lastOrNull()

                        val colHolidays = Array(7) { col ->
                            val k = wkDates[col]
                            if (k != null) holidayNameOf(calSnap.holidays, k) else ""
                        }

                        for (col in 0 until 7) {
                            val idx = wk * 7 + col
                            val k = wkDates[col]
                            if (k == null) {
                                views.setTextViewText(NUM_IDS[idx], "")
                                views.setInt(NUM_IDS[idx], "setBackgroundResource", 0)
                                views.setInt(CELL_IDS[idx], "setBackgroundResource", 0)
                                views.setViewVisibility(CHK_IDS[idx], View.GONE)
                                continue
                            }
                            val hasHol = colHolidays[col].isNotBlank()
                            views.setTextViewText(NUM_IDS[idx], k.substring(8).toInt().toString())
                            views.setTextViewTextSize(NUM_IDS[idx], TypedValue.COMPLEX_UNIT_SP, 11f * numFs)
                            val hasDiary = diaryDates.contains(k)
                            views.setViewVisibility(CHK_IDS[idx], if (hasDiary) View.VISIBLE else View.GONE)
                            if (hasDiary) {
                                views.setTextColor(CHK_IDS[idx], Color.parseColor(if (dark) "#F472B6" else "#EC4899"))
                                views.setTextViewTextSize(CHK_IDS[idx], TypedValue.COMPLEX_UNIT_SP, 9f * numFs)
                            }
                            if (k == todayStr) {
                                views.setInt(CELL_IDS[idx], "setBackgroundResource", todayCellBg)
                                views.setInt(NUM_IDS[idx], "setBackgroundResource", todayCircle)
                                views.setTextColor(NUM_IDS[idx], Color.WHITE)
                            } else {
                                views.setInt(CELL_IDS[idx], "setBackgroundResource", 0)
                                views.setInt(NUM_IDS[idx], "setBackgroundResource", 0)
                                views.setTextColor(
                                    NUM_IDS[idx],
                                    when {
                                        col == 0 || hasHol -> red
                                        col == 6 -> ac
                                        else -> tx
                                    }
                                )
                            }
                            views.setOnClickPendingIntent(
                                CELL_IDS[idx],
                                WidgetUpdater.mainIntentPending(context, 3100 + idx, "cal_day", k)
                            )
                        }

                        if (wStart == null || wEnd == null) continue

                        val spans = mutableListOf<SpanPlacement>()
                        for (x in rngList) {
                            if (x.end < wStart || x.due > wEnd) continue
                            var sCol = -1
                            var eCol = -1
                            for (col in 0 until 7) {
                                val dd = wkDates[col] ?: continue
                                if (dd >= x.due && dd <= x.end) {
                                    if (sCol < 0) sCol = col
                                    eCol = col
                                }
                            }
                            if (sCol >= 0) {
                                spans.add(SpanPlacement(x, sCol, eCol, wkDates[sCol] == x.due, wkDates[eCol] == x.end))
                            }
                        }
                        spans.sortWith { a, b ->
                            val c0 = itemCmp.compare(a.item, b.item)
                            if (c0 != 0) c0 else {
                                val c1 = a.sCol.compareTo(b.sCol)
                                if (c1 != 0) c1 else (b.eCol - b.sCol).compareTo(a.eCol - a.sCol)
                            }
                        }

                        val occ = Array(7) { HashSet<Int>() }
                        for (col in 0 until 7) {
                            if (colHolidays[col].isNotBlank()) occ[col].add(0)
                        }

                        val spanLanes = IntArray(spans.size)
                        for ((si, sp) in spans.withIndex()) {
                            var lane = 0
                            while ((sp.sCol..sp.eCol).any { occ[it].contains(lane) }) lane++
                            for (cc in sp.sCol..sp.eCol) occ[cc].add(lane)
                            spanLanes[si] = lane
                        }
                        val colTotalCount = IntArray(7)
                        for (col in 0 until 7) {
                            val k = wkDates[col] ?: continue
                            val holCount = if (colHolidays[col].isNotBlank()) 1 else 0
                            val singleCount = evSingle[k]?.size ?: 0
                            val spanCount = spans.count { col in it.sCol..it.eCol }
                            val maxOccLane = (occ[col].maxOrNull() ?: -1) + 1
                            colTotalCount[col] = maxOf(holCount + singleCount + spanCount, maxOccLane)
                        }
                        val needsMore = (0 until 7).any { colTotalCount[it] > fullLanes }
                        val maxLanes = if (needsMore && fullLanes > 1 && (fullLanes * lanePitchDp + 11f > availPerWk)) {
                            fullLanes - 1
                        } else {
                            fullLanes
                        }

                        val laneSegs = Array(maxLanes) { mutableListOf<SpanPlacement>() }
                        val finalOcc = Array(7) { HashSet<Int>() }
                        val hidden = IntArray(7)
                        for (col in 0 until 7) {
                            val hol = colHolidays[col]
                            val k = wkDates[col]
                            if (hol.isNotBlank() && k != null) {
                                finalOcc[col].add(0)
                                if (maxLanes > 0) {
                                    val holItem = TodoCalItem(
                                        id = "hol_$k",
                                        text = hol,
                                        due = k,
                                        end = "",
                                        status = "todo",
                                        done = false,
                                        tag = "",
                                        color = "",
                                        order = -1,
                                        time = ""
                                    )
                                    laneSegs[0].add(
                                        SpanPlacement(
                                            item = holItem,
                                            sCol = col,
                                            eCol = col,
                                            isStart = true,
                                            isEnd = true,
                                            lane = 0,
                                            isHoliday = true
                                        )
                                    )
                                } else {
                                    hidden[col]++
                                }
                            }
                        }
                        for ((si, sp) in spans.withIndex()) {
                            val ln = spanLanes[si]
                            for (cc in sp.sCol..sp.eCol) finalOcc[cc].add(ln)
                            if (ln < maxLanes) {
                                laneSegs[ln].add(sp)
                            } else {
                                for (cc in sp.sCol..sp.eCol) hidden[cc]++
                            }
                        }
                        for (col in 0 until 7) {
                            val k = wkDates[col] ?: continue
                            val list = evSingle[k] ?: emptyList()
                            var lane = 0
                            var shown = 0
                            for (item in list) {
                                while (lane < maxLanes && finalOcc[col].contains(lane)) lane++
                                if (lane >= maxLanes) break
                                finalOcc[col].add(lane)
                                laneSegs[lane].add(SpanPlacement(item, col, col, isStart = true, isEnd = true, lane = lane))
                                shown++
                            }
                            hidden[col] += (list.size - shown)
                        }

                        val pkg = context.packageName
                        for (ln in 0 until maxLanes) {
                            val segs = laneSegs[ln]
                            if (segs.isEmpty()) continue
                            segs.sortBy { it.sCol }
                            val laneRv = RemoteViews(pkg, R.layout.widget_cal_lane)
                            var cursor = 0
                            for (seg in segs) {
                                if (seg.sCol > cursor) {
                                    val gap = seg.sCol - cursor
                                    if (gap in 1..6) {
                                        laneRv.addView(R.id.cal_lane_row, RemoteViews(pkg, SPACE_LAYOUTS[gap]))
                                    }
                                }
                                val spanCols = (seg.eCol - seg.sCol + 1).coerceIn(1, 7)
                                val pillRv = buildPillRemoteView(pkg, spanCols, seg, dark, tx, fs.coerceIn(0.75f, 1.3f))
                                laneRv.addView(R.id.cal_lane_row, pillRv)
                                cursor = seg.eCol + 1
                            }
                            if (cursor < 7) {
                                val remGap = 7 - cursor
                                if (remGap in 1..6) {
                                    laneRv.addView(R.id.cal_lane_row, RemoteViews(pkg, SPACE_LAYOUTS[remGap]))
                                }
                            }
                            views.addView(LANE_CONTAINER_IDS[wk], laneRv)
                        }

                        if (hidden.any { it > 0 }) {
                            val moreRv = RemoteViews(pkg, R.layout.widget_cal_more_row)
                            for (col in 0 until 7) {
                                val ov = hidden[col]
                                moreRv.setTextViewText(MORE_COL_IDS[col], if (ov > 0) "+$ov" else "")
                                moreRv.setTextColor(MORE_COL_IDS[col], sub)
                                moreRv.setTextViewTextSize(MORE_COL_IDS[col], TypedValue.COMPLEX_UNIT_SP, 8f * numFs)
                            }
                            views.addView(LANE_CONTAINER_IDS[wk], moreRv)
                        }
                    }

                    mgr.updateAppWidget(id, views)
                } catch (_: Exception) {
                }
            }
        }

        private fun buildPillRemoteView(
            pkg: String,
            spanCols: Int,
            seg: SpanPlacement,
            dark: Boolean,
            tx: Int,
            pillFs: Float
        ): RemoteViews {
            val rv = RemoteViews(pkg, PILL_LAYOUTS[spanCols])
            val item = seg.item
            val base = WidgetTheme.parseColorSafe(item.color, Color.parseColor("#3182F6"))
            val bgRes = when {
                seg.isStart && seg.isEnd -> R.drawable.cal_pill_both
                seg.isStart -> R.drawable.cal_pill_left
                seg.isEnd -> R.drawable.cal_pill_right
                else -> R.drawable.cal_pill_mid
            }
            rv.setImageViewResource(R.id.cal_pill_bg, bgRes)

            val opaqueBase = (base and 0x00FFFFFF) or 0xFF000000.toInt()
            val isTodoLayer = item.layer == "todo"
            val labelText = item.text
            val textColor: Int
            val tintColor: Int
            val bgAlpha: Int
            if (seg.isHoliday) {
                tintColor = Color.parseColor(if (dark) "#43212A" else "#FFE4E9")
                bgAlpha = 255
                textColor = Color.parseColor(if (dark) "#FF6B7A" else "#E11D48")
            } else if (item.layer == "diary") {
                tintColor = Color.parseColor(if (dark) "#43212A" else "#FCE7F3")
                bgAlpha = 255
                textColor = Color.parseColor(if (dark) "#F9A8D4" else "#DB2777")
            } else if (!isTodoLayer) {
                tintColor = opaqueBase
                bgAlpha = 255
                textColor = WidgetTheme.fgContrast(opaqueBase)
            } else if (item.done) {
                tintColor = opaqueBase
                bgAlpha = 255
                textColor = WidgetTheme.fgContrast(opaqueBase)
            } else if (item.status == "doing") {
                tintColor = opaqueBase
                bgAlpha = if (dark) 92 else 64
                textColor = tx
            } else {
                tintColor = if (dark) Color.WHITE else Color.parseColor("#E8ECF0")
                bgAlpha = if (dark) 36 else 255
                textColor = tx
            }

            rv.setInt(R.id.cal_pill_bg, "setColorFilter", tintColor)
            rv.setInt(R.id.cal_pill_bg, "setImageAlpha", bgAlpha)
            rv.setTextViewText(R.id.cal_pill_tx, labelText)
            rv.setTextColor(R.id.cal_pill_tx, textColor)
            rv.setTextViewTextSize(R.id.cal_pill_tx, TypedValue.COMPLEX_UNIT_SP, 8.5f * pillFs)
            rv.setInt(
                R.id.cal_pill_tx,
                "setPaintFlags",
                if (!seg.isHoliday && isTodoLayer && item.done) (Paint.ANTI_ALIAS_FLAG or Paint.STRIKE_THRU_TEXT_FLAG)
                else Paint.ANTI_ALIAS_FLAG
            )
            return rv
        }

        private fun actionPending(context: Context, reqCode: Int, act: String): PendingIntent {
            val intent = Intent(context, TodoCalendarWidgetProvider::class.java).apply { action = act }
            return PendingIntent.getBroadcast(
                context, reqCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        private fun safeDays(start: String, end: String): Long =
            try { ChronoUnit.DAYS.between(LocalDate.parse(start), LocalDate.parse(end)) } catch (_: Exception) { 0L }
    }
}
