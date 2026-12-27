package io.github.st0nny.powerhome.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Typeface
import android.net.Uri
import android.os.Bundle
import android.widget.RemoteViews
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.MealSnapshot
import java.time.LocalDate
import kotlin.math.roundToInt

class MealDayWidgetProvider : AppWidgetProvider() {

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
            prefs.removeMealDayOffset(it)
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
        val delta = if (action == ACTION_PREV) -1 else 1
        val nextOff = MealWidgetHelper.clampDayOffset(prefs.getMealDayOffset(appWidgetId) + delta)
        prefs.setMealDayOffset(appWidgetId, nextOff)
        updateWidget(context, AppWidgetManager.getInstance(context), appWidgetId)
    }

    companion object {
        const val ACTION_PREV = "io.github.st0nny.powerhome.ACTION_MEAL_DAY_PREV"
        const val ACTION_NEXT = "io.github.st0nny.powerhome.ACTION_MEAL_DAY_NEXT"

        fun updateAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, MealDayWidgetProvider::class.java))
            if (ids.isEmpty()) return
            ids.forEach { updateWidget(context, mgr, it) }
            MealWidgetHelper.scheduleNextBoundaryAlarm(context)
        }

        private fun navPending(context: Context, action: String, appWidgetId: Int): PendingIntent {
            val intent = Intent(context, MealDayWidgetProvider::class.java).apply {
                this.action = action
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
                data = Uri.parse("powerhome://meal_day/$action/$appWidgetId")
            }
            val code = (if (action == ACTION_PREV) 84000 else 85000) + appWidgetId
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
            val rawOff = prefs.getMealDayOffset(appWidgetId)
            val clampedOff = MealWidgetHelper.clampDayOffset(rawOff, today)
            if (clampedOff != rawOff) prefs.setMealDayOffset(appWidgetId, clampedOff)
            val targetDate = today.plusDays(clampedOff.toLong())
            val dateStr = targetDate.toString()

            val options = mgr.getAppWidgetOptions(appWidgetId)
            val (wDp, hDp) = MealWidgetHelper.getWidgetSizeDp(context, options, 150, 220)

            val views = RemoteViews(context.packageName, R.layout.widget_meal_day)
            WidgetStylePrefs.applyBackground(views, R.id.widget_bg, style)

            val dow = MealWidgetHelper.dowLabel(targetDate)
            val todaySuffix = if (clampedOff == 0) " · 오늘" else ""
            val titleText = "${targetDate.monthValue}.${targetDate.dayOfMonth} $dow$todaySuffix"
            views.setTextViewText(R.id.meal_d_title, titleText)
            views.setTextColor(R.id.meal_d_title, MealWidgetHelper.titleDateColor(snap, targetDate, isDark))
            views.setTextColor(R.id.meal_d_cfg, style.secondaryTextColor)
            views.setInt(R.id.meal_d_cfg, "setBackgroundResource", if (isDark) R.drawable.widget_btn_bg_dark else R.drawable.widget_btn_bg)
            views.setInt(R.id.meal_d_div, "setBackgroundColor", style.dividerColor)

            val minOff = MealWidgetHelper.clampDayOffset(Int.MIN_VALUE / 2, today)
            val maxOff = MealWidgetHelper.clampDayOffset(Int.MAX_VALUE / 2, today)
            views.setTextColor(R.id.meal_d_prev, if (clampedOff <= minOff) style.dividerColor else style.primaryTextColor)
            views.setTextColor(R.id.meal_d_next, if (clampedOff >= maxOff) style.dividerColor else style.primaryTextColor)

            val bodyWdp = (wDp - 14).coerceAtLeast(96)
            val bodyHdp = (hDp - 46).coerceAtLeast(90)
            val bmp = renderDayBitmap(context, snap.meals, dateStr, style, bodyWdp, bodyHdp)
            views.setImageViewBitmap(R.id.meal_d_canvas, bmp)

            views.setOnClickPendingIntent(R.id.meal_d_prev, navPending(context, ACTION_PREV, appWidgetId))
            views.setOnClickPendingIntent(R.id.meal_d_next, navPending(context, ACTION_NEXT, appWidgetId))
            views.setOnClickPendingIntent(R.id.meal_d_cfg, WidgetUpdater.configIntentPending(context, appWidgetId))

            val openMealPi = WidgetUpdater.mainIntentPending(context, 86000 + appWidgetId, "military", "meal")
            views.setOnClickPendingIntent(R.id.meal_d_title, openMealPi)
            views.setOnClickPendingIntent(R.id.meal_d_canvas, openMealPi)

            mgr.updateAppWidget(appWidgetId, views)
        }

        private fun renderDayBitmap(
            context: Context,
            meals: MealSnapshot,
            dateStr: String,
            style: WidgetStyle,
            wDp: Int,
            hDp: Int
        ): Bitmap {
            val baseDensity = context.resources.displayMetrics.density
            val rawW = (wDp * baseDensity).roundToInt().coerceAtLeast(160)
            val rawH = (hDp * baseDensity).roundToInt().coerceAtLeast(120)
            val scale = WidgetStylePrefs.scaleForMaxPixels(rawW, rawH)
            val w = (rawW * scale).roundToInt().coerceAtLeast(120)
            val h = (rawH * scale).roundToInt().coerceAtLeast(90)
            val d = baseDensity * scale
            val isDark = style.isDark
            val fmScale = style.fontMultiplier

            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bmp)

            val vac = MealWidgetHelper.vacationOn(meals, dateStr)
            if (vac != null) {
                val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = style.secondaryTextColor
                    textSize = 12f * d * fmScale
                    typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                    textAlign = Paint.Align.CENTER
                }
                val lines = MealWidgetHelper.wrapTextLines("휴가 · ${vac.title}", tp, w - 16f * d)
                val lh = tp.textSize * 1.35f
                val startY = (h - (lines.size - 1) * lh) / 2f + tp.textSize * 0.3f
                lines.forEachIndexed { idx, ln ->
                    canvas.drawText(ln, w / 2f, startY + idx * lh, tp)
                }
                return bmp
            }

            val day = meals.days[dateStr]
            val slots = if (style.showMealBrst) {
                listOf(MealSlot.BRST, MealSlot.LUNC, MealSlot.DINR)
            } else {
                listOf(MealSlot.LUNC, MealSlot.DINR)
            }
            val colCount = slots.size
            val colW = w.toFloat() / colCount.toFloat()

            val divPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = style.dividerColor
                strokeWidth = 1f * d
            }
            val headPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = style.secondaryTextColor
                textSize = 9.8f * d * fmScale
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                textAlign = Paint.Align.LEFT
            }
            val itemPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = style.primaryTextColor
                textSize = 10.2f * d * fmScale
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.NORMAL)
                textAlign = Paint.Align.LEFT
            }
            val emptyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = style.secondaryTextColor
                textSize = 9.6f * d * fmScale
                textAlign = Paint.Align.LEFT
            }

            val padH = 4.5f * d
            val headFm = headPaint.fontMetrics
            val headBaseY = 2f * d - headFm.ascent
            val headBottomY = headBaseY + headFm.descent + 4.5f * d
            val itemLineH = itemPaint.textSize * 1.28f
            val itemGap = 2.6f * d
            val itemFm = itemPaint.fontMetrics

            slots.forEachIndexed { colIdx, slot ->
                val colLeft = colIdx * colW
                if (colIdx > 0) {
                    canvas.drawLine(colLeft, 2f * d, colLeft, h - 2f * d, divPaint)
                }
                val textX = colLeft + padH
                val maxTextW = (colW - padH * 2f).coerceAtLeast(18f * d)
                canvas.drawText(slot.label, textX, headBaseY, headPaint)

                val list = slot.itemsOf(day)
                if (list.isEmpty()) {
                    canvas.drawText("—", textX, headBottomY - itemFm.ascent, emptyPaint)
                } else {
                    var curTop = headBottomY
                    for (name in list) {
                        val rank = MealWidgetHelper.matchHighlightRank(name, meals.highlights)
                        val measPaint = if (rank > 0) Paint(itemPaint).apply {
                            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                        } else itemPaint
                        val lines = MealWidgetHelper.wrapTextLines(name, measPaint, maxTextW)
                        val blockH = lines.size * itemLineH
                        if (curTop + itemPaint.textSize > h - 2f * d) break
                        val firstBase = curTop - itemFm.ascent
                        MealWidgetHelper.drawHighlightedLines(
                            canvas = canvas,
                            lines = lines,
                            x = textX,
                            firstBaselineY = firstBase,
                            lineHeight = itemLineH,
                            paint = itemPaint,
                            rank = rank,
                            isDark = isDark,
                            density = d
                        )
                        curTop += blockH + itemGap
                    }
                }
            }

            return bmp
        }
    }
}
