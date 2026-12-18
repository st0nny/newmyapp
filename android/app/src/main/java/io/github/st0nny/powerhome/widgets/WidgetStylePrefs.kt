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
import kotlin.math.sqrt

/**
 * 위젯 개별 배경 스타일 데이터 모델
 * @property bgColor "white" 또는 "black"
 * @property opacity 0(완전 투명) ~ 100(완전 불투명)
 */
data class WidgetStyle(
    val bgColor: String = "white",
    val opacity: Int = 90
) {
    val isDark: Boolean
        get() = bgColor == "black"

    val safeOpacity: Int
        get() = opacity.coerceIn(0, 100)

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
 * 모든 위젯이 공유하는 배경색·투명도 저장소 및 유틸리티
 */
object WidgetStylePrefs {
    private const val PREF_NAME = "powerhome_widget_styles"
    private const val KEY_BG_PREFIX = "bg_"
    private const val KEY_OPACITY_PREFIX = "opacity_"

    const val DEFAULT_BG_COLOR = "white"
    const val DEFAULT_OPACITY = 100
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
            .apply()
    }

    fun load(context: Context, appWidgetId: Int): WidgetStyle {
        val prefs = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        val themeDark = WidgetTheme.isDark(context, AppPrefs(context).getThemeMode())
        val defBg = if (themeDark) "black" else DEFAULT_BG_COLOR
        val bg = prefs.getString("$KEY_BG_PREFIX$appWidgetId", defBg) ?: defBg
        val opacity = prefs.getInt("$KEY_OPACITY_PREFIX$appWidgetId", DEFAULT_OPACITY)
        return WidgetStyle(
            bgColor = if (bg == "black") "black" else "white",
            opacity = opacity.coerceIn(0, 100)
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
