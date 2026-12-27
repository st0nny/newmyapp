package io.github.st0nny.powerhome.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import io.github.st0nny.powerhome.alarms.ExactAlarmReceiver
import io.github.st0nny.powerhome.model.MealDay
import io.github.st0nny.powerhome.model.MealHighlightRules
import io.github.st0nny.powerhome.model.MealSnapshot
import io.github.st0nny.powerhome.model.MealVacPeriod
import io.github.st0nny.powerhome.model.SnapshotData
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.temporal.ChronoUnit

enum class MealSlot(val key: String, val label: String) {
    BRST("brst", "조식"),
    LUNC("lunc", "중식"),
    DINR("dinr", "석식");

    fun itemsOf(day: MealDay?): List<String> = when (this) {
        BRST -> day?.brst ?: emptyList()
        LUNC -> day?.lunc ?: emptyList()
        DINR -> day?.dinr ?: emptyList()
    }
}

object MealWidgetHelper {
    private const val BOUNDARY_REQUEST_CODE = 77001
    private val DOW_LABELS = arrayOf("일", "월", "화", "수", "목", "금", "토")

    /**
     * 조식 19:30~09:30, 중식 09:30~13:30, 석식 13:30~19:30 기준으로 현재 끼니를 반환한다.
     * 19:30 이후는 다음 날 조식을 가리킨다.
     */
    fun defaultSingleSlot(now: LocalDateTime = LocalDateTime.now()): Pair<LocalDate, MealSlot> {
        val totalMin = now.hour * 60 + now.minute
        return when {
            totalMin >= 19 * 60 + 30 -> now.toLocalDate().plusDays(1) to MealSlot.BRST
            totalMin < 9 * 60 + 30 -> now.toLocalDate() to MealSlot.BRST
            totalMin < 13 * 60 + 30 -> now.toLocalDate() to MealSlot.LUNC
            else -> now.toLocalDate() to MealSlot.DINR
        }
    }

    fun minDate(today: LocalDate = LocalDate.now()): LocalDate = today.minusDays(1)

    fun maxDate(today: LocalDate = LocalDate.now()): LocalDate =
        today.withDayOfMonth(1).plusMonths(2).minusDays(1)

    private fun slotIndex(date: LocalDate, slot: MealSlot): Long =
        date.toEpochDay() * 3L + slot.ordinal

    private fun fromSlotIndex(idx: Long): Pair<LocalDate, MealSlot> {
        val day = Math.floorDiv(idx, 3L)
        val ord = Math.floorMod(idx, 3L).toInt()
        return LocalDate.ofEpochDay(day) to MealSlot.values()[ord]
    }

    fun clampSingleOffset(
        baseDate: LocalDate,
        baseSlot: MealSlot,
        offset: Int,
        today: LocalDate = LocalDate.now()
    ): Int {
        val baseIdx = slotIndex(baseDate, baseSlot)
        val minIdx = slotIndex(minDate(today), MealSlot.BRST)
        val maxIdx = slotIndex(maxDate(today), MealSlot.DINR)
        val target = (baseIdx + offset).coerceIn(minIdx, maxIdx)
        return (target - baseIdx).toInt()
    }

    fun resolveSingleSlot(
        baseDate: LocalDate,
        baseSlot: MealSlot,
        offset: Int,
        today: LocalDate = LocalDate.now()
    ): Pair<LocalDate, MealSlot> {
        val clamped = clampSingleOffset(baseDate, baseSlot, offset, today)
        return fromSlotIndex(slotIndex(baseDate, baseSlot) + clamped)
    }

    fun clampDayOffset(offset: Int, today: LocalDate = LocalDate.now()): Int {
        val minOff = ChronoUnit.DAYS.between(today, minDate(today)).toInt()
        val maxOff = ChronoUnit.DAYS.between(today, maxDate(today)).toInt()
        return offset.coerceIn(minOff, maxOff)
    }

    fun dowLabel(date: LocalDate): String = DOW_LABELS[date.dayOfWeek.value % 7]

    fun titleDateColor(snap: SnapshotData, date: LocalDate, isDark: Boolean): Int {
        val ds = date.toString()
        val isHol = !snap.calendar.holidays[ds].isNullOrBlank() || !snap.todo.holidays[ds].isNullOrBlank()
        val dow = date.dayOfWeek.value % 7
        return when {
            dow == 0 || isHol -> if (isDark) Color.parseColor("#FF6B6B") else Color.parseColor("#EF4444")
            dow == 6 -> if (isDark) Color.parseColor("#5C9EFF") else Color.parseColor("#3182F6")
            else -> if (isDark) Color.WHITE else Color.parseColor("#111827")
        }
    }

    fun vacationOn(snap: MealSnapshot, dateStr: String): MealVacPeriod? {
        if (!snap.hideVac) return null
        return snap.vacPeriods.firstOrNull { dateStr >= it.start && dateStr <= it.end }
    }

