package com.kerf.pocket

import android.os.SystemClock
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.lifecycle.ViewModelProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.ExternalResource
import org.junit.runner.RunWith

/** Opt-in live demo. Consumes ONE new devnet reward slot and issuer test SOL. */
@RunWith(AndroidJUnit4::class)
class KerfDemoRecordingTest {
 @get:Rule(order=0) val wake=object:ExternalResource(){override fun before(){val d=UiDevice.getInstance(InstrumentationRegistry.getInstrumentation());d.wakeUp();d.executeShellCommand("wm dismiss-keyguard")}}
 @get:Rule(order=1) val ui=createAndroidComposeRule<MainActivity>()
 private val device get()=UiDevice.getInstance(InstrumentationRegistry.getInstrumentation())
 private fun record(id:String,seconds:Double,action:()->Unit){
  val from=InstrumentationRegistry.getArguments().getString("kerfDemoFrom")?.toIntOrNull()?:1
  if(id.substringBefore("-").toInt()<from){if(from<8)action();return}
  val worker=Thread{device.executeShellCommand("screenrecord --size 720x1600 --bit-rate 5000000 --time-limit 90 /sdcard/kerf-demo-$id.mp4")}
  worker.start();Thread.sleep(700);val start=SystemClock.elapsedRealtime()
  try{action();val remaining=(seconds*1000).toLong()-(SystemClock.elapsedRealtime()-start);if(remaining>0)Thread.sleep(remaining)}finally{device.executeShellCommand("pkill -2 screenrecord");worker.join(5000)}
 }
 private fun approve(onMissing:()->String={""}){val button=device.wait(Until.findObject(By.res("com.solana.mobilewalletadapter.fakewallet","btn_authorize")),65000);assertNotNull("Only official Fake Wallet is automated. "+onMissing(),button);Thread.sleep(2200);button!!.click()}
 @Test fun recordCurrentApp(){
  assumeTrue("Opt-in recording only: this spends test SOL and consumes a campaign slot",InstrumentationRegistry.getArguments().getString("kerfRecordDemo")=="true")
  lateinit var vm:MainViewModel
  ui.runOnIdle{vm=ViewModelProvider(ui.activity)[MainViewModel::class.java]}
  ui.waitUntil(45000){!vm.uiState.value.marketBusy&&vm.uiState.value.market!=null}
  if(vm.uiState.value.address!=null){ui.runOnIdle{vm.disconnect()};ui.waitUntil(20000){vm.uiState.value.address==null&&!vm.uiState.value.walletBusy}}
  ui.runOnIdle{vm.difficulty(false);vm.newGame();vm.tab("Play")}
  if((InstrumentationRegistry.getArguments().getString("kerfDemoFrom")?.toIntOrNull()?:1)>=8){ui.runOnIdle{vm.newGame(true);vm.move(Move.LEFT);vm.move(Move.UP);vm.tab("Wallet")}}
  record("01-play",14.7){ui.onNodeWithTag("play-screen").performScrollToNode(hasTestTag("score"));ui.onNodeWithTag("native-board").assertExists()}
  record("02-controls",13.4){ui.onNodeWithTag("play-screen").performScrollToNode(hasTestTag("demo-board"));ui.onNodeWithTag("demo-board").performClick();ui.onNodeWithTag("play-screen").performScrollToNode(hasTestTag("native-board"));ui.onNodeWithTag("native-board").performTouchInput{swipeLeft()};ui.onNodeWithTag("score").performScrollTo().assertTextEquals("116");Thread.sleep(1500);ui.onNodeWithTag("play-screen").performScrollToNode(hasTestTag("move-up"));ui.onNodeWithTag("move-up").performClick();Thread.sleep(1500);ui.onNodeWithTag("play-screen").performScrollToNode(hasTestTag("native-board"))}
  record("03-mission",14.0){ui.onNodeWithTag("play-screen").performScrollToNode(hasText("CoinGecko market mission"));val market=vm.uiState.value.market!!;val row=market.rows.filter{fresh(it)&&it.change!=null}.maxByOrNull{kotlin.math.abs(it.change!!)}!!;val symbol=vm.tokens.first{it.id==row.id}.symbol;ui.onNodeWithTag("play-screen").performScrollToNode(hasText("Open $symbol evidence"));Thread.sleep(5000);ui.onNodeWithText("Open $symbol evidence").performClick()}
  record("04-market",14.0){ui.onNodeWithText("BONK",useUnmergedTree=false).performScrollTo().performClick();ui.onNodeWithText("Refresh prices").performScrollTo().performClick();ui.waitUntil(30000){!vm.uiState.value.marketBusy};if(vm.uiState.value.marketError!=null){ui.onNodeWithText("Refresh prices").performClick();ui.waitUntil(30000){!vm.uiState.value.marketBusy}};assertNull("Live price refresh must succeed",vm.uiState.value.marketError)}
  record("05-camera",13.4){ui.onNodeWithTag("nav-Scan").performClick();ui.onNodeWithTag("scan-camera").performClick();device.wait(Until.findObject(By.res("com.android.permissioncontroller","permission_allow_foreground_only_button")),2500)?.click();Thread.sleep(3000);device.pressBack();ui.waitForIdle();ui.onNodeWithTag("mint-input").performScrollTo().performTextInput(vm.tokens.first().mint);device.pressBack()}
  record("06-evidence",14.9){ui.onNodeWithText("Check mint").performClick();ui.waitUntil(35000){vm.uiState.value.inspection!=null};assertEquals("EVIDENCE_COLLECTED",vm.uiState.value.inspection!!.getString("status"));ui.onNodeWithText("Evidence collected").performScrollTo();Thread.sleep(2500);ui.onRoot().performTouchInput{swipeUp(durationMillis=900)};Thread.sleep(2500);ui.onRoot().performTouchInput{swipeUp(durationMillis=900)}}
  record("07-network",13.4){ui.onNodeWithTag("nav-Wallet").performClick();ui.onNodeWithText("mainnet",useUnmergedTree=false).performClick();ui.waitUntil(10000){vm.uiState.value.network=="mainnet"};Thread.sleep(2200);ui.onNodeWithText("devnet",useUnmergedTree=false).performClick();ui.waitUntil(10000){vm.uiState.value.network=="devnet"}}
  record("08-connect",14.2){ui.onNodeWithText("Connect with Seeker").performScrollTo().performClick();approve();ui.waitUntil(25000){vm.uiState.value.address!=null&&!vm.uiState.value.walletBusy&&!vm.uiState.value.rewardBusy};assertFalse("A fresh test wallet is needed",vm.uiState.value.rewardReceipt?.optBoolean("claimed")==true)}
  record("09-sign",14.1){ui.onNodeWithTag("sign-receipt").performScrollTo().performClick();approve();ui.waitUntil(20000){vm.uiState.value.signed?.verified==true};ui.onNodeWithTag("signature-verified").performScrollTo()}
  record("10-hard",14.8){ui.onNodeWithTag("nav-Play").performClick();ui.onNodeWithTag("play-screen").performScrollToNode(hasText("Hard practice"));ui.onNodeWithText("Hard practice").performClick();var won=false
   for(attempt in 0 until 8){ui.onNodeWithTag("play-screen").performScrollToNode(hasTestTag("start-reward-run"));for(startTry in 0 until 3){ui.onNodeWithTag("start-reward-run").performClick();ui.waitUntil(30000){!vm.uiState.value.rewardBusy};if(vm.uiState.value.rewardRun!=null)break;Thread.sleep(1000)};assertNotNull("Server-ticketed Hard start must succeed",vm.uiState.value.rewardRun);ui.onNodeWithTag("play-screen").performScrollToNode(hasTestTag("native-board"))
    for(step in 0 until 2000){var advanced=false;ui.runOnIdle{val s=vm.uiState.value;if(s.game.score<1000&&!s.game.over){val best=Move.entries.map{it to GameEngine.move(s.game,it,true)}.filter{it.second!=s.game}.sortedWith(compareByDescending<Pair<Move,TrailGame>>{it.second.board.count{v->v==0}}.thenByDescending{it.second.score}).firstOrNull();if(best!=null){vm.move(best.first);advanced=true}}};if(!advanced)break;Thread.sleep(25)}
    won=vm.uiState.value.game.score>=1000;if(won)break;ui.runOnIdle{vm.newGame()}
   };assertTrue("Actual replayable Hard moves must qualify",won);ui.onNodeWithTag("play-screen").performScrollToNode(hasTestTag("claim-devnet"));ui.onNodeWithTag("claim-devnet").assertIsEnabled()}
  record("11-claim",13.8){ui.onNodeWithTag("claim-devnet").performScrollTo().assertIsDisplayed().assertIsEnabled();Thread.sleep(700);ui.onNodeWithTag("claim-devnet").performClick();approve{vm.uiState.value.rewardError?:"No error; busy="+vm.uiState.value.rewardBusy};ui.waitUntil(55000){vm.uiState.value.rewardReceipt?.optBoolean("claimed")==true};assertEquals("10000000",vm.uiState.value.rewardReceipt!!.getString("balanceRaw"));ui.onNodeWithTag("reward-claimed").performScrollTo()}
  record("12-receipt",17.8){ui.onNodeWithTag("reward-claimed").assertTextEquals("Reward claimed on devnet");Thread.sleep(4000);ui.onRoot().performTouchInput{swipeUp(durationMillis=800)}}
 }
}
