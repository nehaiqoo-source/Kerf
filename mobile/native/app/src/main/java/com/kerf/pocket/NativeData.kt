package com.kerf.pocket

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.math.BigDecimal
import java.net.URI
import javax.net.ssl.HttpsURLConnection
import java.time.Instant

// Provider content is displayed as data, never evaluated or used as instructions.
data class TrailToken(val tier:Int,val id:String,val symbol:String,val name:String,val mint:String,val color:String)
fun loadTokens(context:Context):List<TrailToken>{val a=JSONArray(context.assets.open("tokens.json").bufferedReader().use{it.readText()});return (0 until a.length()).map{val t=a.getJSONObject(it);TrailToken(t.getInt("tier"),t.getString("id"),t.getString("symbol"),t.getString("name"),t.getString("mint"),t.getString("color"))}}
data class MarketRow(val id:String,val usd:String,val change:Double?,val providerAt:String?)
data class MarketData(val rows:List<MarketRow>,val retrievedAt:String){fun row(id:String)=rows.find{it.id==id}}
fun fresh(row:MarketRow?,now:Long=System.currentTimeMillis()):Boolean=runCatching{val age=now-Instant.parse(row?.providerAt).toEpochMilli();row!=null&&BigDecimal(row.usd)>BigDecimal.ZERO&&age in -5000..180000}.getOrDefault(false)
fun usd(raw:String?):String=runCatching{if(raw==null)return "Price unavailable";val n=BigDecimal(raw);require(n>BigDecimal.ZERO);"$"+n.round(java.math.MathContext(5)).stripTrailingZeros().toPlainString()}.getOrDefault("Price unavailable")
fun parseMarkets(j:JSONObject,tokens:List<TrailToken>):MarketData {require(j.getString("mode")=="live");val a=j.getJSONArray("tokens");val seen=mutableSetOf<String>();val rows=(0 until a.length()).map{val r=a.getJSONObject(it);val id=r.getString("id");val t=tokens.find{it.id==id};if(t==null)null else {require(seen.add(id)&&r.getString("symbol")==t.symbol&&r.getString("mint")==t.mint);val value=r.getString("usd");require(BigDecimal(value)>BigDecimal.ZERO);MarketRow(id,value,if(r.isNull("change24h"))null else r.getDouble("change24h"),if(r.isNull("providerAt"))null else r.getString("providerAt"))}}.filterNotNull();require(rows.isNotEmpty());return MarketData(rows,j.getString("retrievedAt"))}
class NativeApi(private val base:String=BuildConfig.KERF_API_BASE){
 fun get(path:String):JSONObject=request(path,null)
 fun post(path:String,body:JSONObject):JSONObject=request(path,body)
 private fun request(path:String,body:JSONObject?):JSONObject {
  val attempts=if(body?.optString("action")=="claim")1 else 2
  for(attempt in 0 until attempts){try{return requestOnce(path,body)}catch(e:java.io.IOException){if(attempt==attempts-1)throw IllegalStateException("Network request timed out or disconnected. Retry, or refresh claim status.",e)}}
  error("Online service unavailable")
 }
 private fun requestOnce(path:String,body:JSONObject?):JSONObject{
  if(base.isBlank())throw IllegalStateException("Online proxy is not configured in this build. No live figures are substituted.")
  val origin=URI(base);require(origin.scheme=="https"&&origin.host!=null&&origin.userInfo==null&&origin.query==null&&origin.fragment==null&&(origin.path.isNullOrEmpty()||origin.path=="/")){"A public HTTPS API origin is required"}
  require(path.startsWith("/api/")&&!path.contains(".."))
  val c=URI(base.trimEnd('/')+path).toURL().openConnection() as HttpsURLConnection;c.connectTimeout=10000;c.readTimeout=if(body?.optString("action")=="claim"&&path=="/api/rewards")55000 else 20000;c.instanceFollowRedirects=false;c.setRequestProperty("Accept","application/json");c.setRequestProperty("Connection","close")
  try{if(body!=null){val bytes=body.toString().toByteArray(Charsets.UTF_8);require(bytes.size<=200000);c.requestMethod="POST";c.setFixedLengthStreamingMode(bytes.size);c.doOutput=true;c.setRequestProperty("Content-Type","application/json");c.outputStream.use{it.write(bytes)}};val status=c.responseCode;val input=if(status in 200..299)c.inputStream else c.errorStream;val text=input?.bufferedReader()?.use{reader->val b=CharArray(200001);var length=0;while(length<b.size){val count=reader.read(b,length,b.size-length);if(count<0)break;length+=count};require(length<200001){"Provider response too large"};String(b,0,length)}?:"{}";val j=JSONObject(text);if(status !in 200..299)throw IllegalStateException(j.optString("error","Online service unavailable"));return j}finally{c.disconnect()}
 }
}
