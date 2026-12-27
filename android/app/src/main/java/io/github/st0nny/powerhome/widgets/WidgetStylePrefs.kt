package io.github.st0nny.powerhome.widgets

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.widget.RemoteViews
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.TodoCalItem
import kotlin.math.sqrt

/**
 * 위젯 개별 스타일 데이터 모델
 * @property bgColor "white" 또는 "black"
 * @property opacity 0(완전 투명) ~ 100(완전 불투명)
 * @property fontScale 일반 위젯 글씨 크기 배율 (70 ~ 140%)
 * @property ddayTitleScale 디데이 위젯 제목 글씨 크기 배율 (70 ~ 150%)
 * @property ddayValueScale 디데이 위젯 D-Day 숫자 글씨 크기 배율 (70 ~ 150%)
 */
data class WidgetStyle(
    val bgColor: String = "white",
    val opacity: Int = 90,
    val fontScale: Int = 100,
    val ddayTitleScale: Int = 100,
    val ddayValueScale: Int = 100,
    val showCalTodo: Boolean = true,
    val showCalMil: Boolean = true,
    val showCalDays: Boolean = true,
    val showCalDiary: Boolean = true,
    val hiddenCalFolders: Set<String> = emptySet(),
    val showMealBrst: Boolean = true
) {
    fun isCalItemVisible(item: TodoCalItem): Boolean {
        return when (item.layer) {
            "todo" -> showCalTodo
            "mil" -> showCalMil
            "dday" -> showCalDays
            "diary" -> showCalDiary
            "cal" -> {
                val key = if (item.folder.isBlank() || item.folder == "기본" || item.folder == "미분류") {
                    WidgetStylePrefs.DEFAULT_CAL_FOLDER_KEY
                } else {
                    item.folder
                }
                !hiddenCalFolders.contains(key)
            }
            else -> true
        }
    }
    val isDark: Boolean
        get() = bgColor == "black"

    val safeOpacity: Int
        get() = opacity.coerceIn(0, 100)

    val safeFontScale: Int
        get() = fontScale.coerceIn(70, 140)

    val fontMultiplier: Float
        get() = safeFontScale / 100f

    val safeDdayTitleScale: Int
        get() = ddayTitleScale.coerceIn(70, 150)

    val ddayTitleMultiplier: Float
        get() = safeDdayTitleScale / 100f

    val safeDdayValueScale: Int
        get() = ddayValueScale.coerceIn(70, 150)

    val ddayValueMultiplier: Float
        get() = safeDdayValueScale / 100f

    /** 0~255 범위 알파 값 (RemoteViews setImageAlpha용) */
    val alpha255: Int
        get() = ((safeOpacity / 100f) * 255f).toInt().coerceIn(0, 255)

    /** 알파가 반영된 실제 배경 색상(ARGB) — Canvas 렌더링 및 미리보기용 */
    val backgroundColorInt: Int
        get() = if (isDark) {
            Color.argb(alpha255, DARK_R, DARK_G, DARK_B)
        } else {
            Color.argb(alpha255, LIGHT_R, LIGHT_G, LIGHT_B)
        }

    /** 메인 텍스트 색상 */
    val primaryTextColor: Int
        get() = if (isDark) Color.WHITE else Color.parseColor("#111827")

    /** 보조 텍스트 색상 */
    val secondaryTextColor: Int
        get() = if (isDark) Color.parseColor("#CBD5E1") else Color.parseColor("#6B7280")

    /** 구분선 색상 */
    val dividerColor: Int
        get() = if (isDark) {
            Color.argb(45, 255, 255, 255)
        } else {
            Color.argb(24, 0, 0, 0)
        }

    /** 버튼·선택 영역 은은한 배경 색상 */
    val subtleSurfaceColor: Int
        get() = if (isDark) {
            Color.argb(40, 255, 255, 255)
        } else {
            Color.argb(18, 0, 0, 0)
        }

    companion object {
        const val LIGHT_R = 255
        const val LIGHT_G = 255
        const val LIGHT_B = 255

        const val DARK_R = 20
        const val DARK_G = 24
        const val DARK_B = 32
    }
}

