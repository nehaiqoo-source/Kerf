import { writeFileSync } from 'node:fs';
import { runTool } from '../lib/monitor/tools';
import { USDC } from '../lib/model';
import type { KerfEvent } from '../lib/monitor/types';
const event:KerfEvent={type:'token_receipt',wallet:USDC.mint,mint:USDC.mint,rawAmount:'1',decimals:6,signature:'typed-tool-smoke-only-not-a-detected-wallet-event',slot:0,providerAt:null,mode:'live'};
const results=[];
for(const tool of ['inspect_mint','get_token_price','get_pool_liquidity','get_holders']){const r=await runTool(tool,{mint:USDC.mint},{event,sourceMode:'live',signal:AbortSignal.timeout(10000),holdersAvailable:true});results.push(r);}
const report={checkedAt:new Date().toISOString(),kind:'Live read-tool adapter smoke; not a wallet event or AI-selected tool sequence',results};writeFileSync('docs/tools-smoke.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(results.map(r=>({tool:r.name,status:r.status,mode:r.mode,factCount:r.facts.length,error:r.error??null})),null,2));
