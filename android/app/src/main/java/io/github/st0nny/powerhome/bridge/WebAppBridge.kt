package io.github.st0nny.powerhome.bridge

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import io.github.st0nny.powerhome.BuildConfig
import io.github.st0nny.powerhome.MainActivity
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.alarms.AlarmScheduler
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.AlarmSpec
import io.github.st0nny.powerhome.model.SnapshotData
import io.github.st0nny.powerhome.widgets.DdayImageCache
import io.github.st0nny.powerhome.widgets.DdayWidgetProvider
import io.github.st0nny.powerhome.widgets.WidgetUpdater
import org.json.JSONObject
import java.io.BufferedReader
import java.io.File
import java.io.InputStreamReader
import java.io.RandomAccessFile
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import kotlin.concurrent.thread

class WebAppBridge(
    private val context: Context,
    private val onThemeSync: (Boolean) -> Unit,
    private val onGoogleSignIn: () -> Unit,
    private val onRequestNotifPerm: () -> Unit = {},
    private val onOpenNotifSettings: () -> Unit = {},
    private val onOpenExactAlarmSettings: () -> Unit = {},
    private val onInstallApk: (File) -> Unit = {},
    private val onEvalJs: (String) -> Unit = {}
) {
    private val prefs = AppPrefs(context)
    private val mainHandler = Handler(Looper.getMainLooper())
    @Volatile
    private var isUpdatingApk = false

    @JavascriptInterface
    fun syncSnapshots(json: String) {
        if (json.isBlank()) return
        prefs.saveSnapshotsRaw(json)
        val snap = SnapshotData.fromJson(json)
        DdayImageCache.prefetchAll(context, snap.ddays) {
            mainHandler.post { DdayWidgetProvider.updateAll(context) }
        }
        mainHandler.post {
            WidgetUpdater.updateAll(context)
        }
    }

    @JavascriptInterface
    fun syncAlarms(json: String) {
        prefs.saveAlarmsRaw(json)
        val specs = AlarmSpec.listFromJson(json)
        AlarmScheduler.syncAlarms(context, specs)
    }

    @JavascriptInterface
    fun haptic(phase: String) {
        val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            vm?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
        if (vibrator == null || !vibrator.hasVibrator()) return

        val effect = when (phase) {
            "start" -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK)
                } else {
                    VibrationEffect.createOneShot(22L, VibrationEffect.DEFAULT_AMPLITUDE)
                }
            }
            "move" -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK)
                } else {
                    VibrationEffect.createOneShot(12L, 110)
                }
            }
            "drop" -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK)
                } else {
                    VibrationEffect.createOneShot(18L, 170)
                }
            }
            else -> VibrationEffect.createOneShot(16L, VibrationEffect.DEFAULT_AMPLITUDE)
        }
        try {
            vibrator.vibrate(effect)
        } catch (_: Exception) {
        }
    }

    @JavascriptInterface
    fun saveToDownloads(fileName: String, mimeType: String, content: String): Boolean {
        return saveBytesToDownloads(context, fileName, mimeType, decodeContent(content))
    }

    @JavascriptInterface
    fun requestGoogleSignIn() {
        mainHandler.post { onGoogleSignIn() }
    }

    @JavascriptInterface
    fun hasNotificationPermission(): Boolean {
        return NotificationManagerCompat.from(context).areNotificationsEnabled()
    }

    @JavascriptInterface
    fun requestNotificationPermission() {
        mainHandler.post { onRequestNotifPerm() }
    }

    @JavascriptInterface
    fun openNotificationSettings() {
        mainHandler.post { onOpenNotifSettings() }
    }

    @JavascriptInterface
    fun openExactAlarmSettings() {
        mainHandler.post { onOpenExactAlarmSettings() }
    }

    @JavascriptInterface
    fun sendTestNotification(): Boolean {
        AlarmScheduler.ensureChannels(context)
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return false
        val pi = PendingIntent.getActivity(
            context,
            9999,
            Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val n = NotificationCompat.Builder(context, AlarmScheduler.CHANNEL_TODO)
            .setSmallIcon(R.drawable.ic_stat_powerhome)
            .setContentTitle("powerHOME 테스트 알림")
            .setContentText("알림이 정상적으로 동작하고 있어요.")
            .setAutoCancel(true)
            .setContentIntent(pi)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
        nm.notify(9999, n)
        return true
    }

    @JavascriptInterface
    fun fetchPageThumbnailAsync(reqId: String, rawUrl: String) {
        if (reqId.isBlank() || rawUrl.isBlank()) return
        thread(isDaemon = true) {
            val thumb = extractHeadThumbnail(rawUrl)
            mainHandler.post {
                val safeReq = JSONObject.quote(reqId)
                val safeThumb = if (thumb != null) JSONObject.quote(thumb) else "null"
                onEvalJs("window.__phNative && window.__phNative.onThumbResult && window.__phNative.onThumbResult($safeReq, $safeThumb);")
            }
        }
    }

    @JavascriptInterface
    fun hasExactAlarms(): Boolean {
        return AlarmScheduler.canScheduleExact(context)
    }

    @JavascriptInterface
    fun onThemeChanged(isDark: Boolean, mode: String) {
        prefs.setThemeDark(isDark, mode)
        mainHandler.post {
            onThemeSync(isDark)
            WidgetUpdater.updateAll(context)
        }
    }

    @JavascriptInterface
    fun consumePendingActions(): String {
        return prefs.consumePendingActionsJson()
    }

    @JavascriptInterface
    fun readSharedFileChunk(fileId: String, offset: Int, length: Int): String {
        val target = resolveSafeSharedFile(fileId) ?: return ""
        if (!target.exists() || !target.isFile || offset < 0) return ""
        val maxChunk = length.coerceIn(1, 512 * 1024)
        return try {
            RandomAccessFile(target, "r").use { raf ->
                val fileLen = raf.length()
                if (offset.toLong() >= fileLen) return ""
                raf.seek(offset.toLong())
                val toRead = minOf(maxChunk.toLong(), fileLen - offset.toLong()).toInt()
                val buf = ByteArray(toRead)
                var readTotal = 0
                while (readTotal < toRead) {
                    val r = raf.read(buf, readTotal, toRead - readTotal)
                    if (r <= 0) break
                    readTotal += r
                }
                if (readTotal <= 0) "" else Base64.encodeToString(buf, 0, readTotal, Base64.NO_WRAP)
            }
        } catch (_: Exception) {
            ""
        }
    }

    @JavascriptInterface
    fun deleteSharedFile(fileId: String) {
        val target = resolveSafeSharedFile(fileId) ?: return
        try {
            if (target.exists() && target.isFile) target.delete()
        } catch (_: Exception) {
        }
    }

    private fun resolveSafeSharedFile(fileId: String): File? {
        if (fileId.isBlank() || fileId.length > 128) return null
        if (fileId.contains("..") || fileId.contains('/') || fileId.contains('\\')) return null
        if (!SAFE_SHARED_ID_REGEX.matches(fileId)) return null
        val dir = File(context.cacheDir, SHARED_INCOMING_DIR)
        val target = File(dir, fileId)
        return try {
            val dirPath = dir.canonicalPath + File.separator
            if (target.canonicalPath.startsWith(dirPath)) target else null
        } catch (_: Exception) {
            null
        }
    }

    @JavascriptInterface
    fun getAppVersion(): String {
        return BuildConfig.VERSION_NAME
    }

    @JavascriptInterface
    fun getAppVersionCode(): Int {
        return BuildConfig.VERSION_CODE
    }

    @JavascriptInterface
    fun checkAppUpdateAsync() {
        thread(isDaemon = true) {
            val resObj = JSONObject()
            try {
                val url = "$UPDATE_VERSION_URL?t=${System.currentTimeMillis()}"
                val conn = openGithubConnection(url, "application/json", 8000)
                if (conn == null) {
                    resObj.put("ok", false)
                    resObj.put("error", "release_not_found")
                } else {
                    try {
                        val body = conn.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
                        val parsed = JSONObject(body)
                        val latestCode = parsed.optInt("versionCode", 0)
                        val latestName = parsed.optString("versionName", "")
                        val apkUrl = parsed.optString("apkUrl", UPDATE_APK_URL).trim()
                        val safeApk = isAllowedUpdateUrl(apkUrl)
                        resObj.put("ok", true)
                        resObj.put("currentCode", BuildConfig.VERSION_CODE)
                        resObj.put("currentName", BuildConfig.VERSION_NAME)
                        resObj.put("latestCode", latestCode)
                        resObj.put("latestName", latestName)
                        resObj.put("apkUrl", if (safeApk) apkUrl else UPDATE_APK_URL)
                        resObj.put("hasUpdate", latestCode > BuildConfig.VERSION_CODE && safeApk)
                    } finally {
                        conn.disconnect()
                    }
                }
            } catch (_: Exception) {
                resObj.put("ok", false)
                resObj.put("error", "network")
            }
            val jsArg = JSONObject.quote(resObj.toString())
            mainHandler.post {
                onEvalJs("window.__phNative && window.__phNative.onUpdateCheckResult && window.__phNative.onUpdateCheckResult($jsArg);")
            }
        }
    }

    @JavascriptInterface
    fun downloadAndInstallUpdateAsync(rawApkUrl: String) {
        if (isUpdatingApk) return
        val targetUrl = rawApkUrl.trim().ifBlank { UPDATE_APK_URL }
        if (!isAllowedUpdateUrl(targetUrl)) {
            mainHandler.post {
                onEvalJs("window.__phNative && window.__phNative.onUpdateProgress && window.__phNative.onUpdateProgress(-1, 'error');")
            }
            return
        }
        isUpdatingApk = true
        thread(isDaemon = true) {
            var conn: HttpURLConnection? = null
            try {
                emitUpdateProgress(0, "downloading")
                conn = openGithubConnection(targetUrl, "application/vnd.android.package-archive", 25000)
                if (conn == null) {
                    emitUpdateProgress(-1, "error")
                    return@thread
                }
                val updatesDir = File(context.cacheDir, "updates").apply { mkdirs() }
                updatesDir.listFiles()?.forEach { old -> old.delete() }
                val tmpFile = File(updatesDir, "powerHOME-update.apk.tmp")
                val outFile = File(updatesDir, "powerHOME-update.apk")
                val totalLen = conn.contentLengthLong
                var downloaded = 0L
                var lastPct = -1
                var lastEmit = 0L

                conn.inputStream.use { input ->
                    tmpFile.outputStream().use { output ->
                        val buf = ByteArray(16 * 1024)
                        while (true) {
                            val read = input.read(buf)
                            if (read <= 0) break
                            output.write(buf, 0, read)
                            downloaded += read
                            val now = System.currentTimeMillis()
                            if (totalLen > 0L) {
                                val pct = ((downloaded * 100L) / totalLen).toInt().coerceIn(0, 99)
                                if (pct != lastPct && (now - lastEmit >= 120L || pct - lastPct >= 3)) {
                                    lastPct = pct
                                    lastEmit = now
                                    emitUpdateProgress(pct, "downloading")
                                }
                            } else if (now - lastEmit >= 250L) {
                                lastEmit = now
                                emitUpdateProgress(50, "downloading")
                            }
                        }
                    }
                }
                if (!tmpFile.renameTo(outFile) || !outFile.exists() || outFile.length() < 1024L) {
                    tmpFile.delete()
                    emitUpdateProgress(-1, "error")
                    return@thread
                }
                emitUpdateProgress(100, "installing")
                mainHandler.post { onInstallApk(outFile) }
            } catch (_: Exception) {
                emitUpdateProgress(-1, "error")
            } finally {
                conn?.disconnect()
                isUpdatingApk = false
            }
        }
    }

    private fun emitUpdateProgress(pct: Int, status: String) {
        val safeStatus = JSONObject.quote(status)
        mainHandler.post {
            onEvalJs("window.__phNative && window.__phNative.onUpdateProgress && window.__phNative.onUpdateProgress($pct, $safeStatus);")
        }
    }

    companion object {
        const val SHARED_INCOMING_DIR = "shared_incoming"
        private val SAFE_SHARED_ID_REGEX = Regex("^[a-zA-Z0-9._-]+$")
        private const val UPDATE_VERSION_URL =
            "https://github.com/st0nny/newmyapp/releases/download/latest-apk/apk-version.json"
        private const val UPDATE_APK_URL =
            "https://github.com/st0nny/newmyapp/releases/download/latest-apk/powerHOME.apk"

        private fun isAllowedUpdateUrl(rawUrl: String): Boolean {
            return try {
                val uri = URI(rawUrl)
                val scheme = uri.scheme?.lowercase() ?: ""
                val host = uri.host?.lowercase() ?: ""
                scheme == "https" && (
                    host == "github.com" ||
                        host.endsWith(".github.com") ||
                        host == "githubusercontent.com" ||
                        host.endsWith(".githubusercontent.com")
                    )
            } catch (_: Exception) {
                false
            }
        }

        private fun openGithubConnection(rawUrl: String, accept: String, readTimeoutMs: Int): HttpURLConnection? {
            var currentUrl = rawUrl
            var redirects = 0
            while (redirects < 6) {
                if (!isAllowedUpdateUrl(currentUrl)) return null
                val conn = (URL(currentUrl).openConnection() as HttpURLConnection).apply {
                    instanceFollowRedirects = false
                    connectTimeout = 10000
                    readTimeout = readTimeoutMs
                    setRequestProperty("User-Agent", "powerHOME-Android/${BuildConfig.VERSION_CODE}")
                    setRequestProperty("Accept", accept)
                    setRequestProperty("Cache-Control", "no-cache")
                }
                val code = conn.responseCode
                if (code in 301..308) {
                    val loc = conn.getHeaderField("Location")
                    conn.disconnect()
                    if (loc.isNullOrBlank()) return null
                    currentUrl = resolveUrl(currentUrl, loc)
                    redirects++
                    continue
                }
                if (code !in 200..299) {
                    conn.disconnect()
                    return null
                }
                return conn
            }
            return null
        }
        private fun extractHeadThumbnail(rawUrl: String): String? {
            var currentUrl = rawUrl.trim()
            if (!currentUrl.startsWith("http://", ignoreCase = true) &&
                !currentUrl.startsWith("https://", ignoreCase = true)
            ) {
                currentUrl = "https://$currentUrl"
            }

            var conn: HttpURLConnection? = null
            var redirectCount = 0
            while (redirectCount < 5) {
                try {
                    val url = URL(currentUrl)
                    conn = (url.openConnection() as HttpURLConnection).apply {
                        instanceFollowRedirects = false
                        connectTimeout = 7000
                        readTimeout = 7000
                        setRequestProperty(
                            "User-Agent",
                            "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36"
                        )
                        setRequestProperty("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
                    }
                    val code = conn.responseCode
                    if (code in 301..308) {
                        val loc = conn.getHeaderField("Location") ?: break
                        currentUrl = resolveUrl(currentUrl, loc)
                        conn.disconnect()
                        redirectCount++
                        continue
                    }
                    if (code !in 200..299) {
                        conn.disconnect()
                        return null
                    }
                    break
                } catch (_: Exception) {
                    conn?.disconnect()
                    return null
                }
            }

            val activeConn = conn ?: return null
            val htmlChunk = StringBuilder()
            try {
                val reader = BufferedReader(InputStreamReader(activeConn.inputStream, Charsets.UTF_8))
                val buffer = CharArray(4096)
                var bytesReadTotal = 0
                while (bytesReadTotal < 200_000) {
                    val read = reader.read(buffer)
                    if (read == -1) break
                    htmlChunk.append(buffer, 0, read)
                    bytesReadTotal += read
                    if (htmlChunk.contains("</head>", ignoreCase = true) || htmlChunk.contains("<body", ignoreCase = true)) {
                        break
                    }
                }
            } catch (_: Exception) {
            } finally {
                activeConn.disconnect()
            }

            val html = htmlChunk.toString()
            val patterns = listOf(
                Regex("""<meta[^>]+property=["']og:image:secure_url["'][^>]+content=["']([^"']+)["']""", RegexOption.IGNORE_CASE),
                Regex("""<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image:secure_url["']""", RegexOption.IGNORE_CASE),
                Regex("""<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']""", RegexOption.IGNORE_CASE),
                Regex("""<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']""", RegexOption.IGNORE_CASE),
                Regex("""<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']""", RegexOption.IGNORE_CASE),
                Regex("""<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image["']""", RegexOption.IGNORE_CASE),
                Regex("""<meta[^>]+itemprop=["']image["'][^>]+content=["']([^"']+)["']""", RegexOption.IGNORE_CASE),
                Regex("""<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']""", RegexOption.IGNORE_CASE),
                Regex("""<link[^>]+rel=["']apple-touch-icon["'][^>]+href=["']([^"']+)["']""", RegexOption.IGNORE_CASE)
            )

            for (p in patterns) {
                val m = p.find(html)
                if (m != null) {
                    val rawFound = unescapeHtml(m.groupValues[1].trim())
                    if (rawFound.isNotBlank()) {
                        return resolveUrl(currentUrl, rawFound)
                    }
                }
            }
            return null
        }

        private fun resolveUrl(baseUrl: String, relOrAbs: String): String {
            return try {
                val base = URI(baseUrl)
                base.resolve(relOrAbs).toString()
            } catch (_: Exception) {
                if (relOrAbs.startsWith("//")) "https:$relOrAbs" else relOrAbs
            }
        }

        private fun unescapeHtml(input: String): String {
            return input
                .replace("&amp;", "&")
                .replace("&quot;", "\"")
                .replace("&apos;", "'")
                .replace("&#39;", "'")
                .replace("&lt;", "<")
                .replace("&gt;", ">")
        }

        private fun sanitizeFileName(raw: String): String {
            val base = raw.substringAfterLast('/').substringAfterLast('\\').trim()
            return base.replace(Regex("[\\\\/:*?\"<>|]"), "_").ifBlank { "powerhome-backup.json" }
        }

        private fun decodeContent(content: String): ByteArray {
            if (content.startsWith("data:", ignoreCase = true)) {
                val idx = content.indexOf(";base64,")
                if (idx > 0) {
                    return try {
                        Base64.decode(content.substring(idx + 8), Base64.DEFAULT)
                    } catch (_: Exception) {
                        content.toByteArray(Charsets.UTF_8)
                    }
                }
            }
            return content.toByteArray(Charsets.UTF_8)
        }

        fun saveBytesToDownloads(
            context: Context,
            rawName: String,
            mimeType: String,
            bytes: ByteArray
        ): Boolean {
            val cleanName = sanitizeFileName(rawName)
            val safeMime = mimeType.ifBlank { "application/octet-stream" }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                return try {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, cleanName)
                        put(MediaStore.Downloads.MIME_TYPE, safeMime)
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                        put(MediaStore.Downloads.IS_PENDING, 1)
                    }
                    val resolver = context.contentResolver
                    val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                        ?: return false
                    resolver.openOutputStream(uri)?.use { out ->
                        out.write(bytes)
                    } ?: run {
                        resolver.delete(uri, null, null)
                        return false
                    }
                    values.clear()
                    values.put(MediaStore.Downloads.IS_PENDING, 0)
                    resolver.update(uri, values, null, null)
                    true
                } catch (_: Exception) {
                    false
                }
            }

            return try {
                @Suppress("DEPRECATION")
                val pubDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                val targetDir = if (pubDir != null && (pubDir.exists() || pubDir.mkdirs()) && pubDir.canWrite()) {
                    pubDir
                } else {
                    context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS) ?: context.filesDir
                }
                if (!targetDir.exists()) targetDir.mkdirs()
                val outFile = uniqueFile(targetDir, cleanName)
                outFile.writeBytes(bytes)
                true
            } catch (_: Exception) {
                false
            }
        }

        private fun uniqueFile(dir: File, name: String): File {
            var candidate = File(dir, name)
            if (!candidate.exists()) return candidate
            val dot = name.lastIndexOf('.')
            val stem = if (dot > 0) name.substring(0, dot) else name
            val ext = if (dot > 0) name.substring(dot) else ""
            var i = 1
            while (candidate.exists()) {
                candidate = File(dir, "${stem}_$i$ext")
                i++
            }
            return candidate
        }
    }
}
