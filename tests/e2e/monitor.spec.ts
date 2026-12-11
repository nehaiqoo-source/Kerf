import { test,expect } from '@playwright/test';
test('Start Watch once produces a replay incident, and the worker continues with the dashboard closed',async({page,request})=>{
 await page.goto('/');
 await expect(page.getByText('Background worker running',{exact:true})).toBeVisible();
 await expect(page.getByText('Not configured · degraded',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'REPLAY',exact:true}).click();
 const added=page.waitForResponse(r=>r.url().endsWith('/api/monitor')&&r.request().method()==='POST');
 await page.getByRole('button',{name:'Start Watch',exact:true}).click();
 const response=await added;expect(response.status(),await response.text()).toBe(200);
 await expect(page.locator('.watchlist')).toContainText('REPLAY');
 // Leave the dashboard; subsequent delivery is produced by a separate process, not browser polling.
 await page.goto('about:blank');
 await expect.poll(async()=>{const r=await request.get('/api/monitor');const d=await r.json();return d.runs.some((x:{status:string})=>x.status==='replay');},{timeout:25000}).toBe(true);
 const first=await (await request.get('/api/monitor')).json();expect(first.incidents).toHaveLength(1);
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'Investigation trace',exact:true})).toBeVisible();
 await expect(page.getByText('Deterministic replay · not AI',{exact:true}).first()).toBeVisible();
 await expect(page.getByRole('heading',{name:'ALERT',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'inspect_mint',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'get_pool_liquidity',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'get_holders',exact:true})).toBeVisible();
 await page.screenshot({path:'docs/screenshots/05-wallet-replay.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.screenshot({path:'docs/screenshots/06-wallet-mobile.png',fullPage:true});
});
test('queued replay quote HOLD persists without advancing a paper intent',async({page,request})=>{
 const response=await request.post('/api/monitor',{data:{action:'quote',amountSol:'1',mode:'replay'}});expect(response.status()).toBe(200);const {id}=await response.json();
 await expect.poll(async()=>{const d=await (await request.get('/api/monitor')).json();return d.paperIntents.find((p:{event_id:string})=>p.event_id===id)?.decision;},{timeout:25000}).toBe('HOLD');
 const d=await (await request.get('/api/monitor')).json();expect(d.paperIntents.find((p:{event_id:string})=>p.event_id===id).advanced).toBe(0);
 await page.goto('/');await expect(page.getByRole('heading',{name:'HOLD',exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:'check_quote',exact:true})).toBeVisible();
});
test('missing live model produces a persisted incomplete run rather than scripted AI',async({request,page})=>{
 const r=await request.post('/api/monitor',{data:{action:'quote',amountSol:'1',mode:'live'}});const {id}=await r.json();
 await expect.poll(async()=>{const d=await (await request.get('/api/monitor')).json();return d.runs.find((x:{event_id:string})=>x.event_id===id)?.status;},{timeout:25000}).toBe('incomplete');
 const d=await (await request.get('/api/monitor')).json();const run=d.runs.find((x:{event_id:string})=>x.event_id===id);expect(run.driver).toBe('model');expect(run.trace).toEqual([]);expect(run.result.error).toBe('MODEL_NOT_CONFIGURED');expect(run.result.policy.paperAdvanced).toBe(false);
 await page.goto('/');await expect(page.getByText('AI incomplete',{exact:true})).toBeVisible();await expect(page.getByText('MODEL_NOT_CONFIGURED. The event and partial trace remain persisted.',{exact:true})).toBeVisible();
});
test('rejects malformed and cross-origin monitor mutations',async({request})=>{
 expect((await request.post('/api/monitor',{data:{action:'start',wallet:'bad',mode:'live'}})).status()).toBe(400);
 expect((await request.post('/api/monitor',{headers:{Origin:'https://example.test'},data:{action:'quote',amountSol:'1',mode:'live'}})).status()).toBe(403);
 expect((await request.post('/api/monitor',{data:{action:'send_transaction'}})).status()).toBe(400);
});

test('replay trigger with live AI selected never falls back to the deterministic driver',async({page,request})=>{
 await page.goto('/');await page.getByRole('button',{name:'REPLAY',exact:true}).click();
 await page.getByRole('checkbox',{name:'Investigate replay trigger with real AI and LIVE evidence'}).check();
 await page.getByRole('button',{name:'Start Watch',exact:true}).click();
 await expect.poll(async()=>{const d=await (await request.get('/api/monitor')).json();return d.events.some((e:{payload:{mode:string;sourceMode:string;agentDriver:string}})=>e.payload.mode==='replay'&&e.payload.sourceMode==='live'&&e.payload.agentDriver==='model');},{timeout:25000}).toBe(true);
 const d=await (await request.get('/api/monitor')).json();const event=d.events.find((e:{payload:{sourceMode:string;agentDriver:string;type:string}})=>e.payload.sourceMode==='live'&&e.payload.agentDriver==='model'&&e.payload.type==='token_receipt');
 const run=d.runs.find((r:{event_id:string})=>r.event_id===event.id);expect(run.driver).toBe('model');expect(run.status).toBe('incomplete');expect(run.result.error).toBe('MODEL_NOT_CONFIGURED');
});
