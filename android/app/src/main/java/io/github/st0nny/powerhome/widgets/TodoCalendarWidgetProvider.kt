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
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.os.Bundle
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
import kotlin.math.cos
import kotlin.math.sin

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

        private const val PAD = 8f
        private const val HEADER = 36f
        private const val WEEKDAY = 18f
        private const val BOTTOM = 6f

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
            val ym = try { YearMonth.of(y, m) } catch (_: Exception) { YearMonth.now() }
            val firstSun0 = ym.atDay(1).dayOfWeek.value % 7
            val dim = ym.lengthOfMonth()
            val numWeeks = ceil((firstSun0 + dim) / 7.0).toInt().coerceIn(4, 6)
            val ymPayload = String.format(Locale.US, "%04d-%02d", ym.year, ym.monthValue)
            val density = context.resources.displayMetrics.density.coerceIn(1.5f, 3.0f)

            for (id in ids) {
                try {
                    val style = WidgetStylePrefs.load(context, id)
                    val opts = mgr.getAppWidgetOptions(id)
                    val wDp = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 280).coerceAtLeast(180)
                    val hDp = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 280).coerceAtLeast(180)
                    val rawW = (wDp * density).toInt().coerceIn(240, 1200)
                    val rawH = (hDp * density).toInt().coerceIn(240, 1200)
                    val scale = WidgetStylePrefs.scaleForMaxPixels(rawW, rawH)
                    val bw = (rawW * scale).toInt().coerceAtLeast(180)
                    val bh = (rawH * scale).toInt().coerceAtLeast(180)
                    val effD = density * scale

                    val bmp = renderWidget(bw, bh, effD, style, ym, firstSun0, dim, numWeeks, snap.todo.calendarItems)
                    val views = RemoteViews(context.packageName, R.layout.widget_todo_cal)
                    views.setImageViewBitmap(R.id.cal_canvas, bmp)

                    views.setOnClickPendingIntent(R.id.cal_month_title, WidgetUpdater.mainIntentPending(context, 3001, "todo_calendar", ymPayload))
                    views.setOnClickPendingIntent(R.id.cal_btn_prev, actionPending(context, 3002, ACTION_CAL_PREV))
                    views.setOnClickPendingIntent(R.id.cal_btn_next, actionPending(context, 3003, ACTION_CAL_NEXT))
                    views.setOnClickPendingIntent(R.id.cal_btn_today, actionPending(context, 3004, ACTION_CAL_TODAY))
                    views.setOnClickPendingIntent(
                        R.id.cal_btn_add,
                        WidgetUpdater.mainIntentPending(context, 3005, "todo_new", LocalDate.now().toString())
                    )
                    views.setOnClickPendingIntent(
                        R.id.cal_btn_cfg,
                        WidgetUpdater.configIntentPending(context, id)
                    )

                    for (wk in 0 until 6) {
                        views.setViewVisibility(WEEK_ROW_IDS[wk], if (wk < numWeeks) View.VISIBLE else View.GONE)
                    }
                    for (idx in 0 until 42) {
                        val dn = idx - firstSun0 + 1
                        if (idx < numWeeks * 7 && dn in 1..dim) {
                            views.setOnClickPendingIntent(
                                CELL_IDS[idx],
                                WidgetUpdater.mainIntentPending(context, 3100 + idx, "todo_day", ym.atDay(dn).toString())
                            )
                        }
                    }
                    mgr.updateAppWidget(id, views)
                } catch (_: Exception) {
                }
            }
        }

        private fun actionPending(context: Context, reqCode: Int, act: String): PendingIntent {
            val intent = Intent(context, TodoCalendarWidgetProvider::class.java).apply { action = act }
            return PendingIntent.getBroadcast(
                context, reqCode, intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        private data class SpanPlacement(
            val item: TodoCalItem, val sCol: Int, val eCol: Int,
            val isStart: Boolean, val isEnd: Boolean, var lane: Int = 0
        )

        private fun baseline(p: Paint, cy: Float): Float {
            val fm = p.fontMetrics
            return cy - (fm.ascent + fm.descent) / 2f
        }

        private fun renderWidget(
            w: Int, h: Int, d: Float, ws: WidgetStyle,
            ym: YearMonth, firstSun0: Int, dim: Int, numWeeks: Int, allItems: List<TodoCalItem>
        ): Bitmap {
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            val dark = ws.isDark
            val tx = ws.primaryTextColor
            val sub = ws.secondaryTextColor
            val ac = Color.parseColor(if (dark) "#5C9EFF" else "#3182F6")
            val red = Color.parseColor(if (dark) "#FF5C6C" else "#F04452")
            val gy = if (dark) Color.argb(26, 255, 255, 255) else Color.parseColor("#E8ECF0")
            val fill = Paint(Paint.ANTI_ALIAS_FLAG)

            fill.color = ws.backgroundColorInt
            c.drawRoundRect(RectF(0f, 0f, w.toFloat(), h.toFloat()), 20f * d, 20f * d, fill)

            val pad = PAD * d
            val cy = pad + HEADER * d / 2f
            val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE; strokeCap = Paint.Cap.ROUND; strokeJoin = Paint.Join.ROUND
                strokeWidth = 2.1f * d; color = tx
            }
            fun chevron(cx: Float, dir: Int) {
                val tip = cx + dir * 2.8f * d
                val back = cx - dir * 2.8f * d
                val path = Path().apply {
                    moveTo(back, cy - 5.5f * d); lineTo(tip, cy); lineTo(back, cy + 5.5f * d)
                }
                c.drawPath(path, stroke)
            }
            // 헤더 왼쪽: ‹(28dp) [2026년 12월](100dp) ›(28dp)
            chevron(pad + 14f * d, -1)
            val titlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = tx; textSize = 15f * d; typeface = Typeface.DEFAULT_BOLD; textAlign = Paint.Align.CENTER
            }
            c.drawText("${ym.year}년 ${ym.monthValue}월", pad + 28f * d + 50f * d, baseline(titlePaint, cy), titlePaint)
            chevron(pad + 28f * d + 100f * d + 14f * d, 1)

            // 헤더 오른쪽: [오늘](46dp) ⚙(28dp) +(28dp)
            val right = w - pad
            val todayRight = right - 56f * d
            fill.color = ws.subtleSurfaceColor
            c.drawRoundRect(RectF(todayRight - 44f * d, cy - 11.5f * d, todayRight - 2f * d, cy + 11.5f * d), 11.5f * d, 11.5f * d, fill)
            val todayPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = ac; textSize = 12f * d; typeface = Typeface.DEFAULT_BOLD; textAlign = Paint.Align.CENTER
            }
            c.drawText("오늘", todayRight - 23f * d, baseline(todayPaint, cy), todayPaint)

            val gcx = right - 28f * d - 14f * d
            val gs = Paint(stroke).apply { strokeWidth = 1.8f * d; color = sub }
            c.drawCircle(gcx, cy, 3f * d, gs)
            for (k in 0 until 8) {
                val a = Math.toRadians(k * 45.0)
                c.drawLine(
                    gcx + (5.2f * d * cos(a)).toFloat(), cy + (5.2f * d * sin(a)).toFloat(),
                    gcx + (7.5f * d * cos(a)).toFloat(), cy + (7.5f * d * sin(a)).toFloat(), gs
                )
            }
            val pcx = right - 14f * d
            c.drawLine(pcx - 6f * d, cy, pcx + 6f * d, cy, stroke)
            c.drawLine(pcx, cy - 6f * d, pcx, cy + 6f * d, stroke)

            // ── 요일 행
            val gridLeft = pad
            val gridTop = pad + (HEADER + WEEKDAY) * d
            val gridBottom = h - BOTTOM * d
            val cellW = (w - pad * 2f) / 7f
            val wkH = (gridBottom - gridTop) / numWeeks
            val dwPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = 11f * d; typeface = Typeface.DEFAULT_BOLD; textAlign = Paint.Align.CENTER
            }
            val dwY = pad + HEADER * d + WEEKDAY * d / 2f
            "일월화수목금토".forEachIndexed { i, ch ->
                dwPaint.color = when (i) { 0 -> red; 6 -> ac; else -> sub }
                c.drawText(ch.toString(), gridLeft + cellW * (i + 0.5f), baseline(dwPaint, dwY), dwPaint)
            }

            // ── 달력 본문
            val todayStr = LocalDate.now().toString()
            val evSingle = mutableMapOf<String, MutableList<TodoCalItem>>()
            val rngList = mutableListOf<TodoCalItem>()
            for (x in allItems) {
                if (x.due.isBlank()) continue
                if (x.end.isNotBlank() && x.end > x.due) rngList.add(x)
                else evSingle.getOrPut(x.due) { mutableListOf() }.add(x)
            }
            val statusRank = { x: TodoCalItem -> if (x.done) 2 else if (x.status == "doing") 1 else 0 }
            val itemCmp = Comparator<TodoCalItem> { a, b ->
                val sr = statusRank(a) - statusRank(b)
                if (sr != 0) return@Comparator sr
                if (a.order != b.order) return@Comparator a.order - b.order
                val tc = a.time.compareTo(b.time)
                if (tc != 0) return@Comparator tc
                a.text.compareTo(b.text)
            }
            evSingle.values.forEach { it.sortWith(itemCmp) }
            rngList.sortWith { a, b ->
                val c0 = itemCmp.compare(a, b)
                if (c0 != 0) c0 else {
                    val dc = a.due.compareTo(b.due)
                    if (dc != 0) dc else safeDays(b.due, b.end).compareTo(safeDays(a.due, a.end))
                }
            }

            val numPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = 12.5f * d; typeface = Typeface.DEFAULT_BOLD; textAlign = Paint.Align.CENTER
            }
            val pillPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = 9.4f * d; typeface = Typeface.DEFAULT_BOLD
            }
            val morePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = 9f * d; typeface = Typeface.DEFAULT_BOLD; color = sub; textAlign = Paint.Align.CENTER
            }
            val numH = 23f * d
            val pillH = 13.5f * d
            val gap = 2f * d
            val maxLanes = (((wkH - numH - 9f * d) / (pillH + gap)).toInt()).coerceIn(0, 5)

            for (wk in 0 until numWeeks) {
                val wkTop = gridTop + wk * wkH
                val wkBottom = wkTop + wkH
                val wkDates = Array<String?>(7) { col ->
                    val dn = wk * 7 + col - firstSun0 + 1
                    if (dn in 1..dim) ym.atDay(dn).toString() else null
                }
                val valid = wkDates.filterNotNull()
                val wStart = valid.firstOrNull()
                val wEnd = valid.lastOrNull()

                for (col in 0 until 7) {
                    val k = wkDates[col] ?: continue
                    val left = gridLeft + col * cellW
                    val cx = left + cellW / 2f
                    val ncy = wkTop + 11.5f * d
                    if (k == todayStr) {
                        fill.color = Color.argb(34, Color.red(ac), Color.green(ac), Color.blue(ac))
                        c.drawRoundRect(RectF(left + 1f * d, wkTop + 1f * d, left + cellW - 1f * d, wkBottom - 1f * d), 8f * d, 8f * d, fill)
                        fill.color = ac
                        c.drawCircle(cx, ncy, 9.5f * d, fill)
                        numPaint.color = Color.WHITE
                    } else {
                        numPaint.color = when (col) { 0 -> red; 6 -> ac; else -> tx }
                    }
                    c.drawText(k.substring(8).toInt().toString(), cx, baseline(numPaint, ncy), numPaint)
                }
                if (wStart == null || wEnd == null || maxLanes == 0) continue

                val spans = mutableListOf<SpanPlacement>()
                for (x in rngList) {
                    if (x.end < wStart || x.due > wEnd) continue
                    var sCol = -1; var eCol = -1
                    for (col in 0 until 7) {
                        val dd = wkDates[col] ?: continue
                        if (dd >= x.due && dd <= x.end) { if (sCol < 0) sCol = col; eCol = col }
                    }
                    if (sCol >= 0) spans.add(SpanPlacement(x, sCol, eCol, wkDates[sCol] == x.due, wkDates[eCol] == x.end))
                }
                spans.sortWith { a, b ->
                    val c0 = itemCmp.compare(a.item, b.item)
                    if (c0 != 0) c0 else {
                        val c1 = a.sCol.compareTo(b.sCol)
                        if (c1 != 0) c1 else (b.eCol - b.sCol).compareTo(a.eCol - a.sCol)
                    }
                }

                val occ = Array(7) { HashSet<Int>() }
                val hidden = IntArray(7)
                for (sp in spans) {
                    var lane = 0
                    while ((sp.sCol..sp.eCol).any { occ[it].contains(lane) }) lane++
                    for (cc in sp.sCol..sp.eCol) occ[cc].add(lane)
                    if (lane < maxLanes) {
                        val top = wkTop + numH + lane * (pillH + gap)
                        val l = gridLeft + sp.sCol * cellW + 2f * d
                        val r = gridLeft + (sp.eCol + 1) * cellW - 2f * d
                        drawPill(c, RectF(l, top, r, top + pillH), if (sp.isStart) 3.5f * d else 0f, if (sp.isEnd) 3.5f * d else 0f, sp.item, fill, pillPaint, gy, tx, dark, d)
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
                        while (lane < maxLanes && occ[col].contains(lane)) lane++
                        if (lane >= maxLanes) break
                        occ[col].add(lane)
                        val top = wkTop + numH + lane * (pillH + gap)
                        val l = gridLeft + col * cellW + 2f * d
                        val r = gridLeft + (col + 1) * cellW - 2f * d
                        drawPill(c, RectF(l, top, r, top + pillH), 3.5f * d, 3.5f * d, item, fill, pillPaint, gy, tx, dark, d)
                        shown++
                    }
                    val overflow = (list.size - shown) + hidden[col]
                    if (overflow > 0) {
                        c.drawText("+$overflow", gridLeft + col * cellW + cellW / 2f, wkBottom - 2.5f * d, morePaint)
                    }
                }
            }
            return bmp
        }

        private fun drawPill(
            c: Canvas, rect: RectF, rLeft: Float, rRight: Float, item: TodoCalItem,
            fill: Paint, textPaint: TextPaint, gy: Int, tx: Int, dark: Boolean, d: Float
        ) {
            val base = WidgetTheme.parseColorSafe(item.color, Color.parseColor("#3182F6"))
            // 웹과 동일: 미완료=회색, 진행중=그라데이션, 완료=태그색 + 취소선
            val textColor: Int
            if (item.done) {
                fill.shader = null; fill.color = base; textColor = WidgetTheme.fgContrast(base)
            } else if (item.status == "doing") {
                fill.shader = LinearGradient(rect.left, 0f, rect.right, 0f, gy, blend(base, gy, 0.22f), Shader.TileMode.CLAMP)
                textColor = tx
            } else {
                fill.shader = null; fill.color = gy; textColor = tx
            }
            val path = Path().apply {
                addRoundRect(rect, floatArrayOf(rLeft, rLeft, rRight, rRight, rRight, rRight, rLeft, rLeft), Path.Direction.CW)
            }
            c.drawPath(path, fill)
            fill.shader = null

            textPaint.color = textColor
            textPaint.isStrikeThruText = item.done
            val padX = 3.2f * d
            val clipped = TextUtils.ellipsize(item.text, textPaint, (rect.width() - padX * 2f).coerceAtLeast(8f), TextUtils.TruncateAt.END).toString()
            c.drawText(clipped, rect.left + padX, baseline(textPaint, rect.centerY()), textPaint)
            textPaint.isStrikeThruText = false
        }

        private fun blend(fg: Int, bg: Int, bgRatio: Float): Int {
            val inv = 1f - bgRatio
            return Color.rgb(
                (Color.red(fg) * inv + Color.red(bg) * bgRatio).toInt().coerceIn(0, 255),
                (Color.green(fg) * inv + Color.green(bg) * bgRatio).toInt().coerceIn(0, 255),
                (Color.blue(fg) * inv + Color.blue(bg) * bgRatio).toInt().coerceIn(0, 255)
            )
        }

        private fun safeDays(start: String, end: String): Long =
            try { ChronoUnit.DAYS.between(LocalDate.parse(start), LocalDate.parse(end)) } catch (_: Exception) { 0L }
    }
}
