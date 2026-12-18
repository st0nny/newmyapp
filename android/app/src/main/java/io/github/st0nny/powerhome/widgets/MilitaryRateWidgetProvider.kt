package io.github.st0nny.powerhome.widgets

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.graphics.Color
import android.os.Bundle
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
                val mil = LiveCalc.calcMilitary(snap.military)
                val sched = LiveCalc.calcMilitarySchedule(snap.military)

                val pillBg = if (isDark) R.drawable.widget_pill_bg_dark else R.drawable.widget_pill_bg
                val btnBg = if (isDark) R.drawable.widget_btn_bg_dark else R.drawable.widget_btn_bg
                val greenMain = if (isDark) Color.parseColor("#22D38A") else Color.parseColor("#10B981")
                val blueMain = if (isDark) Color.parseColor("#5C9EFF") else Color.parseColor("#3182F6")

                val views = RemoteViews(context.packageName, R.layout.widget_military).apply {
                    WidgetStylePrefs.applyBackground(this, R.id.widget_bg, style)
                    setTextColor(R.id.mil_hd_title, style.primaryTextColor)
                    setTextColor(R.id.mil_cfg_btn, style.secondaryTextColor)
                    setInt(R.id.mil_cfg_btn, "setBackgroundResource", btnBg)
                    setInt(R.id.mil_top_tap, "setBackgroundResource", pillBg)
                    setInt(R.id.mil_bot_tap, "setBackgroundResource", pillBg)

                    // 왼쪽 셀: 복무율
                    setTextColor(R.id.mil_pct_val, greenMain)
                    setTextColor(R.id.mil_rank_tag, greenMain)
                    setTextColor(R.id.mil_rate_sub, style.secondaryTextColor)
                    if (mil.configured) {
                        setTextViewText(R.id.mil_pct_val, String.format(Locale.US, "%.2f%%", mil.pct))
                        setTextViewText(R.id.mil_rank_tag, mil.rank.ifBlank { "군 복무" })
                        setViewVisibility(R.id.mil_rank_tag, View.VISIBLE)
                        setProgressBar(R.id.mil_rate_bar, 10000, (mil.pct * 100.0).toInt().coerceIn(0, 10000), false)
                        setTextViewText(
                            R.id.mil_rate_sub,
                            if (mil.totalDays > 0) "복무 ${mil.doneDays}일 / ${mil.totalDays}일" else "군 복무"
                        )
                    } else {
                        setTextViewText(R.id.mil_pct_val, "미설정")
                        setViewVisibility(R.id.mil_rank_tag, View.GONE)
                        setProgressBar(R.id.mil_rate_bar, 10000, 0, false)
                        setTextViewText(R.id.mil_rate_sub, "입대·전역일 설정 ›")
                    }

                    // 오른쪽 셀: 일과
                    setTextColor(R.id.mil_sched_title, style.primaryTextColor)
                    setTextColor(R.id.mil_sched_tag, blueMain)
                    setTextColor(R.id.mil_sched_sub, style.secondaryTextColor)
                    if (!sched.hasSched) {
                        setTextViewText(R.id.mil_sched_title, "일과 미설정")
                        setViewVisibility(R.id.mil_sched_tag, View.GONE)
                        setProgressBar(R.id.mil_sched_bar, 1000, 0, false)
                        setTextViewText(R.id.mil_sched_sub, "일과 탭에서 설정")
                    } else {
                        setTextViewText(R.id.mil_sched_tag, if (sched.isHol) "휴일" else "평일")
                        setViewVisibility(R.id.mil_sched_tag, View.VISIBLE)
                        if (sched.cur != null) {
                            setTextViewText(R.id.mil_sched_title, sched.cur.title)
                            setProgressBar(R.id.mil_sched_bar, 1000, (sched.progPct * 10.0).toInt().coerceIn(0, 1000), false)
                            setTextViewText(R.id.mil_sched_sub, "${sched.cur.start}~${sched.cur.end} · ${sched.remMin}분 남음")
                        } else {
                            setTextViewText(R.id.mil_sched_title, "진행 중 일과 없음")
                            setProgressBar(R.id.mil_sched_bar, 1000, 0, false)
                            setTextViewText(
                                R.id.mil_sched_sub,
                                if (sched.next != null) "다음 ${sched.next.title} · ${sched.next.start}" else "오늘 일과 종료"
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
                    setOnClickPendingIntent(
                        R.id.mil_cfg_btn,
                        WidgetUpdater.configIntentPending(context, appWidgetId)
                    )
                }
                mgr.updateAppWidget(appWidgetId, views)
            } catch (_: Exception) {
            }
        }
    }
}
