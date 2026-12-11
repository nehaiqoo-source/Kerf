package com.kerf.pocket
import java.math.BigInteger
import net.i2p.crypto.eddsa.EdDSAEngine
import net.i2p.crypto.eddsa.EdDSAPublicKey
import net.i2p.crypto.eddsa.spec.EdDSANamedCurveTable
import net.i2p.crypto.eddsa.spec.EdDSAPublicKeySpec
fun decode58(value:String):ByteArray {require(value.matches(Regex("^[1-9A-HJ-NP-Za-km-z]{32,44}$")));val alphabet="123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";var number=BigInteger.ZERO;for(c in value)number=number.multiply(BigInteger.valueOf(58)).add(BigInteger.valueOf(alphabet.indexOf(c).toLong()));val raw=if(number==BigInteger.ZERO)byteArrayOf() else number.toByteArray().dropWhile{it==0.toByte()}.toByteArray();val bytes=ByteArray(value.takeWhile{it=='1'}.length)+raw;require(bytes.size==32);return bytes}
fun validMint(value:String):Boolean=runCatching{decode58(value);true}.getOrDefault(false)
fun scannedMint(raw:String):String {val text=raw.trim();val value=when{text.startsWith("solana:")->text.removePrefix("solana:").substringBefore('?');text.startsWith("https://solscan.io/token/")->text.removePrefix("https://solscan.io/token/").substringBefore('?').substringBefore('/');else->text};require(validMint(value)){"Enter a valid Solana mint or token QR address"};return value}
fun verifyReceipt(address:String,message:ByteArray,signature:ByteArray):Boolean=runCatching{if(signature.size!=64)return false;val key=EdDSAPublicKey(EdDSAPublicKeySpec(decode58(address),EdDSANamedCurveTable.getByName("Ed25519")));val verifier=EdDSAEngine();verifier.initVerify(key);verifier.update(message);verifier.verify(signature)}.getOrDefault(false)

// MWA sign_messages returns message || signatures. One address is requested here.
// Signature-only responses are supported, matching the official client's compatibility path.
fun receiptSignature(message:ByteArray,payload:ByteArray):ByteArray {
 require(payload.size==64 || payload.size==message.size+64){"Unexpected wallet payload length"}
 if(payload.size!=64)require(payload.copyOfRange(0,message.size).contentEquals(message)){"Wallet changed the receipt message"}
 return payload.copyOfRange(payload.size-64,payload.size)
}
