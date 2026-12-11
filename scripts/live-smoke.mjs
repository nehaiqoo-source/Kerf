const url=process.env.KERF_URL || 'http://127.0.0.1:3000';
const response=await fetch(`${url}/api/check`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({amount:'1',threshold:'2',mode:'live'}),signal:AbortSignal.timeout(20000)});
const r=await response.json();
if(!response.ok || r.mode!=='live' || typeof r.advanced!=='boolean') throw new Error('Invalid live API response');
console.log(JSON.stringify({mode:r.mode,decision:r.decision,advanced:r.advanced,reasons:r.reasons,expectedUsdc:r.expectedUsdc,quotedUsdc:r.quotedUsdc,shortfallPct:r.shortfallPct,checkedAt:r.checkedAt,quote:r.evidence.quote,prices:r.evidence.prices,issues:r.evidence.issues},null,2));
if(r.evidence.issues.length || !r.evidence.quote || !r.evidence.prices) {console.log('Live two-source smoke BLOCKED: see provider issues above. No fixture fallback.');process.exitCode=2;}

else if(r.reasons.some(x=>['PRICE_TIME_UNKNOWN','PRICE_STALE','QUOTE_EXPIRED','RETRIEVAL_STALE','INVALID_DATA'].includes(x.code))) {console.log('Live retrieval succeeded; decision validation BLOCKED by freshness or data validity. No live PASS claimed.');process.exitCode=3;}
else {console.log('Live two-source retrieval and decision validation succeeded. Decision: '+r.decision+'. Simulation only.');}
