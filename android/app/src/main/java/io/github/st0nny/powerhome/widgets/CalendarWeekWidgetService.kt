package io.github.st0nny.powerhome.widgets

import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import android.widget.RemoteViewsService
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.TodoCalItem
import java.time.DayOfWeek
import java.time.LocalDate

class CalendarWeekWidgetService : RemoteViewsService() {
    override fun onGetViewFactory(intent: Intent): RemoteViewsFactory {
        return CalendarWeekFactory(
            applicationContext,
            intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, 0)
        )
    }

    private sealed class RowEntry {
        data class Header(
            val title: String,
            val date: String,
            val isToday: Boolean,
            val isHolidayOrSun: Boolean,
            val isSaturday: Boolean
        ) : RowEntry()

        data class Item(
            val date: String,
            val text: String,
            val time: String,
            val color: String,
            val layer: String,
            val status: String,
            val done: Boolean,
            val isHoliday: Boolean = false
        ) : RowEntry()
    }

    private class CalendarWeekFactory(
        private val context: Context,
        private val widgetId: Int
    ) : RemoteViewsFactory {
        private var rows: List<RowEntry> = emptyList()
        private var isDark: Boolean = false
        private var fontScaleMul: Float = 1.0f

        override fun onCreate() {}

        override fun onDataSetChanged() {
            val prefs = AppPrefs(context)
            val snap = prefs.getSnapshots()
            val calSnap = snap.calendar.takeIf { it.calendarItems.isNotEmpty() || it.holidays.isNotEmpty() } ?: snap.todo
            val style = WidgetStylePrefs.load(context, widgetId)
            isDark = style.isDark
            fontScaleMul = style.fontMultiplier

            val today = LocalDate.now()
            val layerRank = { x: TodoCalItem ->
                when (x.layer) {
                    "cal" -> 0
                    "mil" -> 1
                    "dday" -> 2
                    "todo" -> 3
                    "diary" -> 4
                    else -> 3
                }
            }
            val statusRank = { x: TodoCalItem ->
                if (x.layer == "todo") {
                    if (x.done) 2 else if (x.status == "doing") 1 else 0
                } else 0
            }
            val itemCmp = Comparator<TodoCalItem> { a, b ->
                val lr = layerRank(a) - layerRank(b)
                if (lr != 0) return@Comparator lr
                val sr = statusRank(a) - statusRank(b)
                if (sr != 0) return@Comparator sr
                if (a.order != b.order) return@Comparator a.order - b.order
                val tc = a.time.compareTo(b.time)
                if (tc != 0) return@Comparator tc
                a.text.compareTo(b.text)
            }

            val visibleItems = calSnap.calendarItems.filter { it.due.isNotBlank() && style.isCalItemVisible(it) }
            val result = mutableListOf<RowEntry>()

            for (offset in -1..5) {
                val date = today.plusDays(offset.toLong())
                val dateStr = date.toString()
                val holName = TodoCalendarWidgetProvider.holidayNameOf(calSnap.holidays, dateStr)
                val dayItems = visibleItems.filter { x ->
                    if (x.end.isNotBlank() && x.end > x.due) dateStr >= x.due && dateStr <= x.end
                    else x.due == dateStr
                }.sortedWith(itemCmp)

                if (holName.isBlank() && dayItems.isEmpty()) continue

                val rel = when (offset) {
                    -1 -> "어제 "
                    0 -> "오늘 "
                    1 -> "내일 "
                    else -> ""
                }
                val dowLabel = when (date.dayOfWeek) {
                    DayOfWeek.MONDAY -> "월"
                    DayOfWeek.TUESDAY -> "화"
                    DayOfWeek.WEDNESDAY -> "수"
                    DayOfWeek.THURSDAY -> "목"
                    DayOfWeek.FRIDAY -> "금"
                    DayOfWeek.SATURDAY -> "토"
                    DayOfWeek.SUNDAY -> "일"
                }
                val headerText = "$rel${date.monthValue}.${date.dayOfMonth} $dowLabel"
                result.add(
                    RowEntry.Header(
                        title = headerText,
                        date = dateStr,
                        isToday = offset == 0,
                        isHolidayOrSun = date.dayOfWeek == DayOfWeek.SUNDAY || holName.isNotBlank(),
                        isSaturday = date.dayOfWeek == DayOfWeek.SATURDAY
                    )
                )

                if (holName.isNotBlank()) {
                    result.add(
                        RowEntry.Item(
                            date = dateStr,
                            text = holName,
                            time = "",
                            color = if (isDark) "#FF6B7A" else "#E11D48",
                            layer = "holiday",
                            status = "cal",
                            done = false,
                            isHoliday = true
                        )
                    )
                }

                for (x in dayItems) {
                    val showTime = (x.layer == "cal" || x.layer == "todo") &&
                        x.time.isNotBlank() &&
                        !(x.end.isNotBlank() && x.end > x.due && x.due != dateStr)
                    result.add(
                        RowEntry.Item(
                            date = dateStr,
                            text = x.text,
                            time = if (showTime) x.time else "",
                            color = x.color,
                            layer = x.layer,
                            status = x.status,
                            done = x.done
                        )
                    )
                }
            }
            rows = result
        }

        override fun onDestroy() {
            rows = emptyList()
        }

        override fun getCount(): Int = rows.size

        override fun getViewAt(position: Int): RemoteViews {
            val rv = RemoteViews(context.packageName, R.layout.widget_cal_week_row)
            val entry = rows.getOrNull(position) ?: return rv
            val ac = Color.parseColor(if (isDark) "#5C9EFF" else "#3182F6")
            val red = Color.parseColor(if (isDark) "#FF5C6C" else "#F04452")
            val sub = Color.parseColor(if (isDark) "#CBD5E1" else "#6B7684")
            val tx = Color.parseColor(if (isDark) "#F3F5F8" else "#191F28")
            val muted = Color.parseColor(if (isDark) "#6E7686" else "#9AA3B0")

            when (entry) {
                is RowEntry.Header -> {
                    rv.setViewVisibility(R.id.cal_week_row_header, View.VISIBLE)
                    rv.setViewVisibility(R.id.cal_week_row_item, View.GONE)
                    rv.setTextViewText(R.id.cal_week_row_header, entry.title)
                    rv.setTextViewTextSize(R.id.cal_week_row_header, TypedValue.COMPLEX_UNIT_SP, 11f * fontScaleMul)
                    val hdrColor = when {
                        entry.isToday -> ac
                        entry.isHolidayOrSun -> red
                        entry.isSaturday -> ac
                        else -> sub
                    }
                    rv.setTextColor(R.id.cal_week_row_header, hdrColor)
                    val fill = Intent().apply {
                        putExtra(CalendarWeekWidgetProvider.EXTRA_CAL_DATE, entry.date)
                    }
                    rv.setOnClickFillInIntent(R.id.cal_week_row_root, fill)
                    rv.setOnClickFillInIntent(R.id.cal_week_row_header, fill)
                }

                is RowEntry.Item -> {
                    rv.setViewVisibility(R.id.cal_week_row_header, View.GONE)
                    rv.setViewVisibility(R.id.cal_week_row_item, View.VISIBLE)
                    rv.setTextViewText(R.id.cal_week_row_text, entry.text)
                    rv.setTextViewText(R.id.cal_week_row_time, entry.time)
                    rv.setTextViewTextSize(R.id.cal_week_row_text, TypedValue.COMPLEX_UNIT_SP, 12f * fontScaleMul)
                    rv.setTextViewTextSize(R.id.cal_week_row_time, TypedValue.COMPLEX_UNIT_SP, 10f * fontScaleMul)
                    rv.setViewVisibility(R.id.cal_week_row_time, if (entry.time.isNotBlank()) View.VISIBLE else View.GONE)

                    val isTodoDone = entry.layer == "todo" && entry.done
                    val rowTextColor = when {
                        entry.isHoliday -> Color.parseColor(if (isDark) "#FF6B7A" else "#E11D48")
                        entry.layer == "diary" -> Color.parseColor(if (isDark) "#F9A8D4" else "#DB2777")
                        isTodoDone -> muted
                        else -> tx
                    }
                    rv.setTextColor(R.id.cal_week_row_text, rowTextColor)
                    rv.setTextColor(R.id.cal_week_row_time, sub)
                    rv.setInt(
                        R.id.cal_week_row_text,
                        "setPaintFlags",
                        if (isTodoDone) (Paint.ANTI_ALIAS_FLAG or Paint.STRIKE_THRU_TEXT_FLAG)
                        else Paint.ANTI_ALIAS_FLAG
                    )

                    val baseColor = WidgetTheme.parseColorSafe(entry.color, Color.parseColor("#3182F6"))
                    rv.setImageViewBitmap(
                        R.id.cal_week_row_dot,
                        makeMarkerBitmap(baseColor, entry.layer, entry.status, entry.done)
                    )

                    val fill = Intent().apply {
                        putExtra(CalendarWeekWidgetProvider.EXTRA_CAL_DATE, entry.date)
                    }
                    rv.setOnClickFillInIntent(R.id.cal_week_row_root, fill)
                    rv.setOnClickFillInIntent(R.id.cal_week_row_item, fill)
                    rv.setOnClickFillInIntent(R.id.cal_week_row_dot, fill)
                    rv.setOnClickFillInIntent(R.id.cal_week_row_text, fill)
                    rv.setOnClickFillInIntent(R.id.cal_week_row_time, fill)
                }
            }
            return rv
        }

        private fun makeMarkerBitmap(color: Int, layer: String, status: String, done: Boolean): Bitmap {
            val w = 24
            val h = 44
            val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
            val c = Canvas(bmp)
            if (layer == "diary") {
                val p = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    this.color = Color.parseColor(if (isDark) "#F9A8D4" else "#DB2777")
                    style = Paint.Style.STROKE
                    strokeWidth = 4.2f
                    strokeCap = Paint.Cap.ROUND
                    strokeJoin = Paint.Join.ROUND
                }
                c.drawLine(4f, h * 0.52f, w * 0.42f, h * 0.68f, p)
                c.drawLine(w * 0.42f, h * 0.68f, w - 3f, h * 0.34f, p)
            } else if (layer == "todo") {
                val cx = w / 2f
                val cy = h / 2f
                val r = 8.5f
                if (done) {
                    c.drawCircle(cx, cy, r, Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color })
                } else if (status == "doing") {
                    c.drawCircle(
                        cx, cy, r,
                        Paint(Paint.ANTI_ALIAS_FLAG).apply {
                            this.color = color
                            style = Paint.Style.STROKE
                            strokeWidth = 3.2f
                        }
                    )
                    c.drawCircle(cx, cy, r * 0.45f, Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color })
                } else {
                    c.drawCircle(
                        cx, cy, r,
                        Paint(Paint.ANTI_ALIAS_FLAG).apply {
                            this.color = Color.argb(170, Color.red(color), Color.green(color), Color.blue(color))
                            style = Paint.Style.STROKE
                            strokeWidth = 3.2f
                        }
                    )
                }
            } else {
                val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
                val rect = RectF(7f, 8f, 17f, h - 8f)
                c.drawRoundRect(rect, 5f, 5f, p)
            }
            return bmp
        }

        override fun getLoadingView(): RemoteViews? = null
        override fun getViewTypeCount(): Int = 1
        override fun getItemId(position: Int): Long = position.toLong()
        override fun hasStableIds(): Boolean = false
    }
}
