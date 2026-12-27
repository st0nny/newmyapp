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
import android.graphics.RectF
import android.graphics.Typeface
import android.net.Uri
import android.os.Bundle
import android.widget.RemoteViews
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.MealSnapshot
import java.time.LocalDate
import java.time.LocalDateTime
import kotlin.math.roundToInt

class MealSingleWidgetProvider : AppWidgetProvider() {

    override fun onEnabled(context: Context) {
        super.onEnabled(context)
        MealWidgetHelper.scheduleNextBoundaryAlarm(context)
    }

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        appWidgetIds.forEach { updateWidget(context, appWidgetManager, it) }
        MealWidgetHelper.scheduleNextBoundaryAlarm(context)
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions)
        updateWidget(context, appWidgetManager, appWidgetId)
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        super.onDeleted(context, appWidgetIds)
        val prefs = AppPrefs(context)
        appWidgetIds.forEach {
            prefs.removeMealSingleOffset(it)
            WidgetStylePrefs.delete(context, it)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val action = intent.action ?: return
        if (action != ACTION_PREV && action != ACTION_NEXT) return

        val appWidgetId = intent.getIntExtra(
            AppWidgetManager.EXTRA_APPWIDGET_ID,
            AppWidgetManager.INVALID_APPWIDGET_ID
        )
        if (appWidgetId == AppWidgetManager.INVALID_APPWIDGET_ID) return

        val prefs = AppPrefs(context)
        val (baseDate, baseSlot) = MealWidgetHelper.defaultSingleSlot(LocalDateTime.now())
        val delta = if (action == ACTION_PREV) -1 else 1
        val nextOff = MealWidgetHelper.clampSingleOffset(
            baseDate,
            baseSlot,
            prefs.getMealSingleOffset(appWidgetId) + delta
        )
        prefs.setMealSingleOffset(appWidgetId, nextOff)
        updateWidget(context, AppWidgetManager.getInstance(context), appWidgetId)
    }

    companion object {
        const val ACTION_PREV = "io.github.st0nny.powerhome.ACTION_MEAL_SINGLE_PREV"
        const val ACTION_NEXT = "io.github.st0nny.powerhome.ACTION_MEAL_SINGLE_NEXT"

        fun updateAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, MealSingleWidgetProvider::class.java))
            if (ids.isEmpty()) return
            ids.forEach { updateWidget(context, mgr, it) }
            MealWidgetHelper.scheduleNextBoundaryAlarm(context)
        }

        private fun navPending(context: Context, action: String, appWidgetId: Int): PendingIntent {
            val intent = Intent(context, MealSingleWidgetProvider::class.java).apply {
                this.action = action
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
                data = Uri.parse("powerhome://meal_single/$action/$appWidgetId")
            }
            val code = (if (action == ACTION_PREV) 81000 else 82000) + appWidgetId
            return PendingIntent.getBroadcast(
                context,
                code,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
            val prefs = AppPrefs(context)
            val snap = prefs.getSnapshots()
            val style = WidgetStylePrefs.load(context, appWidgetId)
            val isDark = style.isDark

            val today = LocalDate.now()
            val (baseDate, baseSlot) = MealWidgetHelper.defaultSingleSlot(LocalDateTime.now())
            val rawOff = prefs.getMealSingleOffset(appWidgetId)
            val clampedOff = MealWidgetHelper.clampSingleOffset(baseDate, baseSlot, rawOff, today)
            if (clampedOff != rawOff) prefs.setMealSingleOffset(appWidgetId, clampedOff)
            val (targetDate, targetSlot) = MealWidgetHelper.resolveSingleSlot(baseDate, baseSlot, clampedOff, today)
            val dateStr = targetDate.toString()

            val options = mgr.getAppWidgetOptions(appWidgetId)
            val (wDp, hDp) = MealWidgetHelper.getWidgetSizeDp(context, options, 220, 68)
            val isNarrow = wDp < 105

            val views = RemoteViews(context.packageName, R.layout.widget_meal_single)
            WidgetStylePrefs.applyBackground(views, R.id.widget_bg, style)

            val titleStr = if (isNarrow) {
                "${targetDate.monthValue}.${targetDate.dayOfMonth}\n${targetSlot.label}"
            } else {
                "${targetDate.monthValue}.${targetDate.dayOfMonth} ${targetSlot.label}"
            }
            views.setTextViewText(R.id.meal_s_title, titleStr)
            views.setTextColor(R.id.meal_s_title, style.primaryTextColor)
            views.setTextColor(R.id.meal_s_prev, style.primaryTextColor)
            views.setTextColor(R.id.meal_s_next, style.primaryTextColor)
            views.setTextColor(R.id.meal_s_cfg, style.secondaryTextColor)
            views.setInt(R.id.meal_s_cfg, "setBackgroundResource", if (isDark) R.drawable.widget_btn_bg_dark else R.drawable.widget_btn_bg)
            views.setInt(R.id.meal_s_div, "setBackgroundColor", style.dividerColor)

            val minIdx = MealWidgetHelper.clampSingleOffset(baseDate, baseSlot, Int.MIN_VALUE / 2, today)
            val maxIdx = MealWidgetHelper.clampSingleOffset(baseDate, baseSlot, Int.MAX_VALUE / 2, today)
            views.setTextColor(R.id.meal_s_prev, if (clampedOff <= minIdx) style.dividerColor else style.primaryTextColor)
            views.setTextColor(R.id.meal_s_next, if (clampedOff >= maxIdx) style.dividerColor else style.primaryTextColor)

            val bodyHdp = (hDp - if (isNarrow) 44 else 38).coerceAtLeast(30)
            val bodyWdp = (wDp - 14).coerceAtLeast(48)
            val bmp = renderChipsBitmap(context, snap.meals, dateStr, targetSlot, style, bodyWdp, bodyHdp)
            views.setImageViewBitmap(R.id.meal_s_canvas, bmp)

            views.setOnClickPendingIntent(R.id.meal_s_prev, navPending(context, ACTION_PREV, appWidgetId))
            views.setOnClickPendingIntent(R.id.meal_s_next, navPending(context, ACTION_NEXT, appWidgetId))
            views.setOnClickPendingIntent(R.id.meal_s_cfg, WidgetUpdater.configIntentPending(context, appWidgetId))

            val openMealPi = WidgetUpdater.mainIntentPending(context, 83000 + appWidgetId, "military", "meal")
            views.setOnClickPendingIntent(R.id.meal_s_title, openMealPi)
            views.setOnClickPendingIntent(R.id.meal_s_canvas, openMealPi)

            mgr.updateAppWidget(appWidgetId, views)
        }

        private fun renderChipsBitmap(
            context: Context,
            meals: MealSnapshot,
            dateStr: String,
            slot: MealSlot,
            style: WidgetStyle,
            wDp: Int,
            hDp: Int
        ): Bitmap {
            val baseDensity = context.resources.displayMetrics.density
            val rawW = (wDp * baseDensity).roundToInt().coerceAtLeast(96)
            val rawH = (hDp * baseDensity).roundToInt().coerceAtLeast(48)
            val scale = WidgetStylePrefs.scaleForMaxPixels(rawW, rawH)
            val w = (rawW * scale).roundToInt().coerceAtLeast(64)
            val h = (rawH * scale).roundToInt().coerceAtLeast(36)
            val d = baseDensity * scale
            val isDark = style.isDark

            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bmp)
            val fmScale = style.fontMultiplier

            val vac = MealWidgetHelper.vacationOn(meals, dateStr)
            if (vac != null) {
                val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = style.secondaryTextColor
                    textSize = 11.5f * d * fmScale
                    typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                    textAlign = Paint.Align.CENTER
                }
                val lines = listOf("휴가") + MealWidgetHelper.wrapTextLines(vac.title, tp, w - 12f * d)
                val lh = tp.textSize * 1.35f
                val startY = (h - (lines.size - 1) * lh) / 2f + tp.textSize * 0.3f
                lines.forEachIndexed { idx, ln ->
                    canvas.drawText(ln, w / 2f, startY + idx * lh, tp)
                }
                return bmp
            }

            val day = meals.days[dateStr]
            val items = slot.itemsOf(day)
            if (items.isEmpty()) {
                val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = style.secondaryTextColor
                    textSize = 10.5f * d * fmScale
                    textAlign = Paint.Align.CENTER
                }
                canvas.drawText("식단 없음", w / 2f, h / 2f + tp.textSize * 0.3f, tp)
                return bmp
            }

            val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = style.primaryTextColor
                textSize = 10.6f * d * fmScale
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
                textAlign = Paint.Align.LEFT
            }
            val chipFill = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = if (isDark) Color.argb(38, 255, 255, 255) else Color.parseColor("#ECEFF3")
                this.style = Paint.Style.FILL
            }
            val chipBorder = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = style.dividerColor
                this.style = Paint.Style.STROKE
                strokeWidth = 0.8f * d
            }

            val padX = 1.5f * d
            val gapX = 3.5f * d
            val gapY = 3.2f * d
            val chipPadH = 5.5f * d
            val chipPadV = 2.6f * d
            val chipRadius = 6f * d
            val lineH = textPaint.textSize * 1.22f
            val fm = textPaint.fontMetrics
            val maxChipW = (w - padX * 2f).coerceAtLeast(36f * d)
            val maxInnerTextW = (maxChipW - chipPadH * 2f).coerceAtLeast(20f * d)

            var curX = padX
            var curY = 1f * d
            var rowH = 0f

            for (name in items) {
                val rank = MealWidgetHelper.matchHighlightRank(name, meals.highlights)
                val measPaint = if (rank > 0) Paint(textPaint).apply {
                    typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                } else textPaint

                val lines = MealWidgetHelper.wrapTextLines(name, measPaint, maxInnerTextW)
                val contentW = lines.maxOfOrNull { measPaint.measureText(it) } ?: 0f
                val chipW = (contentW + chipPadH * 2f).coerceAtMost(maxChipW)
                val chipH = chipPadV * 2f + lines.size * lineH - (lineH - (fm.descent - fm.ascent)) * 0.45f

                if (curX > padX && curX + chipW > w - padX) {
                    curX = padX
                    curY += rowH + gapY
                    rowH = 0f
                }
                if (curY + chipH > h - 1f * d) break

                val rect = RectF(curX, curY, curX + chipW, curY + chipH)
                canvas.drawRoundRect(rect, chipRadius, chipRadius, chipFill)
                canvas.drawRoundRect(rect, chipRadius, chipRadius, chipBorder)

                val firstBase = curY + chipPadV - fm.ascent
                MealWidgetHelper.drawHighlightedLines(
                    canvas = canvas,
                    lines = lines,
                    x = curX + chipPadH,
                    firstBaselineY = firstBase,
                    lineHeight = lineH,
                    paint = textPaint,
                    rank = rank,
                    isDark = isDark,
                    density = d
                )

                curX += chipW + gapX
                if (chipH > rowH) rowH = chipH
            }

            return bmp
        }
    }
}
