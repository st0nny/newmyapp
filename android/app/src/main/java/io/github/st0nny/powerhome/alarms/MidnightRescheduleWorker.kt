package io.github.st0nny.powerhome.alarms

import android.content.Context
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.widgets.WidgetUpdater
import java.time.Duration
import java.time.LocalDateTime
import java.util.concurrent.TimeUnit

class MidnightRescheduleWorker(
    context: Context,
    params: WorkerParameters
) : Worker(context, params) {

    override fun doWork(): Result {
        AlarmScheduler.rescheduleFromPrefs(applicationContext)
        val prefs = AppPrefs(applicationContext)
        val now = java.time.LocalDate.now()
        prefs.setCalendarYearMonth(now.year, now.monthValue)
        WidgetUpdater.updateAll(applicationContext)
        enqueueNext(applicationContext)
        return Result.success()
    }

    companion object {
        private const val WORK_NAME = "powerhome_midnight_refresh"

        fun enqueueNext(context: Context) {
            val now = LocalDateTime.now()
            val nextMidnight = now.toLocalDate().plusDays(1).atStartOfDay().plusSeconds(15)
            val delaySec = Duration.between(now, nextMidnight).seconds.coerceAtLeast(60L)
            val req = OneTimeWorkRequestBuilder<MidnightRescheduleWorker>()
                .setInitialDelay(delaySec, TimeUnit.SECONDS)
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork(
                WORK_NAME,
                ExistingWorkPolicy.REPLACE,
                req
            )
        }
    }
}
