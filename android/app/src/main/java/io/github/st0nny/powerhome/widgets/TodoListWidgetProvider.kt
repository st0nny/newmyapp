package io.github.st0nny.powerhome.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.widget.RemoteViews
import io.github.st0nny.powerhome.MainActivity
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import java.time.LocalDate

class TodoListWidgetProvider : AppWidgetProvider() {

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_TODO_TOGGLE) {
            val todoId = intent.getStringExtra(EXTRA_TODO_ID) ?: return
            val mode = intent.getStringExtra(EXTRA_CLICK_MODE) ?: "toggle"
            if (mode == "open") {
                val openIntent = Intent(context, MainActivity::class.java).apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or
                        Intent.FLAG_ACTIVITY_CLEAR_TOP or
                        Intent.FLAG_ACTIVITY_SINGLE_TOP
                    putExtra(MainActivity.EXTRA_DEEP_ACTION, "todo_item")
                    putExtra(MainActivity.EXTRA_DEEP_PAYLOAD, todoId)
                }
                context.startActivity(openIntent)
            } else {
                val prefs = AppPrefs(context)
                prefs.toggleTodoInSnapshot(todoId)
                updateAll(context)
                TodoCalendarWidgetProvider.updateAll(context)
            }
        }
    }

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        appWidgetManager.notifyAppWidgetViewDataChanged(appWidgetIds, R.id.todo_list_lv)
        for (id in appWidgetIds) {
            updateWidget(context, appWidgetManager, id)
        }
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        for (id in appWidgetIds) WidgetStylePrefs.delete(context, id)
    }

    companion object {
        const val ACTION_TODO_TOGGLE = "io.github.st0nny.powerhome.ACTION_TODO_TOGGLE"
        const val EXTRA_TODO_ID = "todo_id"
        const val EXTRA_CLICK_MODE = "click_mode"

        fun updateAll(context: Context) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, TodoListWidgetProvider::class.java))
            if (ids.isNotEmpty()) {
                mgr.notifyAppWidgetViewDataChanged(ids, R.id.todo_list_lv)
                for (id in ids) updateWidget(context, mgr, id)
            }
        }

        fun updateWidget(context: Context, mgr: AppWidgetManager, appWidgetId: Int) {
            try {
                val snap = AppPrefs(context).getSnapshots()
                val allItems = snap.todo.groups.flatMap { it.items }
                val doneCnt = allItems.count { it.done }

                val svcIntent = Intent(context, TodoListWidgetService::class.java).apply {
                    action = "list_$appWidgetId"
                    putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
                    data = Uri.parse(toUri(Intent.URI_INTENT_SCHEME))
                }

                val rowTemplateIntent = Intent(context, TodoListWidgetProvider::class.java).apply {
                    action = ACTION_TODO_TOGGLE
                    data = Uri.parse(toUri(Intent.URI_INTENT_SCHEME))
                }
                val rowPi = PendingIntent.getBroadcast(
                    context,
                    2001,
                    rowTemplateIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
                )

                val style = WidgetStylePrefs.load(context, appWidgetId)
                val btnBg = if (style.isDark) R.drawable.widget_btn_bg_dark else R.drawable.widget_btn_bg
                val todayStr = LocalDate.now().toString()
                val openTodoPending = WidgetUpdater.mainIntentPending(context, 2004, "todo_day", todayStr)

                val views = RemoteViews(context.packageName, R.layout.widget_todo_list).apply {
                    WidgetStylePrefs.applyBackground(this, R.id.widget_bg, style)
                    setTextColor(R.id.todo_list_title, style.primaryTextColor)
                    setTextColor(R.id.todo_list_count, style.secondaryTextColor)
                    setTextColor(R.id.todo_list_empty, style.secondaryTextColor)
                    setTextColor(R.id.todo_list_cfg, style.secondaryTextColor)
                    setInt(R.id.todo_list_cfg, "setBackgroundResource", btnBg)
                    setInt(R.id.todo_list_add, "setBackgroundResource", btnBg)

                    setOnClickPendingIntent(R.id.todo_list_root, openTodoPending)
                    setOnClickPendingIntent(R.id.todo_list_spacer, openTodoPending)
                    setOnClickPendingIntent(R.id.todo_list_empty, openTodoPending)
                    setOnClickPendingIntent(R.id.todo_list_title, openTodoPending)

                    setTextViewText(R.id.todo_list_title, "할 일")
                    setTextViewText(
                        R.id.todo_list_count,
                        if (allItems.isNotEmpty()) "$doneCnt/${allItems.size}" else ""
                    )
                    setOnClickPendingIntent(
                        R.id.todo_list_cfg,
                        WidgetUpdater.configIntentPending(context, appWidgetId)
                    )
                    setOnClickPendingIntent(
                        R.id.todo_list_add,
                        WidgetUpdater.mainIntentPending(context, 2003, "todo_new")
                    )
                    setRemoteAdapter(R.id.todo_list_lv, svcIntent)
                    setPendingIntentTemplate(R.id.todo_list_lv, rowPi)
                    setEmptyView(R.id.todo_list_lv, R.id.todo_list_empty)
                    setViewVisibility(R.id.todo_list_lv, if (allItems.isEmpty()) View.GONE else View.VISIBLE)
                    setViewVisibility(R.id.todo_list_spacer, if (allItems.isEmpty()) View.GONE else View.VISIBLE)
                    setViewVisibility(R.id.todo_list_empty, if (allItems.isEmpty()) View.VISIBLE else View.GONE)
                }
                mgr.updateAppWidget(appWidgetId, views)
            } catch (_: Exception) {
            }
        }
    }
}
