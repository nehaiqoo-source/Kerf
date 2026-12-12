import {Keypair,Connection} from '@solana/web3.js';
import {createMint} from '@solana/spl-token';
import {randomBytes} from 'node:crypto';
import {mkdirSync,existsSync,writeFileSync,readFileSync,chmodSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
const dir=join(homedir(),'.local/share/kerf-pocket'),file=join(dir,'native-devnet.env');mkdirSync(dir,{recursive:true,mode:0o700});
let env={};if(existsSync(file))for(const line of readFileSync(file,'utf8').split('\n')){const i=line.indexOf('=');if(i>0)env[line.slice(0,i)]=line.slice(i+1);}
const issuer=env.KERF_DEVNET_ISSUER?Keypair.fromSecretKey(Buffer.from(env.KERF_DEVNET_ISSUER,'base64')):Keypair.generate();env.KERF_DEVNET_ISSUER=Buffer.from(issuer.secretKey).toString('base64');env.KERF_REWARD_SECRET||=randomBytes(32).toString('hex');
function save(){writeFileSync(file,Object.entries(env).map(([k,v])=>k+'='+v).join('\n')+'\n',{mode:0o600});chmodSync(file,0o600);}save();
const c=new Connection('https://api.devnet.solana.com',{commitment:'confirmed',disableRetryOnRateLimit:true,fetch:(url,init)=>fetch(url,{...init,signal:AbortSignal.timeout(12000)})});if(await c.getGenesisHash()!=='EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG')throw Error('Wrong network');
console.log('Isolated devnet issuer:',issuer.publicKey.toBase58());let balance=await c.getBalance(issuer.publicKey);if(balance<100000000){try{const sig=await c.requestAirdrop(issuer.publicKey,1000000000);await c.confirmTransaction(sig,'confirmed');}catch{console.log('Devnet faucet unavailable. Fund this isolated devnet issuer with test SOL; no existing wallet was used.');}balance=await c.getBalance(issuer.publicKey);}
console.log('Devnet test SOL balance:',balance/1e9);if(balance<50000000)process.exit(2);
if(!env.KERF_DEVNET_MINT){const mint=await createMint(c,issuer,issuer.publicKey,null,6);env.KERF_DEVNET_MINT=mint.toBase58();save();}
console.log('KERF test mint:',env.KERF_DEVNET_MINT);console.log('Private issuer configuration saved outside repository:',file);
