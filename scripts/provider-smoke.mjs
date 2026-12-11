import {mkdir,writeFile} from 'node:fs/promises';
const sol='So11111111111111111111111111111111111111112',usdc='EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const results=[];
async function probe(name,url,init,summarize){try{const r=await fetch(url,{...init,signal:AbortSignal.timeout(10000)});const d=await r.json();results.push({name,httpStatus:r.status,ok:r.ok&&!d.error,checkedAt:new Date().toISOString(),data:r.ok&&!d.error?summarize(d):null});}catch{results.push({name,ok:false,error:'NETWORK_OR_TIMEOUT',checkedAt:new Date().toISOString()});}}
const rpc=process.env.SOLANA_RPC_URL&&!process.env.SOLANA_RPC_URL.startsWith('YOUR_')?process.env.SOLANA_RPC_URL:'https://api.mainnet-beta.solana.com';
await probe('Solana confirmed slot',rpc,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getSlot',params:[{commitment:'confirmed'}]})},d=>({slot:d.result}));
await probe('Solana parsed mint',rpc,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:2,method:'getAccountInfo',params:[usdc,{encoding:'jsonParsed',commitment:'confirmed'}]})},d=>({program:d.result?.value?.owner,decimals:d.result?.value?.data?.parsed?.info?.decimals,slot:d.result?.context?.slot}));
const headers={'x-cg-pro-api-key':process.env.COINGECKO_API_KEY||''};
await probe('CoinGecko onchain prices',`https://pro-api.coingecko.com/api/v3/onchain/simple/networks/solana/token_price/${sol},${usdc}`,{headers},d=>({prices:d.data?.attributes?.token_prices,providerTimes:d.data?.attributes?.last_trade_timestamp??null}));
await probe('CoinGecko token pools',`https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/${usdc}/pools`,{headers},d=>({poolCount:d.data?.length,first:d.data?.[0]?{address:d.data[0].attributes.address,reserveUsd:d.data[0].attributes.reserve_in_usd}:null}));
await probe('CoinGecko top holders access',`https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/${usdc}/top_holders`,{headers},d=>({holderCount:d.data?.attributes?.holders?.length,providerAt:d.data?.attributes?.last_updated_at??null}));
await mkdir('docs',{recursive:true});await writeFile('docs/provider-smoke.json',JSON.stringify({checkedAt:new Date().toISOString(),results},null,2)+'\n');console.log(JSON.stringify(results,null,2));
