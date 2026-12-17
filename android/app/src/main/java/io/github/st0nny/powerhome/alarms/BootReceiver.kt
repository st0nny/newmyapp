package io.github.st0nny.powerhome.alarms

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import io.github.st0nny.powerhome.weather.WeatherWorker
import io.github.st0nny.powerhome.widgets.WidgetUpdater

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        AlarmScheduler.rescheduleFromPrefs(context)
        MidnightRescheduleWorker.enqueueNext(context)
        WeatherWorker.schedulePeriodic(context)
        WidgetUpdater.updateAll(context)
    }
}
