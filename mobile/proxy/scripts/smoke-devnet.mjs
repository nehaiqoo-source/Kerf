import {Keypair} from '@solana/web3.js';
import {getAccount,getAssociatedTokenAddressSync} from '@solana/spl-token';
import {createUmi} from '@metaplex-foundation/umi-bundle-defaults';
import {mplCore,fetchAssetV1} from '@metaplex-foundation/mpl-core';
import {publicKey} from '@metaplex-foundation/umi';
import {sign} from 'node:crypto';
import {writeFileSync,readFileSync,existsSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {issueTicket,readTicket,startGame,moveGame,claimMessage} from '../lib/reward-policy.js';
import {claimReward,rewardContext} from '../lib/reward-chain.js';
const file=join(homedir(),'.local/share/kerf-pocket/devnet-smoke-recipient.json');let saved=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):null;const wallet=saved?Keypair.fromSecretKey(Uint8Array.from(saved.secret)):Keypair.generate(),owner=wallet.publicKey.toBase58();let ticket=saved?.ticket,moves=saved?.moves;
if(!ticket){for(let attempt=0;attempt<50;attempt++){ticket=issueTicket(owner);let g=startGame(readTicket(ticket).seed);moves=[];for(let i=0;i<2000&&g.score<1000;i++){const candidates=['left','down','right','up'].map(d=>({d,g:moveGame(g,d)})).filter(x=>x.g!==g);if(!candidates.length)break;const best=candidates.sort((a,b)=>b.g.board.filter(x=>x===0).length-a.g.board.filter(x=>x===0).length||b.g.score-a.g.score)[0];moves.push(best.d);g=best.g;}if(g.score>=1000)break;ticket=null;}if(!ticket)throw Error('Could not produce a valid Hard win');writeFileSync(file,JSON.stringify({secret:Array.from(wallet.secretKey),ticket,moves}),{mode:0o600});}
const message=claimMessage(ticket,moves),privateKey=(await import('node:crypto')).createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),Buffer.from(wallet.secretKey.subarray(0,32))]),format:'der',type:'pkcs8'}),signature=sign(null,Buffer.from(message),privateKey).toString('base64');
const result=await claimReward(ticket,moves,signature);const c=rewardContext(),ata=getAssociatedTokenAddressSync(c.mint,wallet.publicKey),account=await getAccount(c.connection,ata,'confirmed');if(account.amount!==10000000n)throw Error('Unexpected actual reward balance');const asset=await fetchAssetV1(createUmi(c.endpoint).use(mplCore()),publicKey(result.asset));if(String(asset.owner)!==owner)throw Error('Wrong NFT owner');const retry=await claimReward(ticket,moves,signature);const again=await getAccount(c.connection,ata,'confirmed');if(!retry.alreadyClaimed||again.amount!==account.amount)throw Error('Duplicate protection failed');console.log(JSON.stringify({network:'devnet',recipient:owner,mint:result.mint,asset:result.asset,signature:result.signature,tokenAmount:'10',nftOwnerVerified:true,duplicateRetry:'no additional tokens',claimedSlots:retry.claimedSlots,moves:moves.length}));
