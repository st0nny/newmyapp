package io.github.st0nny.powerhome

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.OpenableColumns
import android.provider.Settings
import android.webkit.CookieManager
import android.webkit.DownloadListener
import android.webkit.MimeTypeMap
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.content.IntentCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.lifecycle.lifecycleScope
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import io.github.st0nny.powerhome.alarms.AlarmScheduler
import io.github.st0nny.powerhome.alarms.MidnightRescheduleWorker
import io.github.st0nny.powerhome.bridge.WebAppBridge
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.weather.WeatherWorker
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private lateinit var prefs: AppPrefs
    private lateinit var bridge: WebAppBridge

    private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
    private var pendingInstallApk: File? = null
    private var pageLoaded = false
    private var lastBackAt = 0L

    private val installPermLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        val file = pendingInstallApk
        pendingInstallApk = null
        if (packageManager.canRequestPackageInstalls()) {
            if (file != null && file.exists()) {
                launchApkInstaller(file)
            }
        } else {
            webView.evaluateJavascript(
                "window.__phNative && window.__phNative.onUpdateProgress && window.__phNative.onUpdateProgress(-1, 'permission_denied');",
                null
            )
        }
    }

    private val filePickerLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = fileChooserCallback
        fileChooserCallback = null
        if (cb == null) return@registerForActivityResult
        if (result.resultCode != RESULT_OK || result.data == null) {
            cb.onReceiveValue(null)
            return@registerForActivityResult
        }
        val data = result.data!!
        val uris = mutableListOf<Uri>()
        data.clipData?.let { clip ->
            for (i in 0 until clip.itemCount) {
                clip.getItemAt(i)?.uri?.let { uris.add(it) }
            }
        }
        if (uris.isEmpty()) {
            data.data?.let { uris.add(it) }
        }
        if (uris.isEmpty()) {
            cb.onReceiveValue(null)
            return@registerForActivityResult
        }
        lifecycleScope.launch {
            val cachedUris = withContext(Dispatchers.IO) {
                copyUploadStreamsToCache(uris)
            }
            if (isFinishing || isDestroyed) {
                cb.onReceiveValue(null)
            } else {
                cb.onReceiveValue(if (cachedUris.isEmpty()) null else cachedUris.toTypedArray())
            }
        }
    }

    private var notifPermRequestTime = 0L
    private val notifPermLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        val elapsed = System.currentTimeMillis() - notifPermRequestTime
        if (!granted && elapsed < 350L && notifPermRequestTime > 0L) {
            openNotificationSettings()
        }
        val isGranted = NotificationManagerCompat.from(this).areNotificationsEnabled()
        webView.evaluateJavascript(
            "window.__phNative && window.__phNative.onNotifPermissionResult && window.__phNative.onNotifPermissionResult($isGranted);",
            null
        )
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContentView(R.layout.activity_main)

        prefs = AppPrefs(this)
        rootContainer = findViewById(R.id.root_container)
        webView = findViewById(R.id.webview)

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { v, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime())
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }

        val initialDark = io.github.st0nny.powerhome.widgets.WidgetTheme.isDark(this, prefs.getThemeMode())
        applySystemBarsTheme(initialDark)

        bridge = WebAppBridge(
            context = this,
            onThemeSync = { isDark -> applySystemBarsTheme(isDark) },
            onGoogleSignIn = { launchGoogleSignIn() },
            onRequestNotifPerm = { requestNotificationPermissionFromWeb() },
            onOpenNotifSettings = { openNotificationSettings() },
            onOpenExactAlarmSettings = { openExactAlarmSettings() },
            onInstallApk = { apkFile -> installApkFile(apkFile) },
            onEvalJs = { js -> webView.evaluateJavascript(js, null) }
        )

        setupWebView()
        AlarmScheduler.ensureChannels(this)
        MidnightRescheduleWorker.enqueueNext(this)
        WeatherWorker.schedulePeriodic(this)
        requestNotificationPermissionIfNeeded()

        handleIncomingIntent(intent, fromNewIntent = false)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript(
                    "(function(){return !!(window.__phNative&&window.__phNative.onBackPressed());})();"
                ) { result ->
                    if (result != "true") {
                        val now = System.currentTimeMillis()
                        if (now - lastBackAt < 2000L) {
                            finish()
                        } else {
                            lastBackAt = now
                            Toast.makeText(this@MainActivity, "한 번 더 누르면 종료해요", Toast.LENGTH_SHORT).show()
                        }
                    }
                }
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(BuildConfig.SITE_URL)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent, fromNewIntent = true)
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        if (pageLoaded) {
            webView.evaluateJavascript("window.__phNative&&window.__phNative.syncPending();", null)
        }
    }

    override fun onPause() {
        webView.onPause()
        super.onPause()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        fileChooserCallback?.onReceiveValue(null)
        fileChooserCallback = null
        webView.destroy()
        super.onDestroy()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        val ws = webView.settings
        ws.javaScriptEnabled = true
        ws.domStorageEnabled = true
        ws.databaseEnabled = true
        ws.allowFileAccess = false
        ws.allowContentAccess = true
        ws.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        ws.cacheMode = WebSettings.LOAD_DEFAULT
        ws.textZoom = 100
        ws.useWideViewPort = true
        ws.loadWithOverviewMode = true
        ws.mediaPlaybackRequiresUserGesture = false
        ws.userAgentString = ws.userAgentString.replace("; wv", "")

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.addJavascriptInterface(bridge, "PowerHomeNative")

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileChooserCallback?.onReceiveValue(null)
                fileChooserCallback = filePathCallback
                return try {
                    val rawAccept = fileChooserParams?.acceptTypes
                        ?.map { it.trim().lowercase() }
                        ?.filter { it.isNotEmpty() }
                        .orEmpty()
                    val isImageOnly = rawAccept.isNotEmpty() && rawAccept.all { it.startsWith("image/") }
                    val intent = if (isImageOnly) {
                        fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "image/*"
                        }
                    } else {
                        Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                    }
                    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    if (fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                    filePickerLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    fileChooserCallback?.onReceiveValue(null)
                    fileChooserCallback = null
                    false
                }
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase() ?: return false
                if (scheme != "http" && scheme != "https") {
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                        true
                    } catch (_: Exception) {
                        true
                    }
                }
                val host = uri.host?.lowercase() ?: ""
                val isInternal = host == "st0nny.github.io" ||
                    host.endsWith(".firebaseapp.com") ||
                    host.endsWith(".web.app") ||
                    host == "accounts.google.com" ||
                    uri.toString().startsWith(BuildConfig.SITE_URL)
                if (isInternal) return false

                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, uri))
                    true
                } catch (_: Exception) {
                    false
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                pageLoaded = true
                webView.evaluateJavascript(
                    "if(window.__phNative){window.__phNative.syncTheme();window.__phNative.syncPending();}",
                    null
                )
            }
        }

        webView.setDownloadListener(DownloadListener { url, _, contentDisposition, mimetype, _ ->
            if (url.isNullOrBlank()) return@DownloadListener
            if (url.startsWith("data:", ignoreCase = true) || url.startsWith("blob:", ignoreCase = true)) {
                val guessName = URLUtil.guessFileName(url, contentDisposition, mimetype)
                if (url.startsWith("data:", ignoreCase = true)) {
                    val ok = WebAppBridge.saveBytesToDownloads(
                        this,
                        guessName,
                        mimetype ?: "application/octet-stream",
                        url.toByteArray(Charsets.UTF_8)
                    )
                    if (ok) {
                        Toast.makeText(this, "다운로드 폴더에 저장했어요", Toast.LENGTH_SHORT).show()
                    }
                }
                return@DownloadListener
            }
            try {
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
            } catch (_: Exception) {
            }
        })
    }

    @Suppress("DEPRECATION")
    private fun applySystemBarsTheme(isDark: Boolean) {
        val bg = Color.parseColor(if (isDark) "#0B0C10" else "#F2F4F6")
        rootContainer.setBackgroundColor(bg)
        window.statusBarColor = bg
        window.navigationBarColor = bg
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.isAppearanceLightStatusBars = !isDark
        controller.isAppearanceLightNavigationBars = !isDark
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                notifPermRequestTime = System.currentTimeMillis()
                notifPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    fun requestNotificationPermissionFromWeb() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notifPermRequestTime = System.currentTimeMillis()
            notifPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            openNotificationSettings()
        }
    }

    fun openNotificationSettings() {
        try {
            val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).apply {
                    putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                }
            } else {
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.fromParts("package", packageName, null)
                }
            }
            startActivity(intent)
        } catch (_: Exception) {
        }
    }

    fun openExactAlarmSettings() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                    data = Uri.fromParts("package", packageName, null)
                }
                startActivity(intent)
            } catch (_: Exception) {
            }
        }
    }

    private fun installApkFile(apkFile: File) {
        if (!apkFile.exists()) return
        if (!packageManager.canRequestPackageInstalls()) {
            pendingInstallApk = apkFile
            webView.evaluateJavascript(
                "window.__phNative && window.__phNative.onUpdateProgress && window.__phNative.onUpdateProgress(100, 'permission');",
                null
            )
            try {
                val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES).apply {
                    data = Uri.fromParts("package", packageName, null)
                }
                installPermLauncher.launch(intent)
            } catch (_: Exception) {
                pendingInstallApk = null
                webView.evaluateJavascript(
                    "window.__phNative && window.__phNative.onUpdateProgress && window.__phNative.onUpdateProgress(-1, 'error');",
                    null
                )
            }
            return
        }
        launchApkInstaller(apkFile)
    }

    private fun launchApkInstaller(apkFile: File) {
        try {
            val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", apkFile)
            val intent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(uri, "application/vnd.android.package-archive")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivity(intent)
            webView.evaluateJavascript(
                "window.__phNative && window.__phNative.onUpdateProgress && window.__phNative.onUpdateProgress(100, 'done');",
                null
            )
        } catch (_: Exception) {
            webView.evaluateJavascript(
                "window.__phNative && window.__phNative.onUpdateProgress && window.__phNative.onUpdateProgress(-1, 'error');",
                null
            )
        }
    }

    private fun launchGoogleSignIn() {
        val clientId = BuildConfig.GOOGLE_WEB_CLIENT_ID.trim()
        if (clientId.isEmpty()) {
            val msg = JSONObject.quote("Google 로그인 설정이 아직 완료되지 않았어요")
            webView.evaluateJavascript("window.__phNative&&window.__phNative.onGoogleSignInError($msg);", null)
            return
        }

        val credentialManager = CredentialManager.create(this)
        val googleIdOption = GetGoogleIdOption.Builder()
            .setFilterByAuthorizedAccounts(false)
            .setServerClientId(clientId)
            .setAutoSelectEnabled(false)
            .build()

        val request = GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .build()

        lifecycleScope.launch {
            try {
                val response = credentialManager.getCredential(this@MainActivity, request)
                val cred = GoogleIdTokenCredential.createFrom(response.credential.data)
                val quotedToken = JSONObject.quote(cred.idToken)
                webView.evaluateJavascript(
                    "window.__phNative&&window.__phNative.onGoogleIdToken($quotedToken);",
                    null
                )
            } catch (_: GetCredentialCancellationException) {
                webView.evaluateJavascript(
                    "window.__phNative&&window.__phNative.onGoogleIdToken('');",
                    null
                )
            } catch (e: Exception) {
                val errMsg = JSONObject.quote(e.localizedMessage ?: "Google 로그인에 실패했어요")
                webView.evaluateJavascript(
                    "window.__phNative&&window.__phNative.onGoogleSignInError($errMsg);",
                    null
                )
            }
        }
    }

    private fun handleIncomingIntent(intent: Intent?, fromNewIntent: Boolean) {
        if (intent == null) return

        val deepAction = intent.getStringExtra(EXTRA_DEEP_ACTION)
        if (!deepAction.isNullOrBlank()) {
            val payload = intent.getStringExtra(EXTRA_DEEP_PAYLOAD) ?: ""
            prefs.setPendingDeepLink(deepAction, payload)
            intent.removeExtra(EXTRA_DEEP_ACTION)
            intent.removeExtra(EXTRA_DEEP_PAYLOAD)
            if (fromNewIntent && pageLoaded) {
                webView.evaluateJavascript("window.__phNative&&window.__phNative.syncPending();", null)
            }
            return
        }

        val action = intent.action ?: return
        if (action != Intent.ACTION_SEND && action != Intent.ACTION_SEND_MULTIPLE) return

        val streamUris = mutableListOf<Uri>()
        fun addUniqueUri(uri: Uri?) {
            if (uri != null && streamUris.none { it == uri }) {
                streamUris.add(uri)
            }
        }
        if (action == Intent.ACTION_SEND) {
            addUniqueUri(IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri::class.java))
        } else {
            IntentCompat.getParcelableArrayListExtra(intent, Intent.EXTRA_STREAM, Uri::class.java)?.forEach {
                addUniqueUri(it)
            }
        }
        if (streamUris.isEmpty()) {
            intent.clipData?.let { clip ->
                for (i in 0 until clip.itemCount) {
                    addUniqueUri(clip.getItemAt(i)?.uri)
                }
            }
        }
        if (streamUris.isEmpty()) {
            val d = intent.data
            val scheme = d?.scheme?.lowercase()
            if (d != null && (scheme == "content" || scheme == "file")) {
                addUniqueUri(d)
            }
        }

        if (streamUris.isNotEmpty()) {
            val urisCopy = streamUris.toList()
            intent.action = null
            lifecycleScope.launch {
                val filesJson = withContext(Dispatchers.IO) { copySharedStreamsToCache(urisCopy) }
                if (filesJson != null) {
                    prefs.setPendingSharedFilesJson(filesJson)
                    if (pageLoaded) {
                        webView.evaluateJavascript("window.__phNative&&window.__phNative.syncPending();", null)
                    }
                } else {
                    Toast.makeText(this@MainActivity, "공유된 파일을 읽지 못했어요", Toast.LENGTH_SHORT).show()
                }
            }
            return
        }

        if (action == Intent.ACTION_SEND) {
            val sharedText = intent.getStringExtra(Intent.EXTRA_TEXT) ?: ""
            val sharedSubject = intent.getStringExtra(Intent.EXTRA_SUBJECT) ?: ""
            if (sharedText.isNotBlank() || sharedSubject.isNotBlank()) {
                val urlMatch = Regex("https?://\\S+").find(sharedText)?.value ?: ""
                prefs.setPendingSharedLink(urlMatch, sharedSubject, sharedText)
                intent.action = null
                if (fromNewIntent && pageLoaded) {
                    webView.evaluateJavascript("window.__phNative&&window.__phNative.syncPending();", null)
                }
            }
        }
    }

    private fun copySharedStreamsToCache(uris: List<Uri>): String? {
        val dir = File(cacheDir, WebAppBridge.SHARED_INCOMING_DIR).apply { mkdirs() }
        val cutoff = System.currentTimeMillis() - 60L * 60L * 1000L
        dir.listFiles()?.forEach { old ->
            try {
                if (old.isFile && old.lastModified() < cutoff) old.delete()
            } catch (_: Exception) {
            }
        }

        val arr = JSONArray()
        val buf = ByteArray(16 * 1024)
        var totalBytes = 0L
        val maxTotalBytes = 32L * 1024L * 1024L
        val stamp = System.currentTimeMillis()

        uris.forEachIndexed { idx, uri ->
            if (totalBytes >= maxTotalBytes) return@forEachIndexed
            val fileId = "sf_${stamp}_$idx"
            val outFile = File(dir, fileId)
            try {
                val mime = contentResolver.getType(uri) ?: "application/octet-stream"
                val rawName = resolveDisplayName(uri) ?: "shared_file"
                var fileSize = 0L
                val headBuf = java.io.ByteArrayOutputStream(2048)
                val opened = contentResolver.openInputStream(uri)?.use { input ->
                    FileOutputStream(outFile).use { output ->
                        while (true) {
                            val read = input.read(buf)
                            if (read <= 0) break
                            if (totalBytes + read > maxTotalBytes) break
                            if (headBuf.size() < 2048) {
                                val take = minOf(read, 2048 - headBuf.size())
                                headBuf.write(buf, 0, take)
                            }
                            output.write(buf, 0, read)
                            totalBytes += read
                            fileSize += read
                        }
                    }
                    true
                } ?: false
                if (!opened || fileSize <= 0L) {
                    if (outFile.exists()) outFile.delete()
                    return@forEachIndexed
                }
                val finalName = ensureSharedExtension(rawName, mime, headBuf.toByteArray())
                arr.put(JSONObject().apply {
                    put("id", fileId)
                    put("name", finalName)
                    put("mime", mime)
                    put("size", fileSize)
                })
            } catch (_: Exception) {
                try {
                    if (outFile.exists()) outFile.delete()
                } catch (_: Exception) {
                }
            }
        }
        return if (arr.length() > 0) arr.toString() else null
    }

    private fun copyUploadStreamsToCache(uris: List<Uri>): List<Uri> {
        val baseDir = File(cacheDir, "webview_uploads").apply { mkdirs() }
        val cutoff = System.currentTimeMillis() - 60L * 60L * 1000L
        baseDir.listFiles()?.forEach { old ->
            try {
                if (old.lastModified() < cutoff) old.deleteRecursively()
            } catch (_: Exception) {
            }
        }

        val outUris = mutableListOf<Uri>()
        val stamp = System.currentTimeMillis()
        val buf = ByteArray(32 * 1024)

        uris.forEachIndexed { idx, uri ->
            var subDir: File? = null
            try {
                val mime = contentResolver.getType(uri) ?: "application/octet-stream"
                val rawName = resolveDisplayName(uri) ?: "upload_$idx"
                val headBuf = java.io.ByteArrayOutputStream(2048)
                subDir = File(baseDir, "pick_${stamp}_$idx").apply { mkdirs() }
                val tempRawFile = File(subDir, "temp_raw")

                val opened = contentResolver.openInputStream(uri)?.use { input ->
                    FileOutputStream(tempRawFile).use { output ->
                        while (true) {
                            val r = input.read(buf)
                            if (r <= 0) break
                            if (headBuf.size() < 2048) {
                                val take = minOf(r, 2048 - headBuf.size())
                                headBuf.write(buf, 0, take)
                            }
                            output.write(buf, 0, r)
                        }
                    }
                    true
                } ?: false

                if (opened && tempRawFile.exists() && tempRawFile.length() > 0L) {
                    val finalName = resolveUploadFileName(rawName, mime, headBuf.toByteArray())
                    val safeName = finalName
                        .replace(Regex("[/\\\\:;*?\"<>|\\r\\n\\t]"), "_")
                        .trim()
                        .ifBlank { "upload_$idx.bin" }
                    val finalFile = File(subDir, safeName)
                    val targetFile = if (tempRawFile.renameTo(finalFile)) finalFile else tempRawFile

                    val fileProviderUri = FileProvider.getUriForFile(
                        this@MainActivity,
                        "$packageName.fileprovider",
                        targetFile
                    )
                    grantUriPermission(packageName, fileProviderUri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    outUris.add(fileProviderUri)
                } else {
                    try { subDir.deleteRecursively() } catch (_: Exception) {}
                    outUris.add(uri)
                }
            } catch (_: Exception) {
                try { subDir?.deleteRecursively() } catch (_: Exception) {}
                outUris.add(uri)
            }
        }
        return outUris
    }

    private fun resolveUploadFileName(rawName: String, mime: String, head: ByteArray): String {
        val clean = rawName.trim().ifBlank { "upload_file" }
        val knownExt = Regex("\\.(mhtml?|html?|zip|txt|json|csv|xml|jpe?g|png|gif|webp|bmp|svg|heic|heif|avif|pdf|epub|docx?|hwp|hwpx|mp3|mp4|webm|wav|rtf|md)$", RegexOption.IGNORE_CASE)
        if (knownExt.containsMatchIn(clean)) {
            return clean
        }
        val lowMime = mime.substringBefore(';').trim().lowercase()
        val mimeExt = if (lowMime.isNotEmpty() && lowMime != "application/octet-stream" && lowMime != "*/*") {
            MimeTypeMap.getSingleton().getExtensionFromMimeType(lowMime)
                ?.lowercase()
                ?.takeIf { it.isNotBlank() && it != "bin" }
        } else null
        if (mimeExt != null) {
            return "$clean.$mimeExt"
        }
        if (head.size >= 4) {
            if (head[0] == 0xFF.toByte() && head[1] == 0xD8.toByte() && head[2] == 0xFF.toByte()) return "$clean.jpg"
            if (head[0] == 0x89.toByte() && head[1] == 0x50.toByte() && head[2] == 0x4E.toByte() && head[3] == 0x47.toByte()) return "$clean.png"
            if (head[0] == 0x47.toByte() && head[1] == 0x49.toByte() && head[2] == 0x46.toByte()) return "$clean.gif"
            if (head[0] == 0x52.toByte() && head[1] == 0x49.toByte() && head[2] == 0x46.toByte() && head[3] == 0x46.toByte() &&
                head.size >= 12 && head[8] == 0x57.toByte() && head[9] == 0x45.toByte() && head[10] == 0x42.toByte() && head[11] == 0x50.toByte()) {
                return "$clean.webp"
            }
        }
        return ensureSharedExtension(clean, mime, head)
    }

    private fun ensureSharedExtension(rawName: String, mime: String, head: ByteArray): String {
        val clean = rawName.trim().ifBlank { "shared_file" }
        if (Regex("\\.(mhtml?|html?|zip|txt)$", RegexOption.IGNORE_CASE).containsMatchIn(clean)) {
            return clean
        }
        val lowMime = mime.lowercase()
        val inferred = when {
            head.size >= 4 &&
                head[0] == 0x50.toByte() && head[1] == 0x4B.toByte() &&
                (head[2] == 0x03.toByte() || head[2] == 0x05.toByte()) -> ".zip"
            lowMime.contains("zip") -> ".zip"
            lowMime.contains("rfc822") || lowMime.contains("mimearchive") ||
                lowMime.contains("multipart/related") || lowMime.contains("mht") -> ".mht"
            lowMime.contains("html") -> ".html"
            else -> {
                val sample = String(head, Charsets.ISO_8859_1).lowercase()
                when {
                    sample.contains("mime-version:") || sample.contains("snapshot-content-location:") ||
                        sample.contains("multipart/related") -> ".mht"
                    sample.contains("<!doctype html") || sample.contains("<html") ||
                        sample.contains("<head") || sample.contains("<body") -> ".html"
                    else -> ".txt"
                }
            }
        }
        return clean + inferred
    }

    private fun resolveDisplayName(uri: Uri): String? {
        try {
            contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) {
                        val v = cursor.getString(idx)
                        if (!v.isNullOrBlank()) return v
                    }
                }
            }
        } catch (_: Exception) {
        }
        return uri.lastPathSegment?.substringAfterLast('/')
    }

    companion object {
        const val EXTRA_DEEP_ACTION = "extra_deep_action"
        const val EXTRA_DEEP_PAYLOAD = "extra_deep_payload"
    }
}
