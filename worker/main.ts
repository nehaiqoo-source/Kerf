import { randomUUID } from 'node:crypto';
import { Store } from '../lib/monitor/store';
import { Rpc } from '../lib/monitor/rpc';
import { pollWatch,parsePendingTransactions } from '../lib/monitor/watcher';
import { investigate,HttpModel,ReplayModel,modelConfig } from '../lib/monitor/agent';
import { eventSchema } from '../lib/monitor/types';
import { replayReceipt } from '../lib/monitor/replay';
import { runTool } from '../lib/monitor/tools';
import { USDC } from '../lib/model';
const store=new Store(),rpc=new Rpc(),owner=randomUUID();
let stopping=false,holdersAvailable=false,lastSuccess:string|null=null,lastError:string|null=null;
if(!store.lock(owner))throw new Error('A Kerf worker already holds the persistent lease.');
const heartbeat=()=>{if(!store.lock(owner)){stopping=true;return;}store.heartbeat({status:stopping?'stopping':'running',heartbeatAt:new Date().toISOString(),lastSuccess,lastError,modelConfigured:modelConfig().configured,model:modelConfig().name||null,holdersAvailable});};
const heart=setInterval(heartbeat,5000);heartbeat();
process.on('SIGINT',()=>{stopping=true;});process.on('SIGTERM',()=>{stopping=true;});
async function main(){
 try{
  store.recover();
  const probe=await runTool('get_holders',{mint:USDC.mint},{event:{type:'token_receipt',wallet:USDC.mint,mint:USDC.mint,rawAmount:'1',decimals:6,signature:'capability-probe',slot:0,providerAt:null,mode:'live'},sourceMode:'live',signal:AbortSignal.timeout(10000),rpc});
  holdersAvailable=probe.status==='ok';
  console.log(JSON.stringify({message:'Kerf worker started',holdersAvailable,modelConfigured:modelConfig().configured}));
  while(!stopping){
   store.recover();let pollingOk=true;
   for(const watch of store.watches().filter(w=>w.active)){
    if(stopping)break;
    if(watch.mode==='replay'){
     if(!watch.initialized){store.initialize(watch.id,0);store.success(watch.id);continue;}
     if(!watch.replay_emitted&&Date.now()-Date.parse(watch.created_at)>=3000){store.atomic(()=>{store.enqueue(`replay:${watch.id}:receipt-v1`,replayReceipt(watch.wallet,!!watch.replay_live_ai),watch.id);store.db.prepare('UPDATE watches SET replay_emitted=1 WHERE id=?').run(watch.id);});}
     store.success(watch.id);continue;
    }
    try{await pollWatch(store,rpc,watch);}catch(e){pollingOk=false;const code=e instanceof Error&&/^[A-Z_]+$/.test(e.message)?e.message:'RPC_POLL_FAILED';store.watchError(watch.id,code);lastError=code;}
   }
   await parsePendingTransactions(store,rpc);
   if(pollingOk){lastSuccess=new Date().toISOString();lastError=null;}
   heartbeat();
   for(let i=0;i<2&&!stopping;i++){
    const job=store.claim();if(!job)break;
    try{
     const event=eventSchema.parse(JSON.parse(job.event.payload));
     const result=await investigate(event,event.mode==='replay'&&event.agentDriver!=='model'?new ReplayModel(event):new HttpModel(),{context:{rpc,holdersAvailable:(event.sourceMode??event.mode)==='replay'?true:holdersAvailable},onTrace:step=>store.trace(job.runId,step)});
     store.finish(job.event,job.runId,result);
     console.log(JSON.stringify({eventId:job.event.id,status:result.agentStatus,policy:result.policy.result,error:result.error}));
    }catch{store.finish(job.event,job.runId,{agentStatus:'incomplete',driver:job.event.mode==='replay'?'deterministic_replay':'model',model:null,summary:'The event could not be validated. No completed investigation is claimed.',citations:[],trace:[],policy:{result:'INSUFFICIENT_DATA',alert:true,findings:[],gaps:['EVENT_INVALID'],paperAdvanced:false},error:'EVENT_INVALID'});}
   }
   const delay=Math.max(3000,Math.min(60000,Number(process.env.KERF_POLL_INTERVAL_MS)||15000));
   for(let slept=0;slept<delay&&!stopping;slept+=250)await new Promise(r=>setTimeout(r,250));
  }
 }finally{stopping=true;clearInterval(heart);store.heartbeat({status:'stopped',heartbeatAt:new Date().toISOString(),lastSuccess,lastError});store.release(owner);store.close();}
}
void main().catch(()=>{console.error('Kerf worker stopped unexpectedly. Inspect persisted health and pending jobs.');process.exitCode=1;});
