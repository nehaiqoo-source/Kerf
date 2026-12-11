package com.kerf.pocket

import org.json.JSONArray
import org.json.JSONObject

enum class Move { LEFT, RIGHT, UP, DOWN }
data class TrailGame(val board:List<Int>,val score:Int=0,val moves:Int=0,val seed:Long=42,val milestone:Int?=null,val over:Boolean=false){val highest:Int get()=board.maxOrNull()?:2}
object GameEngine {
 private fun random(seed:Long):Pair<Long,Double>{val next=(seed*1664525L+1013904223L)and 0xffffffffL;return next to next.toDouble()/4294967296.0}
 private fun spawn(g:TrailGame,hard:Boolean):TrailGame {val free=g.board.indices.filter{g.board[it]==0};if(free.isEmpty())return g;val a=random(g.seed);val b=random(a.first);val board=g.board.toMutableList();board[free[(a.second*free.size).toInt()]]=if(b.second<(if(hard).65 else .9))2 else 4;return g.copy(board=board,seed=b.first)}
 fun create(seed:Long=42,hard:Boolean=false)=spawn(spawn(TrailGame(List(16){0},seed=seed and 0xffffffffL),hard),hard)
 fun quick()=TrailGame(listOf(2,2,0,0,8,8,0,0,16,16,0,0,32,32,0,0))
 fun canMove(b:List<Int>):Boolean=b.contains(0)||b.indices.any{i->(i%4<3&&b[i]==b[i+1])||(i<12&&b[i]==b[i+4])}
 fun move(g:TrailGame,d:Move,hard:Boolean=false):TrailGame{
  if(g.over||g.highest>=2048)return g
  val vertical=d==Move.UP||d==Move.DOWN;val reverse=d==Move.RIGHT||d==Move.DOWN;val out=MutableList(16){0};var score=g.score;var milestone=g.milestone
  for(line in 0..3){val indices=(0..3).map{p->val c=if(reverse)3-p else p;if(vertical)c*4+line else line*4+c};val values=indices.map{g.board[it]}.filter{it!=0};var i=0;var target=0
   while(i<values.size){var value=values[i];if(i+1<values.size&&values[i+1]==value){value*=2;val before=score;score+=value;if(milestone==null&&before<1000&&score>=1000)milestone=value;i++};out[indices[target++]]=value;i++}
  }
  if(out==g.board)return if(canMove(out))g else g.copy(over=true)
  val next=spawn(g.copy(board=out,score=score,moves=g.moves+1,milestone=milestone),hard);return next.copy(over=!canMove(next.board))
 }
 fun encode(g:TrailGame):String=JSONObject().put("board",JSONArray(g.board)).put("score",g.score).put("moves",g.moves).put("seed",g.seed).put("milestone",g.milestone?:JSONObject.NULL).put("over",g.over).toString()
 fun decode(raw:String?):TrailGame?=runCatching{val j=JSONObject(raw?:return null);val a=j.getJSONArray("board");require(a.length()==16);val b=(0..15).map{a.getInt(it)};require(b.all{it==0||(it in 2..2048&&(it and(it-1))==0)}&&b.any{it>0});val g=TrailGame(b,j.getInt("score"),j.getInt("moves"),j.getLong("seed"),if(j.isNull("milestone"))null else j.getInt("milestone"),j.getBoolean("over"));require(g.score in 0..1000000000&&g.moves in 0..10000000&&g.seed in 0..0xffffffffL);g}.getOrNull()
}
