import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn,type ChildProcess } from 'node:child_process';
import { Store } from '../lib/monitor/store';
import { REPLAY_WALLET } from '../lib/monitor/replay';
const dir=mkdtempSync(join(tmpdir(),'kerf-worker-smoke-'));
const store=new Store(join(dir,'kerf.sqlite'));store.addWatch(REPLAY_WALLET,'replay');
let child:ChildProcess|undefined;
const start=()=>{const p=spawn(process.execPath,['--env-file-if-exists=.env.local','--import','tsx','worker/main.ts'],{cwd:process.cwd(),env:{...process.env,KERF_DATA_DIR:dir,KERF_POLL_INTERVAL_MS:'3000'},stdio:['ignore','pipe','pipe']});p.stdout?.on('data',()=>{});p.stderr?.on('data',()=>{});return p;};
const wait=async(predicate:()=>boolean,ms=25000)=>{const until=Date.now()+ms;while(!predicate()){if(Date.now()>until)throw new Error('WORKER_SMOKE_TIMEOUT');await new Promise(r=>setTimeout(r,250));}};
const stop=async()=>{if(!child||child.exitCode!==null)return;const p=child;const exited=new Promise<void>(r=>p.once('exit',()=>r()));p.kill('SIGTERM');await exited;};
try{
 child=start();await wait(()=>store.snapshot().runs.some(r=>r.status==='replay'));
 const first=store.snapshot();if(first.incidents.length!==1||first.events.length!==1)throw new Error('REPLAY_DEDUP_FAILURE');
 const result=first.runs[0].result;if(!result)throw new Error('REPLAY_RESULT_MISSING');if(result.driver!=='deterministic_replay'||result.policy.result!=='ALERT')throw new Error('REPLAY_LABEL_OR_POLICY_FAILURE');
 await stop();child=start();await wait(()=>store.snapshot().worker.online);await new Promise(r=>setTimeout(r,3500));await stop();
 const final=store.snapshot();if(final.events.length!==1||final.incidents.length!==1)throw new Error('RESTART_DUPLICATED_EVENT');
 const report={checkedAt:new Date().toISOString(),result:'PASS',dashboardOpened:false,mode:'REPLAY',driver:'deterministic_replay (not AI)',eventArrivedAutomatically:true,tools:result.trace.map((t:{tool:string})=>t.tool),policy:result.policy.result,incidentsBeforeRestart:first.incidents.length,incidentsAfterRestart:final.incidents.length,eventsAfterRestart:final.events.length};
 writeFileSync('docs/replay-worker-smoke.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}finally{await stop();store.close();rmSync(dir,{recursive:true,force:true});}
