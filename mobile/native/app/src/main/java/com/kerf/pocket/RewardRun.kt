package com.kerf.pocket
import org.json.JSONArray
import org.json.JSONObject
import android.util.Base64
import java.security.MessageDigest
import java.time.Instant

data class RewardRun(val ticket:String,val owner:String,val initialSeed:Long,val moves:List<String> = emptyList()) {
 fun json()=JSONObject().put("ticket",ticket).put("owner",owner).put("initialSeed",initialSeed).put("moves",JSONArray(moves))
 fun claimMessage(score:Int):String {val t=JSONObject(String(Base64.decode(ticket.substringBefore('.'),Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING),Charsets.UTF_8));require(t.getString("campaign")=="kerf-devnet-v1"&&t.getString("network")=="devnet"&&t.getString("mode")=="hard"&&t.getString("owner")==owner&&t.getLong("seed")==initialSeed)
 fun hash(value:String)=MessageDigest.getInstance("SHA-256").digest(value.toByteArray(Charsets.UTF_8)).joinToString(""){"%02x".format(it.toInt()and 255)}
 return "Kerf Devnet reward claim\nCampaign: kerf-devnet-v1\nNetwork: solana:devnet\nWallet: $owner\nVerified Hard score: $score\nReward: 10 KERF test tokens and one winning NFT\nLimit: first ten confirmed claims; one per wallet\nTicket SHA256: ${hash(ticket)}\nMoves SHA256: ${hash(JSONArray(moves).toString())}\nExpires at: ${java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'").withZone(java.time.ZoneOffset.UTC).format(Instant.ofEpochMilli(t.getLong("expiresAt")))}\nDevnet test assets only. No USD value. No mainnet transaction or payment authorized."}
 companion object {fun decode(raw:String?):RewardRun?=runCatching{val j=JSONObject(raw?:return null);val a=j.getJSONArray("moves");require(a.length()<=20000);val moves=(0 until a.length()).map{a.getString(it)};require(moves.all{it in listOf("left","right","up","down")});val owner=j.getString("owner");require(validMint(owner));RewardRun(j.getString("ticket"),owner,j.getLong("initialSeed"),moves)}.getOrNull()}
}
