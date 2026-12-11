import {CONTEST,NETWORKS,type HardRun,type Network,type Standings} from './contest-types';
// Eligibility comes from the server's reservation, never from a client score or Best.
export function milestoneStatus(score:number,isHard:boolean,run:HardRun|null,standings:Standings|null,network:Network,owner?:string){
 const valid=!!run&&run.network===network&&run.owner===owner;
 const points=isHard?(valid?run.game.score:0):score;
 if(points<CONTEST.threshold)return null;
 if(!isHard)return {kind:'practice',title:'1,000 points reached!',label:'Easy practice · no reward',detail:'Great run! Easy points and Best scores do not qualify for USDC. Connect a wallet and start a new ranked Hard run when the contest is active.'};
 if(!run||!valid)return null;
 if(!run.ranked)return {kind:'preview',title:'1,000 verified points reached!',label:'Hard Preview · no payout',detail:'This run started as a preview. No USDC prize was reserved. Funding and contest activation are required before a new ranked run can earn a prize.'};
 const live=standings?.network===network?standings.winners.find(w=>w.owner===owner):undefined;
 const winner=live??run.winner;
 if(!winner||winner.state==='preview')return {kind:'unreserved',title:'1,000 verified points reached!',label:'No prize reserved',detail:'A score alone is not a claim. The server has not reserved a prize for this wallet. Check the first-ten leaderboard; slots may be full or this wallet may already have an entry.'};
 if(winner.state==='paid')return {kind:'paid',title:'Reward paid',label:`${winner.amount} ${NETWORKS[network].unit} · ${NETWORKS[network].label}`,detail:`Winner #${winner.rank}. Payment is confirmed on ${NETWORKS[network].label}.`,signature:winner.signature};
 return {kind:'reserved',title:'1,000 points · prize reserved!',label:`Winner #${winner.rank} · ${winner.amount} ${NETWORKS[network].unit}`,detail:winner.signature?'Your payment has been submitted. Check its confirmation below. Do not request a second transfer.':'Your prize was reserved automatically for this connected wallet. No extra claim transaction is needed. The prize-wallet operator must approve the payout; it has not been paid yet.',signature:winner.signature};
}
