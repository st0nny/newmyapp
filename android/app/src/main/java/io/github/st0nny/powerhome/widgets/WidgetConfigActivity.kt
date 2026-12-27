package io.github.st0nny.powerhome.widgets

import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import android.util.TypedValue
import android.view.View
import android.widget.AdapterView
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.ImageView
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.SeekBar
import android.widget.Spinner
import android.widget.Switch
import android.widget.TextView
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.widget.LinearLayout
import androidx.appcompat.app.AppCompatActivity
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs
import io.github.st0nny.powerhome.model.CalFolderInfo
import io.github.st0nny.powerhome.model.DdayItem

class WidgetConfigActivity : AppCompatActivity() {

    private var appWidgetId: Int = AppWidgetManager.INVALID_APPWIDGET_ID
    private var isDday: Boolean = false
    private var isCalWidget: Boolean = false
    private var isMealSingleWidget: Boolean = false
    private var isMealDayWidget: Boolean = false

    private lateinit var tvSubtitle: TextView
    private lateinit var ivPreviewBg: ImageView
    private lateinit var tvPreviewTitle: TextView
    private lateinit var tvPreviewSub: TextView
    private lateinit var styleBgSection: View
    private lateinit var commonFontBox: View
    private lateinit var ddayFontBox: View
    private lateinit var rgBgColor: RadioGroup
    private lateinit var rbBgWhite: RadioButton
    private lateinit var rbBgBlack: RadioButton
    private lateinit var sbOpacity: SeekBar
    private lateinit var tvOpacityValue: TextView
    private lateinit var sbFontScale: SeekBar
    private lateinit var tvFontScaleValue: TextView
    private lateinit var sbDdayTitleScale: SeekBar
    private lateinit var tvDdayTitleScaleValue: TextView
    private lateinit var sbDdayValueScale: SeekBar
    private lateinit var tvDdayValueScaleValue: TextView
    private lateinit var calLayersBox: View
    private lateinit var calFoldersContainer: LinearLayout
    private lateinit var swCalTodo: Switch
    private lateinit var swCalMil: Switch
    private lateinit var swCalDays: Switch
    private lateinit var swCalDiary: Switch
    private lateinit var mealOptsBox: View
    private lateinit var swMealBrst: Switch
    private lateinit var btnCancel: Button
    private lateinit var btnSave: Button
    private val calFolderSwitches = linkedMapOf<String, Switch>()
    private var initialHiddenCalFolders: Set<String> = emptySet()
    private var ddays: List<DdayItem> = emptyList()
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

        val info = AppWidgetManager.getInstance(this).getAppWidgetInfo(appWidgetId)
        isDday = info?.provider?.className == DdayWidgetProvider::class.java.name
        val cls = info?.provider?.className
        isCalWidget = cls == TodoCalendarWidgetProvider::class.java.name ||
            cls == CalendarWeekWidgetProvider::class.java.name
        isMealSingleWidget = cls == MealSingleWidgetProvider::class.java.name
        isMealDayWidget = cls == MealDayWidgetProvider::class.java.name

