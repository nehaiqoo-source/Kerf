import { z } from 'zod';
import { address,tokenPrograms,type DataMode,type KerfEvent } from './types';
const balance=z.object({accountIndex:z.number().int().nonnegative(),mint:address,owner:address.optional(),programId:z.string().optional(),uiTokenAmount:z.object({amount:z.string().regex(/^\d{1,30}$/),decimals:z.number().int().min(0).max(18)})});
const txSchema=z.object({slot:z.number().int().nonnegative(),blockTime:z.number().nullable().optional(),meta:z.object({err:z.unknown(),preBalances:z.array(z.number().nonnegative()).optional(),postBalances:z.array(z.number().nonnegative()).optional(),preTokenBalances:z.array(balance).nullable().optional(),postTokenBalances:z.array(balance).nullable().optional()}).nullable()});
export function detectReceipts(input:unknown,wallet:string,signature:string,mode:DataMode):{events:KerfEvent[];note:string}{
 const t=txSchema.safeParse(input);
 if(!t.success||!t.data.meta)return {events:[],note:'AMBIGUOUS_PARSE'};
 const tx=t.data,meta=tx.meta!;
 if(!Object.prototype.hasOwnProperty.call(meta,'err')||meta.err===undefined)return {events:[],note:'AMBIGUOUS_TRANSACTION_STATUS'};
 if(meta.err!==null)return {events:[],note:'FAILED_TRANSACTION_NO_RECEIPT'};
 if(!meta.preTokenBalances||!meta.postTokenBalances)return {events:[],note:'MISSING_TOKEN_BALANCES'};
 const pre=new Map(meta.preTokenBalances.map(b=>[b.accountIndex,b]));const post=new Map(meta.postTokenBalances.map(b=>[b.accountIndex,b]));
 if(pre.size!==meta.preTokenBalances.length||post.size!==meta.postTokenBalances.length)return {events:[],note:'AMBIGUOUS_DUPLICATE_ACCOUNT'};
 const totals=new Map<string,{before:bigint;after:bigint;decimals:number}>();
 for(const index of new Set([...pre.keys(),...post.keys()])){
  const a=pre.get(index),b=post.get(index);
  // Unknown ownership on either existing side makes the transaction ambiguous. Never fill from current ownership.
  if(!a&&b&&b.owner===wallet&&meta.preBalances?.[index]!==0)return {events:[],note:'AMBIGUOUS_NEW_ACCOUNT_BASELINE'};
  if(a&&!b&&a.owner===wallet&&meta.postBalances?.[index]!==0)return {events:[],note:'AMBIGUOUS_CLOSED_ACCOUNT_BASELINE'};
  if((a&&!a.owner)||(b&&!b.owner))return {events:[],note:'AMBIGUOUS_OWNERSHIP'};
  if((a&&a.programId&&!tokenPrograms.includes(a.programId))||(b&&b.programId&&!tokenPrograms.includes(b.programId)))return {events:[],note:'UNSUPPORTED_TOKEN_PROGRAM'};
  if(a&&b&&(a.mint!==b.mint||a.uiTokenAmount.decimals!==b.uiTokenAmount.decimals))return {events:[],note:'AMBIGUOUS_ACCOUNT_REUSE'};
  for(const [side,v] of [['before',a],['after',b]] as const){if(!v||v.owner!==wallet)continue;const old=totals.get(v.mint)||{before:0n,after:0n,decimals:v.uiTokenAmount.decimals};if(old.decimals!==v.uiTokenAmount.decimals)return {events:[],note:'AMBIGUOUS_DECIMALS'};old[side]+=BigInt(v.uiTokenAmount.amount);totals.set(v.mint,old);}
 }
 const events:KerfEvent[]=[];
 for(const [mint,v] of totals){const delta=v.after-v.before;if(delta>0n)events.push({type:'token_receipt',wallet,mint,rawAmount:delta.toString(),decimals:v.decimals,signature,slot:tx.slot,providerAt:tx.blockTime?new Date(tx.blockTime*1000).toISOString():null,mode});}
 return {events,note:events.length?'OWNED_TOKEN_BALANCE_INCREASE':'NO_NET_INBOUND_SPL_RECEIPT'};
}
