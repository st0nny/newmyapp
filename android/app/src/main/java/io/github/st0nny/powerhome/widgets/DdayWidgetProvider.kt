package io.github.st0nny.powerhome.widgets

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.os.Bundle
import android.text.TextPaint
import android.text.TextUtils
import android.widget.RemoteViews
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.DdayItem

class DdayWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) updateWidget(context, appWidgetManager, id)
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        updateWidget(context, appWidgetManager, appWidgetId)
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        val prefs = AppPrefs(context)
        for (id in appWidgetIds) prefs.removeWidgetDdayId(id)
    }

    companion object {
        fun updateAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, DdayWidgetProvider::class.java))
            for (id in ids) updateWidget(context, mgr, id)
        }

        fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
            val prefs = AppPrefs(context)
            val snap = prefs.getSnapshots()
            val style = WidgetStylePrefs.load(context, appWidgetId)
            val isDark = style.isDark
            val chosenId = prefs.getWidgetDdayId(appWidgetId)
            val item = snap.ddays.firstOrNull { it.id == chosenId }

            val opts = mgr.getAppWidgetOptions(appWidgetId)
            val wDp = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 160).coerceAtLeast(40)
            val hDp = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 140).coerceAtLeast(40)
            val density = context.resources.displayMetrics.density.coerceIn(1.5f, 3.0f)
            val bmpW = (wDp * density).toInt().coerceIn(120, 1000)
            val bmpH = (hDp * density).toInt().coerceIn(120, 1000)

            val bmp = renderBitmap(context, bmpW, bmpH, density, isDark, style.alpha255, item)
            val views = RemoteViews(context.packageName, R.layout.widget_dday).apply {
                setImageViewBitmap(R.id.dday_widget_canvas, bmp)
                if (item != null && item.bgType != "card") {
                    setInt(R.id.dday_widget_canvas, "setImageAlpha", style.alpha255)
                }
                setOnClickPendingIntent(
                    R.id.dday_widget_root,
                    WidgetUpdater.mainIntentPending(context, 5000 + appWidgetId, "dday", item?.id ?: "")
                )
            }
            mgr.updateAppWidget(appWidgetId, views)
        }

        private fun renderBitmap(
            context: Context,
            w: Int,
            h: Int,
            d: Float,
            isDark: Boolean,
            bgAlpha: Int,
            item: DdayItem?
        ): Bitmap {
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            val radius = 20f * d
            val cardRect = RectF(0f, 0f, w.toFloat(), h.toFloat())
            val clipPath = Path().apply { addRoundRect(cardRect, radius, radius, Path.Direction.CW) }

            c.save()
            c.clipPath(clipPath)

            if (item == null) {
                val bg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = if (isDark) Color.parseColor("#181A24") else Color.WHITE
                    alpha = bgAlpha
                }
                c.drawRect(cardRect, bg)
                val border = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    style = Paint.Style.STROKE
                    strokeWidth = 1.2f * d
                    color = if (isDark) Color.argb(32, 255, 255, 255) else Color.argb(24, 25, 31, 40)
                }
                c.drawRoundRect(RectF(0.6f * d, 0.6f * d, w - 0.6f * d, h - 0.6f * d), radius, radius, border)
                val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = if (isDark) Color.parseColor("#8B95A5") else Color.parseColor("#6B7684")
                    textSize = 11f * d
                    textAlign = Paint.Align.CENTER
                }
                c.drawText("디데이를 선택해 주세요", w / 2f, h / 2f + 4f * d, tp)
                c.restore()
                return bmp
            }

            val bgImg = if (item.bgType == "image" && item.bgImage.isNotBlank()) {
                DdayImageCache.getCachedBitmap(context, item.bgImage)
            } else null

            val isDarkBg = when {
                item.bgType == "solid" -> true
                item.bgType == "grad" -> true
                item.bgType == "image" && bgImg != null -> true
                else -> false
            }

            when {
                item.bgType == "image" && bgImg != null -> {
                    val scale = maxOf(w.toFloat() / bgImg.width, h.toFloat() / bgImg.height)
                    val dw = bgImg.width * scale
                    val dh = bgImg.height * scale
                    val left = (w - dw) / 2f
                    val top = (h - dh) / 2f
                    c.drawBitmap(bgImg, null, RectF(left, top, left + dw, top + dh), Paint(Paint.FILTER_BITMAP_FLAG))
                    val scrim = Paint().apply {
                        shader = LinearGradient(
                            0f, 0f, 0f, h.toFloat(),
                            Color.argb(120, 0, 0, 0),
                            Color.argb(150, 0, 0, 0),
                            Shader.TileMode.CLAMP
                        )
                    }
                    c.drawRect(cardRect, scrim)
                }
                item.bgType == "grad" -> {
                    val pair = WidgetTheme.parseCssLinearGrad(item.bgGrad)
                        ?: (Color.parseColor("#667EEA") to Color.parseColor("#764BA2"))
                    val gp = Paint().apply {
                        shader = LinearGradient(0f, 0f, w.toFloat(), h.toFloat(), pair.first, pair.second, Shader.TileMode.CLAMP)
                    }
                    c.drawRect(cardRect, gp)
                }
                item.bgType == "solid" -> {
                    val solidCol = WidgetTheme.parseColorSafe(item.bgColor, Color.parseColor("#1C1E24"))
                    c.drawColor(solidCol)
                }
                else -> {
                    c.drawColor(((if (isDark) Color.parseColor("#181A24") else Color.WHITE) and 0x00FFFFFF) or (bgAlpha shl 24))
                    val border = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        style = Paint.Style.STROKE
                        strokeWidth = 1f * d
                        color = if (isDark) Color.argb(32, 255, 255, 255) else Color.argb(24, 25, 31, 40)
                    }
                    c.drawRoundRect(RectF(0.5f * d, 0.5f * d, w - 0.5f * d, h - 0.5f * d), radius, radius, border)
                }
            }

            val defaultTx = if (isDarkBg) {
                if (item.bgType == "solid") WidgetTheme.fgContrast(
                    WidgetTheme.parseColorSafe(item.bgColor, Color.parseColor("#1C1E24"))
                ) else Color.WHITE
            } else {
                if (isDark) Color.parseColor("#F3F5F8") else Color.parseColor("#191F28")
            }
            val txColor = WidgetTheme.parseColorSafe(item.textColor, defaultTx)
            val accentColor = WidgetTheme.parseColorSafe(
                item.accentColor,
                if (isDarkBg) txColor else WidgetTheme.parseColorSafe(item.accentFallback, Color.parseColor("#EC4899"))
            )

            val sc = minOf(w / (150f * d), h / (130f * d)).coerceIn(0.4f, 1.15f)
            val pad = 16f * d * sc
            val tSp = (if (item.textSize > 0f) item.textSize else 14f) * d * sc
            val aSp = (if (item.accentSize > 0f) item.accentSize else 24f) * d * sc
            val dSp = maxOf(8f * d, tSp * 0.75f)
            val showDate = sc >= 0.7f

            val titlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = txColor
                textSize = tSp
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }
            val datePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(185, Color.red(txColor), Color.green(txColor), Color.blue(txColor))
                textSize = dSp
            }
            val bigPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = accentColor
                textSize = aSp
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                fontFeatureSettings = "tnum"
            }

            val emPrefix = if (item.emoji.isNotBlank()) "${item.emoji} " else ""
            val titleMaxW = (w - pad * 2f).coerceAtLeast(40f)
            val titleStr = TextUtils.ellipsize("$emPrefix${item.title}", titlePaint, titleMaxW, TextUtils.TruncateAt.END).toString()
            val dateStr = TextUtils.ellipsize(item.dateText, datePaint, titleMaxW, TextUtils.TruncateAt.END).toString()
            val liveLabel = LiveCalc.calcDdayLabel(item)

            if (item.align == "center") {
                titlePaint.textAlign = Paint.Align.CENTER
                datePaint.textAlign = Paint.Align.CENTER
                bigPaint.textAlign = Paint.Align.CENTER
                val cy = h / 2f
                c.drawText(titleStr, w / 2f, cy - 18f * d, titlePaint)
                if (showDate && dateStr.isNotBlank()) {
                    c.drawText(dateStr, w / 2f, cy - 2f * d, datePaint)
                }
                c.drawText(liveLabel, w / 2f, cy + aSp * 0.95f + 4f * d, bigPaint)
            } else {
                titlePaint.textAlign = Paint.Align.LEFT
                datePaint.textAlign = Paint.Align.LEFT
                bigPaint.textAlign = Paint.Align.LEFT
                if (item.align == "bl") {
                    val footY = h - pad
                    c.drawText(liveLabel, pad, footY, bigPaint)
                    val titleY = footY - aSp - 16f * d
                    c.drawText(titleStr, pad, titleY, titlePaint)
                    if (showDate && dateStr.isNotBlank()) {
                        c.drawText(dateStr, pad, titleY + dSp + 4f * d, datePaint)
                    }
                } else {
                    c.drawText(titleStr, pad, pad + tSp, titlePaint)
                    if (showDate && dateStr.isNotBlank()) {
                        c.drawText(dateStr, pad, pad + tSp + dSp + 4f * d, datePaint)
                    }
                    c.drawText(liveLabel, pad, h - pad, bigPaint)
                }
            }

            c.restore()
            return bmp
        }
    }
}
