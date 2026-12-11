import type { CSSProperties } from 'react';

/** Decorative source paths; source success is communicated only by the receipt. */
export function InspectionLens({ active, watching }: { active: boolean; watching: boolean }) {
  return <figure className={`source-lens ${active ? 'is-checking' : ''} ${watching ? 'is-watching' : ''}`}>
    <svg viewBox="0 0 160 250" fill="none" aria-hidden="true">
      <path className="lens-grid" d="M20 35H140M20 125H140M20 215H140M35 15V235M80 15V235M125 15V235"/>
      <path className="source-track" d="M35 35V60C35 85 80 75 80 100M125 35V60C125 85 80 75 80 100M80 150V215"/>
      <path className="source-packet packet-one" d="M35 35V60C35 85 80 75 80 100"/>
      <path className="source-packet packet-two" d="M125 35V60C125 85 80 75 80 100"/>
      <path className="source-packet packet-out" d="M80 150V215"/>
      <circle className="outer-guide" cx="80" cy="125" r="56"/>
      <circle className="lens-orbit" cx="80" cy="125" r="44" strokeWidth="1.5" strokeDasharray="32 12 3 12"/>
      <circle className="lens-body" cx="80" cy="125" r="31"/>
      <path className="lens-brackets" d="M70 115H65V135H70M90 115H95V135H90"/>
      <path className="lens-cut" d="M74 133L86 117"/>
      <circle className="source-node" cx="35" cy="35" r="6"/><circle className="source-node second-node" cx="125" cy="35" r="6"/>
      <rect className="result-node" x="74" y="209" width="12" height="12" rx="3"/>
    </svg>
    <figcaption><span className="signal-dot"/>{active ? 'Inspecting sources' : watching ? 'Watch is active' : 'Independent check'}</figcaption>
  </figure>;
}

export function QuoteComparison({ expected, quoted }: { expected: string | null; quoted: string | null }) {
  if (expected === null || quoted === null) return null;
  const a=Number(expected), b=Number(quoted), max=Math.max(a,b);
  if (!Number.isFinite(max) || max<=0) return null;
  return <div className="quote-visual" role="img" aria-label="Relative estimated USDC output: CoinGecko reference compared with Jupiter quote. Exact amounts are shown above.">
    <div className="bar-row"><span>Reference</span><div className="bar-track"><i className="reference-bar" style={{'--bar-width':`${a/max*100}%`} as CSSProperties}/></div></div>
    <div className="bar-row"><span>Quote</span><div className="bar-track"><i className="quoted-bar" style={{'--bar-width':`${b/max*100}%`} as CSSProperties}/></div></div>
  </div>;
}

export function ScanGlyph({ busy }: { busy: boolean }) {
  return <div className={`inspection ${busy?'is-scanning':''}`} aria-hidden="true">
    <svg viewBox="0 0 160 160" fill="none"><circle className="scan-guide" cx="80" cy="80" r="66"/><circle className="scan-ring" cx="80" cy="80" r="54"/><rect className="scan-sheet back-sheet" x="51" y="39" width="57" height="78" rx="7"/><rect className="scan-sheet" x="43" y="46" width="57" height="78" rx="7"/><path className="scan-lines" d="M57 66H85M57 78H85M57 90H75"/><path className="scan-sweep" d="M30 83H130"/><circle cx="111" cy="111" r="17" className="scan-badge"/><path className="scan-check" d="M104 111L109 116L119 106"/></svg>
  </div>;
}
