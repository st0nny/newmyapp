package io.github.st0nny.powerhome.weather

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.WeatherSnapshot
import io.github.st0nny.powerhome.widgets.MilitaryRateWidgetProvider
import io.github.st0nny.powerhome.widgets.WeatherWidgetProvider
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.Instant
import java.time.ZoneOffset
import java.util.Locale
import java.util.concurrent.TimeUnit
import kotlin.math.roundToInt

class WeatherWorker(
    context: Context,
    params: WorkerParameters
) : Worker(context, params) {

    override fun doWork(): Result {
        val prefs = AppPrefs(applicationContext)
        val snap = prefs.getSnapshots()
        val lat = snap.weather.lat
        val lon = snap.weather.lon
        val locName = snap.weather.locName.ifBlank { "서울" }

        return try {
            val api = "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon" +
                "&hourly=temperature_2m,precipitation_probability,precipitation,rain,snowfall,weather_code" +
                "&daily=temperature_2m_max,temperature_2m_min&timezone=auto&past_days=1&forecast_days=9"
            val conn = (URL(api).openConnection() as HttpURLConnection).apply {
                connectTimeout = 8000
                readTimeout = 8000
                requestMethod = "GET"
            }
            val code = conn.responseCode
            if (code !in 200..299) return Result.retry()
            val body = conn.inputStream.bufferedReader().use { it.readText() }
            val json = JSONObject(body)
            val parsed = analyzeOpenMeteo(json, locName, lat, lon) ?: return Result.retry()
            prefs.saveWeatherOverride(parsed)
            WeatherWidgetProvider.updateAll(applicationContext)
            MilitaryRateWidgetProvider.updateAll(applicationContext)
            Result.success()
        } catch (_: Exception) {
            Result.retry()
        }
    }

    private fun wcode(c: Int): String = when {
        c == 0 -> "☀️"
        c <= 2 -> "🌤️"
        c == 3 -> "☁️"
        c <= 48 -> "🌫️"
        c <= 57 -> "🌦️"
        c <= 67 -> "🌧️"
        c <= 77 -> "❄️"
        c <= 82 -> "🌦️"
        c <= 86 -> "🌨️"
        else -> "⛈️"
    }

    private fun analyzeOpenMeteo(
        json: JSONObject,
        locName: String,
        lat: Double,
        lon: Double
    ): WeatherSnapshot? {
        val h = json.optJSONObject("hourly") ?: return null
        val times = h.optJSONArray("time") ?: return null
        val temps = h.optJSONArray("temperature_2m") ?: return null
        val probs = h.optJSONArray("precipitation_probability")
        val precs = h.optJSONArray("precipitation")
        val rains = h.optJSONArray("rain")
        val snows = h.optJSONArray("snowfall")
        val codes = h.optJSONArray("weather_code")

        val offSec = json.optInt("utc_offset_seconds", 32400)
        val locDt = Instant.now().atOffset(ZoneOffset.ofTotalSeconds(offSec))
        val locDay = String.format(Locale.US, "%04d-%02d-%02d", locDt.year, locDt.monthValue, locDt.dayOfMonth)
        val locHr = locDt.hour
        val hrStr = String.format(Locale.US, "%02d:00", locHr)
        val targetIso = "${locDay}T$hrStr"

        var startIdx = -1
        for (i in 0 until times.length()) {
            if (times.optString(i) == targetIso) {
                startIdx = i
                break
            }
        }
        if (startIdx < 0) {
            for (i in 0 until times.length()) {
                val ts = times.optString(i)
                if (ts.length >= 16 && ts.substring(0, 10) >= locDay && ts.substring(11, 16) == hrStr) {
                    startIdx = i
                    break
                }
            }
        }
        if (startIdx < 0) startIdx = minOf(locHr, maxOf(0, temps.length() - 24))
        val endIdx = minOf(temps.length(), startIdx + 24)

        var minT = Double.MAX_VALUE
        var maxT = -Double.MAX_VALUE
        var curT = 0
        var curCode = 0
        var maxProb = 0
        var hasSnow = false
        var hasRain = false

        data class Range(
            val startLabel: String,
            val startDayTag: String,
            var endLabel: String,
            var endDayTag: String,
            var endHr: Int,
            val kind: String,
            val icon: String
        )

        val ranges = mutableListOf<Range>()
        var curRange: Range? = null

        for (i in startIdx until endIdx) {
            val tp = if (!temps.isNull(i)) temps.optDouble(i) else null
            if (tp != null) {
                if (tp < minT) minT = tp
                if (tp > maxT) maxT = tp
            }
            val prob = probs?.optInt(i, 0) ?: 0
            val prec = precs?.optDouble(i, 0.0) ?: 0.0
            val rain = rains?.optDouble(i, 0.0) ?: 0.0
            val snow = snows?.optDouble(i, 0.0) ?: 0.0
            val wCode = codes?.optInt(i, 0) ?: 0
            if (i == startIdx) {
                curT = tp?.roundToInt() ?: 0
                curCode = wCode
            }
            if (prob > maxProb) maxProb = prob

            val tm = times.optString(i, "")
            val dPart = if (tm.length >= 10) tm.substring(0, 10) else ""
            val hh = if (tm.length >= 13) tm.substring(11, 13).toIntOrNull() ?: ((locHr + (i - startIdx)) % 24) else ((locHr + (i - startIdx)) % 24)
            val dayTag = if (dPart.isNotEmpty() && dPart != locDay) "내일 " else ""
            val label = "${dayTag}${hh}시"

            val isSnowCode = (wCode in 71..77) || wCode == 85 || wCode == 86
            val isRainCode = (wCode in 51..67) || (wCode in 80..82) || wCode >= 95
            val hasAmt = prec >= 0.05 || snow >= 0.05
            val wet = hasAmt || isSnowCode || isRainCode || prob >= 40

            if (wet) {
                val kind: String
                val icon: String
                if ((snow >= 0.05 && rain >= 0.05) || (isSnowCode && rain >= 0.1)) {
                    kind = "눈·비"; icon = "🌨️"; hasSnow = true; hasRain = true
                } else if (snow >= 0.05 || isSnowCode) {
                    kind = "눈"; icon = "❄️"; hasSnow = true
                } else {
                    kind = "비"; icon = if (wCode >= 95) "⛈️" else "🌧️"; hasRain = true
                }
                if (curRange != null && curRange.kind == kind) {
                    curRange.endLabel = label
                    curRange.endDayTag = dayTag
                    curRange.endHr = hh
                } else {
                    curRange = Range(label, dayTag, label, dayTag, hh, kind, icon)
                    ranges.add(curRange)
                }
            } else {
                curRange = null
            }
        }

        if (minT == Double.MAX_VALUE) minT = 0.0
        if (maxT == -Double.MAX_VALUE) maxT = 0.0
        val minInt = minT.roundToInt()
        val maxInt = maxT.roundToInt()

        val rangeTexts = ranges.map { rg ->
            if (rg.startLabel == rg.endLabel) {
                "${rg.startLabel} ${rg.kind}"
            } else {
                val endLbl = if (rg.startDayTag == rg.endDayTag) "${rg.endHr}시" else rg.endLabel
                "${rg.startLabel}~${endLbl} ${rg.kind}"
            }
        }

        val evIcon: String
        val evHead: String
        val evText: String
        if (ranges.isEmpty()) {
            evIcon = "☂️"
            evHead = "24시간 눈·비" + if (maxProb > 0) " · 최대 $maxProb%" else ""
            evText = "눈·비 예보 없음"
        } else {
            val kLbl = if (hasSnow && hasRain) "눈·비" else if (hasSnow) "눈" else "비"
            evIcon = if (hasSnow && hasRain) "🌨️" else if (hasSnow) "❄️" else ranges[0].icon
            evHead = "24시간 $kLbl" + if (maxProb > 0) " · 최대 $maxProb%" else ""
            evText = if (rangeTexts.size <= 2) {
                rangeTexts.joinToString("\n")
            } else {
                val rest = rangeTexts.size - 3
                rangeTexts.take(3).joinToString(" · ") + if (rest > 0) " 외 ${rest}건" else ""
            }
        }

        return WeatherSnapshot(
            available = true,
            locName = locName,
            lat = lat,
            lon = lon,
            ts = System.currentTimeMillis(),
            curTemp = curT,
            curCode = curCode,
            curIcon = wcode(curCode),
            minTemp = minInt,
            maxTemp = maxInt,
            tempHead = "24시간 기온 · 현재 ${curT}°",
            tempRange = "${minInt}° ~ ${maxInt}°",
            evIcon = evIcon,
            evHead = evHead,
            evText = evText,
            hasPrecip = ranges.isNotEmpty()
        )
    }

    companion object {
        private const val PERIODIC_NAME = "powerhome_weather_periodic"
        private const val IMMEDIATE_NAME = "powerhome_weather_immediate"

        fun schedulePeriodic(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()
            val req = PeriodicWorkRequestBuilder<WeatherWorker>(1, TimeUnit.HOURS)
                .setConstraints(constraints)
                .build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                PERIODIC_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                req
            )
        }

        fun runNow(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()
            val req = OneTimeWorkRequestBuilder<WeatherWorker>()
                .setConstraints(constraints)
                .build()
            WorkManager.getInstance(context).enqueueUniqueWork(
                IMMEDIATE_NAME,
                ExistingWorkPolicy.REPLACE,
                req
            )
        }
    }
}