        setContentView(R.layout.activity_widget_config)
        bindViews()
        loadInitialState()
        setupCalLayers()
        setupMealOpts()
        setupDdayPicker()
        bindListeners()
        updatePreview()
    }

    private fun bindViews() {
        tvSubtitle = findViewById(R.id.tv_config_subtitle)
        ivPreviewBg = findViewById(R.id.iv_preview_bg)
        tvPreviewTitle = findViewById(R.id.tv_preview_title)
        tvPreviewSub = findViewById(R.id.tv_preview_sub)
        styleBgSection = findViewById(R.id.style_bg_section)
        commonFontBox = findViewById(R.id.common_font_box)
        ddayFontBox = findViewById(R.id.dday_font_box)
        rgBgColor = findViewById(R.id.rg_bg_color)
        rbBgWhite = findViewById(R.id.rb_bg_white)
        rbBgBlack = findViewById(R.id.rb_bg_black)
        sbOpacity = findViewById(R.id.sb_opacity)
        tvOpacityValue = findViewById(R.id.tv_opacity_value)
        sbFontScale = findViewById(R.id.sb_font_scale)
        tvFontScaleValue = findViewById(R.id.tv_font_scale_value)
        sbDdayTitleScale = findViewById(R.id.sb_dday_title_scale)
        tvDdayTitleScaleValue = findViewById(R.id.tv_dday_title_scale_value)
        sbDdayValueScale = findViewById(R.id.sb_dday_value_scale)
        tvDdayValueScaleValue = findViewById(R.id.tv_dday_value_scale_value)
        calLayersBox = findViewById(R.id.cal_layers_box)
        calFoldersContainer = findViewById(R.id.cal_folders_container)
        swCalTodo = findViewById(R.id.sw_cal_todo)
        swCalMil = findViewById(R.id.sw_cal_mil)
        swCalDays = findViewById(R.id.sw_cal_days)
        swCalDiary = findViewById(R.id.sw_cal_diary)
        mealOptsBox = findViewById(R.id.meal_opts_box)
        swMealBrst = findViewById(R.id.sw_meal_brst)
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
        sbFontScale.progress = (current.safeFontScale - 70).coerceIn(0, 70)
        sbDdayTitleScale.progress = (current.safeDdayTitleScale - 70).coerceIn(0, 80)
        sbDdayValueScale.progress = (current.safeDdayValueScale - 70).coerceIn(0, 80)
        swCalTodo.isChecked = current.showCalTodo
        swCalMil.isChecked = current.showCalMil
        swCalDays.isChecked = current.showCalDays
        swCalDiary.isChecked = current.showCalDiary
        swMealBrst.isChecked = current.showMealBrst
        initialHiddenCalFolders = current.hiddenCalFolders
    }

    private fun setupCalLayers() {
        calLayersBox.visibility = if (isCalWidget) View.VISIBLE else View.GONE
        if (!isCalWidget) return
        calFoldersContainer.removeAllViews()
        calFolderSwitches.clear()

        val calSnap = AppPrefs(this).getSnapshots().calendar
        val entries = mutableListOf<CalFolderInfo>()
        val seen = mutableSetOf<String>()
        entries.add(CalFolderInfo(name = "기본", color = "#3182F6"))
        for (f in calSnap.calFolders) {
            val n = f.name.trim()
            if (n.isBlank() || n == "기본" || n == "미분류" || !seen.add(n)) continue
            entries.add(CalFolderInfo(name = n, color = f.color.ifBlank { "#3182F6" }))
        }
        for (item in calSnap.calendarItems) {
            if (item.layer != "cal") continue
            val fn = item.folder.trim()
            if (fn.isBlank() || fn == "기본" || fn == "미분류" || !seen.add(fn)) continue
            entries.add(CalFolderInfo(name = fn, color = item.color.ifBlank { "#3182F6" }))
        }

        val density = resources.displayMetrics.density
        val dotSize = (10 * density).toInt()
        val dotGap = (8 * density).toInt()
        val rowPadV = (4 * density).toInt()

        for ((idx, fInfo) in entries.withIndex()) {
            val key = if (idx == 0) WidgetStylePrefs.DEFAULT_CAL_FOLDER_KEY else fInfo.name
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(0, rowPadV, 0, rowPadV)
            }
            val dot = View(this).apply {
                layoutParams = LinearLayout.LayoutParams(dotSize, dotSize).apply {
                    marginEnd = dotGap
                }
                background = GradientDrawable().apply {
                    shape = GradientDrawable.OVAL
                    setColor(WidgetTheme.parseColorSafe(fInfo.color, Color.parseColor("#3182F6")))
                }
            }
            val sw = Switch(this).apply {
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
                text = fInfo.name
                setTextColor(Color.parseColor("#191F28"))
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
                isChecked = !initialHiddenCalFolders.contains(key)
            }
            row.addView(dot)
            row.addView(sw)
            calFoldersContainer.addView(row)
            calFolderSwitches[key] = sw
        }
    }

    private fun setupMealOpts() {
        mealOptsBox.visibility = if (isMealDayWidget) View.VISIBLE else View.GONE
        if (isMealSingleWidget) {
            tvSubtitle.text = "끼니 위젯의 배경, 투명도와 글씨 크기를 조절해요."
        } else if (isMealDayWidget) {
            tvSubtitle.text = "일일 식단 위젯의 배경, 투명도, 글씨 크기와 조식 표시를 조절해요."
        }
    }

    private fun setupDdayPicker() {
        if (!isDday) return
        tvSubtitle.text = "표시할 디데이와 제목·디데이 글씨 크기를 조절해요."
        styleBgSection.visibility = View.GONE
        commonFontBox.visibility = View.GONE
        ddayFontBox.visibility = View.VISIBLE
        findViewById<View>(R.id.dday_pick_box).visibility = View.VISIBLE

        ddays = AppPrefs(this).getSnapshots().ddays
        ddayIds = ddays.map { it.id }
        val names = ddays.map { (if (it.emoji.isNotBlank()) it.emoji + " " else "") + it.title + "  " + it.label }
        val sp = findViewById<Spinner>(R.id.sp_dday)
        sp.adapter = ArrayAdapter(
            this,
            android.R.layout.simple_spinner_dropdown_item,
            if (names.isEmpty()) listOf("앱에서 디데이를 먼저 만들어 주세요") else names
        )
        val idx = ddayIds.indexOf(AppPrefs(this).getWidgetDdayId(appWidgetId))
        if (idx >= 0) sp.setSelection(idx)
        sp.onItemSelectedListener = object : AdapterView.OnItemSelectedListener {
            override fun onItemSelected(parent: AdapterView<*>?, view: View?, position: Int, id: Long) {
                updatePreview()
            }
            override fun onNothingSelected(parent: AdapterView<*>?) {}
        }
    }

    private fun bindListeners() {
        rgBgColor.setOnCheckedChangeListener { _, _ -> updatePreview() }

        val previewUpdater = object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                updatePreview()
            }
            override fun onStartTrackingTouch(seekBar: SeekBar?) {}
            override fun onStopTrackingTouch(seekBar: SeekBar?) {}
        }
        sbOpacity.setOnSeekBarChangeListener(previewUpdater)
        sbFontScale.setOnSeekBarChangeListener(previewUpdater)
        sbDdayTitleScale.setOnSeekBarChangeListener(previewUpdater)
        sbDdayValueScale.setOnSeekBarChangeListener(previewUpdater)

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
        val hiddenFolders = if (isCalWidget && calFolderSwitches.isNotEmpty()) {
            val next = initialHiddenCalFolders.toMutableSet()
            for ((key, sw) in calFolderSwitches) {
                if (sw.isChecked) next.remove(key) else next.add(key)
            }
            next
        } else {
            initialHiddenCalFolders
        }
        return WidgetStyle(
            bgColor = bgColor,
            opacity = sbOpacity.progress.coerceIn(0, 100),
            fontScale = (sbFontScale.progress + 70).coerceIn(70, 140),
            ddayTitleScale = (sbDdayTitleScale.progress + 70).coerceIn(70, 150),
            ddayValueScale = (sbDdayValueScale.progress + 70).coerceIn(70, 150),
            showCalTodo = swCalTodo.isChecked,
            showCalMil = swCalMil.isChecked,
            showCalDays = swCalDays.isChecked,
            showCalDiary = swCalDiary.isChecked,
            hiddenCalFolders = hiddenFolders,
            showMealBrst = swMealBrst.isChecked
        )
    }

    private fun updatePreview() {
        val style = currentSelectedStyle()
        tvOpacityValue.text = "${style.safeOpacity}%"
        tvFontScaleValue.text = "${style.safeFontScale}%"
        tvDdayTitleScaleValue.text = "${style.safeDdayTitleScale}%"
        tvDdayValueScaleValue.text = "${style.safeDdayValueScale}%"

        if (isDday) {
            val themeDark = WidgetTheme.isDark(this, AppPrefs(this).getThemeMode())
            val dStyle = WidgetStyle(bgColor = if (themeDark) "black" else "white", opacity = 100)
            ivPreviewBg.setImageBitmap(
                WidgetStylePrefs.createBackgroundBitmap(
                    style = dStyle,
                    widthPx = 600,
                    heightPx = 240,
                    cornerRadiusPx = 36f
                )
            )
            val selPos = if (ddays.isNotEmpty()) findViewById<Spinner>(R.id.sp_dday).selectedItemPosition.coerceIn(0, ddays.size - 1) else -1
            val chosen = if (selPos >= 0) ddays[selPos] else null
            tvPreviewTitle.text = if (chosen != null) {
                (if (chosen.emoji.isNotBlank()) "${chosen.emoji} " else "") + chosen.title
            } else {
                "디데이 제목"
            }
            tvPreviewSub.text = if (chosen != null) LiveCalc.calcDdayLabel(chosen) else "D-24"
            tvPreviewTitle.setTextColor(dStyle.primaryTextColor)
            tvPreviewSub.setTextColor(0xFF3182F6.toInt())
            tvPreviewTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f * style.ddayTitleMultiplier)
            tvPreviewSub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f * style.ddayValueMultiplier)
            return
        }

        ivPreviewBg.setImageBitmap(
            WidgetStylePrefs.createBackgroundBitmap(
                style = style,
                widthPx = 600,
                heightPx = 240,
                cornerRadiusPx = 36f
            )
        )
        tvPreviewTitle.text = "powerHOME 위젯"
        tvPreviewSub.text = "현재 배경·글씨 크기가 이렇게 보여요."
        tvPreviewTitle.setTextColor(style.primaryTextColor)
        tvPreviewSub.setTextColor(style.secondaryTextColor)
        tvPreviewTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f * style.fontMultiplier)
        tvPreviewSub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13f * style.fontMultiplier)
    }

    private fun saveAndFinish() {
        val style = currentSelectedStyle()
        WidgetStylePrefs.save(this, appWidgetId, style)
        if (isDday && ddayIds.isNotEmpty()) {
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
                CalendarWeekWidgetProvider::class.java.name -> {
                    manager.notifyAppWidgetViewDataChanged(intArrayOf(appWidgetId), R.id.cal_week_lv)
                    CalendarWeekWidgetProvider.updateWidget(this, manager, appWidgetId)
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
                MealSingleWidgetProvider::class.java.name -> {
                    MealSingleWidgetProvider.updateWidget(this, manager, appWidgetId)
                }
                MealDayWidgetProvider::class.java.name -> {
                    MealDayWidgetProvider.updateWidget(this, manager, appWidgetId)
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
