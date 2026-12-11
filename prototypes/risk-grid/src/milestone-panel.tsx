import React,{useEffect,useRef} from 'react';
import {milestoneStatus} from './milestone';
import type {Milestone} from './game';
import {TOKENS} from './tokens';
import {NETWORKS} from './contest-types';
import type {useHardContest} from './contest';
export function MilestonePanel({score,isHard,contest,milestone}:{score:number;isHard:boolean;milestone?:Milestone;contest:ReturnType<typeof useHardContest>}){
 const d=useRef<HTMLDialogElement>(null),shown=useRef(false);
 const status=milestoneStatus(score,isHard,contest.run,contest.standings,contest.network,contest.wallet.account?.address);
 const identity=`${isHard}:${contest.run?.id??''}:${contest.network}:${contest.wallet.account?.address??''}`;
 useEffect(()=>{shown.current=false;d.current?.close();},[identity]);
 useEffect(()=>{if(!status){shown.current=false;d.current?.close();return;}if(!shown.current){shown.current=true;d.current?.showModal();}},[status?.kind,identity,!!status]);
 if(!status)return null;
 const recorded=isHard?contest.run?.game.milestone:milestone;
 const token=recorded?TOKENS.find(t=>t.tier===recorded.tier):null;
 const explorer=status.signature?`https://explorer.solana.com/tx/${status.signature}?cluster=${contest.network==='devnet'?'devnet':'mainnet-beta'}`:null;
 return <><section className={`milestone-banner ${status.kind}`} aria-label="1,000 point reward status" aria-live="polite"><span aria-hidden="true">✳</span><div><strong>{status.title}</strong><small>{status.label}{token?` · ${token.symbol} milestone`:null}</small></div><button onClick={()=>d.current?.showModal()}>Reward status ↗</button></section><dialog ref={d} className="milestone-dialog" role="dialog" aria-labelledby="milestone-title"><span className="milestone-kicker">TOKEN TRAIL · {NETWORKS[contest.network].label}</span><span className="milestone-star" aria-hidden="true">✳</span><h2 id="milestone-title">{status.title}</h2><strong>{status.label}</strong><p>{status.detail}</p><section className="milestone-token" aria-label="Milestone token receipt"><small>1,000-POINT MERGE TOKEN</small><h3>{token?`${token.name} · ${token.symbol}`:'Not recorded for this older run'}</h3>{token&&recorded&&<><p>Move {recorded.move}: {recorded.scoreBefore} → {recorded.scoreAfter} points. Token locked for this run.</p><code>Mainnet mint: {token.mint}</code></>}<p>Token reward proposal: $10 worth of the recorded token. Quantity is not priced or claimable. Existing ranked payout remains USDC until token-reward rules and funding are configured.</p>{contest.network==='devnet'&&<p>The token shown is a mainnet collection identity. No equivalent Devnet reward mint is configured.</p>}</section>{isHard&&contest.run&&<p className="milestone-wallet">Wallet: {contest.run.owner}</p>}{contest.network==='devnet'&&<p>Devnet rewards are test tokens with no monetary value.</p>}{explorer&&<a href={explorer} target="_blank" rel="noreferrer">View payment on Solana Explorer ↗</a>}{status.kind==='reserved'&&status.signature&&<button className="outline-button" disabled={contest.busy} onClick={()=>void contest.payout(contest.run!.owner,true)}>Check payment confirmation</button>}{contest.error&&<p role="alert">{contest.error}</p>}<button className="peach-button" autoFocus onClick={()=>d.current?.close()}>Back to game</button></dialog></>;
}
