package io.github.st0nny.powerhome.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.net.Uri
import android.util.Base64
import io.github.st0nny.powerhome.MainActivity
import io.github.st0nny.powerhome.model.DdayItem
import io.github.st0nny.powerhome.model.MilitarySlot
import io.github.st0nny.powerhome.model.MilitarySnapshot
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.util.Locale
import kotlin.concurrent.thread
import kotlin.math.ceil
import kotlin.math.max

object WidgetUpdater {
    fun updateAll(context: Context) {
        try { MilitaryRateWidgetProvider.updateAll(context) } catch (_: Exception) {}
        try { TodoListWidgetProvider.updateAll(context) } catch (_: Exception) {}
        try { TodoCalendarWidgetProvider.updateAll(context) } catch (_: Exception) {}
        try { CalendarWeekWidgetProvider.updateAll(context) } catch (_: Exception) {}
        try { WeatherWidgetProvider.updateAll(context) } catch (_: Exception) {}
        try { DdayWidgetProvider.updateAll(context) } catch (_: Exception) {}
        try { MealSingleWidgetProvider.updateAll(context) } catch (_: Exception) {}
        try { MealDayWidgetProvider.updateAll(context) } catch (_: Exception) {}
    }

    fun mainIntentPending(
        context: Context,
        requestCode: Int,
        action: String,
        payload: String = ""
    ): PendingIntent {
        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_CLEAR_TOP or
                Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra(MainActivity.EXTRA_DEEP_ACTION, action)
            putExtra(MainActivity.EXTRA_DEEP_PAYLOAD, payload)
        }
        return PendingIntent.getActivity(
            context,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun configIntentPending(context: Context, appWidgetId: Int): PendingIntent {
        val intent = Intent(context, WidgetConfigActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
            data = Uri.parse(toUri(Intent.URI_INTENT_SCHEME))
        }
        return PendingIntent.getActivity(
            context,
            appWidgetId + 9000,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }
}

object WidgetTheme {
    fun isDark(context: Context, themePref: String): Boolean {
        return when (themePref) {
            "dark" -> true
            "light" -> false
            else -> {
                val mask = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
                mask == Configuration.UI_MODE_NIGHT_YES
            }
        }
    }

    fun parseColorSafe(hex: String?, fallback: Int): Int {
        if (hex.isNullOrBlank()) return fallback
        return try {
            Color.parseColor(hex.trim())
        } catch (_: Exception) {
            fallback
        }
    }

    fun fgContrast(bgColor: Int): Int {
        val r = Color.red(bgColor)
        val g = Color.green(bgColor)
        val b = Color.blue(bgColor)
        val lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255.0
        return if (lum > 0.62) Color.parseColor("#191F28") else Color.WHITE
    }

    fun parseCssLinearGrad(css: String?): Pair<Int, Int>? {
        if (css.isNullOrBlank()) return null
        val regex = Regex("#[0-9a-fA-F]{6}")
        val matches = regex.findAll(css).map { it.value }.toList()
        return if (matches.size >= 2) {
            try {
                Color.parseColor(matches.first()) to Color.parseColor(matches.last())
            } catch (_: Exception) {
                null
            }
        } else null
    }
}

object LiveCalc {
    data class LiveMil(
        val configured: Boolean,
        val pct: Double,
        val rank: String,
        val branch: String,
        val doneDays: Int = 0,
        val totalDays: Int = 0,
        val leftDays: Int = 0
    )

    fun calcMilitary(m: MilitarySnapshot): LiveMil {
        if (!m.configured || m.enlist.isBlank() || m.discharge.isBlank()) {
            return LiveMil(false, 0.0, "", m.branch, 0, 0, 0)
        }
        return try {
            val zone = ZoneId.systemDefault()
            val startDate = LocalDate.parse(m.enlist)
            val endDate = LocalDate.parse(m.discharge)
            val startMs = startDate.atStartOfDay(zone).toInstant().toEpochMilli()
            val endMs = endDate.atStartOfDay(zone).toInstant().toEpochMilli()
            val total = max(1L, endMs - startMs)
            val nowMs = System.currentTimeMillis()
            val elapsed = (nowMs - startMs).coerceIn(0L, total)
            val pct = (elapsed.toDouble() / total.toDouble()) * 100.0
            val totalDays = max(1, kotlin.math.round(total.toDouble() / 86_400_000.0).toInt())
            val doneDays = kotlin.math.floor((nowMs - startMs).toDouble() / 86_400_000.0).toInt().coerceIn(0, totalDays)
            val leftDays = ChronoUnit.DAYS.between(LocalDate.now(), endDate).toInt()
            val todayStr = LocalDate.now().toString()
            var rank = "이병"
            val steps = listOf(
                "이병" to m.enlist,
                "일병" to m.rankPfc,
                "상병" to m.rankCpl,
                "병장" to m.rankSgt,
                "전역" to m.discharge
            )
            for ((name, d) in steps) {
                if (d.isNotBlank() && todayStr >= d) rank = name
            }
            LiveMil(true, pct, rank, m.branch, doneDays, totalDays, leftDays)
        } catch (_: Exception) {
            LiveMil(m.configured, m.pct, m.rank, m.branch, 0, 0, 0)
        }
    }

    data class LiveMilSched(
        val hasSched: Boolean,
        val schedName: String,
        val isHol: Boolean,
        val cur: MilitarySlot?,
        val next: MilitarySlot?,
        val progPct: Double,
        val remMin: Int
    )

    private fun hmToSec(hm: String): Int {
        val parts = hm.split(":")
        val h = parts.getOrNull(0)?.toIntOrNull() ?: 0
        val m = parts.getOrNull(1)?.toIntOrNull() ?: 0
        return h * 3600 + m * 60
    }

    private data class SlotMatch(val cur: MilitarySlot, val prog: Double, val remMin: Int)

    private fun matchSlotAtSec(list: List<MilitarySlot>, nowSec: Int): SlotMatch? {
        for (s in list) {
            val st = hmToSec(s.start)
            var en = hmToSec(s.end)
            if (en == st) en = st + 1800
            if (en > st) {
                if (nowSec in st until en) {
                    val prog = (((nowSec - st).toDouble() / (en - st).toDouble()) * 100.0).coerceIn(0.0, 100.0)
                    val remMin = ceil((en - nowSec) / 60.0).toInt().coerceAtLeast(1)
                    return SlotMatch(s, prog, remMin)
                }
            } else {
                val dur = (en + 86400) - st
                if (nowSec >= st) {
                    val prog = (((nowSec - st).toDouble() / dur.toDouble()) * 100.0).coerceIn(0.0, 100.0)
                    val remMin = ceil(((en + 86400) - nowSec) / 60.0).toInt().coerceAtLeast(1)
                    return SlotMatch(s, prog, remMin)
                } else if (nowSec < en) {
                    val prog = ((((nowSec + 86400) - st).toDouble() / dur.toDouble()) * 100.0).coerceIn(0.0, 100.0)
                    val remMin = ceil((en - nowSec) / 60.0).toInt().coerceAtLeast(1)
                    return SlotMatch(s, prog, remMin)
                }
            }
        }
        return null
    }

    fun calcMilitarySchedule(m: MilitarySnapshot): LiveMilSched {
        val dw = LocalDate.now().dayOfWeek
        val isHol = (dw == DayOfWeek.SATURDAY || dw == DayOfWeek.SUNDAY)
        val list = if (isHol && m.holidaySlots.isNotEmpty()) m.holidaySlots else m.weekdaySlots
        if (list.isEmpty()) {
            return LiveMilSched(
                hasSched = false,
                schedName = m.schedName,
                isHol = isHol,
                cur = null,
                next = null,
                progPct = 0.0,
                remMin = 0
            )
        }
        val nowT = LocalTime.now()
        val nowSec = nowT.hour * 3600 + nowT.minute * 60 + nowT.second
        val hit = if (isHol) {
            matchSlotAtSec(list.filter { it.kind == "hl" }, nowSec)
                ?: matchSlotAtSec(list.filter { it.kind != "hl" }, nowSec)
        } else {
            matchSlotAtSec(list, nowSec)
        }

        var nextSlot: MilitarySlot? = null
        var bestDelta = 86401
        val cur = hit?.cur
        for (s in list) {
            if (cur != null && s.id == cur.id && s.start == cur.start && s.kind == cur.kind) continue
            val st2 = hmToSec(s.start)
            var delta = st2 - nowSec
            if (delta <= 0) delta += 86400
            if (delta < bestDelta) {
                bestDelta = delta
                nextSlot = s
            }
        }

        return LiveMilSched(
            hasSched = true,
            schedName = m.schedName.ifBlank { "기본 일과" },
            isHol = isHol,
            cur = cur,
            next = nextSlot,
            progPct = hit?.prog ?: 0.0,
            remMin = hit?.remMin ?: 0
        )
    }

    fun calcDdayLabel(d: DdayItem): String {
        val today = LocalDate.now()
        if (d.date.isBlank()) return d.label
        return try {
            if (d.cal == "lunar") {
                if (d.targetSolar.isNotBlank()) {
                    val target = LocalDate.parse(d.targetSolar)
                    if (d.mode == "count") {
                        val diff = ChronoUnit.DAYS.between(target, today) + 1
                        return if (diff > 0) "${diff}일" else "D-${1 - diff}"
                    }
                    val dl = ChronoUnit.DAYS.between(today, target)
                    if (d.mode == "dday") {
                        return when {
                            dl == 0L -> "D-Day"
                            dl > 0L -> "D-$dl"
                            else -> "D+${-dl}"
                        }
                    }
                    if (dl >= 0L) return if (dl == 0L) "D-Day" else "D-$dl"
                }
                return d.label
            }

            val base = LocalDate.parse(d.date)
            when (d.mode) {
                "count" -> {
                    val df = ChronoUnit.DAYS.between(base, today) + 1
                    if (df > 0) "${df}일" else "D-${1 - df}"
                }
                "yearly" -> {
                    var cand = safeDate(today.year, base.monthValue, base.dayOfMonth)
                    if (cand.isBefore(today)) {
                        cand = safeDate(today.year + 1, base.monthValue, base.dayOfMonth)
                    }
                    val df = ChronoUnit.DAYS.between(today, cand)
                    if (df == 0L) "D-Day" else "D-$df"
                }
                "monthly" -> {
                    var cand = safeDate(today.year, today.monthValue, base.dayOfMonth)
                    if (cand.isBefore(today)) {
                        val nextM = today.plusMonths(1)
                        cand = safeDate(nextM.year, nextM.monthValue, base.dayOfMonth)
                    }
                    val df = ChronoUnit.DAYS.between(today, cand)
                    if (df == 0L) "D-Day" else "D-$df"
                }
                else -> {
                    val df = ChronoUnit.DAYS.between(today, base)
                    when {
                        df == 0L -> "D-Day"
                        df > 0L -> "D-$df"
                        else -> "D+${-df}"
                    }
                }
            }
        } catch (_: Exception) {
            d.label
        }
    }

    private fun safeDate(year: Int, month: Int, day: Int): LocalDate {
        val len = LocalDate.of(year, month, 1).lengthOfMonth()
        return LocalDate.of(year, month, minOf(day, len))
    }
}

object DdayImageCache {
    private fun cacheFile(context: Context, key: String): File {
        val dir = File(context.filesDir, "dday_bg")
        if (!dir.exists()) dir.mkdirs()
        val md = MessageDigest.getInstance("SHA-1").digest(key.toByteArray())
        val hex = md.joinToString("") { String.format(Locale.US, "%02x", it) }
        return File(dir, "$hex.img")
    }

    fun getCachedBitmap(context: Context, src: String?): Bitmap? {
        if (src.isNullOrBlank()) return null
        if (src.startsWith("data:image/", ignoreCase = true)) {
            val comma = src.indexOf(',')
            if (comma > 0) {
                return try {
                    val bytes = Base64.decode(src.substring(comma + 1), Base64.DEFAULT)
                    BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                } catch (_: Exception) {
                    null
                }
            }
        }
        val f = cacheFile(context, src)
        if (!f.exists() || f.length() == 0L) return null
        return try {
            BitmapFactory.decodeFile(f.absolutePath)
        } catch (_: Exception) {
            null
        }
    }

    fun prefetchAll(context: Context, ddays: List<DdayItem>, onComplete: () -> Unit) {
        val urls = ddays.mapNotNull {
            if (it.bgType == "image" && it.bgImage.startsWith("http", ignoreCase = true)) it.bgImage else null
        }.distinct()
        if (urls.isEmpty()) return
        val missing = urls.filter { !cacheFile(context, it).exists() }
        if (missing.isEmpty()) return
        thread(isDaemon = true) {
            var anySaved = false
            for (u in missing) {
                try {
                    val conn = (URL(u).openConnection() as HttpURLConnection).apply {
                        connectTimeout = 8000
                        readTimeout = 8000
                    }
                    if (conn.responseCode in 200..299) {
                        val bytes = conn.inputStream.use { it.readBytes() }
                        if (bytes.isNotEmpty()) {
                            cacheFile(context, u).writeBytes(bytes)
                            anySaved = true
                        }
                    }
                } catch (_: Exception) {
                }
            }
            if (anySaved) onComplete()
        }
    }
}
