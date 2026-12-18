package io.github.st0nny.powerhome.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.TypedValue
import android.widget.RemoteViews
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.weather.WeatherWorker

class WeatherWidgetProvider : AppWidgetProvider() {

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_WEATHER_REFRESH) {
            WeatherWorker.runNow(context)
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        for (id in appWidgetIds) updateWidget(context, appWidgetManager, id)
        WeatherWorker.runNow(context)
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        for (id in appWidgetIds) WidgetStylePrefs.delete(context, id)
    }

    companion object {
        const val ACTION_WEATHER_REFRESH = "io.github.st0nny.powerhome.ACTION_WEATHER_REFRESH"

        fun updateAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, WeatherWidgetProvider::class.java))
            for (id in ids) updateWidget(context, mgr, id)
        }

        fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
            try {
                val w = AppPrefs(context).getSnapshots().weather
                val refIntent = Intent(context, WeatherWidgetProvider::class.java).apply {
                    action = ACTION_WEATHER_REFRESH
                }
                val refPi = PendingIntent.getBroadcast(
                    context,
                    4001,
                    refIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )

                val style = WidgetStylePrefs.load(context, appWidgetId)
                val fs = style.fontMultiplier
                val pillBg = if (style.isDark) R.drawable.widget_pill_bg_dark else R.drawable.widget_pill_bg
                val btnBg = if (style.isDark) R.drawable.widget_btn_bg_dark else R.drawable.widget_btn_bg

                val views = RemoteViews(context.packageName, R.layout.widget_weather).apply {
                    WidgetStylePrefs.applyBackground(this, R.id.widget_bg, style)
                    for (idv in intArrayOf(R.id.wx_loc_text, R.id.wx_temp_val, R.id.wx_precip_val)) {
                        setTextColor(idv, style.primaryTextColor)
                    }
                    for (idv in intArrayOf(R.id.wx_temp_head, R.id.wx_precip_head, R.id.wx_refresh_btn)) {
                        setTextColor(idv, style.secondaryTextColor)
                    }
                    setInt(R.id.wx_temp_pill, "setBackgroundResource", pillBg)
                    setInt(R.id.wx_precip_pill, "setBackgroundResource", pillBg)
                    setInt(R.id.wx_refresh_btn, "setBackgroundResource", btnBg)

                    setTextViewTextSize(R.id.wx_loc_text, TypedValue.COMPLEX_UNIT_SP, 13f * fs)
                    setTextViewTextSize(R.id.wx_temp_icon, TypedValue.COMPLEX_UNIT_SP, 22f * fs)
                    setTextViewTextSize(R.id.wx_temp_head, TypedValue.COMPLEX_UNIT_SP, 10.5f * fs)
                    setTextViewTextSize(R.id.wx_temp_val, TypedValue.COMPLEX_UNIT_SP, 14f * fs)
                    setTextViewTextSize(R.id.wx_precip_icon, TypedValue.COMPLEX_UNIT_SP, 22f * fs)
                    setTextViewTextSize(R.id.wx_precip_head, TypedValue.COMPLEX_UNIT_SP, 10.5f * fs)
                    setTextViewTextSize(R.id.wx_precip_val, TypedValue.COMPLEX_UNIT_SP, 12f * fs)

                    setTextViewText(R.id.wx_loc_text, "📍 ${w.locName.ifBlank { "서울" }}")
                    setTextViewText(R.id.wx_temp_icon, if (w.available) w.curIcon else "☀️")
                    setTextViewText(R.id.wx_temp_head, if (w.available) w.tempHead else "24시간 기온")
                    setTextViewText(R.id.wx_temp_val, if (w.available) w.tempRange else "날씨 확인하기")
                    setTextViewText(R.id.wx_precip_icon, if (w.available) w.evIcon else "☂️")
                    setTextViewText(R.id.wx_precip_head, if (w.available) w.evHead else "24시간 눈·비")
                    setTextViewText(R.id.wx_precip_val, if (w.available) w.evText else "눌러서 불러오기")

                    setOnClickPendingIntent(R.id.wx_refresh_btn, refPi)
                    setOnClickPendingIntent(
                        R.id.wx_temp_pill,
                        WidgetUpdater.mainIntentPending(context, 4002, "weather_detail", "week")
                    )
                    setOnClickPendingIntent(
                        R.id.wx_precip_pill,
                        WidgetUpdater.mainIntentPending(context, 4003, "weather_detail", "detail")
                    )
                }
                mgr.updateAppWidget(appWidgetId, views)
            } catch (_: Exception) {
            }
        }
    }
}
