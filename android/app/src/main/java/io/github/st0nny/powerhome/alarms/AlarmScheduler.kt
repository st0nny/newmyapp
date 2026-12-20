package io.github.st0nny.powerhome.alarms

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.AlarmSpec

object AlarmScheduler {
    const val CHANNEL_TODO = "todo_alerts"
    const val CHANNEL_MILITARY = "military_alerts"
    const val CHANNEL_DAILY = "daily_alerts"
    const val CHANNEL_ROLLOVER = "rollover_alerts"

    fun ensureChannels(context: Context) {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val channels = listOf(
            NotificationChannel(CHANNEL_TODO, "할 일 알림", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "예약된 할 일 시작 및 종료 알림"
                enableVibration(true)
            },
            NotificationChannel(CHANNEL_MILITARY, "일과 알림", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "일과 시작 전 알림"
                enableVibration(true)
            },
            NotificationChannel(CHANNEL_DAILY, "일일 요약 알림", NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = "매일 정해진 시간 오늘 할 일 요약"
            },
            NotificationChannel(CHANNEL_ROLLOVER, "할 일 이월 알림", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "미완료 할 일을 다음날로 이월하는 알림"
                enableVibration(true)
            }
        )
        nm.createNotificationChannels(channels)
    }

    fun canScheduleExact(context: Context): Boolean {
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            am.canScheduleExactAlarms()
        } else {
            true
        }
    }

    fun syncAlarms(context: Context, alarms: List<AlarmSpec>) {
        ensureChannels(context)
        val prefs = AppPrefs(context)
        val am = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val prevKeys = prefs.getScheduledAlarmKeys()
        val now = System.currentTimeMillis()
        val newKeys = mutableSetOf<String>()

        for (spec in alarms) {
            if (spec.triggerAt <= now - 5000L) continue
            newKeys.add(spec.key)
            val pi = buildPendingIntent(context, spec)
            scheduleExact(am, spec.triggerAt, pi)
        }

        val obsolete = prevKeys - newKeys
        for (oldKey in obsolete) {
            val dummy = AlarmSpec(oldKey, 0L, "", "", "todo", "home", "")
            val pi = PendingIntent.getBroadcast(
                context,
                dummy.requestCode(),
                Intent(context, ExactAlarmReceiver::class.java).apply {
                    action = ExactAlarmReceiver.ACTION_ALARM_FIRED
                    putExtra(ExactAlarmReceiver.EXTRA_KEY, oldKey)
                },
                PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
            )
            if (pi != null) {
                am.cancel(pi)
                pi.cancel()
            }
        }
        prefs.saveScheduledAlarmKeys(newKeys)
    }

    fun rescheduleFromPrefs(context: Context) {
        val prefs = AppPrefs(context)
        syncAlarms(context, prefs.getAlarms())
    }

    private fun scheduleExact(am: AlarmManager, triggerAt: Long, pi: PendingIntent) {
        val at = maxOf(triggerAt, System.currentTimeMillis() + 500L)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        } else {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi)
        }
    }

    private fun buildPendingIntent(context: Context, spec: AlarmSpec): PendingIntent {
        val intent = Intent(context, ExactAlarmReceiver::class.java).apply {
            action = ExactAlarmReceiver.ACTION_ALARM_FIRED
            putExtra(ExactAlarmReceiver.EXTRA_KEY, spec.key)
            putExtra(ExactAlarmReceiver.EXTRA_TITLE, spec.title)
            putExtra(ExactAlarmReceiver.EXTRA_BODY, spec.body)
            putExtra(ExactAlarmReceiver.EXTRA_CHANNEL, spec.channel)
            putExtra(ExactAlarmReceiver.EXTRA_ACTION, spec.action)
            putExtra(ExactAlarmReceiver.EXTRA_PAYLOAD, spec.payload)
        }
        return PendingIntent.getBroadcast(
            context,
            spec.requestCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }
}
