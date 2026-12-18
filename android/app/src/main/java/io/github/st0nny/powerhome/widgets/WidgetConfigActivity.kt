package io.github.st0nny.powerhome.widgets

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.Spinner
import io.github.st0nny.powerhome.data.AppPrefs
import android.widget.ImageView
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.SeekBar
import android.widget.TextView
import io.github.st0nny.powerhome.R

/**
 * 모든 powerHOME 위젯이 공통으로 사용하는 스타일 설정 화면
 * 방식: 위젯 길게 누르기 -> 설정 (android:configure + widgetFeatures="reconfigurable")
 */
class WidgetConfigActivity : Activity() {

    private var appWidgetId: Int = AppWidgetManager.INVALID_APPWIDGET_ID

    private lateinit var ivPreviewBg: ImageView
    private lateinit var tvPreviewTitle: TextView
    private lateinit var tvPreviewSub: TextView
    private lateinit var rgBgColor: RadioGroup
    private lateinit var rbBgWhite: RadioButton
    private lateinit var rbBgBlack: RadioButton
    private lateinit var sbOpacity: SeekBar
    private lateinit var tvOpacityValue: TextView
    private lateinit var btnCancel: Button
    private lateinit var btnSave: Button
    private var ddayIds: List<String> = emptyList()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // 저장하지 않고 뒤로 가면 위젯 추가가 깔끔하게 취소되도록 기본 결과 설정
        setResult(RESULT_CANCELED)

        appWidgetId = intent?.extras?.getInt(
            AppWidgetManager.EXTRA_APPWIDGET_ID,
            AppWidgetManager.INVALID_APPWIDGET_ID
        ) ?: AppWidgetManager.INVALID_APPWIDGET_ID

        if (appWidgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish()
            return
        }

        setContentView(R.layout.activity_widget_config)
        bindViews()
        loadInitialState()
        setupDdayPicker()
        bindListeners()
        updatePreview()
    }

    private fun bindViews() {
        ivPreviewBg = findViewById(R.id.iv_preview_bg)
        tvPreviewTitle = findViewById(R.id.tv_preview_title)
        tvPreviewSub = findViewById(R.id.tv_preview_sub)
        rgBgColor = findViewById(R.id.rg_bg_color)
        rbBgWhite = findViewById(R.id.rb_bg_white)
        rbBgBlack = findViewById(R.id.rb_bg_black)
        sbOpacity = findViewById(R.id.sb_opacity)
        tvOpacityValue = findViewById(R.id.tv_opacity_value)
        btnCancel = findViewById(R.id.btn_cancel)
        btnSave = findViewById(R.id.btn_save)
    }

    private fun loadInitialState() {
        val current = WidgetStylePrefs.load(this, appWidgetId)
        if (current.isDark) {
            rbBgBlack.isChecked = true
        } else {
            rbBgWhite.isChecked = true
        }
        sbOpacity.progress = current.safeOpacity
    }

    private fun setupDdayPicker() {
        val info = AppWidgetManager.getInstance(this).getAppWidgetInfo(appWidgetId) ?: return
        if (info.provider.className != DdayWidgetProvider::class.java.name) return
        findViewById<View>(R.id.dday_pick_box).visibility = View.VISIBLE
        val list = AppPrefs(this).getSnapshots().ddays
        ddayIds = list.map { it.id }
        val names = list.map { (if (it.emoji.isNotBlank()) it.emoji + " " else "") + it.title + "  " + it.label }
        val sp = findViewById<Spinner>(R.id.sp_dday)
        sp.adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_dropdown_item,
            if (names.isEmpty()) listOf("앱에서 디데이를 먼저 만들어 주세요") else names
        )
        val idx = ddayIds.indexOf(AppPrefs(this).getWidgetDdayId(appWidgetId))
        if (idx >= 0) sp.setSelection(idx)
    }

    private fun bindListeners() {
        rgBgColor.setOnCheckedChangeListener { _, _ -> updatePreview() }

        sbOpacity.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                updatePreview()
            }

            override fun onStartTrackingTouch(seekBar: SeekBar?) {}
            override fun onStopTrackingTouch(seekBar: SeekBar?) {}
        })

        btnCancel.setOnClickListener {
            setResult(RESULT_CANCELED)
            finish()
        }

        btnSave.setOnClickListener {
            saveAndFinish()
        }
    }

    private fun currentSelectedStyle(): WidgetStyle {
        val bgColor = if (rgBgColor.checkedRadioButtonId == R.id.rb_bg_black) "black" else "white"
        return WidgetStyle(
            bgColor = bgColor,
            opacity = sbOpacity.progress.coerceIn(0, 100)
        )
    }

    private fun updatePreview() {
        val style = currentSelectedStyle()
        tvOpacityValue.text = "${style.safeOpacity}%"
        ivPreviewBg.setImageBitmap(
            WidgetStylePrefs.createBackgroundBitmap(
                style = style,
                widthPx = 600,
                heightPx = 240,
                cornerRadiusPx = 36f
            )
        )
        tvPreviewTitle.setTextColor(style.primaryTextColor)
        tvPreviewSub.setTextColor(style.secondaryTextColor)
    }

    private fun saveAndFinish() {
        val style = currentSelectedStyle()
        WidgetStylePrefs.save(this, appWidgetId, style)
        if (ddayIds.isNotEmpty()) {
            val pos = findViewById<Spinner>(R.id.sp_dday).selectedItemPosition.coerceIn(0, ddayIds.size - 1)
            AppPrefs(this).setWidgetDdayId(appWidgetId, ddayIds[pos])
        }

        // 이 위젯을 소유한 Provider에게 즉시 갱신 브로드캐스트 전송
        val manager = AppWidgetManager.getInstance(this)
        val info = manager.getAppWidgetInfo(appWidgetId)
        if (info != null) {
            val updateIntent = Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).apply {
                component = info.provider
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, intArrayOf(appWidgetId))
            }
            sendBroadcast(updateIntent)
        }

        val resultIntent = Intent().apply {
            putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
        }
        setResult(RESULT_OK, resultIntent)
        finish()
    }
}
