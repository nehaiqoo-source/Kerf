const API_PREFIXES=['/api/','/market-api/','/contest-api/','/reward-api/'];
export const BUNDLED_HOST='appassets.androidplatform.net';
export const ONLINE_UNAVAILABLE='Online services are not configured for this standalone build. Easy mode works offline. Live checks, wallet watch and ranked rewards need the hosted Kerf backend.';
export function bundledApp(host=globalThis.location?.hostname){return host===BUNDLED_HOST;}
export function configuredApiBase(value:string):string|null{
 if(!value)return null;
 const url=new URL(value);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.pathname!=='/'||['localhost','127.0.0.1','[::1]',BUNDLED_HOST].includes(url.hostname))throw Error('The mobile API URL must be a deployed HTTPS origin, without credentials, path or query.');
 return url.origin;
}
export async function serviceFetch(path:string,init?:RequestInit):Promise<Response>{
 if(!API_PREFIXES.some(p=>path.startsWith(p))||path.startsWith('//')||path.includes('\\'))throw Error('Only Kerf API paths are allowed.');
 if(!bundledApp())return fetch(path,init);
 const base=configuredApiBase((import.meta.env.VITE_KERF_API_BASE_URL as string|undefined)||'');
 if(!base){if(init?.signal?.aborted)throw new DOMException('Request aborted','AbortError');return new Response(JSON.stringify({error:ONLINE_UNAVAILABLE,code:'ONLINE_SERVICE_UNCONFIGURED'}),{status:503,headers:{'Content-Type':'application/json'}});}
 return fetch(base+path,{...init,credentials:'omit',redirect:'error'});
}
