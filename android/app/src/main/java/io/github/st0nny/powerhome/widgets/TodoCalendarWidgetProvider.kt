package io.github.st0nny.powerhome.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Typeface
import android.text.TextPaint
import android.text.TextUtils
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

        private val CELL_IDS = intArrayOf(
            R.id.cal_cell_0, R.id.cal_cell_1, R.id.cal_cell_2, R.id.cal_cell_3, R.id.cal_cell_4, R.id.cal_cell_5, R.id.cal_cell_6,
            R.id.cal_cell_7, R.id.cal_cell_8, R.id.cal_cell_9, R.id.cal_cell_10, R.id.cal_cell_11, R.id.cal_cell_12, R.id.cal_cell_13,
            R.id.cal_cell_14, R.id.cal_cell_15, R.id.cal_cell_16, R.id.cal_cell_17, R.id.cal_cell_18, R.id.cal_cell_19, R.id.cal_cell_20,
            R.id.cal_cell_21, R.id.cal_cell_22, R.id.cal_cell_23, R.id.cal_cell_24, R.id.cal_cell_25, R.id.cal_cell_26, R.id.cal_cell_27,
            R.id.cal_cell_28, R.id.cal_cell_29, R.id.cal_cell_30, R.id.cal_cell_31, R.id.cal_cell_32, R.id.cal_cell_33, R.id.cal_cell_34,
            R.id.cal_cell_35, R.id.cal_cell_36, R.id.cal_cell_37, R.id.cal_cell_38, R.id.cal_cell_39, R.id.cal_cell_40, R.id.cal_cell_41
        )

        fun updateAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, TodoCalendarWidgetProvider::class.java))
            if (ids.isNotEmpty()) updateIds(context, mgr, ids)
        }

        private fun updateIds(context: Context, mgr: AppWidgetManager, ids: IntArray) {
            val prefs = AppPrefs(context)
            val snap = prefs.getSnapshots()
            val (y, m) = prefs.getCalendarYearMonth()
            val isDark = WidgetTheme.isDark(context, snap.theme)

            val ym = try {
                YearMonth.of(y, m)
            } catch (_: Exception) {
                YearMonth.now()
            }
            val firstDay = ym.atDay(1)
            val firstSun0 = firstDay.dayOfWeek.value % 7
            val dim = ym.lengthOfMonth()
            val numWeeks = ceil((firstSun0 + dim) / 7.0).toInt().coerceIn(4, 6)

            val bmp = renderCalendarBitmap(
                ym = ym,
                firstSun0 = firstSun0,
                dim = dim,
                numWeeks = numWeeks,
                allItems = snap.todo.calendarItems,
                isDark = isDark
            )

            val ymTitle = "${ym.year}년 ${ym.monthValue}월"
            val ymPayload = String.format(Locale.US, "%04d-%02d", ym.year, ym.monthValue)

            for (id in ids) {
                val views = RemoteViews(context.packageName, R.layout.widget_todo_cal)
                views.setTextViewText(R.id.cal_month_title, ymTitle)
                views.setImageViewBitmap(R.id.cal_grid_img, bmp)

                views.setOnClickPendingIntent(
                    R.id.cal_month_title,
                    WidgetUpdater.mainIntentPending(context, 3001, "todo_calendar", ymPayload)
                )
                views.setOnClickPendingIntent(
                    R.id.cal_btn_prev,
                    actionPending(context, 3002, ACTION_CAL_PREV)
                )
                views.setOnClickPendingIntent(
                    R.id.cal_btn_next,
                    actionPending(context, 3003, ACTION_CAL_NEXT)
                )
                views.setOnClickPendingIntent(
                    R.id.cal_btn_today,
                    actionPending(context, 3004, ACTION_CAL_TODAY)
                )

                for (wk in 0 until 6) {
                    views.setViewVisibility(
                        WEEK_ROW_IDS[wk],
                        if (wk < numWeeks) View.VISIBLE else View.GONE
                    )
                }

                for (idx in 0 until 42) {
                    val dn = idx - firstSun0 + 1
                    val cellId = CELL_IDS[idx]
                    if (idx < numWeeks * 7 && dn in 1..dim) {
                        val dateStr = ym.atDay(dn).toString()
                        views.setOnClickPendingIntent(
                            cellId,
                            WidgetUpdater.mainIntentPending(context, 3100 + idx, "todo_day", dateStr)
                        )
                    } else {
                        val emptyIntent = Intent(context, TodoCalendarWidgetProvider::class.java)
                        val emptyPi = PendingIntent.getBroadcast(
                            context,
                            3100 + idx,
                            emptyIntent,
                            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                        )
                        views.setOnClickPendingIntent(cellId, emptyPi)
                    }
                }

                mgr.updateAppWidget(id, views)
            }
        }

        private fun actionPending(context: Context, reqCode: Int, act: String): PendingIntent {
            val intent = Intent(context, TodoCalendarWidgetProvider::class.java).apply {
                action = act
            }
            return PendingIntent.getBroadcast(
                context,
                reqCode,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        private data class SpanPlacement(
            val item: TodoCalItem,
            val sCol: Int,
            val eCol: Int,
            val isStart: Boolean,
            val isEnd: Boolean,
            var lane: Int = 0
        )

        private fun renderCalendarBitmap(
            ym: YearMonth,
            firstSun0: Int,
            dim: Int,
            numWeeks: Int,
            allItems: List<TodoCalItem>,
            isDark: Boolean
        ): Bitmap {
            val w = 980
            val h = numWeeks * 184
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bmp)

            val cardBg = Color.parseColor(if (isDark) "#181A24" else "#FFFFFF")
            val gridLineColor = Color.parseColor(if (isDark) "#1FFFFFFF" else "#14191F28")
            val todayBgColor = Color.parseColor(if (isDark) "#203182F6" else "#143182F6")
            val todayCircleColor = Color.parseColor("#3182F6")
            val textNormal = Color.parseColor(if (isDark) "#F3F5F8" else "#191F28")
            val textSub = Color.parseColor(if (isDark) "#8B95A5" else "#6B7684")
            val textSun = Color.parseColor("#EF4444")
            val textSat = Color.parseColor("#3182F6")
            val morePillBg = Color.parseColor(if (isDark) "#282C3C" else "#ECEFF4")

            canvas.drawColor(Color.TRANSPARENT)

            val cellW = w / 7f
            val wkH = h / numWeeks.toFloat()
            val todayStr = LocalDate.now().toString()

            val evSingle = mutableMapOf<String, MutableList<TodoCalItem>>()
            val rngList = mutableListOf<TodoCalItem>()
            for (x in allItems) {
                if (x.due.isBlank()) continue
                if (x.end.isNotBlank() && x.end > x.due) {
                    rngList.add(x)
                } else {
                    evSingle.getOrPut(x.due) { mutableListOf() }.add(x)
                }
            }

            val itemCmp = Comparator<TodoCalItem> { a, b ->
                val da = if (a.done) 1 else 0
                val db = if (b.done) 1 else 0
                if (da != db) return@Comparator da - db
                if (a.order != b.order) return@Comparator a.order - b.order
                val tCmp = a.time.compareTo(b.time)
                if (tCmp != 0) return@Comparator tCmp
                a.text.compareTo(b.text)
            }
            evSingle.values.forEach { it.sortWith(itemCmp) }
            rngList.sortWith { a, b ->
                val c0 = itemCmp.compare(a, b)
                if (c0 != 0) return@sortWith c0
                val dCmp = a.due.compareTo(b.due)
                if (dCmp != 0) return@sortWith dCmp
                val durA = safeDaysBetween(a.due, a.end)
                val durB = safeDaysBetween(b.due, b.end)
                durB.compareTo(durA)
            }

            val linePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = gridLineColor
                strokeWidth = 2f
            }
            val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG)
            val numPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = 24f
                typeface = Typeface.DEFAULT_BOLD
                textAlign = Paint.Align.CENTER
            }
            val pillPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = 20f
                typeface = Typeface.DEFAULT_BOLD
            }
            val morePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = 18f
                typeface = Typeface.DEFAULT_BOLD
                color = textSub
                textAlign = Paint.Align.CENTER
            }

            val maxLanes = 4
            val pillH = 29f
            val pillGap = 5f
            val headerH = 44f

            for (wk in 0 until numWeeks) {
                val wkTop = wk * wkH
                val wkBottom = wkTop + wkH
                if (wk > 0) {
                    canvas.drawLine(0f, wkTop, w.toFloat(), wkTop, linePaint)
                }

                val wkDates = Array<String?>(7) { col ->
                    val dn = wk * 7 + col - firstSun0 + 1
                    if (dn in 1..dim) ym.atDay(dn).toString() else null
                }
                val validDates = wkDates.filterNotNull()
                val wStart = validDates.firstOrNull()
                val wEnd = validDates.lastOrNull()

                for (col in 0 until 7) {
                    val k = wkDates[col]
                    val left = col * cellW
                    if (col > 0) {
                        canvas.drawLine(left, wkTop, left, wkBottom, linePaint)
                    }
                    if (k == null) continue

                    val cx = left + cellW / 2f
                    val cy = wkTop + 23f
                    val dn = k.substring(8).toIntOrNull() ?: 1

                    if (k == todayStr) {
                        fillPaint.color = todayBgColor
                        canvas.drawRect(left + 1f, wkTop + 1f, left + cellW - 1f, wkBottom - 1f, fillPaint)
                        fillPaint.color = todayCircleColor
                        canvas.drawCircle(cx, cy, 17f, fillPaint)
                        numPaint.color = Color.WHITE
                    } else {
                        numPaint.color = when (col) {
                            0 -> textSun
                            6 -> textSat
                            else -> textNormal
                        }
                    }
                    val fm = numPaint.fontMetrics
                    val textY = cy - (fm.ascent + fm.descent) / 2f
                    canvas.drawText(dn.toString(), cx, textY, numPaint)
                }

                if (wStart == null || wEnd == null) continue

                val rawSpans = mutableListOf<SpanPlacement>()
                for (x in rngList) {
                    if (x.end < wStart || x.due > wEnd) continue
                    var sCol = -1
                    var eCol = -1
                    for (col in 0 until 7) {
                        val d = wkDates[col] ?: continue
                        if (d >= x.due && d <= x.end) {
                            if (sCol < 0) sCol = col
                            eCol = col
                        }
                    }
                    if (sCol >= 0) {
                        rawSpans.add(
                            SpanPlacement(
                                item = x,
                                sCol = sCol,
                                eCol = eCol,
                                isStart = wkDates[sCol] == x.due,
                                isEnd = wkDates[eCol] == x.end
                            )
                        )
                    }
                }
                rawSpans.sortWith { a, b ->
                    val c0 = itemCmp.compare(a.item, b.item)
                    if (c0 != 0) return@sortWith c0
                    val c1 = a.sCol.compareTo(b.sCol)
                    if (c1 != 0) return@sortWith c1
                    val durCmp = (b.eCol - b.sCol).compareTo(a.eCol - a.sCol)
                    if (durCmp != 0) return@sortWith durCmp
                    a.item.due.compareTo(b.item.due)
                }

                val occ = Array(7) { HashSet<Int>() }
                val hiddenSpanCnt = IntArray(7)

                for (sp in rawSpans) {
                    var lane = 0
                    while (true) {
                        var free = true
                        for (c in sp.sCol..sp.eCol) {
                            if (occ[c].contains(lane)) {
                                free = false
                                break
                            }
                        }
                        if (free) break
                        lane++
                    }
                    for (c in sp.sCol..sp.eCol) occ[c].add(lane)
                    sp.lane = lane
                    if (lane < maxLanes) {
                        val pTop = wkTop + headerH + lane * (pillH + pillGap)
                        val pLeft = sp.sCol * cellW + (if (sp.isStart) 4f else 0f)
                        val pRight = (sp.eCol + 1) * cellW - (if (sp.isEnd) 4f else 0f)
                        val rLeft = if (sp.isStart) 10f else 2f
                        val rRight = if (sp.isEnd) 10f else 2f
                        drawPill(
                            canvas = canvas,
                            rect = RectF(pLeft, pTop, pRight, pTop + pillH),
                            rLeft = rLeft,
                            rRight = rRight,
                            item = sp.item,
                            fillPaint = fillPaint,
                            textPaint = pillPaint,
                            cardBg = cardBg
                        )
                    } else {
                        for (c in sp.sCol..sp.eCol) hiddenSpanCnt[c]++
                    }
                }

                for (col in 0 until 7) {
                    val k = wkDates[col] ?: continue
                    val list = evSingle[k] ?: emptyList()
                    var nextLane = 0
                    var shown = 0
                    for (item in list) {
                        while (nextLane < maxLanes && occ[col].contains(nextLane)) nextLane++
                        if (nextLane >= maxLanes) break
                        occ[col].add(nextLane)
                        val pTop = wkTop + headerH + nextLane * (pillH + pillGap)
                        val pLeft = col * cellW + 4f
                        val pRight = (col + 1) * cellW - 4f
                        drawPill(
                            canvas = canvas,
                            rect = RectF(pLeft, pTop, pRight, pTop + pillH),
                            rLeft = 10f,
                            rRight = 10f,
                            item = item,
                            fillPaint = fillPaint,
                            textPaint = pillPaint,
                            cardBg = cardBg
                        )
                        shown++
                    }
                    val overflow = (list.size - shown) + hiddenSpanCnt[col]
                    if (overflow > 0) {
                        val badgeW = (cellW - 16f).coerceAtLeast(36f)
                        val bLeft = col * cellW + (cellW - badgeW) / 2f
                        val bBottom = wkBottom - 5f
                        val bTop = bBottom - 22f
                        fillPaint.color = morePillBg
                        canvas.drawRoundRect(RectF(bLeft, bTop, bLeft + badgeW, bBottom), 8f, 8f, fillPaint)
                        val fm = morePaint.fontMetrics
                        val ty = (bTop + bBottom) / 2f - (fm.ascent + fm.descent) / 2f
                        canvas.drawText("+$overflow", col * cellW + cellW / 2f, ty, morePaint)
                    }
                }
            }
            return bmp
        }

        private fun drawPill(
            canvas: Canvas,
            rect: RectF,
            rLeft: Float,
            rRight: Float,
            item: TodoCalItem,
            fillPaint: Paint,
            textPaint: TextPaint,
            cardBg: Int
        ) {
            val baseColor = WidgetTheme.parseColorSafe(item.color, Color.parseColor("#3182F6"))
            val bgColor = if (item.done) {
                blendColor(baseColor, cardBg, 0.72f)
            } else {
                baseColor
            }
            fillPaint.color = bgColor
            val radii = floatArrayOf(
                rLeft, rLeft,
                rRight, rRight,
                rRight, rRight,
                rLeft, rLeft
            )
            val path = Path().apply {
                addRoundRect(rect, radii, Path.Direction.CW)
            }
            canvas.drawPath(path, fillPaint)

            val fg = if (item.done) {
                blendColor(WidgetTheme.fgContrast(bgColor), bgColor, 0.35f)
            } else {
                WidgetTheme.fgContrast(bgColor)
            }
            textPaint.color = fg
            textPaint.isStrikeThruText = item.done

            val padX = 7f
            val avail = (rect.width() - padX * 2f).coerceAtLeast(10f)
            val clipped = TextUtils.ellipsize(item.text, textPaint, avail, TextUtils.TruncateAt.END).toString()
            val fm = textPaint.fontMetrics
            val ty = rect.centerY() - (fm.ascent + fm.descent) / 2f
            canvas.drawText(clipped, rect.left + padX, ty, textPaint)
            textPaint.isStrikeThruText = false
        }

        private fun blendColor(fg: Int, bg: Int, bgRatio: Float): Int {
            val inv = 1f - bgRatio
            val r = (Color.red(fg) * inv + Color.red(bg) * bgRatio).toInt().coerceIn(0, 255)
            val g = (Color.green(fg) * inv + Color.green(bg) * bgRatio).toInt().coerceIn(0, 255)
            val b = (Color.blue(fg) * inv + Color.blue(bg) * bgRatio).toInt().coerceIn(0, 255)
            return Color.rgb(r, g, b)
        }

        private fun safeDaysBetween(start: String, end: String): Long {
            return try {
                ChronoUnit.DAYS.between(LocalDate.parse(start), LocalDate.parse(end))
            } catch (_: Exception) {
                0L
            }
        }
    }
}
