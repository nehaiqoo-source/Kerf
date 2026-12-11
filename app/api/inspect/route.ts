import {NextResponse} from 'next/server';
import {z} from 'zod';
import {address,type KerfEvent} from '../../../lib/monitor/types';
import {localRequest} from '../../../lib/monitor/http';
import {runTool} from '../../../lib/monitor/tools';
export const runtime='nodejs';
export const dynamic='force-dynamic';
let running=0;
export async function POST(req:Request){
 if(!localRequest(req))return NextResponse.json({error:'Local same-origin access required.'},{status:403});
 if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>1024)return NextResponse.json({error:'A small JSON request is required.'},{status:400});
 let mint:string;try{mint=z.object({mint:address}).strict().parse(await req.json()).mint;}catch{return NextResponse.json({error:'Enter a valid Solana mint address.'},{status:400});}
 if(running>=2)return NextResponse.json({error:'Two inspections are already running. Try again shortly.'},{status:429});
 running++;
 try{
  // Manual read-only inspection, not a fabricated wallet receipt or an AI run.
  // The synthetic context is internal input scoping for the existing read tools only.
  const event:KerfEvent={type:'token_receipt',wallet:mint,mint,rawAmount:'0',decimals:0,signature:'',slot:0,providerAt:null,mode:'live'};
  const signal=AbortSignal.any([req.signal,AbortSignal.timeout(15000)]);
  const tools=await Promise.all(['inspect_mint','get_token_price','get_pool_liquidity'].map(name=>runTool(name,{mint},{event,sourceMode:'live',signal})));
  return NextResponse.json({mode:'live',driver:'manual_read_tools',mint,retrievedAt:new Date().toISOString(),status:tools.every(t=>t.status==='ok')?'EVIDENCE_COLLECTED':'INSUFFICIENT_DATA',tools,limits:['This is a manual evidence check, not an AI investigation or a safety rating.','Holder concentration, Token-2022 extensions, transfer restrictions and other risks are not fully assessed.','Provider time may be unavailable. Fetch time does not prove price freshness.']},{headers:{'Cache-Control':'no-store'}});
 }finally{running--;}
}
