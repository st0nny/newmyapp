package io.github.st0nny.powerhome.widgets

import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.ImageView
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.SeekBar
import android.widget.Spinner
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs

class WidgetConfigActivity : AppCompatActivity() {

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

        val manager = AppWidgetManager.getInstance(this)
        val info = manager.getAppWidgetInfo(appWidgetId)
        if (info != null) {
            when (info.provider.className) {
                TodoListWidgetProvider::class.java.name -> {
                    manager.notifyAppWidgetViewDataChanged(intArrayOf(appWidgetId), R.id.todo_list_lv)
                    TodoListWidgetProvider.updateWidget(this, manager, appWidgetId)
                }
                TodoCalendarWidgetProvider::class.java.name -> {
                    TodoCalendarWidgetProvider.updateAll(this)
                }
                MilitaryRateWidgetProvider::class.java.name -> {
                    MilitaryRateWidgetProvider.updateWidget(this, manager, appWidgetId)
                }
                WeatherWidgetProvider::class.java.name -> {
                    WeatherWidgetProvider.updateWidget(this, manager, appWidgetId)
                }
                DdayWidgetProvider::class.java.name -> {
                    DdayWidgetProvider.updateWidget(this, manager, appWidgetId)
                }
                else -> {
                    val updateIntent = Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).apply {
                        component = info.provider
                        putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, intArrayOf(appWidgetId))
                    }
                    sendBroadcast(updateIntent)
                }
            }
        }

        val resultIntent = Intent().apply {
            putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
        }
        setResult(RESULT_OK, resultIntent)
        finish()
    }
}
