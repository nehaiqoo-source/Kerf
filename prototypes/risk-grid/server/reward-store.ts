import {DatabaseSync} from 'node:sqlite';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {mkdirSync,chmodSync} from 'node:fs';
import {dirname} from 'node:path';
import {replayReward,type Action} from '../src/reward-game';
export type RunRow={mode?:string;network?:string;id:string;token_hash:string;owner:string;seed:number;case_id:string;created:number;verified:number|null;score:number|null;moves:number|null;mint_seed:Uint8Array;asset:string|null;minted:number|null};
export class RewardStore{
 db:DatabaseSync;
 constructor(path:string){if(path!==':memory:'){mkdirSync(dirname(path),{recursive:true,mode:0o700});}this.db=new DatabaseSync(path);if(path!==':memory:')chmodSync(path,0o600);this.db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY, token_hash TEXT NOT NULL,owner TEXT NOT NULL,seed INTEGER NOT NULL,case_id TEXT NOT NULL,created INTEGER NOT NULL,verified INTEGER,score INTEGER,moves INTEGER,mint_seed BLOB NOT NULL,asset TEXT UNIQUE,minted INTEGER);');const columns=this.db.prepare('PRAGMA table_info(runs)').all() as {name:string}[];for(const [name,definition] of [['mode',"TEXT NOT NULL DEFAULT 'legacy'"],['network',"TEXT NOT NULL DEFAULT 'devnet'"]])if(!columns.some(c=>c.name===name))this.db.exec(`ALTER TABLE runs ADD COLUMN ${name} ${definition}`);}
 start(owner:string,caseId:string,mode='legacy',network='devnet'){const id=randomBytes(16).toString('hex'),token=randomBytes(32).toString('hex'),seed=randomBytes(4).readUInt32LE();this.db.prepare('INSERT INTO runs(id,token_hash,owner,seed,case_id,created,mint_seed,mode,network) VALUES(?,?,?,?,?,?,?,?,?)').run(id,this.hash(token),owner,seed,caseId,Date.now(),randomBytes(32),mode,network);return {id,token,seed,owner,caseId};}
 hash(token:string){return createHash('sha256').update(token).digest('hex');}
 get(id:string,token:string){if(!/^[a-f0-9]{32}$/.test(id)||!/^[a-f0-9]{64}$/.test(token))throw Error('Invalid reward ticket.');const row=this.db.prepare('SELECT * FROM runs WHERE id=?').get(id) as RunRow|undefined;if(!row||!timingSafeEqual(Buffer.from(row.token_hash),Buffer.from(this.hash(token))))throw Error('Reward ticket not found.');return row;}
 verify(id:string,token:string,actions:Action[]){const row=this.get(id,token);if(row.verified)return row;if(Date.now()-row.created>86400000)throw Error('This run expired. Start a new reward run.');const game=row.mode==='hard'?JSON.parse((this.db.prepare('SELECT state FROM hard_runs WHERE id=?').get(row.id) as {state:string})?.state??'null'):replayReward(row.seed,actions);if(!game)throw Error('Hard run state unavailable.');if(game.highest<2048)throw Error('Reach 2048 in this server-seeded run first. Quick cases and practice boards do not qualify.');this.db.prepare('UPDATE runs SET verified=?,score=?,moves=? WHERE id=? AND verified IS NULL').run(Date.now(),game.score,game.moves,id);return this.get(id,token);}
 setAsset(id:string,asset:string){this.db.prepare('UPDATE runs SET asset=? WHERE id=? AND (asset IS NULL OR asset=?)').run(asset,id,asset);}
 minted(id:string){this.db.prepare('UPDATE runs SET minted=? WHERE id=?').run(Date.now(),id);}
 close(){this.db.close();}
}
