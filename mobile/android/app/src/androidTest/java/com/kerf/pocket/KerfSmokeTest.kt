package com.kerf.pocket

import android.graphics.Bitmap
import android.content.ContentValues
import android.provider.MediaStore
import android.os.Build
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Local emulator smoke test; does not connect/sign a wallet or broadcast funds. */
@RunWith(AndroidJUnit4::class)
class KerfSmokeTest {
    private fun findWeb(view: View): WebView? {
        if (view is WebView) return view
        if (view is ViewGroup) for (i in 0 until view.childCount) findWeb(view.getChildAt(i))?.let { return it }
        return null
    }
    private fun js(s: ActivityScenario<MainActivity>, code: String): String {
        val latch = CountDownLatch(1)
        var result = "null"
        s.onActivity { a ->
            val web = findWeb(a.window.decorView) ?: error("Kerf WebView missing")
            web.evaluateJavascript(code) { value -> result = value; latch.countDown() }
        }
        assertTrue("JavaScript callback timed out", latch.await(10, TimeUnit.SECONDS))
        return result
    }
    private fun await(s: ActivityScenario<MainActivity>, predicate: String) {
        val deadline = SystemClock.elapsedRealtime() + 30000
        while (SystemClock.elapsedRealtime() < deadline) {
            if (js(s, predicate) == "true") return
            Thread.sleep(200)
        }
        fail("Kerf screen condition timed out: $predicate")
    }
    private fun screenshot(name: String) {
        // DOM updates precede the WebView compositor frame. Capture the settled screen.
        InstrumentationRegistry.getInstrumentation().waitForIdleSync()
        Thread.sleep(600)
        val i = InstrumentationRegistry.getInstrumentation()
        i.uiAutomation.takeScreenshot().let { bitmap ->
            if (Build.VERSION.SDK_INT >= 29) {
                // Keep test evidence after Gradle uninstalls its temporary test app.
                val values = ContentValues().apply {
                    put(MediaStore.Images.Media.DISPLAY_NAME, name.removeSuffix(".png") + "-" + System.currentTimeMillis() + ".png")
                    put(MediaStore.Images.Media.MIME_TYPE, "image/png")
                    put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Kerf")
                }
                val resolver = i.targetContext.contentResolver
                val uri = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)!!
                resolver.openOutputStream(uri)!!.use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
            } else {
                val dir = File(i.targetContext.getExternalFilesDir(null), "screenshots").apply { mkdirs() }
                File(dir, name).outputStream().use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
            }
            bitmap.recycle()
        }
    }
    @Test fun homeGameWalletDiscoveryAndHardwareBack() {
        ActivityScenario.launch(MainActivity::class.java).use { s ->
            await(s, "document.querySelector('.home-play') !== null")
            assertTrue(js(s, "navigator.userAgent.includes('Solana Mobile Web Shell')") == "true")
            assertTrue(js(s, "window.isSecureContext") == "true")
            assertEquals("Bundled origin", "\"appassets.androidplatform.net\"", js(s, "location.hostname"))
            await(s, "document.querySelector('.standalone-note') !== null")
            screenshot("kerf-android-home.png")
            js(s, "document.querySelector('.wallet-connect').click()")
            await(s, "document.querySelector('.wallet-list')?.textContent.includes('Mobile Wallet Adapter') === true")
            s.onActivity { it.onBackPressedDispatcher.onBackPressed() }
            await(s, "document.querySelector('.wallet-modal') === null")
            js(s, "document.querySelector('.home-play').click()")
            await(s, "document.querySelector('[data-testid=score]') !== null")
            js(s, "Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Quick case').click();document.querySelector('[aria-label^=\"2048 game board\"]').scrollIntoView({block:'center'})")
            Thread.sleep(250)
            val raw = js(s, "JSON.stringify((function(){var r=document.querySelector('[aria-label^=\"2048 game board\"]').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,v:innerWidth}})())")
            val box = JSONObject(JSONArray("[$raw]").getString(0))
            s.onActivity { a ->
                val web = findWeb(a.window.decorView)!!
                val scale = web.width / box.getDouble("v")
                val x = ((box.getDouble("x") + box.getDouble("w") * .8) * scale).toFloat()
                val end = ((box.getDouble("x") + box.getDouble("w") * .2) * scale).toFloat()
                val y = ((box.getDouble("y") + box.getDouble("h") * .5) * scale).toFloat()
                val time = SystemClock.uptimeMillis()
                for ((index, action) in listOf(MotionEvent.ACTION_DOWN, MotionEvent.ACTION_MOVE, MotionEvent.ACTION_UP).withIndex()) {
                    val e = MotionEvent.obtain(time, time + index * 30L, action, if (index == 0) x else end, y, 0)
                    web.dispatchTouchEvent(e); e.recycle()
                }
            }
            await(s, "document.querySelector('[data-testid=score]')?.textContent === '116'")
            screenshot("kerf-android-game.png")
            js(s, "location.reload()")
            await(s, "document.querySelector('.home-play') !== null")
            js(s, "document.querySelector('.home-play').click()")
            await(s, "document.querySelector('[data-testid=score]')?.textContent === '116'")
            assertEquals("No invented offline price", "false", js(s, "Array.from(document.querySelectorAll('.tile-usd')).some(e=>e.textContent.includes('$'))"))
            s.onActivity { it.onBackPressedDispatcher.onBackPressed() }
            await(s, "document.querySelector('.page-home') !== null")
            assertEquals("No game-swipe page reload", "true", js(s, "document.querySelector('.game-ticker') !== null"))
        }
    }
}
