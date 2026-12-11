'use client';
import { useEffect, useRef, useState } from 'react';
import { Mode, POLICY, Receipt, Scenario, SOL, USDC } from '@/lib/model';
import { createWatch } from '@/lib/watch';
import { InspectionLens, QuoteComparison, ScanGlyph } from '../components/inspection';
import { Icon, TokenIcon } from '../components/interface';

const time = (v: string|null|undefined) => v ? new Date(v).toISOString().replace('T',' ').replace('Z',' UTC') : 'Not supplied';
const value = (v:string|null|undefined,digits=6) => v == null ? '—' : Number(v).toLocaleString('en-US',{maximumFractionDigits:digits});

export default function Home() {
  const [amount,setAmount]=useState('1');
  const [threshold,setThreshold]=useState('2');
  const [mode,setMode]=useState<Mode>('live');
  const [scenario,setScenario]=useState<Scenario>('pass');
  const [receipt,setReceipt]=useState<Receipt|null>(null);
  const [history,setHistory]=useState<Receipt[]>([]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [watching,setWatching]=useState(false);
  const busyRef=useRef(false);
  const stopRef=useRef<(()=>void)|null>(null);
  const requestRef=useRef<AbortController|null>(null);
  useEffect(()=>{
    const exit=()=>{stopRef.current?.();requestRef.current?.abort();};
    const hidden=()=>{if(document.hidden) exit();};
    window.addEventListener('pagehide',exit);document.addEventListener('visibilitychange',hidden);
    return ()=>{exit();window.removeEventListener('pagehide',exit);document.removeEventListener('visibilitychange',hidden);};
  },[]);
  const clear=()=>{setReceipt(null);setError('');};
  async function check(signal:AbortSignal) {
    if(busyRef.current) return;
    busyRef.current=true;setBusy(true);setError('');setReceipt(null);
    try {
      const res=await fetch('/api/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({amount,threshold,mode,scenario}),signal});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error || 'Check could not be completed.');
      if(signal.aborted) return;
      setReceipt(data);setHistory(h=>[data,...h].slice(0,10));
    } catch(e) {if(!signal.aborted) setError(e instanceof Error?e.message:'The check failed. Try again.');}
    finally {busyRef.current=false;setBusy(false);}
  }
  function once() {if(busyRef.current || watching)return;const c=new AbortController();requestRef.current=c;void check(c.signal);}
  function watch() {
    if(busyRef.current || watching)return;
    setWatching(true);setHistory([]);
    stopRef.current=createWatch(check,()=>{setWatching(false);stopRef.current=null;});
  }
  const locked=busy||watching;
  const q=receipt?.evidence.quote,p=receipt?.evidence.prices;
  const freshnessUnknown=receipt?.reasons.some(r=>['PRICE_TIME_UNKNOWN','PRICE_STALE','RETRIEVAL_STALE','INVALID_DATA'].includes(r.code));
  const sourceState=(exists:boolean)=>busy?'Checking…':exists?'Received':receipt?'Unavailable':'Awaiting check';

  return <div className="app-shell">
    <aside className="app-rail">
      <a className="rail-logo" href="/" aria-label="Kerf home"><span className="mark" aria-hidden="true">K<span>/</span></span></a>
      <nav aria-label="Workspace navigation">
        <a className="rail-link selected" href="#workspace" aria-label="Quote inspection"><Icon name="inspect"/><span>Inspect</span></a>
        <a className="rail-link" href="#history" aria-label="Recent decisions"><Icon name="history"/><span>History</span></a>
      </nav>
      <a className="rail-link rail-docs" href="https://docs.coingecko.com/reference/onchain-simple-price" target="_blank" rel="noreferrer" aria-label="CoinGecko API documentation"><Icon name="docs"/><span>API docs</span></a>
      <span className="rail-network" title="Solana mainnet data"><TokenIcon token="sol"/></span>
    </aside>
    <main className={watching ? 'watch-active' : ''}>
      <header className="app-header">
        <a className="brand" href="/">Kerf<span>Back to wallet monitoring</span></a>
        <div className="environment"><span className="network-label"><TokenIcon token="sol"/>Solana mainnet</span><span className="simulation-label"><Icon name="shield"/>Simulation only</span></div>
      </header>

      <section className="intro">
        <div className="intro-copy"><h1>A second look<br/>before you swap.</h1><p>A quote deserves a second opinion. Compare Jupiter’s<br className="desktop-break"/> estimate with an independent CoinGecko reference.</p></div>
        <div className="pair-preview"><div className="pair-visual"><TokenIcon token="sol"/><span className="pair-path"><Icon name="arrow"/></span><TokenIcon token="usdc"/></div><strong>SOL <span>/</span> USDC</strong><p>One proposal. Two sources.<br/>An explained decision.</p></div>
      </section>

      <div className="workspace-toolbar" id="workspace"><div><Icon name="inspect"/><span>Quote inspection</span></div><span className={`workspace-status ${watching?'is-watching':''}`}><i/>{watching?'Watch is active':busy?'Checking proposal':'Ready for your proposal'}</span></div>
      <div className="workspace">
        <section className={`proposal ${busy ? 'is-busy' : ''}`} aria-labelledby="proposal-title">
          <div className="section-title"><h2 id="proposal-title">Your proposal</h2><span className="pair-label">SOL / USDC</span></div>
          <div className={`mode-switch mode-${mode}`} role="group" aria-label="Data mode">
            <button disabled={locked} aria-pressed={mode==='live'} onClick={()=>{setMode('live');clear();}}><span className="live-dot"/>Live</button>
            <button disabled={locked} aria-pressed={mode==='fixture'} onClick={()=>{setMode('fixture');clear();}}>Fixture Demo</button>
          </div>
          <p className={'mode-note '+mode}>{mode==='fixture'?'Fixture Demo · Synthetic prices and quotes. No live market data.':'Real provider requests. Incomplete evidence means HOLD.'}</p>
          <div className="token-input">
            <label htmlFor="amount">You propose to swap</label>
            <div className="amount-field"><input id="amount" inputMode="decimal" autoComplete="off" value={amount} disabled={locked} onChange={e=>{setAmount(e.target.value);clear();}}/><span><TokenIcon token="sol"/>SOL</span></div>
            <div className="token-caption"><span>Solana</span><span>9 decimals</span></div>
          </div>
          <div className="direction" aria-hidden="true"><Icon name="arrow"/></div>
          <div className="receive"><div><span>Estimated output</span><strong className="receive-amount">{receipt?.quotedUsdc?value(receipt.quotedUsdc):'—'}</strong><small>{receipt?'From the checked quote':'Appears after your check'}</small></div><strong className="receive-token"><TokenIcon token="usdc"/>USDC</strong></div>
          <div className="policy"><label htmlFor="threshold">Maximum shortfall</label><div><input id="threshold" inputMode="decimal" value={threshold} disabled={locked} onChange={e=>{setThreshold(e.target.value);clear();}}/><span>%</span></div></div>
          <p className="hint">2% is a demo default, not a trading recommendation.</p>
          {mode==='fixture'&&<div className="scenario"><label htmlFor="scenario">Reproducible scenario</label><select id="scenario" value={scenario} disabled={locked} onChange={e=>{setScenario(e.target.value as Scenario);clear();}}><option value="pass">PASS · 1% shortfall</option><option value="hold">HOLD · 6% shortfall</option></select><p className="hint">At the default 2% threshold. Token rounding can add a tiny shortfall.</p></div>}
          <button className="primary" disabled={locked} onClick={once}><span className={busy?'button-scan spinning':'button-scan'} aria-hidden="true">{busy?'◌':<Icon name="inspect"/>}</span>{busy?'Checking sources…':'Check Once'}{!busy&&<Icon name="arrow"/>}</button>
          <div className={`watch-row ${watching ? 'is-watching' : ''}`}>{watching?<button className="stop" onClick={()=>stopRef.current?.()}>Stop Watch</button>:<button className="secondary" disabled={busy} onClick={watch}><Icon name="history"/>Start Watch</button>}<span>{watching?'Watching this proposal':'Every 30 seconds'}<small>{watching?'Stop to edit. Leaving stops Watch.':'Up to 5 minutes. Same proposal.'}</small></span></div>
          {error&&<p role="alert" className="error">{error} No simulated step advanced.</p>}
          <div className="proposal-footnote"><Icon name="shield"/><span>No wallet connection. No funds move.</span></div>
        </section>

        <aside className="source-bridge" aria-label="Source evidence status">
          <div className="source-summary"><span className="provider-symbol jupiter-symbol">J</span><strong>Jupiter</strong><span>Swap quote</span><small className={q?'evidence-received':''}>{sourceState(!!q)}</small></div>
          <InspectionLens active={busy} watching={watching}/>
          <div className="source-summary"><span className="provider-symbol gecko-symbol">C</span><strong>CoinGecko</strong><span>USD reference</span><small className={p?'evidence-received':''}>{sourceState(!!p)}</small></div>
          <div className={`freshness-status ${receipt&&freshnessUnknown?'unverified':''}`}><Icon name="shield"/><span>Price freshness<small>{busy?'Checking…':!receipt?'Awaiting check':!p?'Unavailable':freshnessUnknown?'Unverified':'Within policy'}</small></span></div>
        </aside>

        <section className={`receipt ${busy ? 'is-busy' : ''} ${receipt ? 'has-result' : ''}`} aria-labelledby="receipt-title" aria-live="polite" aria-busy={busy}>
          <div className="section-title"><div><span className="receipt-symbol"><Icon name="shield"/></span><h2 id="receipt-title">Decision receipt</h2></div><span>{receipt?(receipt.mode==='fixture'?'Fixture Demo':'Live'):'Awaiting check'}</span></div>
          {!receipt?<div className="empty"><div className="empty-stage"><span className="stage-orbit orbit-one"/><span className="stage-orbit orbit-two"/><ScanGlyph busy={busy}/><span className="stage-cross cross-one">+</span><span className="stage-cross cross-two">+</span></div><h3>{busy?'Taking a second look…':<>Before the next step,<br/>a second opinion.</>}</h3><p>{busy?'Checking the quote, both USD prices, and their freshness.':'Run a check to get the numbers, the evidence, and a clear PASS or HOLD.'}</p><div className="empty-flow"><span>Jupiter quote</span><i className={busy?'flow-active':''}/><span>CoinGecko prices</span><i className={busy?'flow-active':''}/><span>Kerf decision</span></div><div className="empty-footer"><Icon name="shield"/>Only a PASS can enter the simulation.</div></div>:<div className="receipt-content" key={receipt.checkedAt}>
            <div className={'verdict '+receipt.decision.toLowerCase()}><div><span className="verdict-label">Policy decision</span><h3>{receipt.decision}</h3><p>{receipt.decision==='PASS'?'Within your shortfall policy.':'This proposal needs a pause.'}</p></div><span className="status-icon" aria-hidden="true">{receipt.decision==='PASS'?'✓':'Ⅱ'}</span></div>
            <div className="metrics"><div><span><i className="metric-dot reference-dot"/>Expected USDC</span><strong>{value(receipt.expectedUsdc)}</strong><small>CoinGecko reference</small></div><div><span><i className="metric-dot quote-dot"/>Quoted USDC</span><strong>{value(receipt.quotedUsdc)}</strong><small>Jupiter estimate</small></div></div>
            <QuoteComparison expected={receipt.expectedUsdc} quoted={receipt.quotedUsdc}/>
            <div className="comparison"><div><span>Shortfall <strong>{receipt.shortfallPct===null?'—':value(receipt.shortfallPct)+'%'}</strong></span><span>Threshold <strong>{receipt.threshold}%</strong></span></div><p>(Expected − quoted) ÷ expected × 100. Negative means the quote is above the reference.</p></div>
            <div className="reasons">{receipt.reasons.map((r,i)=><div key={i}><code>{r.code}</code><p>{r.message}</p></div>)}</div>
            <div className={'simulation '+(receipt.advanced?'advanced':'')}><span aria-hidden="true"><Icon name="shield"/></span><div><strong>{receipt.advanced?'Simulated step advanced':'Simulated step did not advance'}</strong><p>{receipt.advanced?'PASS moved this proposal into a local simulation.':'HOLD prevents this proposal from entering the simulation.'} No on-chain swap was sent or blocked.</p></div></div>
            <details className="receipt-evidence"><summary>Sources & timestamps<span>View evidence <span aria-hidden="true">+</span></span></summary><div className="source"><strong>{q?.source||'Jupiter · unavailable'}</strong><dl><dt>Retrieved</dt><dd>{time(q?.retrievedAt)}</dd><dt>Provider creation time</dt><dd>{time(q?.providerAt)}</dd><dt>Provider expiry</dt><dd>{time(q?.expiresAt)}</dd><dt>Kerf local expiry</dt><dd>{q?time(new Date(Date.parse(q.retrievedAt)+POLICY.quoteMaxAgeMs).toISOString()):'Unavailable'}</dd></dl></div><div className="source"><strong>{p?.source||'CoinGecko · unavailable'}</strong><dl><dt>SOL / USD</dt><dd>{p?'$'+p.solUsd:'Unavailable'}</dd><dt>USDC / USD</dt><dd>{p?'$'+p.usdcUsd:'Unavailable'}</dd><dt>Retrieved</dt><dd>{time(p?.retrievedAt)}</dd><dt>SOL last trade (provider)</dt><dd>{time(p?.solProviderAt)}</dd><dt>USDC last trade (provider)</dt><dd>{time(p?.usdcProviderAt)}</dd></dl></div><p className="hint">Price policy: provider last trade within 120s, retrieval within 30s. Last trade is a freshness proxy, not an oracle guarantee. Fetch time alone does not prove freshness.</p>{receipt.evidence.issues.map((i,n)=><p className="hint" key={n}>{i.source} attempt completed: {time(i.retrievedAt)}</p>)}</details>
            <div className="receipt-stamp"><span className="receipt-notches" aria-hidden="true"/><span>Checked {time(receipt.checkedAt)}</span><small>Point-in-time receipt. Not reusable authorization.</small></div>
          </div>}
        </section>
      </div>

      <section className="history" id="history"><div className="section-title"><div><Icon name="history"/><h2>Recent decisions</h2><span className="history-count">{history.length.toString().padStart(2,'0')}</span></div><span>{watching?'Watch is active':'Session history · latest 10'}</span></div>{history.length?<><div className="history-columns" aria-hidden="true"><span>Checked at</span><span>Data mode</span><span>Proposal</span><span>Decision</span><span>Reason</span></div><ol>{history.map((h,i)=><li key={h.checkedAt+i}><time>{time(h.checkedAt)}</time><span>{h.mode==='fixture'?'Fixture Demo':'Live'}</span><span>{h.amountSol} SOL</span><strong className={h.decision.toLowerCase()}>{h.decision}</strong><span>{h.reasons[0].code}</span></li>)}</ol></>:<div className="history-empty"><Icon name="history"/><p>Your decision trail starts with the first check.</p><span>Stored only in this browser session</span></div>}</section>
      <footer><div className="footer-note"><Icon name="shield"/><p>A quote is an estimate, not a guaranteed fill. Kerf advances a simulated workflow only.</p></div><div><a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Data provided by CoinGecko</a><span>Superteam × CoinGecko · Long Tail AI Agents</span></div><details><summary>Solana token identities</summary><p>Wrapped SOL · 9 decimals · <code>{SOL.mint}</code></p><p>Circle USDC · 6 decimals · <code>{USDC.mint}</code></p></details></footer>
    </main>
  </div>;
}
