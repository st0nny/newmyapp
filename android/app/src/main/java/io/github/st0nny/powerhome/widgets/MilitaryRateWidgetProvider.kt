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
import android.text.TextPaint
import android.text.TextUtils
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

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        for (id in appWidgetIds) WidgetStylePrefs.delete(context, id)
    }

    companion object {
        fun updateAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, MilitaryRateWidgetProvider::class.java))
            for (id in ids) updateWidget(context, mgr, id)
        }

        fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
            try {
                val prefs = AppPrefs(context)
                val snap = prefs.getSnapshots()
                val style = WidgetStylePrefs.load(context, appWidgetId)
                val isDark = style.isDark
                val mil = LiveCalc.calcMilitary(snap.military)
                val sched = LiveCalc.calcMilitarySchedule(snap.military)

                val opts = mgr.getAppWidgetOptions(appWidgetId)
                val wDp = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 280).coerceAtLeast(160)
                val hDp = opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 130).coerceAtLeast(92)
                val density = context.resources.displayMetrics.density.coerceIn(1.5f, 3.0f)
                val rawW = (wDp * density).toInt().coerceIn(280, 960)
                val rawH = (hDp * density).toInt().coerceIn(160, 640)
                val scale = WidgetStylePrefs.scaleForMaxPixels(rawW, rawH)
                val bmpW = (rawW * scale).toInt().coerceAtLeast(160)
                val bmpH = (rawH * scale).toInt().coerceAtLeast(92)
                val effD = density * scale

                val bmp = renderBitmap(bmpW, bmpH, effD, isDark, style.alpha255, mil, sched)
                val btnBg = if (isDark) R.drawable.widget_btn_bg_dark else R.drawable.widget_btn_bg
                val views = RemoteViews(context.packageName, R.layout.widget_military).apply {
                    setImageViewBitmap(R.id.mil_widget_canvas, bmp)
                    setInt(R.id.mil_cfg_btn, "setBackgroundResource", btnBg)
                    setTextColor(R.id.mil_cfg_btn, style.secondaryTextColor)
                    setOnClickPendingIntent(
                        R.id.mil_widget_root,
                        WidgetUpdater.mainIntentPending(context, 1001, "military", "home")
                    )
                    setOnClickPendingIntent(
                        R.id.mil_top_tap,
                        WidgetUpdater.mainIntentPending(context, 1002, "military", "home")
                    )
                    setOnClickPendingIntent(
                        R.id.mil_bot_tap,
                        WidgetUpdater.mainIntentPending(context, 1003, "military", "sched")
                    )
                    setOnClickPendingIntent(
                        R.id.mil_cfg_btn,
                        WidgetUpdater.configIntentPending(context, appWidgetId)
                    )
                }
                mgr.updateAppWidget(appWidgetId, views)
            } catch (_: Exception) {
            }
        }

        private fun renderBitmap(
            w: Int,
            h: Int,
            d: Float,
            isDark: Boolean,
            bgAlpha: Int,
            mil: LiveCalc.LiveMil,
            sched: LiveCalc.LiveMilSched
        ): Bitmap {
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            val pad = 16f * d
            val radius = 20f * d
            val cfgReserve = 30f * d

            val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = if (isDark) Color.parseColor("#181A24") else Color.WHITE
                alpha = bgAlpha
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
            val dividerColor = if (isDark) Color.argb(28, 255, 255, 255) else Color.argb(18, 25, 31, 40)
            val trackColor = if (isDark) Color.argb(24, 255, 255, 255) else Color.parseColor("#E8ECF0")
            val greenMain = if (isDark) Color.parseColor("#22D38A") else Color.parseColor("#00B87C")
            val greenStart = Color.parseColor("#10B981")
            val blueAccent = if (isDark) Color.parseColor("#5C9EFF") else Color.parseColor("#3182F6")

            val midY = h * 0.46f
            val trackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = trackColor }

            // Top section: 복무율
            if (!mil.configured) {
                val emptyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = subColor
                    textSize = 13f * d
                }
                c.drawText("복무율", pad, pad + 16f * d, emptyPaint)
                val hintPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = txColor
                    textSize = 14f * d
                    typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                }
                c.drawText("앱에서 복무 기간을 설정하세요", pad, midY - 12f * d, hintPaint)
            } else {
                val badgeText = mil.rank.ifBlank { "군 복무" }
                val badgePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = Color.argb(36, 16, 185, 129)
                }
                val badgeTextPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = greenMain
                    textSize = 11.5f * d
                    typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                }
                val tw = badgeTextPaint.measureText(badgeText)
                val bPadH = 8.5f * d
                val bH = 21f * d
                val topY = pad - 1f * d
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
                c.drawText("복무율", pad + tw + bPadH * 2f + 7f * d, topY + bH * 0.7f, titlePaint)

                val pctStr = String.format(Locale.US, "%.2f%%", mil.pct)
                val pctPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = txColor
                    textSize = 20f * d
                    typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                    fontFeatureSettings = "tnum"
                    textAlign = Paint.Align.RIGHT
                }
                c.drawText(pctStr, w - pad - cfgReserve, topY + 19f * d, pctPaint)

                val barH = 8.5f * d
                val barTop = (midY - 12f * d - barH).coerceAtLeast(topY + bH + 8f * d)
                c.drawRoundRect(RectF(pad, barTop, w - pad, barTop + barH), barH / 2f, barH / 2f, trackPaint)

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
            }

            // Divider
            val divPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = dividerColor
                strokeWidth = 1f * d
            }
            c.drawLine(pad, midY, w - pad, midY, divPaint)

            // Bottom section: 일과
            val botTop = midY + 10f * d
            val botBottom = h - pad

            val schTagPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                textSize = 11f * d
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }
            val schTitlePaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = txColor
                textSize = 14.5f * d
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            }
            val schSubPaint = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
                color = subColor
                textSize = 11.5f * d
                fontFeatureSettings = "tnum"
            }

            if (!sched.hasSched) {
                schTitlePaint.color = subColor
                schTitlePaint.textSize = 13f * d
                c.drawText("오늘 일과", pad, botTop + 14f * d, schTagPaint.apply { color = blueAccent })
                c.drawText("앱 일과 탭에서 일정을 설정해 주세요", pad, botBottom - 6f * d, schTitlePaint)
                return bmp
            }

            val dayKind = if (sched.isHol) "휴일" else "평일"
            val chipPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.argb(32, Color.red(blueAccent), Color.green(blueAccent), Color.blue(blueAccent))
            }
            val chipText = "${sched.schedName} · $dayKind"
            val chipMaxW = (w - pad * 2f) * 0.56f
            val chipClipped = TextUtils.ellipsize(chipText, schTagPaint, chipMaxW - 14f * d, TextUtils.TruncateAt.END).toString()
            val chipW = schTagPaint.measureText(chipClipped) + 14f * d
            val chipH = 19f * d
            c.drawRoundRect(RectF(pad, botTop, pad + chipW, botTop + chipH), 7f * d, 7f * d, chipPaint)
            schTagPaint.color = blueAccent
            c.drawText(chipClipped, pad + 7f * d, botTop + chipH * 0.71f, schTagPaint)

            val rightStatus = if (sched.cur != null) {
                "${sched.cur.start}~${sched.cur.end} · ${sched.remMin}분 남음"
            } else if (sched.next != null) {
                "다음 ${sched.next.title} · ${sched.next.start}"
            } else {
                "오늘 일과 종료"
            }
            val rightAvail = (w - pad * 2f - chipW - 8f * d).coerceAtLeast(60f)
            val rightClipped = TextUtils.ellipsize(rightStatus, schSubPaint, rightAvail, TextUtils.TruncateAt.END).toString()
            schSubPaint.textAlign = Paint.Align.RIGHT
            c.drawText(rightClipped, w - pad, botTop + chipH * 0.72f, schSubPaint)

            val mainSlotText = sched.cur?.title ?: "진행 중 일과 없음"
            if (sched.cur == null) schTitlePaint.color = subColor
            val mainClipped = TextUtils.ellipsize(mainSlotText, schTitlePaint, w - pad * 2f, TextUtils.TruncateAt.END).toString()
            val schBarH = 7.5f * d
            val schBarTop = botBottom - schBarH
            val mainY = (schBarTop - 9f * d).coerceAtLeast(botTop + chipH + 17f * d)
            c.drawText(mainClipped, pad, mainY, schTitlePaint)

            c.drawRoundRect(RectF(pad, schBarTop, w - pad, schBarTop + schBarH), schBarH / 2f, schBarH / 2f, trackPaint)
            val slotColor = WidgetTheme.parseColorSafe(sched.cur?.color, blueAccent)
            val slotFrac = (sched.progPct / 100.0).toFloat().coerceIn(0f, 1f)
            if (sched.cur != null && slotFrac > 0f) {
                val sw = (w - pad * 2f) * slotFrac
                val sRect = RectF(pad, schBarTop, pad + maxOf(schBarH, sw), schBarTop + schBarH)
                val sPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = slotColor }
                c.drawRoundRect(sRect, schBarH / 2f, schBarH / 2f, sPaint)
            }

            return bmp
        }
    }
}