/**
 * 모든 위젯이 공유하는 배경색·투명도·글씨 크기 저장소 및 유틸리티
 */
object WidgetStylePrefs {
    private const val PREF_NAME = "powerhome_widget_styles"
    private const val KEY_BG_PREFIX = "bg_"
    private const val KEY_OPACITY_PREFIX = "opacity_"
    private const val KEY_FONT_SCALE_PREFIX = "font_scale_"
    private const val KEY_DDAY_TITLE_SCALE_PREFIX = "dday_tscale_"
    private const val KEY_DDAY_VALUE_SCALE_PREFIX = "dday_vscale_"
    private const val KEY_CAL_TODO_PREFIX = "cal_todo_"
    private const val KEY_CAL_MIL_PREFIX = "cal_mil_"
    private const val KEY_CAL_DAYS_PREFIX = "cal_days_"
    private const val KEY_CAL_DIARY_PREFIX = "cal_diary_"
    private const val KEY_CAL_HIDDEN_FOLDERS_PREFIX = "cal_hidden_folders_"
    private const val KEY_MEAL_BRST_PREFIX = "meal_brst_"

    const val DEFAULT_CAL_FOLDER_KEY = "__default__"
    const val DEFAULT_BG_COLOR = "white"
    const val DEFAULT_OPACITY = 100
    const val DEFAULT_FONT_SCALE = 100
    private const val MAX_WIDGET_BITMAP_PIXELS = 180_000

    fun scaleForMaxPixels(w: Int, h: Int, maxPixels: Int = MAX_WIDGET_BITMAP_PIXELS): Float {
        val pixels = w.toLong() * h.toLong()
        if (pixels <= maxPixels || pixels <= 0L) return 1f
        return sqrt(maxPixels.toDouble() / pixels.toDouble()).toFloat().coerceIn(0.15f, 1f)
    }

    fun save(context: Context, appWidgetId: Int, style: WidgetStyle) {
        val normalizedBg = if (style.bgColor == "black") "black" else "white"
        val normalizedOpacity = style.opacity.coerceIn(0, 100)
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("$KEY_BG_PREFIX$appWidgetId", normalizedBg)
            .putInt("$KEY_OPACITY_PREFIX$appWidgetId", normalizedOpacity)
            .putInt("$KEY_FONT_SCALE_PREFIX$appWidgetId", style.safeFontScale)
            .putInt("$KEY_DDAY_TITLE_SCALE_PREFIX$appWidgetId", style.safeDdayTitleScale)
            .putInt("$KEY_DDAY_VALUE_SCALE_PREFIX$appWidgetId", style.safeDdayValueScale)
            .putBoolean("$KEY_CAL_TODO_PREFIX$appWidgetId", style.showCalTodo)
            .putBoolean("$KEY_CAL_MIL_PREFIX$appWidgetId", style.showCalMil)
            .putBoolean("$KEY_CAL_DAYS_PREFIX$appWidgetId", style.showCalDays)
            .putBoolean("$KEY_CAL_DIARY_PREFIX$appWidgetId", style.showCalDiary)
            .putStringSet("$KEY_CAL_HIDDEN_FOLDERS_PREFIX$appWidgetId", HashSet(style.hiddenCalFolders))
            .putBoolean("$KEY_MEAL_BRST_PREFIX$appWidgetId", style.showMealBrst)
            .apply()
    }

