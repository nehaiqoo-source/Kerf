package com.kerf.pocket

import android.content.ContentValues
import android.graphics.Bitmap
import android.provider.MediaStore
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import org.junit.Assert.*
import org.junit.rules.ExternalResource
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class NativeKerfFlowTest {
 @get:Rule(order=0) val wake=object:ExternalResource(){override fun before(){val d=UiDevice.getInstance(InstrumentationRegistry.getInstrumentation());d.wakeUp();d.executeShellCommand("wm dismiss-keyguard");Thread.sleep(400)}}
 @get:Rule(order=1) val ui=createAndroidComposeRule<MainActivity>()
 private val device get()=UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
 private fun shot(name:String){ui.waitForIdle();Thread.sleep(2200);val instrumentation=InstrumentationRegistry.getInstrumentation();val bitmap=instrumentation.uiAutomation.takeScreenshot();val values=ContentValues().apply{put(MediaStore.Images.Media.DISPLAY_NAME,name+"-"+System.currentTimeMillis()+".png");put(MediaStore.Images.Media.MIME_TYPE,"image/png");put(MediaStore.Images.Media.RELATIVE_PATH,"Pictures/KerfNative")};val resolver=instrumentation.targetContext.contentResolver;val uri=resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI,values)!!;resolver.openOutputStream(uri)!!.use{bitmap.compress(Bitmap.CompressFormat.PNG,100,it)};bitmap.recycle()}
 private fun hasWebView(v:View):Boolean {if(v is WebView)return true;if(v is ViewGroup)for(i in 0 until v.childCount)if(hasWebView(v.getChildAt(i)))return true;return false}
 private fun approveFakeWallet(){var button=device.wait(Until.findObject(By.res("com.solana.mobilewalletadapter.fakewallet","btn_authorize")),15000);if(button==null){val chooser=device.findObject(By.text("Fake Wallet"));chooser?.click();button=device.wait(Until.findObject(By.res("com.solana.mobilewalletadapter.fakewallet","btn_authorize")),15000)};assertNotNull("Only official Fake Wallet approval is automated; no real wallet is touched",button);button!!.click()}
 @Test fun nativeGameAndActualWalletSignature(){
  ui.activityRule.scenario.onActivity{assertFalse("The submission UI must not be a wrapped web app",hasWebView(it.window.decorView))}
  ui.onNodeWithTag("demo-board").performScrollTo().performClick()
  ui.onNodeWithTag("native-board").performScrollTo().performTouchInput{swipeLeft()}
  ui.onNodeWithTag("score").performScrollTo().assertTextEquals("116")
  shot("native-play")
  ui.onNodeWithTag("nav-Market").performClick();ui.onNodeWithText("Market lens").assertIsDisplayed()
  ui.waitUntil(30000){ui.onAllNodesWithText("Provider update time checked").fetchSemanticsNodes().isNotEmpty()}
  shot("native-market")
  ui.onNodeWithText("Inspect BONK").performScrollTo().performClick()
  ui.waitUntil(40000){ui.onAllNodesWithText("Evidence collected").fetchSemanticsNodes().isNotEmpty()}
  ui.onNodeWithText("Evidence collected").performScrollTo();shot("native-evidence")
  ui.onNodeWithTag("nav-Wallet").performClick()
  ui.onNodeWithText("Connect with Seeker").performScrollTo().performClick()
  approveFakeWallet()
  ui.waitUntil(20000){ui.onAllNodesWithTag("wallet-connected").fetchSemanticsNodes().isNotEmpty()}
  ui.onNodeWithTag("wallet-connected").assertExists();shot("native-connected")
  ui.onNodeWithTag("sign-receipt").performScrollTo().performClick();approveFakeWallet()
  ui.waitUntil(20000){ui.onAllNodesWithTag("signature-verified").fetchSemanticsNodes().isNotEmpty()}
  ui.onNodeWithTag("signature-verified").performScrollTo().assertTextEquals("Signature verified")
  shot("native-signed")
 }
}
