package io.github.st0nny.powerhome.widgets

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.TodoGroupItem
import java.time.LocalDate

class TodoListWidgetService : RemoteViewsService() {
    override fun onGetViewFactory(intent: Intent): RemoteViewsFactory {
        return TodoListFactory(applicationContext, intent.getIntExtra(android.appwidget.AppWidgetManager.EXTRA_APPWIDGET_ID, 0))
    }

    private sealed class RowEntry {
        data class Header(val title: String, val date: String) : RowEntry()
        data class Item(val item: TodoGroupItem) : RowEntry()
    }

    private class TodoListFactory(private val context: Context, private val widgetId: Int) : RemoteViewsFactory {
        private var rows: List<RowEntry> = emptyList()
        private var isDark: Boolean = false
        private var fontScaleMul: Float = 1.0f

        override fun onCreate() {}

        override fun onDataSetChanged() {
            val prefs = AppPrefs(context)
            val snap = prefs.getSnapshots()
            val style = WidgetStylePrefs.load(context, widgetId)
            isDark = style.isDark
            fontScaleMul = style.fontMultiplier

            val today = LocalDate.now()
            val yest = today.minusDays(1)
            val tomo = today.plusDays(1)
            val targetDates = listOf(
                yest.toString() to "어제",
                today.toString() to "오늘",
                tomo.toString() to "내일"
            )

            val byDate = snap.todo.groups.associateBy { it.date }
            val result = mutableListOf<RowEntry>()

            for ((dateStr, relLabel) in targetDates) {
                val grp = byDate[dateStr]
                val list = grp?.items ?: snap.todo.calendarItems
                    .filter { c ->
                        if (c.due.isBlank()) false
                        else if (c.end.isNotBlank() && c.end > c.due) dateStr >= c.due && dateStr <= c.end
                        else c.due == dateStr
                    }
                    .map { c ->
                        TodoGroupItem(
                            id = c.id,
                            text = c.text,
                            status = c.status,
                            done = c.done,
                            tag = c.tag,
                            color = c.color,
                            time = c.time,
                            endTime = "",
                            due = c.due,
                            end = c.end,
                            isRange = c.end.isNotBlank() && c.end > c.due
                        )
                    }
                if (list.isNotEmpty()) {
                    val mmdd = if (dateStr.length >= 10) {
                        "${dateStr.substring(5, 7).toInt()}.${dateStr.substring(8, 10).toInt()}"
                    } else dateStr
                    result.add(RowEntry.Header("$relLabel $mmdd", dateStr))
                    list.forEach { result.add(RowEntry.Item(it)) }
                }
            }
            rows = result
        }

        override fun onDestroy() {
            rows = emptyList()
        }

        override fun getCount(): Int = rows.size

