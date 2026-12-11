import 'server-only';
import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { getStore } from '@/lib/monitor/store';
import { address,dataMode } from '@/lib/monitor/types';
import { modelConfig } from '@/lib/monitor/agent';
import { REPLAY_WALLET,REPLAY_AI_WALLET } from '@/lib/monitor/replay';
import { localRequest } from '@/lib/monitor/http';
import { toRaw } from '@/lib/engine';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const actions=z.discriminatedUnion('action',[
 z.object({action:z.literal('start'),wallet:address,mode:dataMode,replayWithLiveAi:z.boolean().default(false)}).strict(),
 z.object({action:z.literal('stop'),id:z.number().int().positive()}).strict(),
 z.object({action:z.literal('quote'),amountSol:z.string().max(30),mode:dataMode,replayWithLiveAi:z.boolean().default(false)}).strict(),
 z.object({action:z.literal('retry'),eventId:z.string().min(1).max(200)}).strict()
]);
export async function GET(req:Request){if(!localRequest(req))return NextResponse.json({error:'This single-operator MVP accepts local access only.'},{status:403});const c=modelConfig();return NextResponse.json({...getStore().snapshot(),replayWallet:REPLAY_WALLET,replayAiWallet:REPLAY_AI_WALLET,model:{configured:c.configured,name:c.name||null},limits:{maxWatches:5,toolCalls:6,runtimeSeconds:45}},{headers:{'Cache-Control':'no-store'}});}
export async function POST(req:Request){
 if(!localRequest(req))return NextResponse.json({error:'Local same-origin access is required.'},{status:403});
 if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>2048)return NextResponse.json({error:'A small JSON request is required.'},{status:400});
 try{
  const body=actions.parse(await req.json());const store=getStore();
  if(body.action==='start'){const id=store.addWatch(body.wallet,body.mode,body.mode==='replay'&&body.replayWithLiveAi);return NextResponse.json({id,message:'Watch persisted. The separate worker will establish its cursor and poll.'});}
  if(body.action==='stop'){if(!store.watch(body.id))return NextResponse.json({error:'Watch not found.'},{status:404});store.setActive(body.id,false);return NextResponse.json({ok:true});}
  if(body.action==='quote'){toRaw(body.amountSol,9);const id=`proposal:${randomUUID()}`;store.enqueue(id,{type:'swap_proposal',amountSol:body.amountSol,threshold:'2',mode:body.mode,sourceMode:body.mode==='replay'&&!body.replayWithLiveAi?'replay':'live',agentDriver:body.mode==='replay'&&!body.replayWithLiveAi?'deterministic_replay':'model'});return NextResponse.json({id,message:'Paper proposal queued for investigation. No transaction is requested.'});}
  const event=store.db.prepare('SELECT status FROM events WHERE id=?').get(body.eventId) as {status:string}|undefined;
  if(!event)return NextResponse.json({error:'Event not found.'},{status:404});if(event.status==='running')return NextResponse.json({error:'Investigation already running.'},{status:409});
  store.db.prepare("UPDATE events SET status='pending',attempts=0,next_attempt=0,last_error=NULL WHERE id=?").run(body.eventId);return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:'Invalid request, positive SOL amount, or watchlist limit reached.'},{status:400});}
}