    fun load(context: Context, appWidgetId: Int): WidgetStyle {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val themeDark = WidgetTheme.isDark(context, AppPrefs(context).getThemeMode())
        val defBg = if (themeDark) "black" else DEFAULT_BG_COLOR
        val bg = prefs.getString("$KEY_BG_PREFIX$appWidgetId", defBg) ?: defBg
        val opacity = prefs.getInt("$KEY_OPACITY_PREFIX$appWidgetId", DEFAULT_OPACITY)
        val fontScale = prefs.getInt("$KEY_FONT_SCALE_PREFIX$appWidgetId", DEFAULT_FONT_SCALE)
        val dTitleScale = prefs.getInt("$KEY_DDAY_TITLE_SCALE_PREFIX$appWidgetId", DEFAULT_FONT_SCALE)
        val dValueScale = prefs.getInt("$KEY_DDAY_VALUE_SCALE_PREFIX$appWidgetId", DEFAULT_FONT_SCALE)
        val hiddenFolders = prefs.getStringSet("$KEY_CAL_HIDDEN_FOLDERS_PREFIX$appWidgetId", null)
            ?.let { HashSet(it) }
            ?: emptySet()
        return WidgetStyle(
            bgColor = if (bg == "black") "black" else "white",
            opacity = opacity.coerceIn(0, 100),
            fontScale = fontScale.coerceIn(70, 140),
            ddayTitleScale = dTitleScale.coerceIn(70, 150),
            ddayValueScale = dValueScale.coerceIn(70, 150),
            showCalTodo = prefs.getBoolean("$KEY_CAL_TODO_PREFIX$appWidgetId", true),
            showCalMil = prefs.getBoolean("$KEY_CAL_MIL_PREFIX$appWidgetId", true),
            showCalDays = prefs.getBoolean("$KEY_CAL_DAYS_PREFIX$appWidgetId", true),
            showCalDiary = prefs.getBoolean("$KEY_CAL_DIARY_PREFIX$appWidgetId", true),
            hiddenCalFolders = hiddenFolders,
            showMealBrst = prefs.getBoolean("$KEY_MEAL_BRST_PREFIX$appWidgetId", true)
        )
    }

    /** 레이아웃 기반 위젯의 배경 ImageView에 흰/검 + 투명도 적용 */
    fun applyBackground(views: RemoteViews, bgViewId: Int, style: WidgetStyle) {
        views.setImageViewResource(
            bgViewId,
            if (style.isDark) R.drawable.widget_bg_black else R.drawable.widget_bg_white
        )
        views.setInt(bgViewId, "setImageAlpha", style.alpha255)
    }

    fun delete(context: Context, appWidgetId: Int) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
            .edit()
            .remove("$KEY_BG_PREFIX$appWidgetId")
            .remove("$KEY_OPACITY_PREFIX$appWidgetId")
            .remove("$KEY_FONT_SCALE_PREFIX$appWidgetId")
            .remove("$KEY_DDAY_TITLE_SCALE_PREFIX$appWidgetId")
            .remove("$KEY_DDAY_VALUE_SCALE_PREFIX$appWidgetId")
            .remove("$KEY_CAL_TODO_PREFIX$appWidgetId")
            .remove("$KEY_CAL_MIL_PREFIX$appWidgetId")
            .remove("$KEY_CAL_DAYS_PREFIX$appWidgetId")
            .remove("$KEY_CAL_DIARY_PREFIX$appWidgetId")
            .remove("$KEY_CAL_HIDDEN_FOLDERS_PREFIX$appWidgetId")
            .remove("$KEY_MEAL_BRST_PREFIX$appWidgetId")
            .apply()
    }

    /**
     * 설정 화면 미리보기용 둥근 반투명 배경 Bitmap 생성
     */
    fun createBackgroundBitmap(
        style: WidgetStyle,
        widthPx: Int = 560,
        heightPx: Int = 240,
        cornerRadiusPx: Float = 36f
    ): Bitmap {
        val safeW = widthPx.coerceAtLeast(1)
        val safeH = heightPx.coerceAtLeast(1)
        val bitmap = Bitmap.createBitmap(safeW, safeH, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG)
        bgPaint.color = style.backgroundColorInt
        bgPaint.style = Paint.Style.FILL
        val rect = RectF(0f, 0f, safeW.toFloat(), safeH.toFloat())
        canvas.drawRoundRect(rect, cornerRadiusPx, cornerRadiusPx, bgPaint)
        return bitmap
    }
}
