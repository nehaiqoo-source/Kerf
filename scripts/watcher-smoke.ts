import { writeFileSync } from 'node:fs';
import { Rpc } from '../lib/monitor/rpc';
import { Store } from '../lib/monitor/store';
import { pollWatch } from '../lib/monitor/watcher';
import { detectReceipts } from '../lib/monitor/detect';
import { REPLAY_WALLET } from '../lib/monitor/replay';
import { USDC } from '../lib/model';
const rpc=new Rpc(),store=new Store(':memory:');const id=store.addWatch(REPLAY_WALLET,'live');
const report:Record<string,unknown>={checkedAt:new Date().toISOString(),note:'Live RPC baseline on a synthetic public address and optional parsing of one confirmed USDC-indexed sample. This is not a worker-detected new wallet arrival or an AI run.'};
try{await pollWatch(store,rpc,store.watch(id)!);await pollWatch(store,rpc,store.watch(id)!);report.baseline={ok:true,watch:store.watch(id),streams:store.streams(id)};}catch(e){report.baseline={ok:false,code:e instanceof Error?e.message:'RPC_FAILED'};}
try{const rows=await rpc.signatures(USDC.mint,undefined,1);const sig=rows[0]?.signature;if(!sig)throw new Error('NO_SAMPLE_SIGNATURE');const parsed=await rpc.transaction(sig);const owners=new Set<string>();const post=(parsed as {meta?:{postTokenBalances?:{owner?:string}[]}})?.meta?.postTokenBalances;for(const b of post||[])if(b.owner)owners.add(b.owner);let observation:unknown=null;for(const wallet of owners){const r=detectReceipts(parsed,wallet,sig,'live');if(r.events.length){observation=r;break;}}report.confirmedSample={signature:sig,sourceUrl:`https://solscan.io/tx/${sig}`,retrievedAt:new Date().toISOString(),observation:observation||'No unambiguous owned-token increase found in this sample'};}catch(e){report.confirmedSample={ok:false,code:e instanceof Error?e.message:'RPC_FAILED'};}
store.close();writeFileSync('docs/watcher-smoke.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
