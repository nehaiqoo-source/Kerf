import Decimal from 'decimal.js';
import { decide } from '../engine';
import type { Receipt } from '../model';
import type { KerfEvent,PolicyResult,ToolResult } from './types';
export const RISK_POLICY={minSampledPoolUsd:'10000',topHolderPercent:'35',holderMaxAgeMs:900000};
export function evaluatePolicy(event:KerfEvent,results:ToolResult[],now=Date.now()):PolicyResult{
 const findings:PolicyResult['findings']=[],gaps:string[]=[];
 const get=(name:string)=>results.find(r=>r.name===name&&r.status==='ok');
 for(const r of results)if(r.status!=='ok')gaps.push(`${r.name}: ${r.error||r.status}`);
 if(event.type==='unparsed_activity')return {result:'INSUFFICIENT_DATA',alert:true,findings:[],gaps:[event.reason],paperAdvanced:false};
 if(event.type==='swap_proposal'){
  const r=results.find(r=>r.name==='check_quote');const original=r?.data.receipt as Receipt|undefined;
  if(!original){gaps.push('QUOTE_GUARD_NOT_RUN');return {result:'HOLD',alert:true,findings:[{code:'QUOTE_EVIDENCE_MISSING',message:'No valid quote check is available.',factIds:[]}],gaps,paperAdvanced:false};}
  // Re-evaluate immediately before advancing a paper intent. An earlier tool PASS can expire during model work.
  const receipt=decide(event.amountSol,'2',(event.sourceMode??event.mode)==='replay'?'fixture':'live',original.evidence,now);
  const decision=gaps.length?'HOLD':receipt.decision;
  return {result:decision,alert:decision==='HOLD',findings:receipt.reasons.map(r=>({code:r.code,message:r.message,factIds:results.flatMap(x=>x.facts.map(f=>f.id))})),gaps,paperAdvanced:decision==='PASS'};
 }
 const authority=get('inspect_mint'),pools=get('get_pool_liquidity');
 if(!authority)gaps.push('MINT_AUTHORITY_EVIDENCE_MISSING');
 else{
  if(authority.data.mintAuthority!==null)findings.push({code:'MINT_AUTHORITY_ACTIVE',message:'The reported mint authority remains active; review this permission.',factIds:['authority.mint']});
  if(authority.data.freezeAuthority!==null)findings.push({code:'FREEZE_AUTHORITY_ACTIVE',message:'The reported freeze authority remains active; review this permission.',factIds:['authority.freeze']});
  if(authority.data.extensionsUnassessed)gaps.push('TOKEN_EXTENSIONS_NOT_ASSESSED');
 }
 if(!pools)gaps.push('POOL_LIQUIDITY_EVIDENCE_MISSING');
 else{try{if(new Decimal(pools.data.maxReserveUsd as string).lt(RISK_POLICY.minSampledPoolUsd))findings.push({code:'LOW_SAMPLED_LIQUIDITY',message:'The largest sampled pool is below the configured demo reserve threshold. This is not total liquidity or executable depth.',factIds:['pools.maxReserveUsd']});if(!pools.data.providerAt)gaps.push('POOL_UPDATE_TIME_UNKNOWN');}catch{gaps.push('INVALID_POOL_EVIDENCE');}}
 const holder=get('get_holders');if(holder){try{if(new Decimal(holder.data.topPercent as string).gte(RISK_POLICY.topHolderPercent))findings.push({code:'HOLDER_CONCENTRATION_REVIEW',message:'A reported holder meets the configured demo concentration threshold. Addresses may be pools or programs.',factIds:['holders.topPercent']});const time=Date.parse(String(holder.data.providerAt));if(!Number.isFinite(time)||now-time>RISK_POLICY.holderMaxAgeMs||time-now>5000)gaps.push('HOLDER_TIMESTAMP_MISSING_OR_STALE');}catch{gaps.push('INVALID_HOLDER_EVIDENCE');}}
 const price=get('get_token_price');if(price){const time=Date.parse(String(price.data.providerAt));if(!Number.isFinite(time)||now-time>120000||time-now>5000)gaps.push('PRICE_TIMESTAMP_MISSING_OR_STALE');}
 if(!gaps.length&&!findings.length)findings.push({code:'NO_CONFIGURED_THRESHOLD_TRIGGERED',message:'No configured risk threshold triggered in the checks collected. This is not a token safety guarantee.',factIds:results.flatMap(r=>r.facts.map(f=>f.id))});
 return {result:gaps.length?'INSUFFICIENT_DATA':findings.some(f=>f.code!=='NO_CONFIGURED_THRESHOLD_TRIGGERED')?'ALERT':'NO_ALERT',alert:!!gaps.length||findings.some(f=>f.code!=='NO_CONFIGURED_THRESHOLD_TRIGGERED'),findings,gaps:[...new Set(gaps)],paperAdvanced:false};
}
