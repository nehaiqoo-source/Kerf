import { writeFileSync } from 'node:fs';
import { investigate,HttpModel,modelConfig } from '../lib/monitor/agent';
import { replayReceipt,REPLAY_AI_WALLET } from '../lib/monitor/replay';
import type { KerfEvent } from '../lib/monitor/types';
if(!modelConfig().configured){const report={checkedAt:new Date().toISOString(),status:'BLOCKED',reason:'MODEL_NOT_CONFIGURED',liveAiValidated:false};writeFileSync('docs/ai-smoke.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));process.exitCode=2;}else{
 const events:KerfEvent[]=[replayReceipt(REPLAY_AI_WALLET,true),{type:'swap_proposal',amountSol:'1',threshold:'2',mode:'replay',sourceMode:'live',agentDriver:'model'}];
 const runs=[];
 for(const event of events){const run=await investigate(event,new HttpModel(),{context:{holdersAvailable:true}});runs.push({event,run});console.log(JSON.stringify({triggerMode:event.mode,evidenceMode:event.sourceMode,driver:run.driver,status:run.agentStatus,policy:run.policy.result,error:run.error,tools:run.trace.map(t=>t.tool)}));}
 const complete=runs.every(r=>r.run.agentStatus==='complete');writeFileSync('docs/ai-smoke.json',JSON.stringify({checkedAt:new Date().toISOString(),status:complete?'PASS':'INCOMPLETE',liveAiValidated:complete,note:'Synthetic replay triggers; real model and live provider read tools. Not observed wallet activity.',runs},null,2)+'\n');if(!complete)process.exitCode=3;
}
