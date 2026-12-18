package io.github.st0nny.powerhome.widgets

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.graphics.Color
import android.os.Bundle
import android.util.TypedValue
import android.view.View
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
                val snap = AppPrefs(context).getSnapshots()
                val style = WidgetStylePrefs.load(context, appWidgetId)
                val isDark = style.isDark
                val fs = style.fontMultiplier
                val mil = LiveCalc.calcMilitary(snap.military)
                val sched = LiveCalc.calcMilitarySchedule(snap.military)

                val pillBg = if (isDark) R.drawable.widget_pill_bg_dark else R.drawable.widget_pill_bg
                val greenMain = if (isDark) Color.parseColor("#22D38A") else Color.parseColor("#10B981")
                val blueMain = if (isDark) Color.parseColor("#5C9EFF") else Color.parseColor("#3182F6")

                val views = RemoteViews(context.packageName, R.layout.widget_military).apply {
                    WidgetStylePrefs.applyBackground(this, R.id.widget_bg, style)
                    setInt(R.id.mil_top_tap, "setBackgroundResource", pillBg)
                    setInt(R.id.mil_bot_tap, "setBackgroundResource", pillBg)

                    // 왼쪽 칸: 복무율 & 전역 디데이
                    setTextColor(R.id.mil_pct_val, greenMain)
                    setTextColor(R.id.mil_rank_tag, greenMain)
                    setTextColor(R.id.mil_rate_sub, style.secondaryTextColor)
                    setTextViewTextSize(R.id.mil_pct_val, TypedValue.COMPLEX_UNIT_SP, 16f * fs)
                    setTextViewTextSize(R.id.mil_rank_tag, TypedValue.COMPLEX_UNIT_SP, 9.5f * fs)
                    setTextViewTextSize(R.id.mil_rate_sub, TypedValue.COMPLEX_UNIT_SP, 11f * fs)

                    if (mil.configured) {
                        setTextViewText(R.id.mil_pct_val, String.format(Locale.US, "%.2f%%", mil.pct))
                        setTextViewText(R.id.mil_rank_tag, mil.rank.ifBlank { "군 복무" })
                        setViewVisibility(R.id.mil_rank_tag, View.VISIBLE)
                        setProgressBar(R.id.mil_rate_bar, 10000, (mil.pct * 100.0).toInt().coerceIn(0, 10000), false)
                        val ddayStr = when {
                            mil.leftDays == 0 -> "전역 D-Day"
                            mil.leftDays > 0 -> "전역 D-${mil.leftDays}"
                            else -> "전역 D+${-mil.leftDays}"
                        }
                        setTextViewText(R.id.mil_rate_sub, ddayStr)
                    } else {
                        setTextViewText(R.id.mil_pct_val, "미설정")
                        setViewVisibility(R.id.mil_rank_tag, View.GONE)
                        setProgressBar(R.id.mil_rate_bar, 10000, 0, false)
                        setTextViewText(R.id.mil_rate_sub, "입대·전역일 설정 ›")
                    }

                    // 오른쪽 칸: 일과
                    setTextColor(R.id.mil_sched_type_tag, style.secondaryTextColor)
                    setTextColor(R.id.mil_sched_tag, blueMain)
                    setTextColor(R.id.mil_sched_title, style.primaryTextColor)
                    setTextColor(R.id.mil_sched_sub, style.secondaryTextColor)
                    setTextViewTextSize(R.id.mil_sched_type_tag, TypedValue.COMPLEX_UNIT_SP, 9.5f * fs)
                    setTextViewTextSize(R.id.mil_sched_tag, TypedValue.COMPLEX_UNIT_SP, 9.5f * fs)
                    setTextViewTextSize(R.id.mil_sched_title, TypedValue.COMPLEX_UNIT_SP, 13f * fs)
                    setTextViewTextSize(R.id.mil_sched_sub, TypedValue.COMPLEX_UNIT_SP, 10.5f * fs)

                    if (!sched.hasSched) {
                        setViewVisibility(R.id.mil_sched_type_tag, View.GONE)
                        setViewVisibility(R.id.mil_sched_tag, View.GONE)
                        setTextViewText(R.id.mil_sched_title, "일과 미설정")
                        setProgressBar(R.id.mil_sched_bar, 1000, 0, false)
                        setTextViewText(R.id.mil_sched_sub, "일과 탭에서 설정")
                    } else {
                        setTextViewText(R.id.mil_sched_type_tag, sched.schedName.ifBlank { "기본 일과" })
                        setViewVisibility(R.id.mil_sched_type_tag, View.VISIBLE)
                        setTextViewText(R.id.mil_sched_tag, if (sched.isHol) "휴일" else "평일")
                        setViewVisibility(R.id.mil_sched_tag, View.VISIBLE)
                        if (sched.cur != null) {
                            setTextViewText(R.id.mil_sched_title, sched.cur.title)
                            setProgressBar(R.id.mil_sched_bar, 1000, (sched.progPct * 10.0).toInt().coerceIn(0, 1000), false)
                            setTextViewText(R.id.mil_sched_sub, "${sched.cur.start} ~ ${sched.cur.end}")
                        } else {
                            setTextViewText(R.id.mil_sched_title, "진행 중 일과 없음")
                            setProgressBar(R.id.mil_sched_bar, 1000, 0, false)
                            setTextViewText(
                                R.id.mil_sched_sub,
                                if (sched.next != null) "다음 ${sched.next.start} ~ ${sched.next.end}" else "오늘 일과 종료"
                            )
                        }
                    }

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
                }
                mgr.updateAppWidget(appWidgetId, views)
            } catch (_: Exception) {
            }
        }
    }
}
