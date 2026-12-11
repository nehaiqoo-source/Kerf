export function Icon({ name }: { name: 'inspect' | 'history' | 'docs' | 'arrow' | 'shield' | 'spark' }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {name==='inspect' && <><path d="M8 3H4v4m12-4h4v4M4 17v4h4m12-4v4h-4"/><circle cx="12" cy="12" r="4"/><path d="m15 15 3 3"/></>}
    {name==='history' && <><path d="M4 8a9 9 0 1 1-1 6M4 3v5h5"/><path d="M12 7v5l3 2"/></>}
    {name==='docs' && <><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7m-7 4h5"/></>}
    {name==='arrow' && <><path d="M4 12h16m-5-5 5 5-5 5"/></>}
    {name==='shield' && <><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/><path d="m8 12 3 3 5-6"/></>}
    {name==='spark' && <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/></>}
  </svg>;
}
export function TokenIcon({ token }: { token: 'sol' | 'usdc' }) {
  return <span className={`token ${token}`} aria-hidden="true">{token==='sol'?<svg viewBox="0 0 32 32" fill="none"><path d="m8 7-4 4h20l4-4H8Zm-4 7 4 4h20l-4-4H4Zm4 7-4 4h20l4-4H8Z" fill="currentColor"/></svg>:<svg viewBox="0 0 32 32" fill="none"><path d="M11 7a10 10 0 0 0 0 18m10-18a10 10 0 0 1 0 18" stroke="currentColor" strokeWidth="1.6"/><path d="M19 12c-1-3-7-2-6 1s7 1 6 5-6 4-7 1m4-10v14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>}</span>;
}
