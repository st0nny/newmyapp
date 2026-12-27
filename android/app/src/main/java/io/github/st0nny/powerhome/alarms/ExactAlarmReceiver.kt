package io.github.st0nny.powerhome.alarms

import android.Manifest
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import io.github.st0nny.powerhome.MainActivity
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.widgets.MealDayWidgetProvider
import io.github.st0nny.powerhome.widgets.MealSingleWidgetProvider
import io.github.st0nny.powerhome.widgets.MilitaryRateWidgetProvider
import io.github.st0nny.powerhome.widgets.TodoCalendarWidgetProvider
import io.github.st0nny.powerhome.widgets.TodoListWidgetProvider
import java.time.LocalDate

class ExactAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        AlarmScheduler.ensureChannels(context)

        if (intent.action == ACTION_MEAL_BOUNDARY_REFRESH) {
            try { MealSingleWidgetProvider.updateAll(context) } catch (_: Exception) {}
            try { MealDayWidgetProvider.updateAll(context) } catch (_: Exception) {}
            return
        }

        if (intent.action == ACTION_ROLLOVER_EXECUTE) {
            handleRolloverExecute(context, intent)
            return
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) return
        }

        val key = intent.getStringExtra(EXTRA_KEY) ?: return
        var title = intent.getStringExtra(EXTRA_TITLE) ?: "powerHOME"
        var body = intent.getStringExtra(EXTRA_BODY) ?: ""
        val channelType = intent.getStringExtra(EXTRA_CHANNEL) ?: "todo"
        val deepAction = intent.getStringExtra(EXTRA_ACTION) ?: "home"
        val deepPayload = intent.getStringExtra(EXTRA_PAYLOAD) ?: ""

        val channelId = when (channelType) {
            "military" -> AlarmScheduler.CHANNEL_MILITARY
            "daily" -> AlarmScheduler.CHANNEL_DAILY
            "rollover" -> AlarmScheduler.CHANNEL_ROLLOVER
            else -> AlarmScheduler.CHANNEL_TODO
        }

        val notifId = (key.hashCode() and 0x7FFFFFFF).coerceAtLeast(10)
        var rolloverDate: String? = null
        if (channelType == "rollover") {
            val dateKey = deepPayload.ifBlank { LocalDate.now().toString() }
            val check = AppPrefs(context).getRolloverCandidates(dateKey)
            if (check.hasSnapshot && check.titles.isEmpty()) return
            if (check.titles.isNotEmpty()) {
                val preview = check.titles.take(4).joinToString(" · ") +
                    if (check.titles.size > 4) " 외 ${check.titles.size - 4}개" else ""
                title = "📋 미완료 할 일 ${check.titles.size}개"
                body = "$preview\n내일로 이월할까요?"
            }
            rolloverDate = dateKey
        }

        val tapIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra(MainActivity.EXTRA_DEEP_ACTION, deepAction)
            putExtra(MainActivity.EXTRA_DEEP_PAYLOAD, deepPayload)
        }
        val tapPi = PendingIntent.getActivity(
            context,
            notifId,
            tapIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_stat_powerhome)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(
                if (channelType == "daily") NotificationCompat.PRIORITY_DEFAULT
                else NotificationCompat.PRIORITY_HIGH
            )
            .setAutoCancel(true)
            .setContentIntent(tapPi)

        if (rolloverDate != null) {
            val execIntent = Intent(context, ExactAlarmReceiver::class.java).apply {
                action = ACTION_ROLLOVER_EXECUTE
                putExtra(EXTRA_DATE, rolloverDate)
                putExtra(EXTRA_NOTIF_ID, notifId)
            }
            val execCode = ("rollover_exec|$rolloverDate".hashCode() and 0x7FFFFFFF).coerceAtLeast(1000)
            val execPi = PendingIntent.getBroadcast(
                context,
                execCode,
                execIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            builder.addAction(0, "내일로 이월", execPi)
        }

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify(notifId, builder.build())
        if (channelType == "military") {
            MilitaryRateWidgetProvider.updateAll(context)
        }
    }

    private fun handleRolloverExecute(context: Context, intent: Intent) {
        val fromDate = intent.getStringExtra(EXTRA_DATE)?.takeIf { it.isNotBlank() }
            ?: LocalDate.now().toString()
        val toDate = try {
            LocalDate.parse(fromDate).plusDays(1).toString()
        } catch (_: Exception) {
            LocalDate.now().plusDays(1).toString()
        }
        val notifId = intent.getIntExtra(EXTRA_NOTIF_ID, 0)

        val moved = AppPrefs(context).rolloverTodosInSnapshot(fromDate, toDate)
        try { TodoListWidgetProvider.updateAll(context) } catch (_: Exception) {}
        try { TodoCalendarWidgetProvider.updateAll(context) } catch (_: Exception) {}

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (notifId == 0) return

        val canNotify = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        if (moved > 0 && canNotify) {
            val tapIntent = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra(MainActivity.EXTRA_DEEP_ACTION, "todo_day")
                putExtra(MainActivity.EXTRA_DEEP_PAYLOAD, toDate)
            }
            val tapPi = PendingIntent.getActivity(
                context,
                notifId,
                tapIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val doneNotif = NotificationCompat.Builder(context, AlarmScheduler.CHANNEL_ROLLOVER)
                .setSmallIcon(R.drawable.ic_stat_powerhome)
                .setContentTitle("✅ ${moved}개 할 일을 내일로 이동했어요")
                .setContentText("앱을 열면 클라우드에도 자동 반영돼요")
                .setAutoCancel(true)
                .setSilent(true)
                .setOnlyAlertOnce(true)
                .setTimeoutAfter(2800L)
                .setContentIntent(tapPi)
                .build()
            nm.notify(notifId, doneNotif)
        } else {
            nm.cancel(notifId)
        }
    }

    companion object {
        const val ACTION_ALARM_FIRED = "io.github.st0nny.powerhome.ACTION_ALARM_FIRED"
        const val ACTION_ROLLOVER_EXECUTE = "io.github.st0nny.powerhome.ACTION_ROLLOVER_EXECUTE"
        const val ACTION_MEAL_BOUNDARY_REFRESH = "io.github.st0nny.powerhome.ACTION_MEAL_BOUNDARY_REFRESH"
        const val EXTRA_KEY = "alarm_key"
        const val EXTRA_TITLE = "alarm_title"
        const val EXTRA_BODY = "alarm_body"
        const val EXTRA_CHANNEL = "alarm_channel"
        const val EXTRA_ACTION = "alarm_action"
        const val EXTRA_PAYLOAD = "alarm_payload"
        const val EXTRA_DATE = "rollover_date"
        const val EXTRA_NOTIF_ID = "notif_id"
    }
}
