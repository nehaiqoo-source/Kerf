// Solana mints verified against CoinGecko /coins/list?include_platform=true on 2026-12-11.
// Native SOL uses the official wrapped SOL mint. Collection order is a game rule, not a ranking.
export const TOKENS=[
 {tier:2,id:'bonk',symbol:'BONK',name:'Bonk',mint:'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',color:'#e7dbcb'},
 {tier:4,id:'dogwifcoin',symbol:'WIF',name:'dogwifhat',mint:'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',color:'#f3b19a'},
 {tier:8,id:'popcat',symbol:'POPCAT',name:'Popcat',mint:'7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',color:'#c6b1ec'},
 {tier:16,id:'pyth-network',symbol:'PYTH',name:'Pyth Network',mint:'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',color:'#c5dfb4'},
 {tier:32,id:'jupiter-exchange-solana',symbol:'JUP',name:'Jupiter',mint:'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',color:'#aed3e4'},
 {tier:64,id:'raydium',symbol:'RAY',name:'Raydium',mint:'4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',color:'#f1d597'},
 {tier:128,id:'orca',symbol:'ORCA',name:'Orca',mint:'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE',color:'#ed9ca0'},
 {tier:256,id:'jito-governance-token',symbol:'JTO',name:'Jito',mint:'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL',color:'#d5a2d2'},
 {tier:512,id:'helium',symbol:'HNT',name:'Helium',mint:'hntyVP6YFm1Hg25TN9WGLqM12b8TQmcknKrdu1oxWux',color:'#b7abec'},
 {tier:1024,id:'render-token',symbol:'RENDER',name:'Render',mint:'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof',color:'#b4dfcb'},
 {tier:2048,id:'solana',symbol:'SOL',name:'Solana',mint:'So11111111111111111111111111111111111111112',color:'#f3e9ba'}
] as const;
export const USDC={id:'usd-coin',symbol:'USDC',name:'USD Coin',mint:'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'};
export const tokenFor=(tier:number)=>TOKENS.find(t=>t.tier===tier)??TOKENS[TOKENS.length-1];
export type MarketToken={id:string;symbol:string;name:string;mint:string;image:string|null;usd:string|null;change24h:number|null;volume24h:string|null;marketCap:string|null;providerAt:string|null};
export type MarketSnapshot={mode:'live';source:string;retrievedAt:string;tokens:MarketToken[]};
export const PRICE_AGE_MS=180000;
export function marketFresh(t:MarketToken|undefined,now=Date.now()){if(!t?.usd||!t.providerAt)return false;const at=Date.parse(t.providerAt);return Number.isFinite(at)&&now-at<=PRICE_AGE_MS&&at-now<=5000;}
export function marketMission(tokens:MarketToken[],now=Date.now()){return tokens.filter(t=>TOKENS.some(s=>s.id===t.id)&&marketFresh(t,now)&&t.change24h!==null).sort((a,b)=>Math.abs(b.change24h!)-Math.abs(a.change24h!)||a.id.localeCompare(b.id))[0]??null;}
export function usdLabel(price:string|null|undefined){if(!price)return 'Price unavailable';const n=Number(price);if(!Number.isFinite(n)||n<=0)return 'Price unavailable';return '$'+new Intl.NumberFormat('en-US',{maximumSignificantDigits:n<1?4:6}).format(n);}
