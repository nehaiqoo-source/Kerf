import { z } from 'zod';
import { address,tokenPrograms } from './types';
const sigSchema=z.array(z.object({signature:z.string().min(32).max(100),slot:z.number().int().nonnegative(),err:z.unknown(),blockTime:z.number().nullable().optional()}));
export class Rpc {
 constructor(readonly url=process.env.SOLANA_RPC_URL&&!process.env.SOLANA_RPC_URL.startsWith('YOUR_')?process.env.SOLANA_RPC_URL:'https://api.mainnet-beta.solana.com',readonly fetcher:typeof fetch=fetch){}
 async call(method:string,params:unknown[],signal?:AbortSignal):Promise<unknown>{
  const allowed=['getSlot','getAccountInfo','getTokenAccountsByOwner','getSignaturesForAddress','getTransaction'];
  if(!allowed.includes(method))throw new Error('RPC_METHOD_NOT_ALLOWED');
  let res:Response;try{res=await this.fetcher(this.url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(8000)]):AbortSignal.timeout(8000),redirect:'error'});}catch{throw new Error('RPC_NETWORK_OR_TIMEOUT');}
  if(!res.ok)throw new Error(res.status===429?'RPC_RATE_LIMITED':'RPC_HTTP_ERROR');
  const body=z.object({result:z.unknown().optional(),error:z.unknown().optional()}).parse(await res.json());if(body.error)throw new Error('RPC_ERROR');return body.result;
 }
 async slot(){return z.number().int().nonnegative().parse(await this.call('getSlot',[{commitment:'confirmed'}]));}
 async signatures(account:string,before?:string,limit=100){address.parse(account);return sigSchema.parse(await this.call('getSignaturesForAddress',[account,{commitment:'confirmed',limit,...before?{before}:{}}]));}
 async tokenAccounts(wallet:string){const all:string[]=[];for(const programId of tokenPrograms){const data=z.object({value:z.array(z.object({pubkey:address,account:z.object({data:z.object({parsed:z.object({info:z.object({owner:address})})})})}))}).parse(await this.call('getTokenAccountsByOwner',[wallet,{programId},{encoding:'jsonParsed',commitment:'confirmed'}]));for(const a of data.value){if(a.account.data.parsed.info.owner!==wallet)throw new Error('TOKEN_ACCOUNT_OWNERSHIP_UNVERIFIED');all.push(a.pubkey);}}if(all.length>24)throw new Error('DEMO_TOKEN_ACCOUNT_LIMIT_EXCEEDED');return all;}
 async transaction(signature:string){return await this.call('getTransaction',[signature,{encoding:'jsonParsed',commitment:'confirmed',maxSupportedTransactionVersion:0}]);}
}
