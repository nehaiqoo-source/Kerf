import type {Game} from './game';
export type Network='devnet'|'mainnet';
export const NETWORKS={devnet:{label:'Devnet',chain:'solana:devnet',usdc:'4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',unit:'test USDC'},mainnet:{label:'Mainnet',chain:'solana:mainnet',usdc:'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',unit:'USDC'}} as const;
export const CONTEST={threshold:1000,slots:10,pool:'100',each:'10',version:'hard-1000-v1'} as const;
export type HardRun={id:string;token:string;owner:string;network:Network;caseId:string;version:number;game:Game;ranked:boolean;rewardTicket:{id:string;token:string;seed:number;owner:string;caseId:string};winner?:Winner|null};
export type Winner={rank:number;owner:string;score:number;at:number;amount:string;state:'awaiting_operator'|'paid'|'preview';signature:string|null};
export type Standings={network:Network;enabled:boolean;rulesConfirmed:boolean;funded:boolean;operator:string|null;pool:string;each:string;threshold:number;slots:number;remaining:number;winners:Winner[];preview:Winner[];reason:string;mint:string};
