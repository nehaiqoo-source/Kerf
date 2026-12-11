import Decimal from 'decimal.js';
import { toRaw } from './engine';
import { Evidence, Scenario } from './model';
// Synthetic prices, not observations of any market. Time is relative for reproducible tests.
export function fixture(amount: string, scenario: Scenario, now = Date.now()): Evidence {
  const at = new Date(now).toISOString();
  const expected = new Decimal(amount).mul('150').div('0.999');
  return {issues:[], prices:{solUsd:'150',usdcUsd:'0.999',solProviderAt:at,usdcProviderAt:at,retrievedAt:at,source:'Synthetic CoinGecko-shaped fixture'},quote:{inRaw:toRaw(amount,9),outRaw:expected.mul(scenario==='hold'?'0.94':'0.99').mul(1e6).floor().toFixed(0),retrievedAt:at,providerAt:at,expiresAt:new Date(now+30_000).toISOString(),source:'Synthetic Jupiter-shaped fixture'}};
}
