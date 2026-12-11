package com.kerf.pocket
import android.app.Application
import androidx.activity.ComponentActivity
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.viewModelScope
import com.funkatronics.encoders.Base58
import com.solanamobile.seekerconnect.DappIdentity
import com.solanamobile.seekerconnect.SeekerConnect
import com.solanamobile.seekerconnect.SeekerConnectConfig
import com.solanamobile.seekerconnect.SeekerConnectException
import com.solanamobile.seekerconnect.android.MwaSeekerLink
import com.solanamobile.seekerconnect.android.SharedPreferencesAuthorizationCache
import com.solanamobile.seekerconnect.compose.SeekerConnectDialogState
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*
import org.json.JSONObject
import java.security.SecureRandom
import java.time.Instant
import java.net.URLEncoder

data class SignedReceipt(val address:String,val network:String,val message:String,val signature:String,val verified:Boolean)
data class KerfState(val game:TrailGame=GameEngine.create(),val best:Int=0,val hard:Boolean=false,val tab:String="Play",val address:String?=null,val network:String="devnet",val walletBusy:Boolean=false,val walletMessage:String?=null,val signed:SignedReceipt?=null,val market:MarketData?=null,val marketBusy:Boolean=false,val marketError:String?=null,val selectedTier:Int=2,val inspection:JSONObject?=null,val inspectBusy:Boolean=false,val inspectError:String?=null,val inspectedMint:String?=null)
class MainViewModel(private val app:Application):AndroidViewModel(app){
 val tokens=loadTokens(app)
 val dialogs=SeekerConnectDialogState()
 private val prefs=app.getSharedPreferences("kerf-native-game",0)
 private val _uiState=MutableStateFlow(KerfState(game=GameEngine.decode(prefs.getString("game",null))?:GameEngine.create(),best=prefs.getInt("best",0)))
 val uiState:StateFlow<KerfState> = _uiState.asStateFlow()
 private var wallet=client("devnet")
 private var authJob:Job?=null
 private var inspectionJob:Job?=null
 private fun client(network:String)=SeekerConnect(SeekerConnectConfig(identity=DappIdentity("Kerf Pocket","https://github.com/nehaiqoo-source/Kerf",""),chain="solana:$network"),MwaSeekerLink(app),SharedPreferencesAuthorizationCache(app),dialogs)
 init {bindAuthorization();viewModelScope.launch{runCatching{wallet.restore()}};refreshMarkets()}
 private fun bindAuthorization(){authJob?.cancel();authJob=wallet.authorization.onEach{a->_uiState.update{it.copy(address=a?.accounts?.firstOrNull()?.address)}}.launchIn(viewModelScope)}
 fun tab(value:String){_uiState.update{it.copy(tab=value)}}
 fun move(direction:Move){val s=_uiState.value;val next=GameEngine.move(s.game,direction,s.hard);if(next==s.game)return;val best=maxOf(next.score,s.best);prefs.edit().putString("game",GameEngine.encode(next)).putInt("best",best).apply();_uiState.update{it.copy(game=next,best=best)}}
 fun newGame(quick:Boolean=false){val s=_uiState.value;val game=if(quick&&!s.hard)GameEngine.quick() else GameEngine.create(SecureRandom().nextInt().toLong(),s.hard);prefs.edit().putString("game",GameEngine.encode(game)).apply();_uiState.update{it.copy(game=game,signed=null)}}
 fun difficulty(hard:Boolean){if(_uiState.value.hard==hard)return;_uiState.update{it.copy(hard=hard)};newGame()}
 fun select(tier:Int){_uiState.update{it.copy(selectedTier=tier,tab="Market")}}
 fun refreshMarkets(){if(_uiState.value.marketBusy)return;_uiState.update{it.copy(marketBusy=true)};viewModelScope.launch{try{val data=withContext(Dispatchers.IO){parseMarkets(NativeApi().get("/api/market"),tokens)};_uiState.update{it.copy(market=data,marketError=null)}}catch(e:CancellationException){throw e}catch(e:Exception){_uiState.update{it.copy(marketError=e.message?:"CoinGecko data unavailable")}}finally{_uiState.update{it.copy(marketBusy=false)}}}}
 fun inspect(raw:String){val mint=try{scannedMint(raw)}catch(e:Exception){_uiState.update{it.copy(inspectError=e.message,tab="Scan")};return};inspectionJob?.cancel();_uiState.update{it.copy(tab="Scan",inspection=null,inspectBusy=true,inspectError=null,inspectedMint=mint)};inspectionJob=viewModelScope.launch{try{val result=withContext(Dispatchers.IO){NativeApi().get("/api/token?mint="+URLEncoder.encode(mint,"UTF-8"))};require(result.getString("mode")=="live"&&result.getString("mint")==mint);_uiState.update{it.copy(inspection=result)}}catch(e:CancellationException){throw e}catch(e:Exception){_uiState.update{it.copy(inspectError=e.message?:"Evidence unavailable")}}finally{_uiState.update{it.copy(inspectBusy=false)}}}}
 fun connect(host:ComponentActivity)=host.lifecycleScope.launch{perform{wallet.connect(host);"Connected through native Seeker Connect / Mobile Wallet Adapter."}}
 fun signReceipt(host:ComponentActivity)=host.lifecycleScope.launch{perform{
  val snapshot=_uiState.value;val address=checkNotNull(snapshot.address){"Connect a wallet first"};val nonce=ByteArray(24).also{SecureRandom().nextBytes(it)}.joinToString(""){"%02x".format(it.toInt()and 255)}
  val token=tokens.find{it.tier==snapshot.game.milestone}?.symbol?:"Not reached"
  val message="Kerf Token Trail profile receipt\nNetwork: ${snapshot.network}\nWallet: $address\nLocal game score: ${snapshot.game.score}\nMilestone token: $token\nNonce: $nonce\nIssued at: ${Instant.now()}\nThis signs a local game receipt. The score is not server verified. No token transfer, prize claim or transaction is authorized."
  val payload=wallet.signMessages(host,listOf(address),listOf(message.encodeToByteArray())).single()
  val signature=receiptSignature(message.encodeToByteArray(),payload)
  require(verifyReceipt(address,message.encodeToByteArray(),signature)){"Wallet signature could not be verified"}
  _uiState.update{it.copy(signed=SignedReceipt(address,snapshot.network,message,Base58.encodeToString(signature),true))};"Signature verified on this device. No funds moved."
 }}
 fun disconnect()=viewModelScope.launch{perform{wallet.disconnect();_uiState.update{it.copy(address=null,signed=null)};"Disconnected"}}
 fun network(value:String){if(value !in listOf("devnet","mainnet")||_uiState.value.walletBusy||value==_uiState.value.network)return;viewModelScope.launch{wallet.disconnect();wallet=client(value);bindAuthorization();_uiState.update{it.copy(network=value,address=null,signed=null,walletMessage=null)}}}
 private suspend fun perform(action:suspend()->String?){if(_uiState.value.walletBusy)return;_uiState.update{it.copy(walletBusy=true,walletMessage=null)};try{val message=action();_uiState.update{it.copy(walletMessage=message)}}catch(e:CancellationException){throw e}catch(e:SeekerConnectException){_uiState.update{it.copy(walletMessage="Wallet request ended: ${e.code}. You can retry or cancel.")}}catch(e:Exception){_uiState.update{it.copy(walletMessage=e.message?:"Wallet request unavailable")}}finally{_uiState.update{it.copy(walletBusy=false)}}}
}
