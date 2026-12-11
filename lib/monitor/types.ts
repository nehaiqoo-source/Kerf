import { PublicKey } from '@solana/web3.js';
import { z } from 'zod';
export const address = z.string().min(32).max(44).refine(v=>{try{return new PublicKey(v).toBase58()===v;}catch{return false;}},'Invalid Solana public address');
export const dataMode=z.enum(['live','replay']);
export type DataMode=z.infer<typeof dataMode>;
const provenance={sourceMode:dataMode.optional(),agentDriver:z.enum(['model','deterministic_replay']).optional()};
export const eventSchema=z.discriminatedUnion('type',[
 z.object({...provenance,type:z.literal('token_receipt'),wallet:address,mint:address,rawAmount:z.string().regex(/^\d{1,30}$/),decimals:z.number().int().min(0).max(18),signature:z.string().max(128),slot:z.number().int().nonnegative(),providerAt:z.string().nullable(),mode:dataMode}).strict(),
 z.object({...provenance,type:z.literal('swap_proposal'),amountSol:z.string().max(30),threshold:z.literal('2'),mode:dataMode}).strict(),
 z.object({...provenance,type:z.literal('unparsed_activity'),wallet:address,signature:z.string().max(128),slot:z.number().int().nonnegative(),reason:z.string().max(160),mode:dataMode}).strict()
]);
export type KerfEvent=z.infer<typeof eventSchema>;
export type WatchRow={id:number;wallet:string;mode:DataMode;active:number;initialized:number;baseline_slot:number|null;created_at:string;last_check:string|null;last_error:string|null;replay_emitted:number;replay_live_ai:number};
export type StreamRow={watch_id:number;address:string;cursor:string|null;floor_slot:number;scan_head:string|null;scan_before:string|null;scanning:number};
export type EventRow={id:string;watch_id:number|null;payload:string;mode:DataMode;status:string;attempts:number;next_attempt:number;lease_until:number|null;created_at:string;last_error:string|null};
export type Fact={id:string;label:string;value:string;unit?:string;source:string;sourceUrl:string;retrievedAt:string;providerAt:string|null;mode:DataMode};
export type ToolResult={name:string;mode:DataMode;status:'ok'|'unavailable'|'invalid';facts:Fact[];data:Record<string,unknown>;error?:string};
export type TraceStep={step:number;tool:string;input:Record<string,unknown>;startedAt:string;completedAt:string;result:ToolResult};
export type PolicyResult={result:'ALERT'|'NO_ALERT'|'INSUFFICIENT_DATA'|'PASS'|'HOLD';alert:boolean;findings:{code:string;message:string;factIds:string[]}[];gaps:string[];paperAdvanced:boolean};
export type Investigation={agentStatus:'complete'|'incomplete'|'replay';driver:'model'|'deterministic_replay';model:string|null;summary:string;citations:string[];trace:TraceStep[];policy:PolicyResult;error:string|null};
export const tokenPrograms=['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA','TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];

export type RunRow={id:string;event_id:string;started_at:string;finished_at:string|null;status:string;driver:string;model:string|null;result:Investigation|null;trace:TraceStep[]};
export type MonitorSnapshot={worker:{online:boolean;status:string;heartbeatAt?:string;lastSuccess?:string|null;lastError?:string|null;modelConfigured?:boolean;model?:string|null;holdersAvailable?:boolean};watches:WatchRow[];streams:StreamRow[];events:(Omit<EventRow,'payload'>&{payload:KerfEvent;latest_run:string|null})[];runs:RunRow[];incidents:{event_id:string;run_id:string;created_at:string;body:PolicyResult}[];paperIntents:{event_id:string;run_id:string;decision:string;advanced:number;checked_at:string}[];transactionStats:{status:string;count:number}[];activity:{id:string;signature:string;slot:number;status:string;note:string|null;wallet:string;mode:DataMode;attempts:number}[]};
