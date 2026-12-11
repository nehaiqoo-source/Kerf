import {describe,it,expect} from 'vitest';
import {milestoneStatus} from './milestone';
import {createGame} from './game';
import type {HardRun,Winner,Standings} from './contest-types';
const winner:Winner={rank:1,owner:'alice',score:1004,at:1,amount:'10',state:'awaiting_operator',signature:null};
const run:HardRun={id:'r',token:'t',owner:'alice',network:'devnet',caseId:'dust',version:1,game:{...createGame(42),score:1004},ranked:true,rewardTicket:{id:'n',token:'t',seed:42,owner:'alice',caseId:'dust'},winner};
const status=(r:HardRun|null=run,s:Standings|null=null)=>milestoneStatus(1004,true,r,s,'devnet','alice');
describe('1,000 point reward receipt',()=>{
 it('does not show an achievement below the threshold',()=>expect(milestoneStatus(999,false,null,null,'devnet')).toBeNull());
 it('Easy milestone never grants a claim even with a ranked run in memory',()=>expect(milestoneStatus(1000,false,run,null,'devnet','alice')?.kind).toBe('practice'));
 it('preview points cannot become a monetary claim',()=>expect(status({...run,ranked:false})?.kind).toBe('preview'));
 it('uses authoritative score and matching wallet/network',()=>{expect(status({...run,game:{...run.game,score:999}})).toBeNull();expect(status({...run,owner:'bob'})).toBeNull();expect(status({...run,network:'mainnet'})).toBeNull();});
 it('requires a server reservation, not just 1,000 points',()=>expect(status({...run,winner:null})?.kind).toBe('unreserved'));
 it('a reserved prize stays unpaid until operator confirmation',()=>{expect(status()?.kind).toBe('reserved');expect(status()?.detail).toContain('not been paid');});
 it('latest network standings show confirmed payment after the run snapshot',()=>{const s={network:'devnet',winners:[{...winner,state:'paid',signature:'confirmed-signature'}]} as Standings;expect(status(run,s)?.kind).toBe('paid');expect(status(run,s)?.signature).toBe('confirmed-signature');});
 it('ignores another network standings',()=>expect(status(run,{network:'mainnet',winners:[{...winner,state:'paid'}]} as Standings)?.kind).toBe('reserved'));
});
