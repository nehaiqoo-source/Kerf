import { Store } from './store';
import { Rpc } from './rpc';
import { detectReceipts } from './detect';
import type { StreamRow,WatchRow } from './types';
export async function scanStream(store:Store,rpc:Rpc,stream:StreamRow,pageSize=100){
 const rows=await rpc.signatures(stream.address,stream.scan_before||undefined,pageSize);
 const anchor=stream.cursor?rows.findIndex(r=>r.signature===stream.cursor):-1;
 const floor=rows.findIndex(r=>r.slot<stream.floor_slot);
 const boundary=anchor>=0?anchor:floor>=0?floor:rows.length;
 const fresh=rows.slice(0,boundary);
 const head=stream.scan_head||fresh[0]?.signature;
 if(!head){if(stream.cursor&&anchor<0&&rows.length===0)throw new Error('CURSOR_CONTINUITY_UNVERIFIED');return;}
 const done=anchor>=0||(!stream.cursor&&(floor>=0||rows.length<pageSize));
 // Stage jobs before advancing. An incomplete page scan persists its before cursor for restart recovery.
 store.stagePage(stream,fresh,head,done,rows.at(-1)?.signature||stream.scan_before);
 if(!done&&rows.length<pageSize)throw new Error('CURSOR_CONTINUITY_UNVERIFIED');
}
export async function pollWatch(store:Store,rpc:Rpc,watch:WatchRow){
 const accounts=await rpc.tokenAccounts(watch.wallet);
 if(!watch.initialized){
  const slot=await rpc.slot();
  for(const account of [watch.wallet,...accounts]){if(store.streams(watch.id).some(s=>s.address===account))continue;const latest=await rpc.signatures(account,undefined,1);store.addStream(watch.id,account,latest[0]?.signature||null,slot);}
  store.initialize(watch.id,slot);store.success(watch.id);return;
 }
 for(const account of [watch.wallet,...accounts])if(!store.streams(watch.id).some(s=>s.address===account))store.addStream(watch.id,account,null,watch.baseline_slot!);
 // Retain historical owned streams so a closed account's final activity is not silently lost.
 for(const stream of store.streams(watch.id))await scanStream(store,rpc,stream);
 store.success(watch.id);
}
export async function parsePendingTransactions(store:Store,rpc:Rpc){
 for(const tx of store.pendingTransactions()){
  const watch=store.watch(tx.watch_id);if(!watch)continue;
  try{
   const parsed=await rpc.transaction(tx.signature);if(!parsed)throw new Error('TRANSACTION_NOT_YET_AVAILABLE');
   const result=detectReceipts(parsed,watch.wallet,tx.signature,watch.mode);
   if(result.note.startsWith('AMBIGUOUS')||result.note==='MISSING_TOKEN_BALANCES'||result.note==='UNSUPPORTED_TOKEN_PROGRAM'){
    store.transactionDone(tx.id,result.note,[{id:`${tx.id}:unparsed`,payload:{type:'unparsed_activity',wallet:watch.wallet,signature:tx.signature,slot:tx.slot,reason:result.note,mode:watch.mode}}]);
   }else store.transactionDone(tx.id,result.note,result.events.map(e=>({id:`${tx.id}:${e.type==='token_receipt'?e.mint:e.type}`,payload:e})));
  }catch{store.transactionRetry(tx.id,tx.attempts+1);}
 }
}
