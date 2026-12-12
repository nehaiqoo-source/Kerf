package com.kerf.pocket
import org.junit.Test
import org.junit.Assert.*
import com.funkatronics.encoders.Base58
class KerfEngineTest {
 @Test fun mergesOnceAndScores(){val g=TrailGame(listOf(2,2,2,2)+List(12){0});val n=GameEngine.move(g,Move.LEFT);assertEquals(8,n.score);assertEquals(4,n.board[0]);assertEquals(4,n.board[1]);assertEquals(0,g.score)}
 @Test fun quickBoardHasReproducible116(){val g=GameEngine.move(GameEngine.quick(),Move.LEFT);assertEquals(116,g.score);assertEquals(64,g.highest);assertEquals(1,g.moves)}
 @Test fun recordsCrossingMergeNotLargestToken(){val g=TrailGame(listOf(2,2,128,128)+List(12){0},score=996);val n=GameEngine.move(g,Move.LEFT);assertEquals(4,n.milestone);assertEquals(1256,n.score);assertEquals(4,GameEngine.move(n,Move.RIGHT).milestone)}
 @Test fun thresholdExact(){val g=TrailGame(listOf(8,8)+List(14){0},score=984);assertEquals(16,GameEngine.move(g,Move.LEFT).milestone)}
 @Test fun noMoveDoesNotAddScore(){val g=TrailGame(listOf(2,4,0,0)+List(12){0});assertEquals(g,GameEngine.move(g,Move.LEFT))}
 @Test fun detectsDeadBoard(){val b=List(16){if((it/4+it%4)%2==0)2 else 4};assertFalse(GameEngine.canMove(b));assertTrue(GameEngine.move(TrailGame(b),Move.LEFT).over)}
 @Test fun correctEdgePacking(){val g=GameEngine.move(TrailGame(listOf(2,2)+List(14){0}),Move.RIGHT);assertEquals(4,g.board[3])}
 @Test fun seededSpawnsStayDeterministic(){var a=GameEngine.create(42);var b=GameEngine.create(42);for(d in Move.entries){a=GameEngine.move(a,d);b=GameEngine.move(b,d)};assertEquals(a,b)}
 @Test fun base58MintValidation(){assertTrue(validMint("So11111111111111111111111111111111111111112"));assertFalse(validMint("invalid"));assertFalse(validMint("1".repeat(33)));assertEquals("So11111111111111111111111111111111111111112",scannedMint("solana:So11111111111111111111111111111111111111112?amount=1"))}
 @Test fun verifiesRealEd25519VectorAndRejectsTampering(){fun hex(s:String)=s.chunked(2).map{it.toInt(16).toByte()}.toByteArray()
 val pubKey=hex("d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a");val sig=hex("e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b");val address=Base58.encodeToString(pubKey);assertTrue(verifyReceipt(address,byteArrayOf(),sig));assertFalse(verifyReceipt(address,"altered".toByteArray(),sig));assertFalse(verifyReceipt(address,byteArrayOf(),sig.copyOf(63)))}
 @Test fun extractsAppendedSignatureAndChecksMessage(){val message="receipt".toByteArray();val sig=ByteArray(64){it.toByte()};assertArrayEquals(sig,receiptSignature(message,message+sig));assertArrayEquals(sig,receiptSignature(message,sig));assertThrows(IllegalArgumentException::class.java){receiptSignature(message,"changed".toByteArray()+sig)};assertThrows(IllegalArgumentException::class.java){receiptSignature(message,ByteArray(63))}}
 @Test fun serverHardReplayGoldenVector(){var g=GameEngine.create(42,true);for(d in listOf(Move.LEFT,Move.UP,Move.RIGHT,Move.DOWN))g=GameEngine.move(g,d,true);assertEquals(listOf(0,0,0,0,0,0,0,0,0,0,0,2,0,0,8,4),g.board);assertEquals(16,g.score);assertEquals(2146095206L,g.seed)}
}
