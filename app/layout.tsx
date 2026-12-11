import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'Kerf | A second look before you swap.',description:'Persistent Solana wallet risk investigations and an independent quote guard, powered by CoinGecko data. Read-only; no funds move.'};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>) {return <html lang="en"><body>{children}</body></html>;}
