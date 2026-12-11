import { z } from 'zod';
import { Evidence, Issue, Prices, Quote, SOL, USDC } from './model';
const raw = z.string().regex(/^\d{1,20}$/);
const quoteSchema = z.object({inputMint:z.literal(SOL.mint),outputMint:z.literal(USDC.mint),inAmount:raw,outAmount:raw,swapMode:z.literal('ExactIn'),transaction:z.null().optional(),expireAt:z.string().optional(),error:z.null().optional(),errorCode:z.union([z.literal(0),z.null()]).optional(),errorMessage:z.null().optional()});
const priceSchema = z.object({data:z.object({attributes:z.object({token_prices:z.record(z.string(),z.string()),last_trade_timestamp:z.record(z.string(),z.union([z.string(),z.number()]).nullable()).optional()})})});
class ProviderError extends Error { constructor(public code: Issue['code'], message: string) {super(message);} }
export async function fetchJson(url: string, headers: Record<string,string>, fetcher: typeof fetch = fetch, timeoutMs = 8000): Promise<unknown> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // Race also bounds response parsing and badly behaved fetch implementations.
    return await Promise.race([(async()=>{
      const res = await fetcher(url,{headers,signal:controller.signal,cache:'no-store',redirect:'error'});
      if (!res.ok) throw new ProviderError(res.status===429?'RATE_LIMITED':'UPSTREAM_ERROR',`HTTP ${res.status} from provider. Try again later or check server credentials.`);
      try {return await res.json();} catch {throw new ProviderError('MALFORMED_RESPONSE','Provider did not return valid JSON.');}
    })(), new Promise<never>((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new ProviderError('TIMEOUT',`Provider exceeded the ${timeoutMs/1000}-second timeout.`));},timeoutMs);})]);
  } catch (error) {
    if (error instanceof ProviderError) throw error;
    throw new ProviderError('UNAVAILABLE','Provider could not be reached.');
  } finally {clearTimeout(timer);}
}
export function parseQuote(data: unknown, inRaw: string, at: string): Quote {
  const q = quoteSchema.parse(data);
  if (q.inAmount !== inRaw || q.outAmount === '0') throw new Error('Quote does not match proposal');
  if (q.expireAt && !Number.isFinite(Date.parse(q.expireAt))) throw new Error('Invalid expiry');
  return {inRaw:q.inAmount,outRaw:q.outAmount,retrievedAt:at,providerAt:null,expiresAt:q.expireAt??null,source:'Jupiter Swap V2 /order'};
}
export function parsePrices(data: unknown, at: string): Prices {
  const a = priceSchema.parse(data).data.attributes;
  const time = (mint: string) => {
    const v = a.last_trade_timestamp?.[mint];
    if (v == null) return null;
    const n = Number(v)*1000;
    if (!Number.isFinite(n) || n<=0 || n>8640000000000000) throw new Error('Invalid provider time');
    return new Date(n).toISOString();
  };
  if (!a.token_prices[SOL.mint] || !a.token_prices[USDC.mint]) throw new Error('Missing token price');
  return {solUsd:a.token_prices[SOL.mint],usdcUsd:a.token_prices[USDC.mint],solProviderAt:time(SOL.mint),usdcProviderAt:time(USDC.mint),retrievedAt:at,source:'CoinGecko onchain / solana / token_price'};
}
export async function liveEvidence(inRaw: string, env: {JUPITER_API_KEY?:string; COINGECKO_API_KEY?:string}={JUPITER_API_KEY:process.env.JUPITER_API_KEY,COINGECKO_API_KEY:process.env.COINGECKO_API_KEY}, fetcher: typeof fetch=fetch): Promise<Evidence> {
  const evidence: Evidence = {issues:[]};
  const capture = async (source: Issue['source'], fn:()=>Promise<void>) => {
    try {await fn();} catch (e) { evidence.issues.push({source,code:e instanceof ProviderError?e.code:'MALFORMED_RESPONSE',message:e instanceof ProviderError?e.message:'Provider response failed validation.',retrievedAt:new Date().toISOString()}); }
  };
  await Promise.all([
    capture('Jupiter',async()=>{
      const url = new URL('https://api.jup.ag/swap/v2/order');
      url.search = new URLSearchParams({inputMint:SOL.mint,outputMint:USDC.mint,amount:inRaw,swapMode:'ExactIn'}).toString();
      const headers: Record<string,string> = env.JUPITER_API_KEY ? {'x-api-key':env.JUPITER_API_KEY}:{};
      const data = await fetchJson(url.toString(),headers,fetcher);
      evidence.quote=parseQuote(data,inRaw,new Date().toISOString());
    }),
    capture('CoinGecko',async()=>{
      if (!env.COINGECKO_API_KEY || env.COINGECKO_API_KEY.startsWith('YOUR_')) throw new ProviderError('MISSING_KEY','Set COINGECKO_API_KEY to a Pro key with on-chain access in .env.local.');
      const data = await fetchJson(`https://pro-api.coingecko.com/api/v3/onchain/simple/networks/solana/token_price/${SOL.mint},${USDC.mint}`,{'x-cg-pro-api-key':env.COINGECKO_API_KEY},fetcher);
      evidence.prices=parsePrices(data,new Date().toISOString());
    })
  ]);
  return evidence;
}
