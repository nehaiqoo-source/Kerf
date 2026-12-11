import {afterEach,describe,it,expect,vi} from 'vitest';
import {fetchJson,liveEvidence,parsePrices,parseQuote} from '../lib/providers';
import {decide} from '../lib/engine';
import {SOL,USDC} from '../lib/model';
const at='2026-12-11T08:00:00Z';
const quote={inputMint:SOL.mint,outputMint:USDC.mint,inAmount:'1000000000',outAmount:'123000000',swapMode:'ExactIn',transaction:null};
const prices={data:{attributes:{token_prices:{[SOL.mint]:'150',[USDC.mint]:'0.999'},last_trade_timestamp:{[SOL.mint]:'1796976000',[USDC.mint]:'1796976000'}}}};
afterEach(()=>vi.useRealTimers());
describe('provider adapters',()=>{
 it('parses quote-only responses and preserves unknown provider times',()=>{expect(parseQuote(quote,'1000000000',at)).toMatchObject({providerAt:null,expiresAt:null});});
 it.each([{}, {...quote,inputMint:USDC.mint},{...quote,inAmount:'1'},{...quote,transaction:'transaction bytes'},{...quote,expireAt:'invalid'},{...quote,outAmount:'NaN'}])('rejects malformed/wrong quote %#',q=>expect(()=>parseQuote(q,'1000000000',at)).toThrow());
 it('parses both mint-keyed prices and provider seconds',()=>{const p=parsePrices(prices,at);expect(p.solUsd).toBe('150');expect(p.usdcUsd).toBe('0.999');expect(p.solProviderAt).not.toBeNull();});
 it('leaves unknown price timestamps unknown',()=>{expect(parsePrices({data:{attributes:{token_prices:prices.data.attributes.token_prices}}},at).solProviderAt).toBeNull();});
 it.each([{}, {data:{attributes:{token_prices:{[SOL.mint]:'1'}}}}, {data:{attributes:{token_prices:{[SOL.mint]:150,[USDC.mint]:1}}}}])('rejects missing/malformed prices %#',p=>expect(()=>parsePrices(p,at)).toThrow());
 it.each([429,401,500])('handles HTTP %s',async status=>{const f=vi.fn().mockResolvedValue(new Response('{}',{status}));await expect(fetchJson('https://example.test',{},f)).rejects.toMatchObject({code:status===429?'RATE_LIMITED':'UPSTREAM_ERROR'});});
 it('handles non-JSON',async()=>{await expect(fetchJson('https://example.test',{},vi.fn().mockResolvedValue(new Response('bad')))).rejects.toMatchObject({code:'MALFORMED_RESPONSE'});});
 it('bounds hung providers and aborts the request',async()=>{vi.useFakeTimers();let signal:AbortSignal;const f=vi.fn((_u,init)=>{signal=init.signal;return new Promise(()=>{});});const p=fetchJson('https://example.test',{},f as typeof fetch,100);const assertion=expect(p).rejects.toMatchObject({code:'TIMEOUT'});await vi.advanceTimersByTimeAsync(100);await assertion;expect(signal!.aborted).toBe(true);});
 it('records missing credentials without silently returning fixtures',async()=>{const e=await liveEvidence('1000000000',{},vi.fn().mockResolvedValue(Response.json(quote)));expect(e.prices).toBeUndefined();expect(e.issues).toEqual([expect.objectContaining({source:'CoinGecko',code:'MISSING_KEY'})]);});
 it('omits taker, requests both mints, and sends keys only in server headers',async()=>{const f=vi.fn().mockImplementation(async(url:string)=>Response.json(url.includes('jup.ag')?quote:prices));const e=await liveEvidence('1000000000',{JUPITER_API_KEY:'test-jup',COINGECKO_API_KEY:'test-cg'},f);expect(e.issues).toEqual([]);const [url,init]=f.mock.calls[0];expect(new URL(url).searchParams.has('taker')).toBe(false);expect(init.headers['x-api-key']).toBe('test-jup');const [cg,cgi]=f.mock.calls[1];expect(cg).toContain(`${SOL.mint},${USDC.mint}`);expect(cgi.headers['x-cg-pro-api-key']).toBe('test-cg');expect(cg).not.toContain('test-cg');});
 it('reports validation and upstream errors per source',async()=>{const e=await liveEvidence('1000000000',{COINGECKO_API_KEY:'test'},vi.fn().mockResolvedValue(Response.json({})));expect(e.issues).toHaveLength(2);expect(e.issues.every(i=>i.code==='MALFORMED_RESPONSE')).toBe(true);});
});

it.each([429,500])('provider HTTP %s forces HOLD end to end',async status=>{const e=await liveEvidence('1000000000',{COINGECKO_API_KEY:'test'},vi.fn().mockImplementation(async(url:string)=>url.includes('jup.ag')?Response.json(quote):new Response('{}',{status})));const r=decide('1','2','live',e);expect(r.decision).toBe('HOLD');expect(r.advanced).toBe(false);expect(r.reasons.some(x=>x.code===(status===429?'RATE_LIMITED':'UPSTREAM_ERROR'))).toBe(true);});
it('provider timeout forces HOLD end to end',async()=>{vi.useFakeTimers();const f=vi.fn().mockImplementation(async(url:string)=>url.includes('jup.ag')?Response.json(quote):new Promise(()=>{}));const pending=liveEvidence('1000000000',{COINGECKO_API_KEY:'test'},f);await vi.advanceTimersByTimeAsync(8000);const r=decide('1','2','live',await pending);expect(r.decision).toBe('HOLD');expect(r.advanced).toBe(false);expect(r.reasons.some(x=>x.code==='TIMEOUT')).toBe(true);});
it('rejects provider error envelopes even if amount fields are present',()=>{expect(()=>parseQuote({...quote,error:'No route'},'1000000000',at)).toThrow();});