    fun matchHighlightRank(name: String, rules: MealHighlightRules): Int {
        val low = name.lowercase()
        if (rules.r1.any { it.isNotBlank() && low.contains(it.lowercase()) }) return 1
        if (rules.r2.any { it.isNotBlank() && low.contains(it.lowercase()) }) return 2
        if (rules.r3.any { it.isNotBlank() && low.contains(it.lowercase()) }) return 3
        return 0
    }

    fun highlightColor(rank: Int, isDark: Boolean): Int = when (rank) {
        1 -> Color.parseColor(if (isDark) "#7AEF4444" else "#73F87171")
        2 -> Color.parseColor(if (isDark) "#70FACC15" else "#8FFACC15")
        3 -> Color.parseColor(if (isDark) "#7022C55E" else "#734ADE80")
        else -> Color.TRANSPARENT
    }

    fun getWidgetSizeDp(context: Context, options: Bundle?, defaultW: Int, defaultH: Int): Pair<Int, Int> {
        val isLand = context.resources.configuration.orientation == Configuration.ORIENTATION_LANDSCAPE
        val w = options?.getInt(
            if (isLand) AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH
            else AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH
        )?.takeIf { it > 0 } ?: defaultW
        val h = options?.getInt(
            if (isLand) AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT
            else AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT
        )?.takeIf { it > 0 } ?: defaultH
        return w to h
    }

    fun wrapTextLines(text: String, paint: Paint, maxWidth: Float): List<String> {
        val clean = text.trim()
        if (clean.isEmpty()) return listOf("")
        val safeMax = maxWidth.coerceAtLeast(paint.textSize)
        val out = mutableListOf<String>()
        val sb = StringBuilder()
        for (ch in clean) {
            val cand = sb.toString() + ch
            if (sb.isNotEmpty() && paint.measureText(cand) > safeMax) {
                out.add(sb.toString())
                sb.setLength(0)
            }
            sb.append(ch)
        }
        if (sb.isNotEmpty()) out.add(sb.toString())
        return out
    }

    fun drawHighlightedLines(
        canvas: Canvas,
        lines: List<String>,
        x: Float,
        firstBaselineY: Float,
        lineHeight: Float,
        paint: Paint,
        rank: Int,
        isDark: Boolean,
        centerX: Float? = null,
        density: Float = 1f
    ) {
        val origTypeface = paint.typeface
        if (rank > 0) {
            paint.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val fm = paint.fontMetrics
        val markerPaint = if (rank > 0) Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = highlightColor(rank, isDark)
            style = Paint.Style.FILL
        } else null
        val padH = 1.5f * density
        val radius = 2.5f * density

        lines.forEachIndexed { idx, line ->
            val baseY = firstBaselineY + idx * lineHeight
            val tw = paint.measureText(line)
            val drawX = if (centerX != null) centerX - tw / 2f else x
            if (markerPaint != null && line.isNotBlank()) {
                val top = baseY + fm.ascent * 0.36f
                val bot = baseY + fm.descent * 0.78f
                canvas.drawRoundRect(RectF(drawX - padH, top, drawX + tw + padH, bot), radius, radius, markerPaint)
            }
            canvas.drawText(line, drawX, baseY, paint)
        }
        paint.typeface = origTypeface
    }

    fun nextBoundaryTriggerMillis(now: LocalDateTime = LocalDateTime.now()): Long {
        val today = now.toLocalDate()
        val candidates = listOf(
            today.atTime(9, 30, 5),
            today.atTime(13, 30, 5),
            today.atTime(19, 30, 5),
            today.plusDays(1).atTime(0, 0, 5)
        )
        val next = candidates.firstOrNull { it.isAfter(now) } ?: today.plusDays(1).atTime(0, 0, 5)
        return next.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
    }

    fun scheduleNextBoundaryAlarm(context: Context) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val intent = Intent(context, ExactAlarmReceiver::class.java).apply {
            action = ExactAlarmReceiver.ACTION_MEAL_BOUNDARY_REFRESH
        }
        val pi = PendingIntent.getBroadcast(
            context,
            BOUNDARY_REQUEST_CODE,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val triggerAt = nextBoundaryTriggerMillis()
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
            }
        } catch (_: SecurityException) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi)
        }
    }

    fun cancelBoundaryAlarm(context: Context) {
        val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
        val intent = Intent(context, ExactAlarmReceiver::class.java).apply {
            action = ExactAlarmReceiver.ACTION_MEAL_BOUNDARY_REFRESH
        }
        val pi = PendingIntent.getBroadcast(
            context,
            BOUNDARY_REQUEST_CODE,
            intent,
            PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pi != null) {
            am.cancel(pi)
            pi.cancel()
        }
    }
}
