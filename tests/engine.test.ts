import { describe,it,expect } from 'vitest';
import { decide,canAdvance,toRaw,fromRaw } from '../lib/engine';
import { fixture } from '../lib/fixtures';
import { Evidence } from '../lib/model';
const now=Date.parse('2026-12-11T08:00:00Z');
const evidence=():Evidence=>{const e=fixture('1','pass',now);e.prices!.solUsd='100';e.prices!.usdcUsd='0.8';e.quote!.outRaw='123750000';return e;};
const check=(e:Evidence,threshold='2')=>decide('1',threshold,'fixture',e,now);
describe('decision policy',()=>{
 it('PASS uses both prices and advances only the simulation',()=>{const r=check(evidence());expect(r.decision).toBe('PASS');expect(r.expectedUsdc).toBe('125.000000000');expect(r.shortfallPct).toBe('1.000000');expect(r.advanced).toBe(true);});
 it('PASS at exactly the threshold',()=>{const e=evidence();e.quote!.outRaw='122500000';expect(check(e).decision).toBe('PASS');});
 it('HOLD even fractionally above threshold despite display rounding',()=>{const e=evidence();e.quote!.outRaw='122499999';expect(check(e).decision).toBe('HOLD');expect(check(e).reasons[0].code).toBe('SHORTFALL_EXCEEDED');});
 it('allows a negative shortfall',()=>{const e=evidence();e.quote!.outRaw='126000000';expect(check(e).decision).toBe('PASS');});
 it('HOLD fixture cannot advance',()=>{const r=decide('1','2','fixture',fixture('1','hold',now),now);expect(r.advanced).toBe(false);expect(canAdvance({...r,decision:'HOLD'})).toBe(false);});
 it('a PASS label with hold reasons cannot bypass the gate',()=>{expect(canAdvance({decision:'PASS',reasons:[{code:'PRICE_STALE',message:'old'}]})).toBe(false);});
 it.each(['solProviderAt','usdcProviderAt'] as const)('rejects stale %s even with a fresh fetch',key=>{const e=evidence();e.prices![key]=new Date(now-120001).toISOString();expect(check(e).reasons.map(r=>r.code)).toContain('PRICE_STALE');expect(check(e).advanced).toBe(false);});
 it.each([null,'not-a-date'])('rejects missing/invalid provider price time %s',t=>{const e=evidence();e.prices!.solProviderAt=t;expect(check(e).reasons.map(r=>r.code)).toContain('PRICE_TIME_UNKNOWN');});
 it('rejects future price time',()=>{const e=evidence();e.prices!.usdcProviderAt=new Date(now+6000).toISOString();expect(check(e).decision).toBe('HOLD');});
 it('rejects missing prices or quote',()=>{expect(check({issues:[],quote:evidence().quote}).decision).toBe('HOLD');expect(check({issues:[],prices:evidence().prices}).decision).toBe('HOLD');});
 it.each(['0','-1','NaN','Infinity','bad'])('rejects invalid price %s',price=>{const e=evidence();e.prices!.solUsd=price;expect(check(e).reasons.map(r=>r.code)).toContain('INVALID_DATA');});
 it('rejects expired provider quotes',()=>{const e=evidence();e.quote!.expiresAt=new Date(now).toISOString();expect(check(e).reasons.map(r=>r.code)).toContain('QUOTE_EXPIRED');});
 it('expires no-expiry quotes after the local lifetime',()=>{const e=evidence();e.quote!.expiresAt=null;e.quote!.retrievedAt=new Date(now-30000).toISOString();expect(check(e).reasons.map(r=>r.code)).toContain('QUOTE_EXPIRED');});
 it('does not manufacture a provider quote timestamp',()=>{const e=evidence();e.quote!.providerAt=null;e.quote!.expiresAt=null;expect(check(e).decision).toBe('PASS');expect(check(e).evidence.quote!.providerAt).toBe(null);});
 it('rejects stale retrieval and mismatched proposal',()=>{const e=evidence();e.prices!.retrievedAt=new Date(now-31000).toISOString();expect(check(e).reasons.map(r=>r.code)).toContain('RETRIEVAL_STALE');e.quote!.inRaw='2';expect(check(e).reasons.map(r=>r.code)).toContain('INVALID_DATA');});
 it.each(['-1','0','1.0000000001','1e3','NaN',' 1','1000000000000000000'])('rejects bad SOL input %s',a=>expect(()=>toRaw(a,9)).toThrow());
 it('converts raw amounts exactly without float arithmetic',()=>{expect(toRaw('1.000000001',9)).toBe('1000000001');expect(toRaw('0.000000001',9)).toBe('1');expect(fromRaw('123456789',6).toString()).toBe('123.456789');});
 it('keeps scenarios reproducible',()=>{expect(fixture('1','pass',now)).toEqual(fixture('1','pass',now));});
});

it('preserves available quoted output when independent prices are missing',()=>{const r=check({issues:[],quote:evidence().quote});expect(r.decision).toBe('HOLD');expect(r.quotedUsdc).toBe('123.750000');expect(r.expectedUsdc).toBeNull();expect(r.advanced).toBe(false);});
