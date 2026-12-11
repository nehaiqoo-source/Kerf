import Decimal from 'decimal.js';
import { Evidence, Mode, POLICY, Receipt, SOL, USDC } from './model';
Decimal.set({precision: 60});
export function toRaw(amount: string, decimals: number): string {
  if (!new RegExp(`^(0|[1-9]\\d{0,8})(\\.\\d{1,${decimals}})?$`).test(amount)) throw new Error(`Use a positive decimal amount with at most ${decimals} decimal places.`);
  const raw = new Decimal(amount).mul(new Decimal(10).pow(decimals));
  if (!raw.gt(0) || raw.gt('18446744073709551615')) throw new Error('Amount must be positive and fit in a Solana u64.');
  return raw.toFixed(0);
}
export const fromRaw = (amount: string, decimals: number) => new Decimal(amount).div(new Decimal(10).pow(decimals));
const validTime = (value: string | null) => value !== null && Number.isFinite(Date.parse(value));
export function decide(amountSol: string, threshold: string, mode: Mode, evidence: Evidence, now = Date.now()): Receipt {
  const r: Receipt = {amountSol, threshold, mode, decision:'HOLD', reasons:[], expectedUsdc:null, quotedUsdc:null, shortfallPct:null, checkedAt:new Date(now).toISOString(), advanced:false, evidence};
  const add = (code: Receipt['reasons'][number]['code'], message: string) => r.reasons.push({code,message});
  for (const issue of evidence.issues) add(issue.code, `${issue.source}: ${issue.message}`);
  const {quote:q, prices:p} = evidence;
  if (!q) add('MISSING_QUOTE','A valid Jupiter quote is required.');
  if (!p) add('MISSING_PRICES','Both CoinGecko USD prices are required.');
  const retrievalFresh = (time: string) => validTime(time) && now-Date.parse(time) <= POLICY.retrievalMaxAgeMs && Date.parse(time)-now <= POLICY.futureToleranceMs;
  if ((q && !retrievalFresh(q.retrievedAt)) || (p && !retrievalFresh(p.retrievedAt))) add('RETRIEVAL_STALE','Evidence retrieval is older than 30 seconds or has an invalid clock.');
  if (q) {
    if (now-Date.parse(q.retrievedAt) >= POLICY.quoteMaxAgeMs || (q.expiresAt !== null && (!validTime(q.expiresAt) || Date.parse(q.expiresAt) <= now))) add('QUOTE_EXPIRED','The quote expired under provider expiry or Kerf’s 30-second local lifetime.');
  }
  if (p) {
    const times = [p.solProviderAt,p.usdcProviderAt];
    if (times.some(t=>!validTime(t))) add('PRICE_TIME_UNKNOWN','CoinGecko did not supply a valid last-trade time for both tokens. Retrieval time cannot prove price freshness.');
    else if (times.some(t=>now-Date.parse(t!)>POLICY.priceMaxAgeMs || Date.parse(t!)-now>POLICY.futureToleranceMs)) add('PRICE_STALE','At least one provider last-trade time is older than 120 seconds or is in the future.');
  }
  try {
    const raw = toRaw(amountSol,SOL.decimals);
    const limit = new Decimal(threshold);
    if (!limit.isFinite() || limit.lt(0) || limit.gt(100)) throw new Error();
    if (q && (!/^\d{1,20}$/.test(q.inRaw) || !/^\d{1,20}$/.test(q.outRaw) || q.inRaw !== raw || !new Decimal(q.outRaw).gt(0) || new Decimal(q.outRaw).gt('18446744073709551615'))) throw new Error();
    if (q) r.quotedUsdc = fromRaw(q.outRaw,USDC.decimals).toFixed(6);
    if (p && (![p.solUsd,p.usdcUsd].every(v=>typeof v === 'string' && v.length<=80 && new Decimal(v).isFinite() && new Decimal(v).gt(0)))) throw new Error();
    if (p) r.expectedUsdc = fromRaw(raw,SOL.decimals).mul(p.solUsd).div(p.usdcUsd).toFixed(9);
    if (p && q) {
      const inputUsd = fromRaw(raw,SOL.decimals).mul(p.solUsd);
      const quoted = fromRaw(q.outRaw,USDC.decimals);
      const gapUsd = inputUsd.minus(quoted.mul(p.usdcUsd));
      r.expectedUsdc = inputUsd.div(p.usdcUsd).toFixed(9);
      r.quotedUsdc = quoted.toFixed(6);
      r.shortfallPct = gapUsd.div(inputUsd).mul(100).toFixed(6);
      // Cross multiplication avoids a rounded percentage deciding the boundary.
      if (gapUsd.mul(100).gt(inputUsd.mul(limit))) add('SHORTFALL_EXCEEDED',`The quoted output falls more than ${threshold}% below the independent reference.`);
    }
  } catch { add('INVALID_DATA','The amount, threshold, quote, or token prices are invalid or do not match this proposal.'); }
  if (!r.reasons.length) {r.decision='PASS';add('WITHIN_THRESHOLD',`Both sources meet Kerf’s freshness policy and the shortfall is at or below ${threshold}%.`);}
  r.advanced = canAdvance(r);
  return r;
}
export function canAdvance(receipt: Pick<Receipt,'decision'|'reasons'>): boolean {
  return receipt.decision === 'PASS' && receipt.reasons.length === 1 && receipt.reasons[0].code === 'WITHIN_THRESHOLD';
}