        override fun getViewAt(position: Int): RemoteViews {
            val rv = RemoteViews(context.packageName, R.layout.widget_todo_list_row)
            val entry = rows.getOrNull(position) ?: return rv

            when (entry) {
                is RowEntry.Header -> {
                    rv.setViewVisibility(R.id.todo_row_header, View.VISIBLE)
                    rv.setViewVisibility(R.id.todo_row_item, View.GONE)
                    rv.setTextViewText(R.id.todo_row_header, entry.title)
                    rv.setTextViewTextSize(R.id.todo_row_header, TypedValue.COMPLEX_UNIT_SP, 11f * fontScaleMul)
                    rv.setTextColor(
                        R.id.todo_row_header,
                        if (isDark) Color.parseColor("#CBD5E1") else Color.parseColor("#6B7684")
                    )
                    val openDayFill = Intent().apply {
                        putExtra(TodoListWidgetProvider.EXTRA_CLICK_MODE, "open_day")
                        putExtra(TodoListWidgetProvider.EXTRA_TODO_DATE, entry.date)
                    }
                    rv.setOnClickFillInIntent(R.id.todo_row_root, openDayFill)
                    rv.setOnClickFillInIntent(R.id.todo_row_header, openDayFill)
                }
                is RowEntry.Item -> {
                    val it = entry.item
                    rv.setViewVisibility(R.id.todo_row_header, View.GONE)
                    rv.setViewVisibility(R.id.todo_row_item, View.VISIBLE)
                    rv.setTextViewText(R.id.todo_row_text, it.text)
                    rv.setTextViewText(R.id.todo_row_time, it.time)
                    rv.setTextViewTextSize(R.id.todo_row_text, TypedValue.COMPLEX_UNIT_SP, 12.5f * fontScaleMul)
                    rv.setTextViewTextSize(R.id.todo_row_time, TypedValue.COMPLEX_UNIT_SP, 10.5f * fontScaleMul)
                    rv.setViewVisibility(R.id.todo_row_time, if (it.time.isNotBlank()) View.VISIBLE else View.GONE)

                    val baseTextColor = if (isDark) Color.parseColor("#F3F5F8") else Color.parseColor("#191F28")
                    val mutedColor = if (isDark) Color.parseColor("#6E7686") else Color.parseColor("#9AA3B0")
                    val subTimeColor = if (isDark) Color.parseColor("#CBD5E1") else Color.parseColor("#6B7684")
                    rv.setTextColor(R.id.todo_row_text, if (it.done) mutedColor else baseTextColor)
                    rv.setTextColor(R.id.todo_row_time, subTimeColor)
                    rv.setInt(
                        R.id.todo_row_text,
                        "setPaintFlags",
                        if (it.done) (Paint.ANTI_ALIAS_FLAG or Paint.STRIKE_THRU_TEXT_FLAG)
                        else Paint.ANTI_ALIAS_FLAG
                    )

                    val tagColor = WidgetTheme.parseColorSafe(it.color, Color.parseColor("#3182F6"))
                    rv.setImageViewBitmap(R.id.todo_row_chk, makeCheckBitmap(tagColor, it.done, it.status == "doing"))

                    val chkFill = Intent().apply {
                        putExtra(TodoListWidgetProvider.EXTRA_TODO_ID, it.id)
                        putExtra(TodoListWidgetProvider.EXTRA_CLICK_MODE, "toggle")
                    }
                    rv.setOnClickFillInIntent(R.id.todo_row_chk, chkFill)

                    val openFill = Intent().apply {
                        putExtra(TodoListWidgetProvider.EXTRA_TODO_ID, it.id)
                        putExtra(TodoListWidgetProvider.EXTRA_CLICK_MODE, "open")
                    }
                    rv.setOnClickFillInIntent(R.id.todo_row_root, openFill)
                    rv.setOnClickFillInIntent(R.id.todo_row_item, openFill)
                    rv.setOnClickFillInIntent(R.id.todo_row_text, openFill)
                    rv.setOnClickFillInIntent(R.id.todo_row_time, openFill)
                }
            }
            return rv
        }

        private fun makeCheckBitmap(color: Int, done: Boolean, doing: Boolean): Bitmap {
            val sz = 54
            val bmp = Bitmap.createBitmap(sz, sz, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            val cx = sz / 2f
            val r = sz * 0.4f

            if (done) {
                val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
                c.drawCircle(cx, cx, r, fill)
                val checkPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    this.color = WidgetTheme.fgContrast(color)
                    style = Paint.Style.STROKE
                    strokeWidth = 5f
                    strokeCap = Paint.Cap.ROUND
                    strokeJoin = Paint.Join.ROUND
                }
                c.drawLine(sz * 0.30f, sz * 0.52f, sz * 0.45f, sz * 0.67f, checkPaint)
                c.drawLine(sz * 0.45f, sz * 0.67f, sz * 0.72f, sz * 0.36f, checkPaint)
            } else if (doing) {
                val tintBg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    this.color = Color.argb(56, Color.red(color), Color.green(color), Color.blue(color))
                }
                c.drawCircle(cx, cx, r - 2f, tintBg)
                val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    this.color = color
                    style = Paint.Style.STROKE
                    strokeWidth = 4.5f
                }
                c.drawCircle(cx, cx, r - 2f, stroke)
                val dot = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
                c.drawCircle(cx, cx, r * 0.44f, dot)
            } else {
                val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    this.color = Color.argb(145, Color.red(color), Color.green(color), Color.blue(color))
                    style = Paint.Style.STROKE
                    strokeWidth = 4.5f
                }
                c.drawCircle(cx, cx, r - 2f, stroke)
            }
            return bmp
        }

        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount(): Int = 1
        override fun getItemId(position: Int): Long = position.toLong()
        override fun hasStableIds(): Boolean = false
    }
}
