import {bundledApp} from './services';
import {registerMwa} from '@solana-mobile/wallet-standard-mobile';
// Register once in the browser entry point. No keys or native signing bridge.
export function registerKerfMobileWallet(){
 if(!/Android/i.test(navigator.userAgent))return;
 registerMwa({appIdentity:bundledApp()?{name:'Kerf Pocket'}:{name:'Kerf Pocket',uri:location.origin,icon:'/kerf-icon.svg'},chains:['solana:devnet','solana:mainnet'],chainSelector:{async select(chains){const chain=localStorage.getItem('kerf-network')==='mainnet'?'solana:mainnet':'solana:devnet';if(!chains.includes(chain))throw Error('Selected Solana network is unavailable.');return chain;}}});
}
