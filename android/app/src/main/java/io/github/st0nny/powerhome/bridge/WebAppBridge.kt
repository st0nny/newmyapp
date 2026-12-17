package io.github.st0nny.powerhome.bridge

import android.content.ContentValues
import android.content.Context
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
import io.github.st0nny.powerhome.alarms.AlarmScheduler
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.AlarmSpec
import io.github.st0nny.powerhome.model.SnapshotData
import io.github.st0nny.powerhome.widgets.DdayImageCache
import io.github.st0nny.powerhome.widgets.DdayWidgetProvider
import io.github.st0nny.powerhome.widgets.WidgetUpdater
import java.io.File

class WebAppBridge(
    private val context: Context,
    private val onThemeSync: (Boolean) -> Unit,
    private val onGoogleSignIn: () -> Unit
) {
    private val prefs = AppPrefs(context)
    private val mainHandler = Handler(Looper.getMainLooper())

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

    companion object {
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
