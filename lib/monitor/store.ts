import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname,resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { evaluatePolicy } from './policy';
import type { DataMode,EventRow,Investigation,KerfEvent,StreamRow,TraceStep,WatchRow,MonitorSnapshot } from './types';
export class Store {
 readonly db:DatabaseSync;
 constructor(path=resolve(process.env.KERF_DATA_DIR&&!process.env.KERF_DATA_DIR.startsWith('YOUR_')?process.env.KERF_DATA_DIR:'data','kerf.sqlite')){
  if(path!==':memory:')mkdirSync(dirname(path),{recursive:true,mode:0o700});
  this.db=new DatabaseSync(path);this.db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
  CREATE TABLE IF NOT EXISTS watches(id INTEGER PRIMARY KEY,wallet TEXT NOT NULL,mode TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1,initialized INTEGER NOT NULL DEFAULT 0,baseline_slot INTEGER,created_at TEXT NOT NULL,last_check TEXT,last_error TEXT,replay_emitted INTEGER NOT NULL DEFAULT 0,replay_live_ai INTEGER NOT NULL DEFAULT 0,UNIQUE(wallet,mode));
  CREATE TABLE IF NOT EXISTS streams(watch_id INTEGER NOT NULL REFERENCES watches(id),address TEXT NOT NULL,cursor TEXT,floor_slot INTEGER NOT NULL,scan_head TEXT,scan_before TEXT,scanning INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(watch_id,address));
  CREATE TABLE IF NOT EXISTS transactions(id TEXT PRIMARY KEY,watch_id INTEGER NOT NULL REFERENCES watches(id),signature TEXT NOT NULL,slot INTEGER NOT NULL,status TEXT NOT NULL DEFAULT 'pending',attempts INTEGER NOT NULL DEFAULT 0,next_attempt INTEGER NOT NULL DEFAULT 0,note TEXT,UNIQUE(watch_id,signature));
  CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,watch_id INTEGER REFERENCES watches(id),payload TEXT NOT NULL,mode TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',attempts INTEGER NOT NULL DEFAULT 0,next_attempt INTEGER NOT NULL DEFAULT 0,lease_until INTEGER,created_at TEXT NOT NULL,last_error TEXT);
  CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,event_id TEXT NOT NULL REFERENCES events(id),started_at TEXT NOT NULL,finished_at TEXT,status TEXT NOT NULL,driver TEXT NOT NULL,model TEXT,result TEXT);
  CREATE TABLE IF NOT EXISTS traces(run_id TEXT NOT NULL REFERENCES runs(id),step INTEGER NOT NULL,body TEXT NOT NULL,PRIMARY KEY(run_id,step));
  CREATE TABLE IF NOT EXISTS incidents(event_id TEXT PRIMARY KEY REFERENCES events(id),run_id TEXT NOT NULL REFERENCES runs(id),created_at TEXT NOT NULL,body TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS paper_intents(event_id TEXT PRIMARY KEY REFERENCES events(id),run_id TEXT NOT NULL REFERENCES runs(id),decision TEXT NOT NULL,advanced INTEGER NOT NULL,checked_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS health(key TEXT PRIMARY KEY,value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS locks(key TEXT PRIMARY KEY,owner TEXT NOT NULL,expires_at INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS events_pending ON events(status,next_attempt);`);
  const columns=this.db.prepare('PRAGMA table_info(watches)').all();if(!columns.some(c=>c.name==='replay_live_ai'))this.db.exec('ALTER TABLE watches ADD COLUMN replay_live_ai INTEGER NOT NULL DEFAULT 0');
 }
 atomic<T>(fn:()=>T):T{this.db.exec('BEGIN IMMEDIATE');try{const v=fn();this.db.exec('COMMIT');return v;}catch(e){this.db.exec('ROLLBACK');throw e;}}
 close(){this.db.close();}
 watches(){return this.db.prepare('SELECT * FROM watches ORDER BY id DESC').all() as unknown as WatchRow[];}
 watch(id:number){return this.db.prepare('SELECT * FROM watches WHERE id=?').get(id) as unknown as WatchRow|undefined;}
 addWatch(wallet:string,mode:DataMode,replayWithLiveAi=false){return this.atomic(()=>{const existing=this.db.prepare('SELECT id FROM watches WHERE wallet=? AND mode=?').get(wallet,mode) as {id:number}|undefined;if((!existing||!this.watch(existing.id)?.active)&&this.watches().filter(w=>w.active).length>=5)throw new Error('Watchlist limit: five active wallets.');if(existing){this.db.prepare('UPDATE watches SET active=1,replay_live_ai=? WHERE id=?').run(replayWithLiveAi?1:0,existing.id);return existing.id;}return Number(this.db.prepare('INSERT INTO watches(wallet,mode,created_at,replay_live_ai) VALUES(?,?,?,?)').run(wallet,mode,new Date().toISOString(),replayWithLiveAi?1:0).lastInsertRowid);});}
 setActive(id:number,active:boolean){this.db.prepare('UPDATE watches SET active=? WHERE id=?').run(active?1:0,id);}
 streams(id:number){return this.db.prepare('SELECT * FROM streams WHERE watch_id=? ORDER BY address').all(id) as unknown as StreamRow[];}
 addStream(watch:number,address:string,cursor:string|null,floor:number){this.db.prepare('INSERT OR IGNORE INTO streams(watch_id,address,cursor,floor_slot) VALUES(?,?,?,?)').run(watch,address,cursor,floor);}
 initialize(id:number,slot:number){this.db.prepare('UPDATE watches SET initialized=1,baseline_slot=?,last_error=NULL WHERE id=?').run(slot,id);}
 success(id:number){this.db.prepare('UPDATE watches SET last_check=?,last_error=NULL WHERE id=?').run(new Date().toISOString(),id);}
 watchError(id:number,code:string){this.db.prepare('UPDATE watches SET last_error=? WHERE id=?').run(code,id);}
 stagePage(stream:StreamRow,rows:{signature:string;slot:number}[],head:string,done:boolean,before:string|null){this.atomic(()=>{
  for(const r of rows)this.db.prepare('INSERT OR IGNORE INTO transactions(id,watch_id,signature,slot) VALUES(?,?,?,?)').run(`${stream.watch_id}:${r.signature}`,stream.watch_id,r.signature,r.slot);
  if(done)this.db.prepare('UPDATE streams SET cursor=?,scan_head=NULL,scan_before=NULL,scanning=0 WHERE watch_id=? AND address=?').run(head,stream.watch_id,stream.address);
  else this.db.prepare('UPDATE streams SET scan_head=?,scan_before=?,scanning=1 WHERE watch_id=? AND address=?').run(head,before,stream.watch_id,stream.address);
 });}
 pendingTransactions(limit=12){return this.db.prepare(`SELECT t.* FROM transactions t JOIN watches w ON w.id=t.watch_id WHERE t.status='pending' AND t.next_attempt<=? AND w.active=1 ORDER BY t.slot,t.id LIMIT ?`).all(Date.now(),limit) as unknown as {id:string;watch_id:number;signature:string;slot:number;attempts:number}[];}
 transactionDone(id:string,note:string,events:{id:string;payload:KerfEvent}[]){this.atomic(()=>{const tx=this.db.prepare('SELECT watch_id FROM transactions WHERE id=?').get(id) as {watch_id:number};for(const e of events)this.enqueue(e.id,e.payload,tx.watch_id);this.db.prepare("UPDATE transactions SET status='done',note=? WHERE id=?").run(note,id);});}
 transactionRetry(id:string,attempts:number){this.db.prepare("UPDATE transactions SET attempts=?,next_attempt=?,note='RPC_PARSE_UNAVAILABLE' WHERE id=?").run(attempts,Date.now()+Math.min(300000,10000*2**Math.min(attempts,5)),id);}
 enqueue(id:string,payload:KerfEvent,watch:number|null=null){this.db.prepare('INSERT OR IGNORE INTO events(id,watch_id,payload,mode,created_at) VALUES(?,?,?,?,?)').run(id,watch,JSON.stringify(payload),payload.mode,new Date().toISOString());}
 recover(now=Date.now()){this.atomic(()=>{this.db.prepare("UPDATE runs SET status='interrupted',finished_at=? WHERE status='running' AND event_id IN (SELECT id FROM events WHERE status='running' AND lease_until<?)").run(new Date(now).toISOString(),now);this.db.prepare("UPDATE events SET status=CASE WHEN attempts<3 THEN 'pending' ELSE 'incomplete' END,lease_until=NULL,last_error='WORKER_RESTART_INTERRUPTED' WHERE status='running' AND lease_until<?").run(now);});}
 claim(now=Date.now()):{event:EventRow;runId:string}|null{return this.atomic(()=>{const event=this.db.prepare("SELECT e.* FROM events e LEFT JOIN watches w ON e.watch_id=w.id WHERE e.status='pending' AND e.next_attempt<=? AND (e.watch_id IS NULL OR w.active=1) ORDER BY e.created_at LIMIT 1").get(now) as unknown as EventRow|undefined;if(!event)return null;const runId=randomUUID();this.db.prepare("UPDATE events SET status='running',attempts=attempts+1,lease_until=? WHERE id=?").run(now+90000,event.id);this.db.prepare("INSERT INTO runs(id,event_id,started_at,status,driver) VALUES(?,?,?,'running',?)").run(runId,event.id,new Date(now).toISOString(),(JSON.parse(event.payload) as KerfEvent).agentDriver??(event.mode==='replay'?'deterministic_replay':'model'));return {event:{...event,attempts:event.attempts+1},runId};});}
 trace(run:string,step:TraceStep){this.db.prepare('INSERT OR REPLACE INTO traces(run_id,step,body) VALUES(?,?,?)').run(run,step.step,JSON.stringify(step));}
 finish(event:EventRow,run:string,result:Investigation){this.atomic(()=>{
  const payload=JSON.parse(event.payload) as KerfEvent;
  if(payload.type==='swap_proposal'){
   result.policy=evaluatePolicy(payload,result.trace.map(s=>s.result));
   if(result.agentStatus==='incomplete'){result.policy.result='HOLD';result.policy.alert=true;result.policy.paperAdvanced=false;if(result.error)result.policy.gaps.push(result.error);}
   const advanced=result.policy.result==='PASS'&&result.policy.paperAdvanced&&(result.agentStatus==='complete'||result.agentStatus==='replay');
   this.db.prepare('INSERT INTO paper_intents(event_id,run_id,decision,advanced,checked_at) VALUES(?,?,?,?,?) ON CONFLICT(event_id) DO UPDATE SET run_id=excluded.run_id,decision=excluded.decision,advanced=excluded.advanced,checked_at=excluded.checked_at').run(event.id,run,result.policy.result,advanced?1:0,new Date().toISOString());
  }
  const retry=result.agentStatus==='incomplete'&&event.attempts<3;
  this.db.prepare('UPDATE events SET status=?,lease_until=NULL,next_attempt=?,last_error=? WHERE id=?').run(retry?'pending':result.agentStatus==='incomplete'?'incomplete':'done',retry?Date.now()+30000*2**event.attempts:0,result.error,event.id);
  this.db.prepare('UPDATE runs SET status=?,finished_at=?,driver=?,model=?,result=? WHERE id=?').run(result.agentStatus,new Date().toISOString(),result.driver,result.model,JSON.stringify(result),run);
  if(result.policy.alert)this.db.prepare('INSERT INTO incidents(event_id,run_id,created_at,body) VALUES(?,?,?,?) ON CONFLICT(event_id) DO UPDATE SET run_id=excluded.run_id,body=excluded.body').run(event.id,run,new Date().toISOString(),JSON.stringify(result.policy));
  else this.db.prepare('DELETE FROM incidents WHERE event_id=?').run(event.id);
 });}
 heartbeat(data:Record<string,unknown>){this.db.prepare("INSERT INTO health(key,value) VALUES('worker',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(JSON.stringify(data));}
 lock(owner:string,now=Date.now()){return this.atomic(()=>{const existing=this.db.prepare("SELECT * FROM locks WHERE key='worker'").get() as {owner:string;expires_at:number}|undefined;if(existing&&existing.owner!==owner&&existing.expires_at>now)return false;this.db.prepare("INSERT INTO locks(key,owner,expires_at) VALUES('worker',?,?) ON CONFLICT(key) DO UPDATE SET owner=excluded.owner,expires_at=excluded.expires_at").run(owner,now+30000);return true;});}
 release(owner:string){this.db.prepare("DELETE FROM locks WHERE key='worker' AND owner=?").run(owner);}
 snapshot():MonitorSnapshot{const h=this.db.prepare("SELECT value FROM health WHERE key='worker'").get() as {value:string}|undefined;const worker=h?JSON.parse(h.value):null;return {worker:worker?{...worker,online:Date.now()-Date.parse(worker.heartbeatAt)<20000&&worker.status==='running'}:{online:false,status:'not_started'},watches:this.watches(),streams:this.db.prepare('SELECT * FROM streams').all(),events:this.db.prepare(`SELECT e.*, (SELECT id FROM runs WHERE event_id=e.id ORDER BY started_at DESC LIMIT 1) AS latest_run FROM events e ORDER BY created_at DESC LIMIT 30`).all().map(row=>({...row,payload:JSON.parse(String(row.payload))})),runs:this.db.prepare('SELECT * FROM runs ORDER BY started_at DESC LIMIT 30').all().map(row=>({...row,result:row.result?JSON.parse(String(row.result)):null,trace:this.db.prepare('SELECT body FROM traces WHERE run_id=? ORDER BY step').all(row.id as string).map(t=>JSON.parse(String(t.body)))})),incidents:this.db.prepare('SELECT * FROM incidents ORDER BY created_at DESC LIMIT 30').all().map(row=>({...row,body:JSON.parse(String(row.body))})),transactionStats:this.db.prepare('SELECT status,count(*) AS count FROM transactions GROUP BY status').all(),paperIntents:this.db.prepare('SELECT * FROM paper_intents ORDER BY checked_at DESC LIMIT 30').all(),activity:this.db.prepare('SELECT t.*,w.wallet,w.mode FROM transactions t JOIN watches w ON w.id=t.watch_id ORDER BY t.slot DESC LIMIT 30').all()} as unknown as MonitorSnapshot;}
}
let singleton:Store|undefined;
export function getStore(){return singleton??=new Store();}
