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
import io.github.st0nny.powerhome.widgets.MilitaryRateWidgetProvider

class ExactAlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) return
        }

        AlarmScheduler.ensureChannels(context)
        val key = intent.getStringExtra(EXTRA_KEY) ?: return
        val title = intent.getStringExtra(EXTRA_TITLE) ?: "powerHOME"
        val body = intent.getStringExtra(EXTRA_BODY) ?: ""
        val channelType = intent.getStringExtra(EXTRA_CHANNEL) ?: "todo"
        val deepAction = intent.getStringExtra(EXTRA_ACTION) ?: "home"
        val deepPayload = intent.getStringExtra(EXTRA_PAYLOAD) ?: ""

        val channelId = when (channelType) {
            "military" -> AlarmScheduler.CHANNEL_MILITARY
            "daily" -> AlarmScheduler.CHANNEL_DAILY
            else -> AlarmScheduler.CHANNEL_TODO
        }

        val tapIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra(MainActivity.EXTRA_DEEP_ACTION, deepAction)
            putExtra(MainActivity.EXTRA_DEEP_PAYLOAD, deepPayload)
        }
        val tapPi = PendingIntent.getActivity(
            context,
            (key.hashCode() and 0x7FFFFFFF).coerceAtLeast(10),
            tapIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notif = NotificationCompat.Builder(context, channelId)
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
            .build()

        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.notify((key.hashCode() and 0x7FFFFFFF).coerceAtLeast(10), notif)
        if (channelType == "military") {
            MilitaryRateWidgetProvider.updateAll(context)
        }
    }

    companion object {
        const val ACTION_ALARM_FIRED = "io.github.st0nny.powerhome.ACTION_ALARM_FIRED"
        const val EXTRA_KEY = "alarm_key"
        const val EXTRA_TITLE = "alarm_title"
        const val EXTRA_BODY = "alarm_body"
        const val EXTRA_CHANNEL = "alarm_channel"
        const val EXTRA_ACTION = "alarm_action"
        const val EXTRA_PAYLOAD = "alarm_payload"
    }
}
