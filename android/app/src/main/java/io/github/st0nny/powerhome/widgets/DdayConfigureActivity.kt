package io.github.st0nny.powerhome.widgets

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.ArrayAdapter
import android.widget.ListView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import io.github.st0nny.powerhome.R
import io.github.st0nny.powerhome.data.AppPrefs

class DdayConfigureActivity : AppCompatActivity() {

    private var appWidgetId = AppWidgetManager.INVALID_APPWIDGET_ID

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setResult(Activity.RESULT_CANCELED)
        setContentView(R.layout.activity_dday_configure)

        appWidgetId = intent?.extras?.getInt(
            AppWidgetManager.EXTRA_APPWIDGET_ID,
            AppWidgetManager.INVALID_APPWIDGET_ID
        ) ?: AppWidgetManager.INVALID_APPWIDGET_ID

        if (appWidgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish()
            return
        }

        val prefs = AppPrefs(this)
        val ddays = prefs.getSnapshots().ddays
        val listView = findViewById<ListView>(R.id.dday_cfg_list)
        val emptyView = findViewById<TextView>(R.id.dday_cfg_empty)

        if (ddays.isEmpty()) {
            listView.visibility = View.GONE
            emptyView.visibility = View.VISIBLE
            return
        }

        val labels = ddays.map { d ->
            val liveLbl = LiveCalc.calcDdayLabel(d)
            val em = if (d.emoji.isNotBlank()) "${d.emoji} " else ""
            "$em${d.title}   ·   $liveLbl"
        }
        listView.adapter = ArrayAdapter(this, android.R.layout.simple_list_item_1, labels)
        listView.setOnItemClickListener { _, _, position, _ ->
            val chosen = ddays.getOrNull(position) ?: return@setOnItemClickListener
            prefs.setWidgetDdayId(appWidgetId, chosen.id)
            DdayWidgetProvider.updateWidget(this, AppWidgetManager.getInstance(this), appWidgetId)

            val resultValue = Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
            setResult(Activity.RESULT_OK, resultValue)
            finish()
        }
    }
}
