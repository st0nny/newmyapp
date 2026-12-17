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
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.Typeface
import android.os.Bundle
import android.widget.RemoteViews
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import java.util.Locale

class MilitaryRateWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) {
            updateWidget(context, appWidgetManager, id)
        }
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle
    ) {
        updateWidget(context, appWidgetManager, appWidgetId)
    }

    companion object {
        fun updateAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, MilitaryRateWidgetProvider::class.java))
            for (id in ids) updateWidget(context, mgr, id)
        }

        fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
            val prefs = AppPrefs(context)
            val snap = prefs.getSnapshots()
            val isDark = WidgetTheme.isDark(context, snap.theme)
            val mil = LiveCalc.calcMilitary(snap.military)

            val opts = mgr.getAppWidgetOptions(appWidgetId)
            val wDp = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 260).coerceAtLeast(140)
            val hDp = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 84).coerceAtLeast(64)
            val density = context.resources.displayMetrics.density.coerceIn(1.5f, 3.0f)
            val bmpW = (wDp * density).toInt().coerceIn(320, 1200)
            val bmpH = (hDp * density).toInt().coerceIn(150, 600)

            val bmp = renderBitmap(bmpW, bmpH, density, isDark, mil)
            val views = RemoteViews(context.packageName, R.layout.widget_military).apply {
                setImageViewBitmap(R.id.mil_widget_canvas, bmp)
                setOnClickPendingIntent(
                    R.id.mil_widget_root,
                    WidgetUpdater.mainIntentPending(context, 1001, "military")
                )
            }
            mgr.updateAppWidget(appWidgetId, views)
        }

        private fun renderBitmap(
            w: Int,
            h: Int,
            d: Float,
            isDark: Boolean,
            mil: LiveCalc.LiveMil
        ): Bitmap {
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            val pad = 16f * d
            val radius = 20f * d

            val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = if (isDark) Color.parseColor("#181A24") else Color.WHITE
            }
            val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                style = Paint.Style.STROKE
                strokeWidth = 1f * d
                color = if (isDark) Color.argb(32, 255, 255, 255) else Color.argb(20, 25, 31, 40)
            }
            val rect = RectF(0.5f * d, 0.5f * d, w - 0.5f * d, h - 0.5f * d)
            c.drawRoundRect(rect, radius, radius, bgPaint)
            c.drawRoundRect(rect, radius, radius, borderPaint)

            val txColor = if (isDark) Color.parseColor("#F3F5F8") else Color.parseColor("#191F28")
            val subColor = if (isDark) Color.parseColor("#8B95A5") else Color.parseColor("#6B7684")
            val greenMain = if (isDark) Color.parseColor("#22D38A") else Color.parseColor("#00B87C")
            val greenStart = Color.parseColor("#10B981")

            if (!mil.configured) {
                val emptyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = subColor
                    textSize = 13f * d
                    textAlign = Paint.Align.CENTER
                }
                c.drawText("앱에서 복무 기간을 설정하세요", w / 2f, h / 2f + 4f * d, emptyPaint)
                return bmp
            }

            val badgeText = mil.rank.ifBlank { "군 복무" }
            val badgePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(36, 16, 185, 129)
            }
            val badgeTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = greenMain
                textSize = 12f * d
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }
            val tw = badgeTextPaint.measureText(badgeText)
            val bPadH = 9f * d
            val bH = 22f * d
            val topY = pad
            c.drawRoundRect(
                RectF(pad, topY, pad + tw + bPadH * 2f, topY + bH),
                8f * d,
                8f * d,
                badgePaint
            )
            c.drawText(badgeText, pad + bPadH, topY + bH * 0.7f, badgeTextPaint)

            val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = subColor
                textSize = 12f * d
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }
            c.drawText("복무율", pad + tw + bPadH * 2f + 8f * d, topY + bH * 0.7f, titlePaint)

            val pctStr = String.format(Locale.US, "%.2f%%", mil.pct)
            val pctPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = txColor
                textSize = 23f * d
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                fontFeatureSettings = "tnum"
                textAlign = Paint.Align.RIGHT
            }
            c.drawText(pctStr, w - pad, topY + 21f * d, pctPaint)

            val barH = 10f * d
            val barTop = (h - pad - barH).coerceAtLeast(topY + bH + 10f * d)
            val trackRect = RectF(pad, barTop, w - pad, barTop + barH)
            val trackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = if (isDark) Color.argb(24, 255, 255, 255) else Color.parseColor("#E8ECF0")
            }
            c.drawRoundRect(trackRect, barH / 2f, barH / 2f, trackPaint)

            val frac = (mil.pct / 100.0).toFloat().coerceIn(0f, 1f)
            if (frac > 0f) {
                val fillW = (w - pad * 2f) * frac
                val fillRect = RectF(pad, barTop, pad + maxOf(barH, fillW), barTop + barH)
                val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    shader = LinearGradient(
                        fillRect.left,
                        barTop,
                        fillRect.right,
                        barTop,
                        greenStart,
                        greenMain,
                        Shader.TileMode.CLAMP
                    )
                }
                c.drawRoundRect(fillRect, barH / 2f, barH / 2f, fillPaint)
            }

            return bmp
        }
    }
}
