import { PublicKey } from '@solana/web3.js';
import { USDC } from '../model';
import type { KerfEvent } from './types';
export const REPLAY_WALLET=new PublicKey(new Uint8Array(32).fill(7)).toBase58();
export const REPLAY_AI_WALLET=new PublicKey(new Uint8Array(32).fill(8)).toBase58();
export const REPLAY_MINT=new PublicKey(new Uint8Array(32).fill(9)).toBase58();
export function replayReceipt(wallet:string=REPLAY_WALLET,liveAi=false):KerfEvent{return {type:'token_receipt',wallet,mint:liveAi?USDC.mint:REPLAY_MINT,rawAmount:'25000000',decimals:6,signature:'synthetic-replay-receipt-v1',slot:0,providerAt:null,mode:'replay',sourceMode:liveAi?'live':'replay',agentDriver:liveAi?'model':'deterministic_replay'};}
