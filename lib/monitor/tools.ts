import Decimal from 'decimal.js';
import { z } from 'zod';
import { Rpc } from './rpc';
import { address,tokenPrograms,type DataMode,type Fact,type KerfEvent,type ToolResult } from './types';
import { fetchJson,liveEvidence } from '../providers';
import { decide,toRaw } from '../engine';
import { fixture } from '../fixtures';
import { SOL,USDC } from '../model';
const mintInput=z.object({mint:address}).strict();
const quoteInput=z.object({amountSol:z.string().max(30)}).strict();
export const toolNames=['inspect_mint','get_token_price','get_pool_liquidity','get_holders','check_quote'] as const;
export type ToolName=typeof toolNames[number];
const descriptions:Record<ToolName,string>={inspect_mint:'Read confirmed Solana mint/freeze authorities and decimals. Required evidence for a received token. Extensions are flagged as incomplete.',get_token_price:'Read CoinGecko on-chain USD price for the event mint. Use only if price context is needed. Provider time may be unknown.',get_pool_liquidity:'Read a sample of CoinGecko pools for the event mint. Required for a token receipt. Returns max observed pool reserve; this is not total liquidity or execution capacity.',get_holders:'Read CoinGecko top reported holders if available. Use for a follow-up concentration investigation, not routinely for all events. Includes pools/treasuries; do not assume addresses are people.',check_quote:'Check only the proposed SOL to USDC quote, with the deterministic guard. Returns PASS/HOLD. Never signs, executes, or changes the proposal.'};
export function definitions(holdersAvailable=true){return toolNames.filter(n=>n!=='get_holders'||holdersAvailable).map(name=>({type:'function',function:{name,description:descriptions[name],parameters:name==='check_quote'?{type:'object',properties:{amountSol:{type:'string'}},required:['amountSol'],additionalProperties:false}:{type:'object',properties:{mint:{type:'string'}},required:['mint'],additionalProperties:false},strict:true}}));}
export type ToolContext={event:KerfEvent;sourceMode:DataMode;signal:AbortSignal;rpc?:Rpc;fetcher?:typeof fetch;holdersAvailable?:boolean};
function decimal(value:unknown,positive=false):string{if(typeof value!=='string'||value.length>90)throw new Error('INVALID_NUMBER');const n=new Decimal(value);if(!n.isFinite()||n.lt(0)||(positive&&n.eq(0)))throw new Error('INVALID_NUMBER');return n.toString();}
export async function runTool(name:string,input:unknown,ctx:ToolContext):Promise<ToolResult>{
 const at=()=>new Date().toISOString();
 const mode=ctx.sourceMode;
 const unavailable=(error:string):ToolResult=>({name,mode,status:'unavailable',facts:[],data:{},error});
 if(!toolNames.includes(name as ToolName))return {name,mode,status:'invalid',facts:[],data:{},error:'TOOL_NOT_ALLOWLISTED'};
 try{
  if(ctx.signal.aborted)return unavailable('RUN_CANCELLED');
  if(name==='check_quote'){
   const args=quoteInput.parse(input);if(ctx.event.type!=='swap_proposal'||toRaw(args.amountSol,9)!==toRaw(ctx.event.amountSol,9))throw new Error('INPUT_OUTSIDE_EVENT');
  }else{const args=mintInput.parse(input);if(ctx.event.type!=='token_receipt'||args.mint!==ctx.event.mint)throw new Error('INPUT_OUTSIDE_EVENT');}
  if(name==='get_holders'&&ctx.holdersAvailable===false)return unavailable('HOLDER_ACCESS_NOT_AVAILABLE');
  if(mode==='replay')return replayTool(name as ToolName,ctx.event);
  const rpc=ctx.rpc||new Rpc();
  const fetcher:typeof fetch=(url,init)=> (ctx.fetcher||fetch)(url,{...init,signal:init?.signal?AbortSignal.any([ctx.signal,init.signal]):ctx.signal});
  if(name==='check_quote'){
   if(ctx.event.type!=='swap_proposal')throw new Error();
   const evidence=await liveEvidence(toRaw(ctx.event.amountSol,9),undefined,fetcher);const receipt=decide(ctx.event.amountSol,'2','live',evidence);const retrievedAt=receipt.checkedAt;
   const facts:Fact[]=[];
   for(const [key,label,v,unit] of [['expected','Expected output',receipt.expectedUsdc,'USDC'],['quoted','Quoted output',receipt.quotedUsdc,'USDC'],['shortfall','Quote shortfall',receipt.shortfallPct,'%'],['threshold','Demo threshold','2','%']] as const)if(v!==null)facts.push({id:`quote.${key}`,label,value:v,unit,mode,source:key==='quoted'?'Jupiter Swap V2':key==='threshold'?'Kerf configured demo policy':'Kerf calculation / both CoinGecko prices',sourceUrl:key==='threshold'?'/quote#threshold':key==='quoted'?`https://api.jup.ag/swap/v2/order?inputMint=${SOL.mint}&outputMint=${USDC.mint}&amount=${toRaw(ctx.event.amountSol,9)}`:`https://pro-api.coingecko.com/api/v3/onchain/simple/networks/solana/token_price/${SOL.mint},${USDC.mint}`,retrievedAt,providerAt:key==='quoted'?evidence.quote?.providerAt??null:evidence.prices?.solProviderAt??null});
   if(evidence.prices)for(const [key,label,value,providerAt] of [['cgSolUsd','CoinGecko SOL / USD',evidence.prices.solUsd,evidence.prices.solProviderAt],['cgUsdcUsd','CoinGecko USDC / USD',evidence.prices.usdcUsd,evidence.prices.usdcProviderAt]] as const)facts.push({id:`quote.${key}`,label,value,unit:'USD',source:'CoinGecko on-chain prices',sourceUrl:`https://pro-api.coingecko.com/api/v3/onchain/simple/networks/solana/token_price/${SOL.mint},${USDC.mint}`,retrievedAt:evidence.prices.retrievedAt,providerAt,mode});
   return {name,mode,status:evidence.issues.length?'unavailable':'ok',facts,data:{receipt},...(evidence.issues.length?{error:evidence.issues.map(x=>x.code).join(',')}:{} )};
  }
  if(ctx.event.type!=='token_receipt')throw new Error('INPUT_OUTSIDE_EVENT');
  const mint=ctx.event.mint;
  if(name==='inspect_mint'){
   const result=z.object({context:z.object({slot:z.number().int()}),value:z.object({owner:z.string(),data:z.object({parsed:z.object({type:z.literal('mint'),info:z.object({decimals:z.number().int().min(0).max(18),mintAuthority:z.union([address,z.null()]),freezeAuthority:z.union([address,z.null()]),extensions:z.array(z.unknown()).optional()})})})}).nullable()}).parse(await rpc.call('getAccountInfo',[mint,{encoding:'jsonParsed',commitment:'confirmed'}],ctx.signal));
   if(!result.value||!tokenPrograms.includes(result.value.owner))return unavailable('MINT_UNAVAILABLE_OR_UNSUPPORTED');
   const a=result.value.data.parsed.info;const retrievedAt=at();
   const facts:Fact[]=[{id:'authority.mint',label:'Mint authority',value:a.mintAuthority??'None',source:'Solana RPC getAccountInfo (confirmed)',sourceUrl:`https://solscan.io/token/${mint}`,retrievedAt,providerAt:null,mode},{id:'authority.freeze',label:'Freeze authority',value:a.freezeAuthority??'None',source:'Solana RPC getAccountInfo (confirmed)',sourceUrl:`https://solscan.io/token/${mint}`,retrievedAt,providerAt:null,mode},{id:'authority.slot',label:'Observed slot',value:String(result.context.slot),source:'Solana RPC confirmed state',sourceUrl:`https://solscan.io/block/${result.context.slot}`,retrievedAt,providerAt:null,mode}];
   return {name,mode,status:'ok',facts,data:{mintAuthority:a.mintAuthority,freezeAuthority:a.freezeAuthority,decimals:a.decimals,extensionsUnassessed:result.value.owner===tokenPrograms[1]||!!a.extensions?.length}};
  }
  if(!process.env.COINGECKO_API_KEY)return unavailable('COINGECKO_KEY_MISSING');
  const root='https://pro-api.coingecko.com/api/v3/onchain';
  const suffix=name==='get_token_price'?`/simple/networks/solana/token_price/${mint}`:name==='get_pool_liquidity'?`/networks/solana/tokens/${mint}/pools`:`/networks/solana/tokens/${mint}/top_holders`;
  const url=root+suffix;const body=await fetchJson(url,{'x-cg-pro-api-key':process.env.COINGECKO_API_KEY},fetcher);const retrievedAt=at();
  const fact=(id:string,label:string,value:string,unit?:string,providerAt:string|null=null):Fact=>({id,label,value,unit,source:`CoinGecko ${name}`,sourceUrl:url,retrievedAt,providerAt,mode});
  if(name==='get_token_price'){
   const a=z.object({data:z.object({attributes:z.object({token_prices:z.record(z.string(),z.string()),last_trade_timestamp:z.record(z.string(),z.union([z.string(),z.number()]).nullable()).optional()})})}).parse(body).data.attributes;
   if(!a.token_prices[mint])return unavailable('TOKEN_PRICE_MISSING');const usd=decimal(a.token_prices[mint],true);const ts=a.last_trade_timestamp?.[mint];let providerAt:string|null=null;if(ts!=null){const n=Number(ts)*1000;if(!Number.isFinite(n)||n<=0||n>8640000000000000)throw new Error('INVALID_PROVIDER_TIME');providerAt=new Date(n).toISOString();}
   return {name,mode,status:'ok',facts:[fact('price.usd','Reported token price',usd,'USD',providerAt)],data:{usd,providerAt}};
  }
  if(name==='get_pool_liquidity'){
   const rows=z.object({data:z.array(z.object({attributes:z.object({address:address,reserve_in_usd:z.string().nullable()})})).max(20)}).parse(body).data;
   if(!rows.length)return unavailable('NO_INDEXED_POOLS');const reserves=rows.map(p=>decimal(p.attributes.reserve_in_usd));const max=Decimal.max(...reserves).toString();
   return {name,mode,status:'ok',facts:[fact('pools.maxReserveUsd','Largest reserve among sampled pools',max,'USD'),fact('pools.sampleCount','Pools sampled',String(rows.length),'pools')],data:{maxReserveUsd:max,poolCount:rows.length,providerAt:null,poolAddresses:rows.map(p=>p.attributes.address)}};
  }
  const a=z.object({data:z.object({attributes:z.object({last_updated_at:z.string().nullable().optional(),holders:z.array(z.object({rank:z.number().int().positive(),address:z.string().max(100),percentage:z.string()})).max(40)})})}).parse(body).data.attributes;
  if(!a.holders.length)return unavailable('NO_HOLDER_DATA');const percentages=a.holders.map(h=>decimal(h.percentage));if(percentages.some(x=>new Decimal(x).gt(100)))throw new Error('INVALID_PERCENTAGE');const top=Decimal.max(...percentages).toString();const providerAt=a.last_updated_at??null;if(providerAt&&!Number.isFinite(Date.parse(providerAt)))throw new Error('INVALID_PROVIDER_TIME');
  return {name,mode,status:'ok',facts:[fact('holders.topPercent','Largest reported holder (may be a pool or program)',top,'%',providerAt)],data:{topPercent:top,providerAt,sampleCount:a.holders.length}};
 }catch(e){const known=e as {code?:string;message?:string};const code=known.code&&['TIMEOUT','RATE_LIMITED','UPSTREAM_ERROR','UNAVAILABLE','MALFORMED_RESPONSE'].includes(known.code)?known.code:known.message==='INPUT_OUTSIDE_EVENT'?'INPUT_OUTSIDE_EVENT':'INVALID_OR_UNAVAILABLE_EVIDENCE';return unavailable(code);}
}
function replayTool(name:ToolName,event:KerfEvent):ToolResult{
 const at=new Date().toISOString();const facts:Fact[]=[];
 const add=(id:string,label:string,value:string,unit?:string)=>facts.push({id,label,value,unit,source:`Synthetic replay / ${name}`,sourceUrl:'#replay-fixture',retrievedAt:at,providerAt:at,mode:'replay'});
 let data:Record<string,unknown>={};
 if(name==='check_quote'&&event.type==='swap_proposal'){const receipt=decide(event.amountSol,'2','fixture',fixture(event.amountSol,'hold'));data={receipt};add('quote.expected','Expected output',receipt.expectedUsdc!,'USDC');add('quote.quoted','Quoted output',receipt.quotedUsdc!,'USDC');add('quote.shortfall','Quote shortfall',receipt.shortfallPct!,'%');add('quote.threshold','Demo threshold','2','%');}
 else if(name==='inspect_mint'){data={mintAuthority:'Synthetic active authority',freezeAuthority:null,decimals:6,extensionsUnassessed:false};add('authority.mint','Mint authority','Synthetic active authority');add('authority.freeze','Freeze authority','None');}
 else if(name==='get_pool_liquidity'){data={maxReserveUsd:'500',poolCount:1,providerAt:at};add('pools.maxReserveUsd','Largest sampled pool reserve','500','USD');add('pools.sampleCount','Pools sampled','1','pools');}
 else if(name==='get_holders'){data={topPercent:'42',providerAt:at,sampleCount:10};add('holders.topPercent','Largest reported holder','42','%');}
 else if(name==='get_token_price'){data={usd:'0.001',providerAt:at};add('price.usd','Reported token price','0.001','USD');}
 return {name,mode:'replay',status:'ok',facts,data};
}
