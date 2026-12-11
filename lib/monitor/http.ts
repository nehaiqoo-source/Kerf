/** Loopback-only MVP. Validate the browser-facing Host, not Next's internal listener URL. */
export function localRequest(req:Request):boolean{
 try{
  const internal=new URL(req.url);const host=req.headers.get('host')||internal.host;
  const external=new URL(`${internal.protocol}//${host}`);
  if(!['localhost','127.0.0.1','[::1]'].includes(external.hostname)||external.username||external.password)return false;
  const origin=req.headers.get('origin');
  return (!origin||origin===external.origin)&&req.headers.get('sec-fetch-site')!=='cross-site';
 }catch{return false;}
}
