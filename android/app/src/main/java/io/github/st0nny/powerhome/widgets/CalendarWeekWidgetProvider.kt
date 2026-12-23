package io.github.st0nny.powerhome.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.util.TypedValue
import android.widget.RemoteViews
import io.github.st0nny.powerhome.MainActivity
import io.github.st0nny.powerhome.R
import java.time.LocalDate
import java.time.YearMonth
import java.util.Locale

class CalendarWeekWidgetProvider : AppWidgetProvider() {

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_CAL_WEEK_OPEN) {
            val date = intent.getStringExtra(EXTRA_CAL_DATE) ?: LocalDate.now().toString()
            val openIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra(MainActivity.EXTRA_DEEP_ACTION, "cal_day")
                putExtra(MainActivity.EXTRA_DEEP_PAYLOAD, date)
            }
            context.startActivity(openIntent)
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        appWidgetManager.notifyAppWidgetViewDataChanged(appWidgetIds, R.id.cal_week_lv)
        for (id in appWidgetIds) {
            updateWidget(context, appWidgetManager, id)
        }
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        for (id in appWidgetIds) WidgetStylePrefs.delete(context, id)
    }

    companion object {
        const val ACTION_CAL_WEEK_OPEN = "io.github.st0nny.powerhome.ACTION_CAL_WEEK_OPEN"
        const val EXTRA_CAL_DATE = "cal_date"

        fun updateAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, CalendarWeekWidgetProvider::class.java))
            if (ids.isNotEmpty()) {
                mgr.notifyAppWidgetViewDataChanged(ids, R.id.cal_week_lv)
                for (id in ids) updateWidget(context, mgr, id)
            }
        }

        fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
            try {
                val svcIntent = Intent(context, CalendarWeekWidgetService::class.java).apply {
                    action = "cal_week_$appWidgetId"
                    putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
                    data = Uri.parse(toUri(Intent.URI_INTENT_SCHEME))
                }

                val rowTemplateIntent = Intent(context, CalendarWeekWidgetProvider::class.java).apply {
                    action = ACTION_CAL_WEEK_OPEN
                    data = Uri.parse(toUri(Intent.URI_INTENT_SCHEME))
                }
                val rowPi = PendingIntent.getBroadcast(
                    context,
                    4001,
                    rowTemplateIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
                )

                val style = WidgetStylePrefs.load(context, appWidgetId)
                val fs = style.fontMultiplier
                val btnBg = if (style.isDark) R.drawable.widget_btn_bg_dark else R.drawable.widget_btn_bg
                val today = LocalDate.now()
                val ym = YearMonth.from(today)
                val ymPayload = String.format(Locale.US, "%04d-%02d", ym.year, ym.monthValue)
                val openCalPending = WidgetUpdater.mainIntentPending(context, 4004, "cal_calendar", ymPayload)
                val addPending = WidgetUpdater.mainIntentPending(context, 4003, "cal_new", today.toString())

                val views = RemoteViews(context.packageName, R.layout.widget_cal_week).apply {
                    WidgetStylePrefs.applyBackground(this, R.id.widget_bg, style)
                    setTextColor(R.id.cal_week_title, style.primaryTextColor)
                    setTextColor(R.id.cal_week_empty, style.secondaryTextColor)
                    setTextColor(R.id.cal_week_add, android.graphics.Color.parseColor(if (style.isDark) "#5C9EFF" else "#3182F6"))
                    setTextViewTextSize(R.id.cal_week_title, TypedValue.COMPLEX_UNIT_SP, 14f * fs)
                    setTextViewTextSize(R.id.cal_week_empty, TypedValue.COMPLEX_UNIT_SP, 12f * fs)
                    setInt(R.id.cal_week_add, "setBackgroundResource", btnBg)

                    setOnClickPendingIntent(R.id.cal_week_root, openCalPending)
                    setOnClickPendingIntent(R.id.cal_week_body, openCalPending)
                    setOnClickPendingIntent(R.id.cal_week_empty, openCalPending)
                    setOnClickPendingIntent(R.id.cal_week_title, openCalPending)
                    setOnClickPendingIntent(R.id.cal_week_add, addPending)

                    setRemoteAdapter(R.id.cal_week_lv, svcIntent)
                    setPendingIntentTemplate(R.id.cal_week_lv, rowPi)
                    setEmptyView(R.id.cal_week_lv, R.id.cal_week_empty)
                }
                mgr.updateAppWidget(appWidgetId, views)
            } catch (_: Exception) {
            }
        }
    }
}
